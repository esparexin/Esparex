"use client";
import { Badge } from "@esparex/ui";
import { Zap, Sparkles, CheckCircle2 } from "@esparex/ui";
import { formatPrice } from "@/lib/formatters";
import { formatPlanName, type BoostPlan, type PromotionCategory } from "@/hooks/useBoostPlanDialog";

/* -------------------------------------------------------------------------- */
/* Catalog plan selection card                                                 */
/* -------------------------------------------------------------------------- */
export function CatalogPlanCard({
  plan,
  activeCategory,
  isSelected,
  onSelect,
}: {
  plan: BoostPlan;
  activeCategory: PromotionCategory;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const formattedName = formatPlanName(plan.name);
  return (
    <div
      onClick={onSelect}
      className={`relative flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
        isSelected
          ? activeCategory === "SPOTLIGHT"
            ? "border-warning/30 bg-warning/10 ring-2 ring-warning/20 shadow-sm"
            : "border-primary/30 bg-primary/10 ring-2 ring-primary/20 shadow-sm"
          : "border-border bg-muted/50 hover:bg-muted"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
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
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-caption font-bold text-foreground">{formattedName}</h4>
            <Badge
              className={`text-tiny px-1.5 py-0 font-semibold border-0 ${
                activeCategory === "SPOTLIGHT"
                  ? "bg-warning/10 text-warning"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {plan.displayBoost} Visibility
            </Badge>
          </div>
          <p className="text-tiny text-foreground-secondary mt-0.5">
            {activeCategory === "SPOTLIGHT" ? "Featured" : "Top Placement"} for{" "}
            {plan.durationDays} Days
          </p>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-body font-bold text-foreground">
          {plan.price === 0 ? "FREE" : formatPrice(plan.price)}
        </p>
        {isSelected && (
          <CheckCircle2
            className={`h-4 w-4 ml-auto mt-0.5 ${
              activeCategory === "SPOTLIGHT" ? "text-warning" : "text-primary"
            }`}
          />
        )}
      </div>
    </div>
  );
}
