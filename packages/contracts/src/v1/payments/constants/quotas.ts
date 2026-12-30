/**
 * Published constants for existing clients and stored wallets.
 * Current free allowances are configured on the active Default Free Plan.
 * Never change the persisted alert offset without a wallet migration.
 */
export const PLATFORM_QUOTAS = {
  FREE_MONTHLY_AD_LIMIT: 5,
  FREE_SMART_ALERT_LIMIT: 2,
} as const;

export type PlatformQuotas = typeof PLATFORM_QUOTAS;
