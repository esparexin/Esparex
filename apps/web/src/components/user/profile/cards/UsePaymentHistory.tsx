import { useState, useMemo } from 'react';
import type { PaymentSummaryDTO } from '@esparex/contracts';
import { type RecentPaymentsCardProps } from './paymentLabels';

export function usePaymentHistory({ payments, onBrowsePlans }: RecentPaymentsCardProps) {

  const [selectedInvoice, setSelectedInvoice] = useState<PaymentSummaryDTO | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState<boolean>(false);

  const validPayments = useMemo(() => {
    return (payments || []).filter((pay) => {
      // Invoices & Receipts represent actual financial transactions.
      // Free plan top-ups (₹0) and internal quota adjustments belong in My Usage.
      return pay.amount > 0;
    });
  }, [payments]);

  const handleOpenPreview = (pay: PaymentSummaryDTO) => {
    setSelectedInvoice(pay);
    setIsPreviewOpen(true);
  };

  const renderStatusBadge = (status: string) => {
    const isPaid = status === 'SUCCESS';
    const isFailed = status === 'FAILED';
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-caption font-semibold text-foreground before:size-2 before:rounded-full ${
          isPaid
            ? 'before:bg-success'
            : isFailed
            ? 'before:bg-destructive'
            : 'before:bg-warning'
        }`}
      >
        {isPaid ? 'PAID' : status}
      </span>
    );
  };

    return {
        onBrowsePlans, selectedInvoice, isPreviewOpen, setIsPreviewOpen, validPayments,
        handleOpenPreview, renderStatusBadge,
    };
}
