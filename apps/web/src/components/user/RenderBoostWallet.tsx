"use client";
import { WalletCreditCard, CatalogPlanCard, PromotionValidityPreview } from "./boost/BoostPlanCards";
import { useBoostDialogView } from './useBoostDialogView';

export function renderBoostWallet(boostDialogViewState: NonNullable<ReturnType<typeof useBoostDialogView>>) {
    const {
        activeCategory, boostPlans, selectedPlanId, setSelectedPlanId, selectedPlan, setSelectedPlan,
        isWalletCreditSelected, availableCredits, isAdExpired, adRemainingDays, effectiveDurationDays,
        effectiveExpiresAt,
    } = boostDialogViewState;
    return (
        <div className="space-y-3.5 my-2">
          {availableCredits > 0 && (
            <WalletCreditCard
              activeCategory={activeCategory}
              availableCredits={availableCredits}
              selectedPlan={selectedPlan}
              boostPlans={boostPlans}
              isSelected={isWalletCreditSelected}
              durationDays={effectiveDurationDays}
              onSelect={() => {
                setSelectedPlanId("WALLET_CREDIT");
                setSelectedPlan(null);
              }}
            />
          )}

          {availableCredits > 0 && boostPlans.length > 0 && (
            <div className="relative flex items-center justify-center py-1">
              <div className="w-full border-t border-border" />
              <span className="absolute bg-card px-2 text-tiny uppercase font-bold text-foreground-subtle tracking-wider">
                or Purchase Additional Packs
              </span>
            </div>
          )}

          {boostPlans.length > 0 && (
            <div className="grid gap-2.5">
              {boostPlans.map((plan) => (
                <CatalogPlanCard
                  key={plan.id}
                  plan={plan}
                  activeCategory={activeCategory}
                  isSelected={selectedPlanId === plan.id}
                  onSelect={() => {
                    setSelectedPlanId(plan.id);
                    setSelectedPlan(plan);
                  }}
                />
              ))}
            </div>
          )}

          {/* Pre-Confirmation Validity Disclosure */}
          <PromotionValidityPreview
            adRemainingDays={adRemainingDays}
            effectiveDurationDays={effectiveDurationDays}
            effectiveExpiresAt={effectiveExpiresAt}
            isSpotlight={activeCategory === "SPOTLIGHT"}
            isAdExpired={isAdExpired}
          />
        </div>
    );
}
