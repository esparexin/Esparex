export interface WalletSummaryDTO {
  userId: string;
  monthlyFreeAdsTotal: number;
  monthlyFreeAdsUsed: number;
  monthlyFreeAdsRemaining: number;
  paidAdCredits: number;
  spotlightCredits: number;
  topAdCredits: number;
  /** Total alert slots = freeAlertSlotsBase + paidAlertSlots */
  smartAlertSlots: number;
  monthlyFreeAlertsUsed?: number;
  /** Monthly allowance from the active Default Free Plan. */
  freeAlertSlotsBase: number;
  /** Purchased extra alert slots on top of the free base */
  paidAlertSlots: number;
  nextMonthlyResetDate?: string | null;
}
