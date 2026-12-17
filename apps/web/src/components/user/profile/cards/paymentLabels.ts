import type { PaymentSummaryDTO } from '@esparex/contracts';
import { formatStableDate } from '@/lib/formatters';

export interface RecentPaymentsCardProps {
  payments: PaymentSummaryDTO[];
  onBrowsePlans?: () => void;
}

export const formatOrderDescription = (desc?: string): string => {
  if (!desc) return 'Plan & Credit Purchase';
  // Strip internal pipe metadata like "| Credit: smartAlertSlots=+1" or "| Debit: smartAlertSlots=-1"
  const cleaned = (desc.split('|')[0] ?? '').trim();

  if (!cleaned) return 'Plan & Credit Purchase';
  if (cleaned.includes('New_user_Plan_10')) return 'Smart Alert 5-Pack';
  if (cleaned.includes('New_user_Plan')) return 'Plan & Credit Top-up';

  return cleaned.replace(/_/g, ' ');
};

export const formatInvoiceDate = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    return formatStableDate(dateStr);
  } catch {
    return String(dateStr);
  }
};
