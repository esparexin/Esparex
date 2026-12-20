"use client";
import { RadioGroupItem, Zap, Sparkles } from "@esparex/ui";
import { type BoostPlan, type PromotionCategory } from "@/hooks/useBoostPlanDialog";

/* -------------------------------------------------------------------------- */
/* Wallet credit selection card                                                */
/* -------------------------------------------------------------------------- */
export function WalletCreditCard({
  activeCategory,
  availableCredits,
  selectedPlan,
  boostPlans,
  isSelected,
  durationDays,
  value,
}: {
  activeCategory: PromotionCategory;
  availableCredits: number;
  selectedPlan: BoostPlan | null;
  boostPlans: BoostPlan[];
  isSelected: boolean;
  durationDays?: number;
  value: string;
}) {
  const isSpotlight = activeCategory === "SPOTLIGHT";
  const creditType = isSpotlight ? "Spotlight" : "Top Ad";
  const duration = durationDays || selectedPlan?.durationDays || boostPlans[0]?.durationDays || 1;

  return (
    <label
      className={`relative flex items-center justify-between focus-within:ring-2 focus-within:ring-ring p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
        isSelected
          ? isSpotlight
            ? "border-warning/30 bg-warning/10 ring-2 ring-warning/20 shadow-sm"
            : "border-primary/30 bg-primary/10 ring-2 ring-primary/20 shadow-sm"
          : isSpotlight
          ? "border-warning/20 bg-warning/5 hover:bg-warning/10"
          : "border-primary/20 bg-primary/5 hover:bg-primary/10"
      }`}
    >
      <RadioGroupItem value={value} className="shrink-0" />
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
            isSelected
              ? isSpotlight
                ? "bg-warning text-warning-foreground"
                : "bg-primary text-primary-foreground"
              : isSpotlight
              ? "bg-warning/10 text-foreground"
              : "bg-primary/10 text-link-dark"
          }`}
        >
          {isSpotlight ? (
            <Sparkles className="h-[18px] w-[18px]" />
          ) : (
            <Zap className="h-[18px] w-[18px]" />
          )}
        </span>
        <span>
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-body font-bold text-foreground">
              Use {creditType} Credit
            </span>
            <span
              className={`text-tiny font-bold px-2 py-0.5 rounded-full border ${
                isSpotlight
                  ? "bg-warning/10 text-foreground border-warning/20"
                  : "bg-primary/10 text-link-dark border-primary/20"
              }`}
            >
              {availableCredits} available in wallet
            </span>
          </span>
          <span className="block text-tiny text-foreground-secondary mt-0.5 font-medium">
            Deducts 1 credit to promote this listing for {duration} day{duration > 1 ? "s" : ""}
          </span>
        </span>
      </span>
      <span className="text-right shrink-0 pl-3">
        <span
          className={`text-caption font-bold ${
            isSpotlight ? "text-warning-dark" : "text-link-dark"
          }`}
        >
          1 Credit
        </span>
        <span className="block text-tiny text-foreground-subtle font-medium">₹0 to pay</span>
      </span>
    </label>
  );
}
