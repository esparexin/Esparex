"use client";
import { DialogDescription, DialogTitle } from "@esparex/ui";
import { X, Building2, XCircle } from "@esparex/ui";
import { formatAppDate } from "@esparex/shared";
import { prepareBusinessDetails } from './PrepareBusinessDetails';

export function renderBusinessIdentity(prepareBusinessDetailsState: NonNullable<ReturnType<typeof prepareBusinessDetails>>) {
    const { business, onClose, trustScore, scoreColor, scoreBg } = prepareBusinessDetailsState;
    return (
        <div className="flex items-start justify-between gap-4 p-6 border-b border-border bg-muted/20 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building2 size={22} />
                </div>
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <DialogTitle className="text-h3 font-bold text-foreground leading-tight">{business.name}</DialogTitle>
                        {trustScore < 30 && (
                            <span className="px-2 py-0.5 rounded-full bg-destructive/10 text-destructive text-tiny font-bold uppercase border border-destructive/20 shrink-0">Low Trust</span>
                        )}
                        {/* Trust Score inline on mobile */}
                        <span className={`text-caption font-bold px-2 py-0.5 rounded-full ${scoreBg} ${scoreColor} shrink-0`}>
                            Trust: {trustScore}
                        </span>
                    </div>
                    <DialogDescription className="sr-only">Review business profile and verification documents</DialogDescription>
                    <p className="text-foreground-tertiary text-caption mt-0.5">
                        <span className="capitalize font-medium">{business.status === 'live' ? 'Approved' : business.status}</span>
                        {' • '}Submitted {formatAppDate(new Date(business.createdAt))}
                        {business.isDeleted && (
                            <span className="ml-2 inline-flex items-center gap-1 text-destructive font-bold bg-destructive/10 px-1.5 py-0.5 rounded border border-destructive/20 text-tiny">
                                <XCircle size={9} /> DELETED
                            </span>
                        )}
                    </p>
                </div>
            </div>
            {/* X button — clear top-right placement */}
            <button
                onClick={onClose}
                className="h-9 w-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors text-foreground-subtle hover:text-foreground-secondary shrink-0 mt-0.5"
                aria-label="Close"
            >
                <X size={20} />
            </button>
        </div>
    );
}
