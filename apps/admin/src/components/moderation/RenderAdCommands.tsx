"use client";
import { AlertCircle, CheckCircle2, ShieldAlert } from "@esparex/ui";
import { REPORT_STATUS } from "@esparex/contracts";
import { prepareModerationDetail } from './prepareModerationDetail';

export function renderAdCommands(prepareModerationDetailState: NonNullable<ReturnType<typeof prepareModerationDetail>>) {
    const { ad, onBlockSeller, reportContext } = prepareModerationDetailState;
    if (!reportContext) return null;
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 mt-6">
            <div className="text-caption text-foreground-subtle max-w-sm">
                Validate reported listing: confirm violation to take down ad, or dismiss if listing complies with policy.
            </div>
            <div className="flex flex-wrap items-center gap-2">
                {reportContext.onReview && reportContext.status !== REPORT_STATUS.REVIEWED && (
                    <button
                        type="button"
                        onClick={() => void reportContext.onReview?.()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 text-caption font-semibold text-warning hover:bg-warning/20 transition-colors"
                    >
                        <AlertCircle size={14} /> Mark Under Review
                    </button>
                )}
                {reportContext.onDismiss && reportContext.status !== REPORT_STATUS.DISMISSED && (
                    <button
                        type="button"
                        onClick={() => void reportContext.onDismiss?.()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-white px-3.5 text-caption font-semibold text-foreground hover:bg-muted transition-colors"
                    >
                        <CheckCircle2 size={14} /> Dismiss Report (Keep Live)
                    </button>
                )}
                {reportContext.onTakeDown && (
                    <button
                        type="button"
                        onClick={() => void reportContext.onTakeDown?.()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-destructive px-4 text-caption font-semibold text-white hover:bg-destructive transition-colors shadow-sm"
                    >
                        <ShieldAlert size={14} /> Take Down Ad & Resolve Report
                    </button>
                )}
                {ad?.sellerId && onBlockSeller && (
                    <button
                        type="button"
                        onClick={() => void onBlockSeller(ad.sellerId!)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 text-caption font-semibold text-destructive hover:bg-destructive/10 transition-colors"
                    >
                        Block Seller
                    </button>
                )}
            </div>
        </div>
    );
}
