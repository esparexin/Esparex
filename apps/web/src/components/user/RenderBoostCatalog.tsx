"use client";
import { Button, Spinner, Zap } from "@esparex/ui";
import { formatPrice } from "@/lib/formatters";
import { useBoostDialogView } from './useBoostDialogView';

export function renderBoostCatalog(boostDialogViewState: NonNullable<ReturnType<typeof useBoostDialogView>>) {
    const {
        onOpenChange, isSpotlight, isBoosted, activeCategory, selectedPlan, isProcessing,
        isWalletCreditSelected, handleUseCredits, handlePurchase, isAdExpired, isPromotionBlocked,
    } = boostDialogViewState;
    return (
        <div className="flex flex-col gap-2 pt-2">
          <Button
            onClick={isWalletCreditSelected ? handleUseCredits : handlePurchase}
            disabled={
              isProcessing ||
              isPromotionBlocked ||
              isAdExpired ||
              (!isWalletCreditSelected && !selectedPlan)
            }
            className={`w-full min-h-11 text-primary-foreground font-semibold text-caption rounded-xl shadow-sm transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 ${
              isPromotionBlocked || isAdExpired
                ? "bg-muted text-foreground-subtle cursor-not-allowed"
                : activeCategory === "SPOTLIGHT"
                ? "bg-warning-dark hover:bg-warning-dark focus-visible:ring-warning"
                : "bg-link hover:bg-link/90 focus-visible:ring-link"
            }`}
          >
            {isProcessing ? (
              <>
                <Spinner size="sm" />
                <span>Applying Promotion...</span>
              </>
            ) : isSpotlight ? (
              <span>Spotlight Active (Highest Tier)</span>
            ) : isBoosted && activeCategory === "BOOST_AD" ? (
              <span>⚡ Top Ad Active (Upgrade to Spotlight Above)</span>
            ) : (
              <>
                <Zap className="size-[theme(spacing[3.5])] fill-current" />
                <span>
                  {isWalletCreditSelected
                    ? `Apply ${
                        activeCategory === "SPOTLIGHT"
                          ? "Spotlight Ad"
                          : "Top Ad"
                      } (Use 1 Credit)`
                    : `Buy & Apply for ${
                        selectedPlan ? formatPrice(selectedPlan.price) : ""
                      }`}
                </span>
              </>
            )}
          </Button>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-full text-center text-caption font-medium text-foreground-subtle hover:text-foreground transition-colors py-1 cursor-pointer"
          >
            Cancel
          </button>
        </div>
    );
}
