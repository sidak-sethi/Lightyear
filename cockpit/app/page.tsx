"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana"; //
import { useState } from "react";
import { Header } from "../components/Header";
import { SwapWidget } from "../components/SwapWidget";
import { TransactionReceipt } from "../components/TransactionReceipt";
import { MarketFeed } from "../components/MarketFeed";
import { TokenTracker } from "../components/TokenTracker";

export default function Home() {
  const { ready, authenticated } = usePrivy();

  // 1. New Privy Hooks for Solana Execution
  const { wallets } = useWallets(); // Returns the user's connected wallets
  const { signAndSendTransaction } = useSignAndSendTransaction(); // Provides the signAndSendTransaction method
  const selectedWallet = wallets[0]; // Grab the active wallet

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [quoteData, setQuoteData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);

  if (!ready) return null;

  const executeSwap = async (inputMint: string, outputMint: string, amount: string) => {
    if (!selectedWallet) return;

    setLoading(true);
    setTxStatus(null);
    setQuoteData(null);

    try {
      setTxStatus("Fetching best price...");
      const quoteRes = await fetch(
        `http://localhost:8080/api/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amount}`
      );
      const quote = await quoteRes.json();
      setQuoteData(quote);

      setTxStatus("Building transaction...");
      const swapRes = await fetch("http://localhost:8080/api/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userPublicKey: selectedWallet.address,
          quoteResponse: quote.route_data,
        }),
      });

      if (!swapRes.ok) throw new Error("Backend failed to build transaction");
      const swapData = await swapRes.json();

      setTxStatus("Awaiting user signature...");

      // Convert the base64 string from Go into a Uint8Array
      const transactionBuffer = Buffer.from(swapData.swapTransaction, "base64");

      // Send the Uint8Array and the selected wallet to Privy for broadcasting
      const { signature } = await signAndSendTransaction({
        transaction: transactionBuffer,
        wallet: selectedWallet,
      });

      setTxStatus(`Success! Broadcasted to Helius.`);
      console.log("Transaction Signature:", signature);

    } catch (error) {
      console.error("Execution failed", error);
      setTxStatus("Swap failed or was canceled.");
    }
    setLoading(false);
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
          </div>
        </div>
      </main>
    </div>
  );
}