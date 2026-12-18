"use client";

import { CheckCircle2, Sparkles, Zap, Package, BellRing } from "@esparex/ui";
import { formatStableNumber } from "@/lib/formatters";
import type { ProfilePlan } from "../types";

type PlanCardItem = Omit<ProfilePlan, 'type'> & { type: string };

interface DynamicPlanCardProps {
  plan: PlanCardItem;
  isCurrent: boolean;
  onSelect: (plan: PlanCardItem) => void;
}

export function DynamicPlanCard({ plan, isCurrent, onSelect }: DynamicPlanCardProps) {
  const isSpotlight = plan.type === 'Spotlight';
  const isTopAd = plan.type === 'Top Ad';
  const isMoreAds = plan.type === 'More Ads';
  const isAlertSlots = plan.type === 'Alert Slots';

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between relative overflow-hidden bg-card shadow-sm ${
        isCurrent
          ? 'border-primary ring-2 ring-primary/20'
          : isSpotlight
          ? 'border-warning/30 hover:border-warning hover:shadow-md'
          : isTopAd
          ? 'border-primary/20 hover:border-primary/40 hover:shadow-md'
          : 'border-border hover:border-border/80 hover:shadow-md'
      }`}
    >
      {plan.popular && !isCurrent && (
        <div className="absolute top-0 right-0 bg-gradient-to-r from-warning-dark to-destructive-dark text-white font-semibold text-tiny uppercase tracking-wider px-2.5 py-0.5 rounded-bl-xl shadow-sm">
          Popular
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <span
            className={`inline-flex items-center gap-1.5 text-tiny font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
              isSpotlight
                ? 'bg-warning/10 text-warning-dark dark:text-warning border-warning/30'
                : isTopAd
                ? 'bg-primary/10 text-primary border-primary/20'
                : isMoreAds
                ? 'bg-info/10 text-foreground border-info/30'
                : 'bg-success/10 text-success-dark dark:text-success border-success/30'
            }`}
          >
            {isSpotlight && <Sparkles className="h-3 w-3 text-warning-dark dark:text-warning fill-current" />}
            {isTopAd && <Zap className="h-3 w-3 text-primary" />}
            {isMoreAds && <Package className="h-3 w-3 text-info" />}
            {isAlertSlots && <BellRing className="h-3 w-3 text-success-dark dark:text-success" />}
            <span>{plan.type}</span>
          </span>

          {isCurrent && (
            <span className="px-2.5 py-0.5 rounded-full text-tiny font-semibold bg-success/10 text-success-dark dark:text-success border border-success/30">
              Active
            </span>
          )}
        </div>

        <h4 className="text-body-lg font-semibold text-foreground tracking-tight">{plan.name}</h4>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-h2 font-bold text-foreground">₹{formatStableNumber(plan.price)}</span>
          <span className="text-caption font-semibold text-foreground-subtle">/ {plan.duration}</span>
        </div>

        {plan.features && plan.features.length > 0 && (
          <ul className="mt-4 space-y-2 text-caption text-foreground-secondary border-t border-border pt-3">
            {plan.features.map((feat, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="size-[theme(spacing[3.5])] text-success-dark dark:text-success shrink-0 mt-0.5" />
                <span className="leading-snug font-medium">{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        onClick={() => onSelect(plan)}
        className={`w-full h-10 mt-5 rounded-xl text-body font-semibold transition-all cursor-pointer shadow-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isCurrent
            ? 'bg-muted text-foreground-subtle cursor-default border border-border'
            : isSpotlight
            ? 'bg-warning-dark hover:brightness-95 text-white'
            : 'bg-primary hover:bg-primary/90 text-primary-foreground'
        }`}
        disabled={isCurrent}
      >
        {isCurrent ? 'Current Plan' : 'Purchase Package'}
      </button>
    </div>
  );
}
