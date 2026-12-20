"use client";
import { Badge, Button } from "@esparex/ui";
import { Sparkles } from "@esparex/ui";
import { formatStableDate } from "@/lib/formatters";

export { WalletCreditCard } from './WalletCreditCard';
export { CatalogPlanCard } from './CatalogPlanCard';
/* -------------------------------------------------------------------------- */
/* Spotlight active notice                                                    */
/* -------------------------------------------------------------------------- */
export function SpotlightActiveNotice({ onClose }: { onClose: () => void }) {
  return (
    <div className="py-6 px-4 space-y-4 text-center">
      <div className="mx-auto h-16 w-16 rounded-full bg-warning/10 border-4 border-warning/20 flex items-center justify-center">
        <Sparkles className="h-8 w-8 text-warning animate-pulse" />
      </div>
      <div className="space-y-1">
        <Badge className="bg-warning text-primary-foreground font-bold text-caption px-3 py-1 rounded-full uppercase tracking-wide">
          Spotlight Active
        </Badge>
        <h3 className="text-body-lg font-bold text-foreground pt-2">
          This listing is in Spotlight!
        </h3>
        <p className="text-caption text-foreground-subtle leading-relaxed max-w-xs mx-auto">
          Spotlight is the highest promotion tier. Your listing is receiving
          prioritized top-of-search placement and amber badge highlighting
          across category feeds.
        </p>
      </div>
      <div className="pt-2">
        <Button
          type="button"
          onClick={onClose}
          className="w-full h-10 bg-foreground hover:bg-foreground/90 text-background font-semibold text-caption rounded-xl transition-colors cursor-pointer"
        >
          Close Window
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Pre-confirmation promotion validity disclosure                             */
/* -------------------------------------------------------------------------- */
export interface PromotionValidityPreviewProps {
  adRemainingDays: number;
  effectiveDurationDays: number;
  effectiveExpiresAt: Date;
  isSpotlight: boolean;
  isAdExpired: boolean;
}

export function PromotionValidityPreview({
  adRemainingDays,
  effectiveDurationDays,
  effectiveExpiresAt,
  isSpotlight,
  isAdExpired,
}: PromotionValidityPreviewProps) {
  const promoName = isSpotlight ? "Spotlight" : "Top Ad";

  if (isAdExpired) {
    return (
      <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-xl text-tiny text-destructive font-semibold">
        This listing has expired. Please renew the ad before applying {promoName}.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="p-3 bg-muted/60 border border-border/80 rounded-xl space-y-2 text-tiny">
        <div className="flex items-center justify-between">
          <span className="text-foreground-secondary">Ad remaining validity:</span>
          <span className="font-semibold text-foreground">
            {adRemainingDays > 0 ? `${adRemainingDays} day${adRemainingDays > 1 ? "s" : ""}` : "Expired"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-foreground-secondary">{promoName} validity:</span>
          <span className="font-semibold text-foreground">
            {effectiveDurationDays} day{effectiveDurationDays > 1 ? "s" : ""}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-border/40 pt-1.5">
          <span className="text-foreground-secondary">{promoName} expires:</span>
          <span className={`font-bold ${isSpotlight ? "text-warning-dark" : "text-link-dark"}`}>
            {formatStableDate(effectiveExpiresAt)}
          </span>
        </div>
      </div>

      {adRemainingDays <= 1 && (
        <div className="p-2.5 bg-warning/10 border border-warning/20 rounded-xl text-tiny text-warning-dark flex items-start gap-2">
          <span className="shrink-0">⚠️</span>
          <span>
            This listing has only 1 day of validity remaining. {promoName} visibility will expire with the ad.
          </span>
        </div>
      )}
    </div>
  );
}
