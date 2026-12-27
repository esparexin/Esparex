"use client";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@esparex/ui";
import { FileText, Download, Printer, Loader2, CheckCircle2 } from "@esparex/ui";
import { formatStableNumber } from "@/lib/formatters";
import { useInvoicePreviewDialogModel } from './useInvoicePreviewDialogModel';

export function InvoicePreviewDialog(...args: Parameters<typeof useInvoicePreviewDialogModel>) {
    const invoicePreviewDialogModelState = useInvoicePreviewDialogModel(...args);
    const {
        open, onOpenChange, orderId, amount, description, html, loading, iframeRef, handlePrint,
        handleDownload,
    } = invoicePreviewDialogModelState;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-4xl w-[94vw] h-[88dvh] max-h-[850px] p-0 flex flex-col rounded-2xl overflow-hidden bg-card border-border shadow-2xl"
                aria-labelledby="invoice-preview-title"
                aria-describedby="invoice-preview-desc"
            >
                {/* Header Bar */}
                <DialogHeader className="px-4 py-3 sm:px-6 sm:py-4 border-b border-border bg-muted/30 flex flex-wrap flex-row items-center gap-2 justify-between shrink-0">
                    <div className="flex min-w-0 items-center gap-3 pr-8">
                        <div className="hidden sm:flex w-9 h-9 rounded-xl bg-success/10 border border-success/30 items-center justify-center text-success-dark dark:text-success">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <DialogTitle id="invoice-preview-title" className="text-body sm:text-body-lg font-bold text-foreground flex flex-wrap items-center gap-2">
                                Invoice #{orderId.slice(-8).toUpperCase()}
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-tiny font-bold bg-success/20 text-foreground border border-success/30">
                                    <CheckCircle2 className="w-3 h-3" /> PAID
                                </span>
                            </DialogTitle>
                            <DialogDescription id="invoice-preview-desc" className="text-caption text-foreground-secondary break-words">
                                {description || "Tax Invoice & Receipt"} {typeof amount === "number" ? `• ₹${formatStableNumber(amount)}` : ""}
                            </DialogDescription>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pr-6">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handlePrint}
                            disabled={loading || !html}
                            className="min-h-11 min-w-11 px-2.5 sm:px-3 text-caption rounded-lg gap-1.5"
                            aria-label="Print Invoice"
                        >
                            <Printer className="size-[theme(spacing[3.5])]" />
                            <span className="hidden sm:inline">Print</span>
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleDownload}
                            className="min-h-11 min-w-11 px-3 sm:px-4 text-caption rounded-lg gap-1.5 font-semibold"
                            aria-label="Download invoice file"
                        >
                            <Download className="size-[theme(spacing[3.5])]" />
                            <span>Download</span>
                        </Button>
                    </div>
                </DialogHeader>

                {/* Content Frame */}
                <div className="flex-1 bg-muted/20 relative overflow-hidden flex items-center justify-center">
                    {loading && (
                        <div className="flex flex-col items-center gap-3 text-foreground-subtle">
                            <Loader2 className="w-8 h-8 animate-spin text-success-dark dark:text-success" />
                            <p className="text-caption font-medium">Generating Invoice Preview...</p>
                        </div>
                    )}

                    {!loading && html && (
                        <iframe
                            ref={iframeRef}
                            srcDoc={html}
                            title={`Tax Invoice - ${orderId}`}
                            className="w-full h-full border-none bg-white"
                            sandbox="allow-same-origin allow-scripts allow-popups allow-modals"
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
