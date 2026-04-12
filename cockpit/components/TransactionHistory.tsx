"use client";

import { useEffect, useState } from "react";
import { useWallets } from "@privy-io/react-auth/solana";
import { usePrivy } from "@privy-io/react-auth";
import { GlassCard } from "./ui/GlassCard";

interface Transaction {
    id: number;
    tx_signature: string;
    input_token: string;
    output_token: string;
    amount: string;
    tds_deducted: string;
    status: string;
    created_at: string;
}

export function TransactionHistory() {
    const { authenticated } = usePrivy();
    const { wallets } = useWallets();
    const wallet = wallets[0];
    const [txs, setTxs] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const engineUrl = process.env.NEXT_PUBLIC_ENGINE_URL;

    useEffect(() => {
        if (!wallet?.address || !authenticated) {
            setLoading(false);
            return;
        }
        fetch(`${engineUrl}/api/transactions?wallet=${wallet.address}`)
            .then(r => r.json())
            .then(data => {
                setTxs(Array.isArray(data) ? data : []);
            })
            .catch(() => setTxs([]))
            .finally(() => setLoading(false));
    }, [wallet?.address, authenticated, engineUrl]);

    if (!authenticated) return null;

    return (
        <GlassCard className="w-full flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-glass pb-4 -mx-1 px-1">
                <h2 className="text-lg font-display font-medium text-text-main flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-secondary/10 border border-secondary/20">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-secondary"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    </div>
                    Transaction History
                </h2>
                {txs.length > 0 && (
                    <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold px-2 py-0.5 rounded-full bg-surface/50 border border-border-glass">
                        {txs.length} total
                    </span>
                )}
            </div>

            <div className="flex flex-col gap-3.5 max-h-[500px] overflow-y-auto pr-1 custom-scrollbar">
                {loading ? (
                    // Simple skeleton loader
                    [1, 2, 3].map(i => (
                        <div key={i} className="h-16 w-full rounded-2xl bg-surface animate-pulse border border-border-glass/50" />
                    ))
                ) : txs.length === 0 ? (
                    <div className="py-12 px-6 flex flex-col items-center text-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-surface/30 border border-dashed border-border-glass flex items-center justify-center opacity-40">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-text-muted"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-text-muted">No transactions yet</p>
                            <p className="text-xs text-text-muted/60 mt-1">Start trading to see your history here.</p>
                        </div>
                    </div>
                ) : (
                    txs.map(tx => {
                        const isLegacy = tx.tx_signature.includes(',');
                        const statusColors = {
                            SUCCESS: "bg-green-500/10 text-green-400 border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.1)]",
                            FAILED: "bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]",
                            PENDING: "bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]"
                        }[tx.status] || "bg-surface text-text-muted border-border-glass";

                        const StatusIcon = () => {
                            if (tx.status === "SUCCESS") return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>;
                            if (tx.status === "FAILED") return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
                            return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><circle cx="12" cy="12" r="10"></circle><path d="M12 2v4"></path><path d="M12 18v4"></path><path d="M4.93 4.93l2.83 2.83"></path><path d="M16.24 16.24l2.83 2.83"></path><path d="M2 12h4"></path><path d="M18 12h4"></path><path d="M4.93 19.07l2.83-2.83"></path><path d="M16.24 7.76l2.83-2.83"></path></svg>;
                        };

                        return (
                            <div
                                key={tx.id}
                                className="group relative p-4 rounded-2xl bg-surface/30 border border-border-glass hover:bg-surface/50 hover:border-secondary/30 transition-all duration-300 hover:translate-y-[-1px] hover:shadow-lg active:scale-[0.99]"
                            >
                                <div className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex flex-col gap-0.5 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-text-main tracking-tight">
                                                    {tx.input_token}
                                                </span>
                                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-text-muted/40 shrink-0"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                                                <span className="text-sm font-semibold text-text-main tracking-tight">
                                                    {tx.output_token}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-text-muted font-medium">
                                                    TDS: <span className="text-[#8B5CF6]/80">₹{tx.tds_deducted}</span>
                                                </span>
                                                <span className="text-[10px] text-text-muted/40">•</span>
                                                <span className="text-[10px] text-text-muted/60 font-mono">
                                                    {new Date(tx.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-2 shrink-0">
                                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${statusColors}`}>
                                            <StatusIcon />
                                            {tx.status}
                                        </div>

                                        <div className="flex items-center gap-3">
                                            {!isLegacy ? (
                                                <a
                                                    href={`https://solscan.io/tx/${tx.tx_signature}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="View on Solscan"
                                                    className="p-1.5 rounded-lg text-text-muted hover:text-secondary hover:bg-secondary/10 hover:shadow-[0_0_15px_rgba(59,130,246,0.1)] transition-all active:scale-90"
                                                    onClick={e => e.stopPropagation()}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                                </a>
                                            ) : (
                                                <div className="p-1.5 opacity-20 cursor-not-allowed" title="Legacy signature format">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                                </div>
                                            )}
                                            <a
                                                href={`${engineUrl}/api/transactions/${tx.id}/tds-cert?wallet=${wallet?.address}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                title="Download TDS Certificate"
                                                className="p-1.5 rounded-lg text-text-muted hover:text-[#8B5CF6] hover:bg-[#8B5CF6]/10 hover:shadow-[0_0_15px_rgba(139,92,246,0.1)] transition-all active:scale-90"
                                                onClick={e => e.stopPropagation()}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="12" y2="18"></line><line x1="15" y1="15" x2="12" y2="18"></line></svg>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </GlassCard>
    );
}
