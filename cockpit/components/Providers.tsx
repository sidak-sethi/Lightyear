"use client";
import { createSolanaRpc, createSolanaRpcSubscriptions } from "@solana/kit";
import { PrivyProvider } from "@privy-io/react-auth";
// Import the Solana specific connectors
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";

// Initialize the Solana connectors
const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: false,
});

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID || ""}
      config={{
        appearance: {
          theme: "dark",
          accentColor: "#8B5CF6",
          walletChainType: "solana-only", // This tells Privy we are strictly using Solana
        },
        externalWallets: {
          solana: {
            connectors: solanaConnectors, // This loads Phantom, Solflare, etc.
          },
        },
       solana: {
          rpcs: {
            "solana:mainnet": {
              rpc: createSolanaRpc("https://api.mainnet-beta.solana.com"), 
              rpcSubscriptions: createSolanaRpcSubscriptions("wss://api.mainnet-beta.solana.com") 
            }
          }
        },
        embeddedWallets: {
          solana: {
            createOnLogin: "users-without-wallets",
          },
        }
      }}
    >
      {children}
    </PrivyProvider>
  );
}