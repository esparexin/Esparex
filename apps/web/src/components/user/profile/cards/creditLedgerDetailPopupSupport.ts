'use client';
import type { CreditLedgerDTO } from '@esparex/contracts';

export interface CreditLedgerDetailPopupProps {
  tx: CreditLedgerDTO | null;
  open: boolean;
  onClose: () => void;
}

export const DAY_IN_MS = 24 * 60 * 60 * 1000;

export const AD_LIFECYCLE_DAYS = 30;
