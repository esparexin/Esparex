"use client";

import { AlertCircle, ArrowRight } from "@esparex/ui";
import { Button, Spinner } from "@esparex/ui";
import { formatStableDate } from "@/lib/formatters";
import type { SingleEntitlementState } from "@esparex/contracts";

interface EntitlementExhaustedShellProps {
  loading: boolean;
  onRetry: () => void;
  entitlement: SingleEntitlementState | null;
  onPrimaryAction: () => void;
  onClose: () => void;
}

export function EntitlementExhaustedShell({
  loading, onRetry,
  entitlement,
  onPrimaryAction,
  onClose,
}: EntitlementExhaustedShellProps) {
  if (loading) return <div className="p-6 text-center" role="status"><Spinner /> Checking posting slots…</div>;
  if (!entitlement || entitlement.reason !== "QUOTA_EXHAUSTED" || entitlement.allowed) {
    return (
      <div className="space-y-4 p-6 text-center">
        <p role="alert">Unable to confirm your posting balance.</p>
        <Button type="button" onClick={onRetry}>Try again</Button>
      </div>
    );
  }
  const canBuy = entitlement.action === "BUY_AD_PACK";
  return (
    <div className="p-6 text-center space-y-6 max-w-md mx-auto my-auto">
      <div className="w-16 h-16 rounded-full bg-warning/10 border border-warning/30 flex items-center justify-center mx-auto text-warning-dark dark:text-warning shadow-sm">
        <AlertCircle className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h3 className="text-h3 font-bold text-foreground tracking-tight">
          No Ad Posting Slots Remaining
        </h3>
        <p className="text-body text-foreground-secondary leading-relaxed">
          Your free posting allowance renews monthly.
        </p>
      </div>

      <div className="p-4 bg-muted/40 border border-border rounded-2xl space-y-2.5 text-left text-caption text-foreground-secondary">
        <div className="flex justify-between items-center">
          <span>Monthly Free Slots</span>
          <strong className="font-semibold text-foreground">
            {entitlement.used} / {entitlement.limit} Used
          </strong>
        </div>
        {typeof entitlement.paidCredits === "number" && (
          <div className="flex justify-between items-center pt-1 border-t border-border/60">
            <span>Purchased Credits</span>
            <strong className="font-semibold text-foreground">{entitlement.paidCredits} Credits</strong>
          </div>
        )}
        {entitlement.resetDate && (
          <div className="flex justify-between items-center pt-1 border-t border-border/60 text-foreground-tertiary">
            <span>Monthly Reset Date</span>
            <span>{formatStableDate(entitlement.resetDate, { year: undefined })}</span>
          </div>
        )}
      </div>

      <div className="space-y-3 pt-2">
        {canBuy && <Button
          type="button"
          onClick={onPrimaryAction}
          className="w-full h-12 rounded-xl text-body font-semibold bg-primary hover:bg-primary/90 active:bg-primary/95 text-primary-foreground shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Buy Ad Pack Credits</span>
          <ArrowRight className="w-4 h-4" />
        </Button>}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 text-caption font-semibold text-foreground-tertiary hover:text-foreground transition-colors cursor-pointer"
        >
          Cancel & Close
        </button>
      </div>
    </div>
  );
}
