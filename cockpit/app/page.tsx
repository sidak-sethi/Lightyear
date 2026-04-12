"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana";
import { useState, useEffect } from "react";
import { Header } from "../components/Header";
import { SwapWidget } from "../components/SwapWidget";
import { TransactionReceipt } from "../components/TransactionReceipt";
import { MarketFeed } from "../components/MarketFeed";
import { TokenTracker } from "../components/TokenTracker";
import { TransactionHistory } from "../components/TransactionHistory";
import { KYCModal } from "../components/KYCModal";


export default function Home() {
  const { ready, authenticated, user } = usePrivy();

  // 1. Grab ALL wallets from the core Privy provider
  const { wallets } = useWallets();

  // No more messy filters needed. Just grab the first one!
  const selectedWallet = wallets.length > 0 ? wallets[0] : null;

  const { signAndSendTransaction } = useSignAndSendTransaction();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [quoteData, setQuoteData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [showKYC, setShowKYC] = useState(false);

  useEffect(() => {
    if (!authenticated || !selectedWallet?.address) return;
    fetch(`${process.env.NEXT_PUBLIC_ENGINE_URL}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        privy_id: user?.id,
        solana_wallet: selectedWallet.address,
        kyc_verified: false,
      }),
    }).catch(err => console.error("Failed to register user:", err));
  }, [authenticated, selectedWallet?.address]);

  if (!ready) return null;

  const executeSwap = async (inputMint: string, outputMint: string, amount: string, inputSymbol: string, outputSymbol: string) => {
    // Check KYC requirement for large swaps
    const engineUrl = process.env.NEXT_PUBLIC_ENGINE_URL;
    if (authenticated && user?.id) {
      const meRes = await fetch(`${engineUrl}/api/users/me?privy_id=${encodeURIComponent(user.id)}`);
      if (meRes.ok) {
        const meData = await meRes.json();
        // Estimate INR value: amount is in lamports, convert to SOL then to INR (~₹83 per $1, ~$150 per SOL)
        // This is a rough gate — exact value checked server-side
        const amountNum = parseFloat(amount);
        const estimatedINR = (amountNum / 1e9) * 150 * 83;
        if (estimatedINR > 50000 && !meData.kyc_verified) {
          setShowKYC(true);
          return;
        }
      }
    }

    // 3. Frontend Safety Check: Ensure wallet exists
    if (!selectedWallet) {
      alert("Error: No wallet found! Please disconnect and reconnect Phantom.");
      return;
    }

    // Explicitly grab the address string
    const userAddress = selectedWallet.address;
    console.log("Sending Swap for Address:", userAddress);

    if (!userAddress) {
      alert("Address is missing from the wallet object! Check the console.");
      return;
    }

    setLoading(true);
    setTxStatus(null);
    setQuoteData(null);

    try {
      setTxStatus("Fetching best price...");
      const quoteRes = await fetch(
        `${process.env.NEXT_PUBLIC_ENGINE_URL}/api/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}`
      );
      const quote = await quoteRes.json();
      setQuoteData(quote);
      const liveQuote = quote; // capture locally — don't read from state later

      setTxStatus("Building transaction...");
      const swapRes = await fetch(`${process.env.NEXT_PUBLIC_ENGINE_URL}/api/swap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPublicKey: userAddress,
          quoteResponse: quote.route_data,
        }),
      });

      // 4. Graceful Error Handling: Catch plain-text errors from Go
      if (!swapRes.ok) {
        const errorMessage = await swapRes.text();
        throw new Error(`Go Backend: ${errorMessage}`);
      }

      // 5. TypeScript Override: Tell Next.js exactly what data to expect
      const swapData = await swapRes.json() as { swapTransaction: string };



      // Convert the base64 string from Go into a browser-safe Uint8Array
      const binaryString = atob(swapData.swapTransaction);
      const transactionBuffer = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        transactionBuffer[i] = binaryString.charCodeAt(i);
      }

      // Send the Uint8Array and the selected wallet to Privy for broadcasting
      // Using 'as any' to bypass strict version mismatches between Privy packages
      /*
      const { signature } = await signAndSendTransaction({
        transaction: transactionBuffer,
        wallet: selectedWallet as any,
      });

      setTxStatus(`Success! Broadcasted to Helius.`);
      console.log("Transaction Signature:", signature);
*/
      const { signature } = await signAndSendTransaction({
        transaction: transactionBuffer,
        wallet: selectedWallet as any,
      });

      // Convert signature to base58 string for Solana explorer
      let signatureStr: string;
      if (typeof signature === 'string') {
        signatureStr = signature;
      } else {
        // Uint8Array — encode to base58 manually
        const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
        const bytes = signature as Uint8Array;
        let digits = [0];
        for (let i = 0; i < bytes.length; i++) {
          let carry = bytes[i];
          for (let j = 0; j < digits.length; j++) {
            carry += digits[j] << 8;
            digits[j] = carry % 58;
            carry = (carry / 58) | 0;
          }
          while (carry > 0) {
            digits.push(carry % 58);
            carry = (carry / 58) | 0;
          }
        }
        let result = '';
        for (let i = 0; i < bytes.length && bytes[i] === 0; i++) result += '1';
        for (let i = digits.length - 1; i >= 0; i--) result += ALPHABET[digits[i]];
        signatureStr = result;
      }

      setTxStatus(`Success! Tx: ${signatureStr.slice(0, 8)}...`);
      console.log("Transaction Signature:", signatureStr);


      // Record transaction in DB
      try {
        const recordRes = await fetch(`${process.env.NEXT_PUBLIC_ENGINE_URL}/api/transactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tx_signature: signatureStr,
            user_wallet: userAddress,
            input_token: inputSymbol,
            output_token: outputSymbol,
            amount: amount,
            tds_deducted: liveQuote?.compliance?.tds_deducted ?? "0",
          }),
        });
        if (!recordRes.ok) {
          const errText = await recordRes.text();
          console.error("Transaction recording failed:", errText);
        } else {
          const recordData = await recordRes.json();
          console.log("Transaction recorded successfully:", recordData);
        }
      } catch (recordErr) {
        console.error("Transaction recording network error:", recordErr);
      }
    } catch (error) {
      console.error("Execution failed:", error);
      // Show the exact backend error in the UI if it fails
      setTxStatus(error instanceof Error ? error.message : "Swap failed or was canceled.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 flex flex-col items-center">

        <div className="w-full flex flex-col lg:flex-row gap-6 justify-center items-start mt-8 md:mt-16">

          {/* Left Rail: Market/News Feed */}
          <div className="w-full max-w-md lg:max-w-xs xl:max-w-sm transition-all duration-300">
            <MarketFeed />
          </div>

          {/* Main Swap Column */}
          <div className="w-full max-w-md transition-all duration-300 flex-shrink-0">
            {!authenticated ? (
              <div className="text-center py-20 px-6 bg-surface backdrop-blur-md border border-border-glass rounded-2xl shadow-xl flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-base border border-border-glass flex flex-col items-center justify-center mb-6 shadow-inner">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                </div>
                <h2 className="text-xl font-display font-medium mb-3 text-text-main">Wallet Disconnected</h2>
                <p className="text-text-muted text-sm leading-relaxed">Please connect your wallet using the button in the header to start trading across Lightyear.</p>
              </div>
            ) : (
              <SwapWidget
                onExecute={executeSwap}
                loading={loading}
                disabled={loading || !authenticated}
                status={txStatus}
              />
            )}
          </div>

          {/* Right Rail: Token Tracker + Receipts */}
          <div className="w-full max-w-md lg:max-w-xs xl:max-w-sm transition-all duration-300 flex flex-col gap-4">
            <TokenTracker />
            {quoteData && authenticated && (
              <TransactionReceipt quoteData={quoteData} />
            )}
            <TransactionHistory />
            {showKYC && (
              <KYCModal
                onClose={() => setShowKYC(false)}
                onSuccess={() => setShowKYC(false)}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}