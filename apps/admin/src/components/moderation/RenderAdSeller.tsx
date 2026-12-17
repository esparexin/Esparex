"use client";
import { Check, Pause, Play, RefreshCw, X } from "@esparex/ui";
import { LIFECYCLE_STATUS } from "@esparex/contracts";
import { prepareModerationDetail } from './prepareModerationDetail';

export function renderAdSeller(prepareModerationDetailState: NonNullable<ReturnType<typeof prepareModerationDetail>>) {
    const { ad, onApprove, onReject, onDeactivate, onActivate, onBlockSeller, onExtend } = prepareModerationDetailState;
    if (!ad) return null;
    return (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            {ad.status === LIFECYCLE_STATUS.PENDING && onApprove && onReject && (
                <>
                    <button
                        type="button"
                        onClick={() => void onApprove(ad.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-success px-4 text-body font-semibold text-white hover:bg-success-dark transition-colors"
                    >
                        <Check size={15} /> Approve
                    </button>
                    <button
                        type="button"
                        onClick={() => onReject(ad.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-destructive px-4 text-body font-semibold text-destructive-foreground hover:bg-destructive/90 transition-colors"
                    >
                        <X size={15} /> Reject
                    </button>
                </>
            )}
            {ad.status === LIFECYCLE_STATUS.LIVE && (
                <>
                    {onDeactivate && (
                        <button
                            type="button"
                            onClick={() => void onDeactivate(ad.id)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-warning px-4 text-body font-semibold text-white hover:bg-warning-dark transition-colors"
                        >
                            <Pause size={15} /> Deactivate
                        </button>
                    )}
                    {ad.sellerId && onBlockSeller && (
                        <button
                            type="button"
                            onClick={() => void onBlockSeller(ad.sellerId!)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-destructive/20 bg-destructive/10 px-4 text-body font-semibold text-destructive hover:bg-destructive/10 transition-colors"
                        >
                            Block Seller
                        </button>
                    )}
                </>
            )}
            {ad.status === LIFECYCLE_STATUS.DEACTIVATED && onActivate && (
                <button
                    type="button"
                    onClick={() => void onActivate(ad.id)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-success-dark px-4 text-body font-semibold text-white hover:bg-success-dark transition-colors"
                >
                    <Play size={15} /> Activate
                </button>
            )}
            {(ad.status === LIFECYCLE_STATUS.LIVE || ad.status === LIFECYCLE_STATUS.EXPIRED) && onExtend && (
                <button
                    type="button"
                    onClick={() => void onExtend(ad.id)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/20 bg-primary-subtle px-4 text-body font-semibold text-primary hover:bg-primary/10 transition-colors"
                >
                    <RefreshCw size={15} /> {ad.status === LIFECYCLE_STATUS.EXPIRED ? "Restore & Extend" : "Extend Expiry"}
                </button>
            )}
        </div>
    );
}
