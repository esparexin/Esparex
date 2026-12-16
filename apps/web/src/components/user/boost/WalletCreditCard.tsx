"use client";
import { Zap, Sparkles, CheckCircle2 } from "@esparex/ui";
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
  onSelect,
}: {
  activeCategory: PromotionCategory;
  availableCredits: number;
  selectedPlan: BoostPlan | null;
  boostPlans: BoostPlan[];
  isSelected: boolean;
  durationDays?: number;
  onSelect: () => void;
}) {
  const isSpotlight = activeCategory === "SPOTLIGHT";
  const creditType = isSpotlight ? "Spotlight" : "Top Ad";
  const duration = durationDays || selectedPlan?.durationDays || boostPlans[0]?.durationDays || 1;

  return (
    <div
      onClick={onSelect}
      className={`relative flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
        isSelected
          ? isSpotlight
            ? "border-warning/30 bg-warning/10 ring-2 ring-warning/20 shadow-sm"
            : "border-primary/30 bg-primary/10 ring-2 ring-primary/20 shadow-sm"
          : isSpotlight
          ? "border-warning/20 bg-warning/5 hover:bg-warning/10"
          : "border-primary/20 bg-primary/5 hover:bg-primary/10"
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
            isSelected
              ? isSpotlight
                ? "bg-warning text-warning-foreground"
                : "bg-primary text-primary-foreground"
              : isSpotlight
              ? "bg-warning/10 text-warning"
              : "bg-primary/10 text-primary"
          }`}
        >
          {isSpotlight ? (
            <Sparkles className="h-[18px] w-[18px]" />
          ) : (
            <Zap className="h-[18px] w-[18px]" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-body font-bold text-foreground">
              Use {creditType} Credit
            </h4>
            <span
              className={`text-tiny font-bold px-2 py-0.5 rounded-full border ${
                isSpotlight
                  ? "bg-warning/10 text-warning border-warning/20"
                  : "bg-primary/10 text-primary border-primary/20"
              }`}
            >
              {availableCredits} available in wallet
            </span>
          </div>
          <p className="text-tiny text-foreground-secondary mt-0.5 font-medium">
            Deducts 1 credit to promote this listing for {duration} day{duration > 1 ? "s" : ""}
          </p>
        </div>
      </div>
      <div className="text-right shrink-0 pl-3">
        <p
          className={`text-caption font-bold ${
            isSpotlight ? "text-warning" : "text-primary"
          }`}
        >
          1 Credit
        </p>
        <p className="text-tiny text-foreground-subtle font-medium">₹0 to pay</p>
        {isSelected && (
          <CheckCircle2
            className={`h-4 w-4 ml-auto mt-0.5 ${
              isSpotlight ? "text-warning" : "text-primary"
            }`}
          />
        )}
      </div>
    </div>
  );
}
