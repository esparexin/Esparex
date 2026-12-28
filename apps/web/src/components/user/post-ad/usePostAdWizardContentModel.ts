import { useCallback } from "react";
import { usePostAdFlow, usePostAdImages, usePostAdAction } from "./context";
import { usePostingEntitlement } from "@/hooks/usePostingEntitlement";
import type { PostAdWizardProps } from "./types";

export function usePostAdWizardContentModel({ navigateTo }: { navigateTo: PostAdWizardProps["navigateTo"] }) {

  const { currentStep, isEditMode, isSubmitting, submittedAd, formError } = usePostAdFlow();
  const { isUploadingImages } = usePostAdImages();
  const { prevStep, nextStep, submitAd } = usePostAdAction();
  const { entitlement, isAllowed, isLoading: isLoadingEntitlement, refetch } = usePostingEntitlement("ads", !isEditMode);

  const handleGoHome = useCallback(() => navigateTo("home"), [navigateTo]);
  const handleGoMyAds = useCallback(() => navigateTo("my-ads"), [navigateTo]);
  const handleGoPlans = useCallback(() => {
    navigateTo("plans-payments");
  }, [navigateTo]);

  const handleClose = useCallback(() => {
    handleGoHome();
  }, [handleGoHome]);

  const isButtonDisabled = isSubmitting || isUploadingImages;

    return {
        currentStep, isEditMode, isSubmitting, submittedAd, formError, prevStep, nextStep, submitAd,
        entitlement, isAllowed, isLoadingEntitlement, refetch, handleGoHome, handleGoMyAds, handleGoPlans,
        handleClose, isButtonDisabled,
    };
}
