"use client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@esparex/ui";
import { ShieldAlert, X } from "@esparex/ui";
import { formatAppDateTime } from "@esparex/shared";
import { type ViewAdModalProps, prepareModerationDetail } from './prepareModerationDetail';
import { renderAdMedia } from './RenderAdMedia';
import { renderAdFacts } from './RenderAdFacts';
import { renderAdSeller } from './RenderAdSeller';
import { renderAdCommands } from './RenderAdCommands';

export function ViewAdModal(props: ViewAdModalProps) {
    const prepareModerationDetailState = prepareModerationDetail(props);
    const { open, ad, loading, error, onClose, reportContext, presentation } = prepareModerationDetailState;

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
            <DialogContent
                className="max-w-4xl w-full flex max-h-[92dvh] flex-col bg-white overflow-hidden rounded-2xl border-none p-0"
                hideClose
            >
                <div className="flex items-center justify-between shrink-0 border-b border-border px-6 py-4">
                    <div>
                        <p className="text-tiny font-semibold uppercase tracking-widest text-foreground-subtle">Moderation</p>
                        <DialogTitle className="text-h4 font-bold text-foreground mt-0.5">{presentation.modalTitle}</DialogTitle>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 w-9 flex items-center justify-center rounded-xl text-foreground-subtle hover:bg-muted hover:text-foreground-secondary transition-colors shrink-0"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                    <DialogDescription className="sr-only">{presentation.modalDescription}</DialogDescription>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 relative min-h-0">
                    {loading && !ad && (
                        <div className="flex flex-col items-center justify-center py-12 text-foreground-subtle">
                            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
                            <p className="text-body">Fetching listing details...</p>
                        </div>
                    )}
                    {error && <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-body text-destructive mb-4">{error}</div>}

                    {reportContext && (
                        <div className="rounded-xl border border-warning/20 bg-warning/10 p-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
                            <div className="flex items-start gap-3">
                                <div className="rounded-lg bg-warning/10 p-2 text-warning shrink-0 mt-0.5">
                                    <ShieldAlert size={20} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-semibold text-warning text-body">Report Abuse Signal</span>
                                        <span className="rounded-full bg-warning/20 px-2 py-0.5 text-tiny font-bold uppercase tracking-wider text-warning">
                                            {reportContext.status}
                                        </span>
                                        {reportContext.isAutoHidden && (
                                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-tiny font-semibold text-destructive">
                                                Auto-hidden
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-caption text-warning mt-1">
                                        Reason: <span className="font-semibold">{reportContext.reason}</span> • {reportContext.reportCount} report{reportContext.reportCount === 1 ? "" : "s"}
                                        {reportContext.reportedAt ? ` • Reported ${formatAppDateTime(reportContext.reportedAt)}` : ""}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {!loading && ad && (
                        <div className="space-y-6">
                            {renderAdMedia(prepareModerationDetailState)}

                            {renderAdFacts(prepareModerationDetailState)}

                            {!reportContext && (
                                renderAdSeller(prepareModerationDetailState)
                            )}
                        </div>
                    )}

                    {!ad && !loading && reportContext && (
                        <div className="py-8 text-center space-y-2">
                            <p className="text-body font-medium text-foreground-secondary">
                                Full listing details are unavailable (listing may have been removed or archived).
                            </p>
                            <p className="text-caption text-foreground-subtle">
                                You can validate and resolve or dismiss the report using the actions below.
                            </p>
                        </div>
                    )}

                    {reportContext && (
                        renderAdCommands(prepareModerationDetailState)
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
