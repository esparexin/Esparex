import React from 'react';
import { Card, CardContent, ArrowRight, Grid } from '@esparex/ui';
import { type WalletOverviewCardProps } from './walletExpiry';
import { prepareWalletSummary } from './prepareWalletSummary';
import { StatTile } from './StatTile';

export { type WalletOverviewCardProps } from './walletExpiry';
export const WalletOverviewCard: React.FC<WalletOverviewCardProps> = (...args: Parameters<typeof prepareWalletSummary>) => {
    const prepareWalletSummaryState = prepareWalletSummary(...args);
    const {
        wallet, onNavigateToHistory, freeAdsTotal, freeAdsUsed, freeAdsRemaining, paidAds, freeAlerts,
        extraAlerts, adExpiry, alertExpiry, spotlightExpiry, topAdExpiry, hasFreeAdsUsage,
    } = prepareWalletSummaryState;

  return (
    <Card className="border-0 sm:border border-border bg-transparent sm:bg-card shadow-none sm:shadow-sm rounded-none sm:rounded-2xl">
      <CardContent className="p-0 sm:p-5 space-y-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-body-lg sm:text-h4 font-semibold text-foreground">Available Credits</h3>
          </div>
          {onNavigateToHistory && (
            <button
              type="button"
              onClick={() => onNavigateToHistory()}
              className="text-caption font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-2 py-1 min-h-11"
            >
              View My Usage <ArrowRight className="size-[theme(spacing[3.5])]" />
            </button>
          )}
        </div>

        {/* Section 1: Free Plans */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-caption font-semibold text-muted-foreground uppercase tracking-wider">
              Free Plans
            </h4>
          </div>
          <Grid cols={2} gap="sm">
            <StatTile
              label="Free Ads"
              value={freeAdsRemaining}
              unit="Available"
              subtext={`${freeAdsUsed} Used • ${freeAdsTotal} Total / mo`}
              ariaLabel={`Free Ads: ${freeAdsRemaining} Available, ${freeAdsUsed} Used of ${freeAdsTotal} Monthly Quota`}
              onClick={hasFreeAdsUsage ? () => onNavigateToHistory?.('MORE_ADS') : undefined}
            />
            <StatTile
              label="Smart Alerts"
              value={freeAlerts}
              unit="Monthly"
              subtext={wallet.monthlyFreeAlertsUsed === undefined ? "Base allowance" : `${wallet.monthlyFreeAlertsUsed} Used`}
              ariaLabel={`Free Smart Alerts: ${freeAlerts} monthly${wallet.monthlyFreeAlertsUsed === undefined ? "" : `, ${wallet.monthlyFreeAlertsUsed} used`}`}
              onClick={undefined}
            />
          </Grid>
        </div>

        {/* Section 2: Purchased Credits */}
        <div className="space-y-2 pt-2 border-t border-border/40">
          <div className="flex items-center justify-between">
            <h4 className="text-caption font-semibold text-muted-foreground uppercase tracking-wider">
              Purchased Credits
            </h4>
          </div>
          <Grid cols={4} gap="sm">
            <StatTile
              label="Spotlight"
              value={wallet.spotlightCredits ?? 0}
              unit="Credits"
              expiry={spotlightExpiry}
              ariaLabel={`Spotlight: ${wallet.spotlightCredits ?? 0} Credits`}
              onClick={(wallet.spotlightCredits ?? 0) > 0 ? () => onNavigateToHistory?.('SPOTLIGHT') : undefined}
            />
            <StatTile
              label="Top Ad"
              value={wallet.topAdCredits ?? 0}
              unit="Credits"
              expiry={topAdExpiry}
              ariaLabel={`Top Ad: ${wallet.topAdCredits ?? 0} Credits`}
              onClick={(wallet.topAdCredits ?? 0) > 0 ? () => onNavigateToHistory?.('TOP_AD') : undefined}
            />
            <StatTile
              label="More Ads"
              value={paidAds}
              unit="Credits"
              expiry={adExpiry}
              ariaLabel={`More Ads: ${paidAds} Credits`}
              onClick={paidAds > 0 ? () => onNavigateToHistory?.('MORE_ADS') : undefined}
            />
            <StatTile
              label="Smart Alerts"
              value={extraAlerts}
              unit="Active"
              expiry={alertExpiry}
              ariaLabel={`Purchased Smart Alerts: ${extraAlerts} Active`}
              onClick={extraAlerts > 0 ? () => onNavigateToHistory?.('SMART_ALERTS') : undefined}
            />
          </Grid>
        </div>
      </CardContent>
    </Card>
  );
}
