"use client";

import { PrivyProvider } from '@privy-io/react-auth';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';

// Initialize the Solana connectors outside the component
const solanaConnectors = toSolanaWalletConnectors();

// Prevent creating a new connection on every React render
const HELIUS_API_KEY = process.env.NEXT_PUBLIC_HELIUS_API_KEY || '';
const heliusUrl = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const heliusWsUrl = `wss://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const rpc = createSolanaRpc(heliusUrl);
const rpcSubscriptions = createSolanaRpcSubscriptions(heliusWsUrl);

export default function Providers({ children }: { children: React.ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID || '';

  // Prevent crashing the Next.js app if the Privy App ID is invalid or not yet provided
  if (!appId || appId === 'your_privy_app_id_here') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black">
        <div className="p-6 max-w-sm w-full mx-auto bg-neutral-900 border border-neutral-800 rounded-lg text-center text-red-500 shadow-xl">
          <h2 className="text-xl font-bold mb-3">Setup Required</h2>
          <p className="text-sm text-neutral-400">Please provide a valid <b>NEXT_PUBLIC_PRIVY_APP_ID</b> in your <code>cockpit/.env</code> file.</p>
        </div>
      </div>
    );
  }

  return (
    <PrivyProvider
      appId={appId}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#EAB308',
        },
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        solana: {
          rpcs: {
            'solana:mainnet': {
              rpc: rpc,
              rpcSubscriptions: rpcSubscriptions
            }
          }
        }
      }}
    >
      {children}
    </PrivyProvider>
  );
}