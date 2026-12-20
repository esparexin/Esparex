"use client";
import { Button, cn } from "@esparex/ui";
import { formatStableNumber } from "@/lib/formatters";
import type { PlanCard } from "../types";

interface DynamicPlanCardProps {
  plan: PlanCard;
  isCurrent: boolean;
  onSelect: (plan: PlanCard) => void;
}

export function DynamicPlanCard({ plan, isCurrent, onSelect }: DynamicPlanCardProps) {
  return (
    <article className={cn("flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 sm:p-5", isCurrent ? "border-primary ring-2 ring-primary/20" : "border-border")}>
      <div>
        <div className="mb-2 flex items-center justify-between gap-2 text-small text-muted-foreground">
          <span>{plan.type}</span>
          {isCurrent ? <span className="font-medium text-foreground">Current plan</span> : plan.popular && <span>Popular</span>}
        </div>
        <h2 className="text-body-lg font-semibold text-foreground">{plan.name}</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-1.5">
          <span className="text-h2 font-bold text-foreground">₹{formatStableNumber(plan.price)}</span>
          <span className="text-caption text-foreground-secondary">/ {plan.duration}</span>
        </p>
        {plan.features && plan.features.length > 0 && (
          <ul className="mt-4 list-disc space-y-2 border-t border-border pt-3 pl-4 text-small leading-relaxed text-foreground-secondary">
            {plan.features.map((feature, index) => <li key={index}>{feature}</li>)}
          </ul>
        )}
      </div>
      <Button type="button" onClick={() => onSelect(plan)} disabled={isCurrent} className="h-11 w-full text-body">
        {isCurrent ? 'Current Plan' : 'Purchase Package'}
      </Button>
    </article>
  );
}
