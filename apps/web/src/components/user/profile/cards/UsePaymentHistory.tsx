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
        className={`inline-flex items-center px-2 py-0.5 rounded text-tiny font-bold ${
          isPaid
            ? 'bg-success/10 text-success-dark'
            : isFailed
            ? 'bg-destructive/10 text-destructive'
            : 'bg-warning/10 text-warning'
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
