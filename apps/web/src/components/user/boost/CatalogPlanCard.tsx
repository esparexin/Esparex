"use client";
import { Badge } from "@esparex/ui";
import { RadioGroupItem, Zap, Sparkles } from "@esparex/ui";
import { formatPrice } from "@/lib/formatters";
import { formatPlanName, type BoostPlan, type PromotionCategory } from "@/hooks/useBoostPlanDialog";

/* -------------------------------------------------------------------------- */
/* Catalog plan selection card                                                 */
/* -------------------------------------------------------------------------- */
export function CatalogPlanCard({
  plan,
  activeCategory,
  isSelected,
}: {
  plan: BoostPlan;
  activeCategory: PromotionCategory;
  isSelected: boolean;
}) {
  const formattedName = formatPlanName(plan.name);
  return (
    <label
      className={`relative flex items-center justify-between focus-within:ring-2 focus-within:ring-ring p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
        isSelected
          ? activeCategory === "SPOTLIGHT"
            ? "border-warning/30 bg-warning/10 ring-2 ring-warning/20 shadow-sm"
            : "border-primary/30 bg-primary/10 ring-2 ring-primary/20 shadow-sm"
          : "border-border bg-muted/50 hover:bg-muted"
      }`}
    >
      <RadioGroupItem value={plan.id} className="shrink-0" />
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
            isSelected
              ? activeCategory === "SPOTLIGHT"
                ? "bg-warning text-warning-foreground"
                : "bg-primary text-primary-foreground"
              : "bg-muted text-foreground-secondary"
          }`}
        >
          {activeCategory === "SPOTLIGHT" ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
        </span>
        <span>
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-caption font-bold text-foreground">{formattedName}</span>
            <Badge
              className={`text-tiny px-1.5 py-0 font-semibold border-0 ${
                activeCategory === "SPOTLIGHT"
                  ? "bg-warning/10 text-foreground"
                  : "bg-primary/10 text-link-dark"
              }`}
            >
              {plan.displayBoost} Visibility
            </Badge>
          </span>
          <span className="block text-tiny text-foreground-secondary mt-0.5">
            {activeCategory === "SPOTLIGHT" ? "Featured" : "Top Placement"} for{" "}
            {plan.durationDays} Days
          </span>
        </span>
      </span>
      <span className="text-right shrink-0">
        <span className="block text-body font-bold text-foreground">
          {plan.price === 0 ? "FREE" : formatPrice(plan.price)}
        </span>
      </span>
    </label>
  );
}
