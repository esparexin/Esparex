"use client";
import { useState } from "react";
import { useBoostPlanDialog } from "@/hooks/useBoostPlanDialog";

export interface BoostPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adId: string | number;
  adTitle: string;
  isSpotlight?: boolean;
  isBoosted?: boolean;
  adExpiresAt?: string | Date;
  currentPlan?: string;
  onPlanPurchased?: (planType: string, duration: number) => void;
  onListingUnavailable?: () => void;
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function useBoostDialogView({
  open,
  onOpenChange,
  adId,
  adTitle = "",
  isSpotlight = false,
  isBoosted = false,
  adExpiresAt,
  onPlanPurchased,
  onListingUnavailable,
}: BoostPlanDialogProps) {

  const {
    activeCategory, setActiveCategory, boostPlans,
    selectedPlanId, setSelectedPlanId, selectedPlan, setSelectedPlan,
    isLoadingPlans, isProcessing, isWalletCreditSelected, availableCredits,
    spotlightCredits, topAdCredits, displayAdTitle, handleUseCredits, handlePurchase,
  } = useBoostPlanDialog({
    open, adId, adTitle, onOpenChange, onPlanPurchased, onListingUnavailable,
  });

  const [now] = useState(() => Date.now());
  const adExpMs = adExpiresAt ? new Date(adExpiresAt).getTime() : 0;
  const isAdExpired = adExpMs > 0 && adExpMs <= now;
  const adRemainingDays = adExpMs > 0 ? Math.max(0, Math.ceil((adExpMs - now) / DAY_IN_MS)) : 30;

  const baseDuration = isWalletCreditSelected
    ? 1
    : (selectedPlan?.durationDays || boostPlans[0]?.durationDays || 1);

  const effectiveDurationDays = Math.max(1, Math.min(baseDuration, adRemainingDays));
  const effectiveExpiresAt = new Date(now + effectiveDurationDays * DAY_IN_MS);

  const isPromotionBlocked =
    isSpotlight || (isBoosted && activeCategory === "BOOST_AD");

    return {
        open, onOpenChange, isSpotlight, isBoosted, activeCategory, setActiveCategory, boostPlans,
        selectedPlanId, setSelectedPlanId, selectedPlan, setSelectedPlan, isLoadingPlans, isProcessing,
        isWalletCreditSelected, availableCredits, spotlightCredits, topAdCredits, displayAdTitle,
        handleUseCredits, handlePurchase, isAdExpired, adRemainingDays, effectiveDurationDays,
        effectiveExpiresAt, isPromotionBlocked,
    };
}
