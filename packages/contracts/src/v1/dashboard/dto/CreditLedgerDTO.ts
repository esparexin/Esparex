import type { EntitlementType } from '../../entitlement/schema/entitlement.schema';

export const CREDIT_LEDGER_ACTIONS = ['CREDIT', 'DEBIT', 'EXPIRE', 'RESET'] as const;
export const CREDIT_LEDGER_POOLS = ['PROMOTIONAL', 'MONTHLY_FREE', 'PURCHASED', 'SUBSCRIPTION'] as const;

export interface CreditLedgerDTO {
  transactionId: string;
  type: typeof CREDIT_LEDGER_ACTIONS[number];
  creditPool: typeof CREDIT_LEDGER_POOLS[number];
  amount: number;
  entitlementType?: EntitlementType;
  reason: string;
  listingId?: string;
  adTitle?: string;
  adSlug?: string;
  adStatus?: 'active' | 'expired' | 'sold' | string;
  /** ISO date when the listing was originally posted by the user (ad.createdAt) */
  adPostedAt?: string;
  adExpiresAt?: string;
  adRemainingDays?: number;
  validityText?: string;
  spotlightExpiresAt?: string;
  spotlightStatus?: 'ACTIVE' | 'EXPIRED';
  createdAt: string;
}
