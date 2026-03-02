"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets, useSignAndSendTransaction } from "@privy-io/react-auth/solana"; //
import { useState } from "react";

export default function Home() {
  const { login, ready, authenticated, user, logout } = usePrivy();
  
  // 1. New Privy Hooks for Solana Execution
  const { wallets } = useWallets(); // Returns the user's connected wallets
  const { signAndSendTransaction } = useSignAndSendTransaction(); // Provides the signAndSendTransaction method
  const selectedWallet = wallets[0]; // Grab the active wallet

  const [quoteData, setQuoteData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState<string | null>(null);

  if (!ready) return null;

  const executeSwap = async () => {
    if (!selectedWallet) return;

    setLoading(true);
    setTxStatus(null);
    setQuoteData(null);

    try {
      setTxStatus("Fetching best price...");
      const quoteRes = await fetch(
        "http://localhost:8080/api/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=10000000"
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
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 w-full max-w-md items-center justify-between text-sm flex flex-col gap-6">
        <h1 className="text-4xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
          Lightyear Cockpit
        </h1>

        {!authenticated ? (
          <button
            onClick={login}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg transition-all"
          >
            Connect Wallet to Enter
          </button>
        ) : (
          <div className="w-full flex flex-col gap-4">
            <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
              <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Connected As</p>
              <p className="font-mono text-sm truncate text-purple-300">
                {selectedWallet?.address || user?.email?.address || "Loading..."}
              </p>
              <button onClick={logout} className="text-red-400 text-xs mt-2 hover:underline">
                Disconnect
              </button>
            </div>

            <button
              onClick={executeSwap}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
            >
              {loading ? "Executing Swap..." : "Execute Real Trade: 1 SOL -> USDC"}
            </button>
            
            {/* Status Messages */}
            {txStatus && (
              <p className="text-center text-sm mt-2 text-yellow-400 font-mono">
                {txStatus}
              </p>
            )}
          </div>
        )}

        {quoteData && (
          <div className="w-full bg-gray-800 p-6 rounded-lg border border-gray-700 shadow-xl mt-4">
            <h2 className="text-xl font-semibold mb-4 text-green-400">Route Secured</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Gross Output:</span>
                <span className="font-mono">{Number(quoteData.compliance.gross_output) / 1000000} USDC</span>
              </div>
              <div className="flex justify-between border-b border-gray-700 pb-3">
                <span className="text-red-400">TDS Deduction (1%):</span>
                <span className="font-mono text-red-400">
                  - {Number(quoteData.compliance.tds_deducted) / 1000000} USDC
                </span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2">
                <span className="text-white">Net to Wallet:</span>
                <span className="text-green-400 font-mono">
                  {Number(quoteData.compliance.net_output) / 1000000} USDC
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}