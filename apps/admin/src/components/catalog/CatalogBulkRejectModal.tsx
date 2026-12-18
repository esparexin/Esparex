"use client";
import { AlertCircle, Loader2, Button } from "@esparex/ui";
import { CatalogModal } from "./CatalogModal";

interface CatalogBulkRejectModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedCount: number;
    rejectionReason: string;
    onRejectionReasonChange: (val: string) => void;
    onConfirm: () => void;
    isSubmitting: boolean;
}

export function CatalogBulkRejectModal({
    isOpen,
    onClose,
    selectedCount,
    rejectionReason,
    onRejectionReasonChange,
    onConfirm,
    isSubmitting,
}: CatalogBulkRejectModalProps) {
    return (
        <CatalogModal
            isOpen={isOpen}
            onClose={() => !isSubmitting && onClose()}
            title="Bulk Reject Requests"
        >
            <div className="p-6 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/10 p-4">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                    <div>
                        <p className="text-body font-semibold text-warning-dark">Bulk Rejection Action</p>
                        <p className="mt-1 text-body text-warning">
                            You are about to reject <strong>{selectedCount}</strong> selected requests. Please provide a reason to notify the submitters.
                        </p>
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">Rejection Reason</label>
                    <textarea
                        value={rejectionReason}
                        onChange={(e) => onRejectionReasonChange(e.target.value)}
                        placeholder="Explain why these requests are being rejected"
                        className="w-full min-h-[100px] rounded-lg border border-input bg-background p-3 text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-all"
                    />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isSubmitting}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isSubmitting || !rejectionReason.trim()}
                        onClick={onConfirm}
                    >
                        {isSubmitting ? <><Loader2 size={14} className="animate-spin" /> Submitting…</> : "Reject Selected"}
                    </Button>
                </div>
            </div>
        </CatalogModal>
    );
}
