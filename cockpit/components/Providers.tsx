"use client";

import { PrivyProvider } from '@privy-io/react-auth';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
// 1. Add this new import to grab the Solana-specific connectors
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';

// 2. Initialize the Solana connectors outside the component
const solanaConnectors = toSolanaWalletConnectors();

export default function Providers({ children }: { children: React.ReactNode }) {
  // Make sure your actual Helius key is here
  const HELIUS_API_KEY = "f302b281-cc54-47f6-9800-ed097da8cd10"; 
  
  const heliusUrl = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
  const heliusWsUrl = `wss://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;

  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID || ""}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#EAB308',
        },
        // 3. THIS IS THE MAGIC FIX: Force external wallets to use the Solana connectors
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        // Your existing Helius RPC routing
        solana: {
          rpcs: {
            'solana:mainnet': {
              rpc: createSolanaRpc(heliusUrl),
              rpcSubscriptions: createSolanaRpcSubscriptions(heliusWsUrl)
            }
          }
        }
      }}
    >
      {children}
    </PrivyProvider>
  );
}