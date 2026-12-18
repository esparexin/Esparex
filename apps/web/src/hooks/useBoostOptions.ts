"use client";
import { useState, useEffect } from "react";
import { getPlans } from "@/lib/api/user/plans";
import logger from "@/lib/logger";
import { usePlanCheckout } from "@/hooks/usePlanCheckout";
import { useUserBenefits } from "@/hooks/useUserBenefits";
import { usePlansWalletDashboard } from "@/hooks/usePlansWalletDashboard";
import { useBoostPromotionAction } from "./useBoostPromotionAction";
import { type PromotionCategory, type BoostPlan, getCreditRemaining } from "./useBoostPlanDialog.types";

interface UseBoostPlanDialogOptions {
  open: boolean;
  adId: string | number;
  adTitle: string;
  onOpenChange: (open: boolean) => void;
  onPlanPurchased?: (planType: string, duration: number) => void;
  onListingUnavailable?: () => void;
}

export function useBoostOptions({
  open,
  adId,
  adTitle,
  onOpenChange,
  onPlanPurchased,
  onListingUnavailable,
}: UseBoostPlanDialogOptions) {

  const [activeCategory, setActiveCategory] = useState<PromotionCategory>("SPOTLIGHT");
  const [boostPlans, setBoostPlans] = useState<BoostPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("WALLET_CREDIT");
  const [selectedPlan, setSelectedPlan] = useState<BoostPlan | null>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const { isProcessing, setIsProcessing, startPlanCheckout } = usePlanCheckout();
  const { benefits } = useUserBenefits();
  const { dashboardData } = usePlansWalletDashboard();
  const { applyBoost } = useBoostPromotionAction({ adId, activeCategory, onOpenChange, onListingUnavailable });

  const spotlightCredits = Math.max(getCreditRemaining(benefits?.balances?.spotlightCredits), dashboardData?.wallet?.spotlightCredits ?? 0);
  const topAdCredits = Math.max(getCreditRemaining(benefits?.balances?.topAdCredits), dashboardData?.wallet?.topAdCredits ?? 0);
  const availableCredits = activeCategory === "SPOTLIGHT" ? spotlightCredits : topAdCredits;
  const displayAdTitle = String(adTitle || "").split(" with ")[0]?.trim() || "";

  useEffect(() => {
    const fetchBoostPlans = async () => {
      setIsLoadingPlans(true);
      try {
        const plans = await getPlans({ type: activeCategory, userType: "normal" });
        const normalized: BoostPlan[] = plans
          .filter((plan) => plan.type === activeCategory && !plan.isDefault && plan.price > 0)
          .map((plan) => ({
            ...plan,
            durationDays: plan.durationDays || 7,
            displayBoost: `${plan.features?.priorityWeight || 2}x`,
          }));
        setBoostPlans(normalized);

        if (availableCredits > 0) {
          setSelectedPlanId("WALLET_CREDIT");
          setSelectedPlan(null);
        } else if (normalized.length > 0) {
          setSelectedPlanId(normalized[0]?.id || "");
          setSelectedPlan(normalized[0] ?? null);
        } else {
          setSelectedPlanId("");
          setSelectedPlan(null);
        }
      } catch (error) {
        logger.error(`Failed to fetch ${activeCategory} plans`, error);
        setBoostPlans([]);
        setSelectedPlanId(availableCredits > 0 ? "WALLET_CREDIT" : "");
        setSelectedPlan(null);
      } finally {
        setIsLoadingPlans(false);
      }
    };

    if (open) void fetchBoostPlans();
  }, [open, activeCategory, availableCredits]);

    return {
        onOpenChange, onPlanPurchased, activeCategory, setActiveCategory, boostPlans, selectedPlanId,
        setSelectedPlanId, selectedPlan, setSelectedPlan, isLoadingPlans, isProcessing, setIsProcessing,
        startPlanCheckout, applyBoost, spotlightCredits, topAdCredits, availableCredits, displayAdTitle,
    };
}
