"use client";
import { BUSINESS_STATUS } from "@esparex/contracts";
import { CheckCircle2, XCircle, Trash2, Ban, RotateCcw, Pencil } from "@esparex/ui";
import { prepareBusinessDetails } from './PrepareBusinessDetails';

export function renderBusinessActions(prepareBusinessDetailsState: NonNullable<ReturnType<typeof prepareBusinessDetails>>) {
    const { business, onClose, onApprove, onReject, onDelete, onModify, onSuspend, onActivate } = prepareBusinessDetailsState;
    return (
        <div className="p-6 border-t border-border bg-muted/20 flex flex-wrap justify-between gap-2">
            <div className="flex items-center gap-2">
                {onModify && (
                    <button
                        onClick={() => onModify(business)}
                        className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-muted text-foreground-secondary font-semibold border border-border hover:bg-muted/80 transition-colors text-body cursor-pointer"
                    >
                        <Pencil size={15} /> Modify
                    </button>
                )}
                {onDelete && (
                    <button
                        onClick={() => onDelete(business.id)}
                        className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-destructive/10 text-destructive font-semibold border border-destructive/20 hover:bg-destructive/20 transition-colors text-body cursor-pointer"
                    >
                        <Trash2 size={15} /> Delete
                    </button>
                )}
            </div>
            <div className="flex gap-2 flex-wrap">
                <button
                    onClick={onClose}
                    className="inline-flex h-10 items-center px-4 rounded-xl border border-border text-foreground-secondary font-semibold hover:bg-card transition-colors text-body cursor-pointer"
                >
                    Close
                </button>
                {business.status === BUSINESS_STATUS.LIVE && onSuspend && (
                    <button
                        onClick={() => onSuspend(business.id)}
                        className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-warning/10 text-warning font-semibold border border-warning/20 hover:bg-warning/20 transition-colors text-body"
                    >
                        <Ban size={15} /> Suspend
                    </button>
                )}
                {business.status === BUSINESS_STATUS.SUSPENDED && onActivate && (
                    <button
                        onClick={() => onActivate(business.id)}
                        className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-success/10 text-success font-semibold border border-success/20 hover:bg-success/20 transition-colors text-body"
                    >
                        <RotateCcw size={15} /> Reactivate
                    </button>
                )}
                {business.status === BUSINESS_STATUS.PENDING && (
                    <>
                        <button
                            onClick={() => onReject(business.id)}
                            className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-destructive/10 text-destructive font-semibold border border-destructive/20 hover:bg-destructive/20 transition-colors text-body"
                        >
                            <XCircle size={16} /> Reject
                        </button>
                        <button
                            onClick={() => onApprove(business.id)}
                            className="inline-flex h-10 items-center gap-2 px-4 rounded-xl bg-success text-white font-semibold hover:bg-success-dark shadow-md shadow-success/20 transition-colors text-body"
                        >
                            <CheckCircle2 size={16} /> Approve
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
