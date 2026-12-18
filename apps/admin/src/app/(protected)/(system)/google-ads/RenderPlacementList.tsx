"use client";
import { ShieldCheck, CheckCircle } from "@esparex/ui";
import { useAdPlacements } from './useAdPlacements';

export function renderPlacementList(adPlacementsState: ReturnType<typeof useAdPlacements>) {
    const { statusFilter, setStatusFilter, searchInput, setSearchInput } = adPlacementsState;
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-border bg-card p-3 shadow-sm gap-3">
            <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success/10 text-success-dark border border-success/20 shrink-0">
                    <ShieldCheck size={18} />
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <h3 className="text-body font-bold text-foreground">Google AdSense Publisher Account</h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-tiny font-bold text-success-dark">
                            <CheckCircle size={10} /> Active
                        </span>
                    </div>
                    <p className="text-caption text-foreground-tertiary font-mono">
                        Publisher ID: <span className="font-semibold text-foreground">{process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-esparex-official-master"}</span>
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
                <input
                    type="text"
                    placeholder="Search placements..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="rounded-xl border border-input bg-background px-3 py-1.5 text-caption text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 w-48"
                />
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-input bg-background px-3 py-1.5 text-caption text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                </select>
            </div>
        </div>
    );
}
