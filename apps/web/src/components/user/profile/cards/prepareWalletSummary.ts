import { type WalletOverviewCardProps, nearestExpiry } from './walletExpiry';

export function prepareWalletSummary({
  wallet,
  creditPacks = [],
  onNavigateToHistory,
}: WalletOverviewCardProps) {

  const freeAdsTotal = wallet.monthlyFreeAdsTotal ?? 5;
  const freeAdsUsed = wallet.monthlyFreeAdsUsed ?? 0;
  const freeAdsRemaining = wallet.monthlyFreeAdsRemaining ?? Math.max(0, freeAdsTotal - freeAdsUsed);
  const paidAds = wallet.paidAdCredits ?? 0;

  const freeAlerts = wallet.freeAlertSlotsBase ?? 2;
  const extraAlerts = wallet.paidAlertSlots ?? Math.max(0, (wallet.smartAlertSlots ?? 0) - freeAlerts);

  const adExpiry = paidAds > 0 ? nearestExpiry(creditPacks, 'AD_POSTING') : null;
  const alertExpiry = extraAlerts > 0 ? nearestExpiry(creditPacks, 'SMART_ALERT_SLOT') : null;
  const spotlightExpiry = (wallet.spotlightCredits ?? 0) > 0 ? nearestExpiry(creditPacks, ['SPOTLIGHT_HP', 'SPOTLIGHT_CAT']) : null;
  const topAdExpiry = (wallet.topAdCredits ?? 0) > 0 ? nearestExpiry(creditPacks, 'PUSH_TO_TOP') : null;

  const hasFreeAdsUsage = freeAdsUsed > 0;

    return {
        wallet, onNavigateToHistory, freeAdsTotal, freeAdsUsed, freeAdsRemaining, paidAds, freeAlerts,
        extraAlerts, adExpiry, alertExpiry, spotlightExpiry, topAdExpiry, hasFreeAdsUsage,
    };
}
