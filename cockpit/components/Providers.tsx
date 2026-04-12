"use client";

import { PrivyProvider } from '@privy-io/react-auth';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';
import { ThemeProvider, useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

// Initialize the Solana connectors outside the component
const solanaConnectors = toSolanaWalletConnectors();

// Prevent creating a new connection on every React render
const HELIUS_API_KEY = process.env.NEXT_PUBLIC_HELIUS_API_KEY || '';
const heliusUrl = `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const heliusWsUrl = `wss://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
const rpc = createSolanaRpc(heliusUrl);
const rpcSubscriptions = createSolanaRpcSubscriptions(heliusWsUrl);

function PrivyConfigProvider({ children }: { children: React.ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID || '';
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <PrivyProvider
      appId={appId}
      config={{
        appearance: {
          theme: mounted && resolvedTheme === 'light' ? 'light' : 'dark',
          accentColor: '#2563EB',
          showWalletLoginFirst: true,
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

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="data-theme" defaultTheme="dark" enableSystem={false}>
      <PrivyConfigProvider>
        {children}
      </PrivyConfigProvider>
    </ThemeProvider>
  );
}