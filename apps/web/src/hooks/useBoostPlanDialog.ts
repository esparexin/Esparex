"use client";
import { notify } from "@/lib/feedback";
import { mapErrorToMessage } from "@/lib/errorMapper";
import logger from "@/lib/logger";
import { type PromotionCategory, type BoostPlan, formatPlanName } from "./useBoostPlanDialog.types";
import { useBoostOptions } from './useBoostOptions';

export type { PromotionCategory, BoostPlan };

export { formatPlanName };

export interface UseBoostPlanDialogReturn {
  activeCategory: PromotionCategory;
  setActiveCategory: (cat: PromotionCategory) => void;
  boostPlans: BoostPlan[];
  selectedPlanId: string;
  setSelectedPlanId: (id: string) => void;
  selectedPlan: BoostPlan | null;
  setSelectedPlan: (plan: BoostPlan | null) => void;
  isLoadingPlans: boolean;
  isProcessing: boolean;
  isWalletCreditSelected: boolean;
  availableCredits: number;
  spotlightCredits: number;
  topAdCredits: number;
  displayAdTitle: string;
  handleUseCredits: () => Promise<void>;
  handlePurchase: () => Promise<void>;
}

export function useBoostPlanDialog(...args: Parameters<typeof useBoostOptions>): UseBoostPlanDialogReturn {
    const boostOptionsState = useBoostOptions(...args);
    const {
        onOpenChange, onPlanPurchased, activeCategory, setActiveCategory, boostPlans, selectedPlanId,
        setSelectedPlanId, selectedPlan, setSelectedPlan, isLoadingPlans, isProcessing, setIsProcessing,
        startPlanCheckout, applyBoost, spotlightCredits, topAdCredits, availableCredits, displayAdTitle,
    } = boostOptionsState;

  const handleUseCredits = async () => {
    setIsProcessing(true);
    try {
      const duration =
        selectedPlan?.durationDays || boostPlans[0]?.durationDays || 30;
      const boostApplied = await applyBoost(duration);
      if (!boostApplied) return;

      const promoName =
        activeCategory === "SPOTLIGHT" ? "Spotlight Ad" : "Top Ad";
      notify.success(`${promoName} applied successfully using 1 credit! 🚀`);
      onPlanPurchased?.(promoName, duration);
      onOpenChange(false);
    } catch (error: unknown) {
      notify.error(
        mapErrorToMessage(
          error,
          "Failed to apply promotion. Please check your credit balance."
        )
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPlan) return;
    try {
      await startPlanCheckout({
        planId: selectedPlan.id,
        amount: selectedPlan.price,
        description: `${formatPlanName(selectedPlan.name)} (${selectedPlan.durationDays} days)`,
        onCreditPending: () => {
          notify.info("Payment received. Promotion will apply shortly.");
        },
        onPaymentVerified: async () => {
          const boostApplied = await applyBoost(selectedPlan.durationDays);
          if (!boostApplied) return;

          const promoName =
            activeCategory === "SPOTLIGHT" ? "Spotlight Ad" : "Top Ad";
          notify.success(
            `${promoName} purchased and applied successfully! 🚀`
          );
          onPlanPurchased?.(selectedPlan.name, selectedPlan.durationDays);
          onOpenChange(false);
          setSelectedPlan(null);
        },
        onPaymentFailed: (reason: string) => {
          notify.error(reason);
        },
      });
    } catch (error) {
      logger.error("Payment error detail:", error);
      notify.error("Payment couldn't be started right now. Please try again in a few moments.");
    }
  };

  return {
    activeCategory,
    setActiveCategory,
    boostPlans,
    selectedPlanId,
    setSelectedPlanId,
    selectedPlan,
    setSelectedPlan,
    isLoadingPlans,
    isProcessing,
    isWalletCreditSelected: selectedPlanId === "WALLET_CREDIT",
    availableCredits,
    spotlightCredits,
    topAdCredits,
    displayAdTitle,
    handleUseCredits,
    handlePurchase,
  };
}
