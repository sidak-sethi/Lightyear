"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";

export function Header() {
    const { login, authenticated, logout } = usePrivy();
    const { wallets } = useWallets();
    const selectedWallet = wallets[0];

    return (
        <header className="w-full flex justify-between items-center py-5 px-4 md:px-8 border-b border-border-glass bg-base/80 backdrop-blur-xl sticky top-0 z-50">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-hover flex items-center justify-center text-white font-bold text-lg shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                </div>
                <span className="font-display font-semibold text-xl tracking-tight text-text-main hidden sm:inline-block">
                    Lightyear
                </span>
            </div>

            <div>
                {!authenticated ? (
                    <button
                        onClick={login}
                        className="group relative flex items-center justify-center gap-2.5 bg-surface hover:bg-surface-hover border border-border-glass px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 active:scale-95 shadow-sm"
                    >
                        <span className="w-2 h-2 rounded-full bg-secondary animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]"></span>
                        Connect Wallet
                    </button>
                ) : (
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex flex-col items-end mr-2">
                            <span className="text-xs text-secondary font-medium tracking-wide">Connected</span>
                            <span className="text-sm font-mono text-text-main">
                                {selectedWallet?.address ? `${selectedWallet.address.slice(0, 4)}...${selectedWallet.address.slice(-4)}` : "..."}
                            </span>
                        </div>
                        <button
                            onClick={logout}
                            className="bg-surface hover:bg-surface-hover border border-border-glass px-4 py-2 rounded-xl text-sm text-red-400 hover:text-red-300 transition-all duration-300 active:scale-95 flex items-center gap-2"
                        >
                            <span className="hidden sm:inline-block">Disconnect</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
