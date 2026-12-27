import React from 'react';
import { downloadInvoiceFile } from '@/lib/api/user/payments';
import { Eye, Download, FileText, Button, Card, EmptyState } from "@esparex/ui";
import { InvoicePreviewDialog } from '../dialogs/InvoicePreviewDialog';
import { formatStableNumber } from '@/lib/formatters';
import { type RecentPaymentsCardProps, formatInvoiceDate, formatOrderDescription } from './paymentLabels';
import { usePaymentHistory } from './UsePaymentHistory';

export const RecentPaymentsCard: React.FC<RecentPaymentsCardProps> = (...args: Parameters<typeof usePaymentHistory>) => {
    const paymentHistoryState = usePaymentHistory(...args);
    const {
        onBrowsePlans, selectedInvoice, isPreviewOpen, setIsPreviewOpen, validPayments,
        handleOpenPreview, renderStatusBadge,
    } = paymentHistoryState;

  if (validPayments.length === 0) {
    return (
      <Card className="rounded-2xl border border-border/80 bg-card shadow-sm">
        <EmptyState
          icon={FileText}
          title="No Payment Receipts Yet"
          description="Receipts for plan purchases and spotlight promotions will appear here."
          action={
            onBrowsePlans ? (
              <Button
                type="button"
                onClick={onBrowsePlans}
                className="min-h-11 rounded-xl px-6 font-semibold text-body shadow-sm cursor-pointer"
              >
                Browse Plans
              </Button>
            ) : undefined
          }
        />
      </Card>
    );
  }

  return (
    <>
      <div className="bg-transparent sm:bg-surface rounded-none sm:rounded-xl p-0 sm:p-4 border-0 sm:border border-border/60 shadow-none sm:shadow-sm space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between pb-1 sm:pb-0">
          <h4 className="text-body-lg font-semibold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            Invoices & Receipts
            <span className="text-tiny px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">
              {validPayments.length}
            </span>
          </h4>
          <span className="text-tiny text-muted-foreground hidden sm:inline">
            Showing last {validPayments.length} {validPayments.length === 1 ? 'order' : 'orders'}
          </span>
        </div>

        {/* Single-Instance Responsive Table */}
        <div className="relative">
          <table className="block w-full text-left text-body xl:table" aria-label="Invoices and receipts">
            <thead className="sr-only xl:not-sr-only">
              <tr className="border-b border-border/40 text-muted-foreground font-semibold text-tiny">
                <th scope="col" className="py-2.5 px-3">Date</th>
                <th scope="col" className="py-2.5 px-3">Order Description</th>
                <th scope="col" className="py-2.5 px-3">Amount</th>
                <th scope="col" className="py-2.5 px-3">Status</th>
                <th scope="col" className="py-2.5 px-3 text-right">Invoice Actions</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-border xl:table-row-group">
              {validPayments.map((pay) => (
                <tr key={pay.orderId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 py-4 xl:table-row">
                  <td className="col-start-1 row-start-2 text-small text-foreground-secondary xl:whitespace-nowrap xl:p-3">
                    {formatInvoiceDate(pay.createdAt)}
                  </td>
                  <td className="col-start-1 row-start-1 min-w-0 break-words font-semibold xl:p-3">
                    {formatOrderDescription(pay.description)}
                    <div className="font-mono text-caption font-normal text-foreground-secondary">
                      #{pay.orderId.slice(-8).toUpperCase()}
                    </div>
                  </td>
                  <td className="col-start-2 row-start-1 text-right text-body-lg font-bold tabular-nums xl:p-3">
                    ₹{formatStableNumber(pay.amount)}
                  </td>
                  <td className="col-start-2 row-start-2 text-right xl:p-3">{renderStatusBadge(pay.status)}</td>
                  <td className="col-span-2 row-start-3 xl:p-3">
                    {pay.status === 'SUCCESS' ? (
                      <div className="grid grid-cols-2 gap-2 xl:flex xl:justify-end">
                        <Button type="button" variant="outline" onClick={() => handleOpenPreview(pay)}
                          className="min-h-11 gap-1.5 px-2 text-small" aria-label={`Preview invoice for order ${pay.orderId}`}>
                          <Eye aria-hidden="true" className="size-4" /> Preview
                        </Button>
                        <Button type="button" variant="outline" onClick={() => void downloadInvoiceFile(pay.orderId)}
                          className="min-h-11 gap-1.5 px-2 text-small" aria-label={`Download invoice file for order ${pay.orderId}`}>
                          <Download aria-hidden="true" className="size-4" /> Download
                        </Button>
                      </div>
                    ) : (
                      <span className="text-small text-foreground-secondary">No Invoice</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedInvoice && (
        <InvoicePreviewDialog
          open={isPreviewOpen}
          onOpenChange={setIsPreviewOpen}
          orderId={selectedInvoice.orderId}
          amount={selectedInvoice.amount}
          description={formatOrderDescription(selectedInvoice.description)}
        />
      )}
    </>
  );
}
