// Boundary (Phase 7): ad posting keeps its 2-step wizard (context/steps/quota)
// while service/spare-part use ListingForm configs. Shared SSOT consumed here:
// ListingModalLayout, ListingSubmissionSuccessModal, EntitlementExhaustedShell.
import { PostAdProvider } from "./context";
import { StepOne } from "./steps/listing-information";
import { StepTwo } from "./steps/listing-details";
import { PostAdShell } from "./PostAdShell";
import { ListingModalLayout, ListingModalBody, ListingModalFooter } from "@/components/user/shared/ListingModalLayout";
import { ListingSubmissionSuccessModal } from "@/components/user/shared/ListingSubmissionSuccessModal";
import { EditAdWrapper } from "./EditAdWrapper";
import { Button, Spinner, FormError } from "@esparex/ui";
import { useAuth } from "@/context/AuthContext";
import { usePostAdForm } from "@/hooks/usePostAdForm";
import { FormProvider } from "react-hook-form";
import { EntitlementExhaustedShell } from "@/components/user/shared/EntitlementExhaustedShell";
import type { PostAdWizardProps } from "./types";
import { usePostAdWizardContentModel } from './usePostAdWizardContentModel';
function PostAdWizardContent({ restored, navigateTo, onDismiss }: Pick<PostAdWizardProps, "navigateTo" | "onDismiss"> & { restored?: boolean }) {
    const postAdWizardContentModelState = usePostAdWizardContentModel({ navigateTo });
    const {
        currentStep, isEditMode, isSubmitting, submittedAd, formError, prevStep, nextStep, submitAd,
        entitlement, isAllowed, isLoadingEntitlement, refetch, handleGoHome, handleGoMyAds, handleGoPlans,
        handleClose: closePage, isButtonDisabled,
    } = postAdWizardContentModelState;
    const handleClose = onDismiss ?? closePage;
  if (!isEditMode && !submittedAd && !isAllowed) {
    return (
      <PostAdShell>
        <ListingModalLayout title="Ad Posting" onClose={handleClose}>
          <EntitlementExhaustedShell
            loading={isLoadingEntitlement}
            onRetry={() => void refetch()}
            entitlement={entitlement}
            onPrimaryAction={handleGoPlans}
            onClose={handleClose}
          />
        </ListingModalLayout>
      </PostAdShell>
    );
  }
  if (submittedAd) {
    return (
      <PostAdShell>
        <ListingSubmissionSuccessModal
          entityLabel="Device"
          isEditMode={isEditMode}
          pendingActionLabel="View Pending Ads"
          onPrimaryAction={handleGoHome}
          onSecondaryAction={handleGoMyAds}
        />
      </PostAdShell>
    );
  }
  return (
    <PostAdShell>
      <a
        href="#post-ad-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-card focus:text-foreground focus:rounded-lg focus:shadow-lg focus:border focus:border-border focus:text-small focus:font-semibold"
      >
        Skip to Post Ad form
      </a>
      <ListingModalLayout
        title={isEditMode ? "Edit Ad" : "Post Ad"}
        onClose={handleClose}
      >
        <ListingModalBody id="post-ad-content" data-post-ad-scroll className="space-y-4">
          <div hidden={currentStep !== 1}>
            <StepOne />
          </div>
          <div hidden={currentStep !== 2}>
            {restored && <p role="status" className="text-body">Draft restored. Please reselect photos before posting.</p>}
            <StepTwo />
          </div>
        </ListingModalBody>
        <ListingModalFooter>
          {formError && (
            <div className="w-full mb-3">
              <FormError message={formError} />
            </div>
          )}
          <div className="flex items-center gap-3 sm:gap-4 w-full">
            {currentStep > 1 && !isEditMode && (
              <Button
                type="button"
                variant="outline"
                onClick={prevStep} disabled={isButtonDisabled}
                className="h-11 px-4 sm:px-5 rounded-xl font-semibold text-body shrink-0"
              >
                ← Back
              </Button>
            )}
            {currentStep === 1 && !isEditMode && (
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                className="h-11 px-4 sm:px-5 rounded-xl font-semibold text-body shrink-0"
              >
                Cancel
              </Button>
            )}
            <div className="flex-1" />
            <Button
              type="button"
              variant="primary"
              onClick={currentStep === 2 ? submitAd : nextStep}
              disabled={isButtonDisabled}
              className="flex-1 sm:flex-none min-w-0 sm:min-w-[180px] rounded-xl font-semibold h-11 text-body shadow-sm active:scale-[0.98]"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Spinner size="sm" />
                  <span>Processing...</span>
                </div>
              ) : (
                currentStep === 2 ? (isEditMode ? "Save Changes" : "Post Ad") : "Continue →"
              )}
            </Button>
          </div>
        </ListingModalFooter>
      </ListingModalLayout>
    </PostAdShell>
  );
}
export function PostAdWizard(props: PostAdWizardProps) {
  const { user } = useAuth();
  return <ListingSession key={JSON.stringify([user?.id, props.editAdId])} {...props} userId={user?.id} />;
}
function ListingSession({ navigateTo, editAdId, onDismiss, userId }: PostAdWizardProps & { userId?: string }) {
  const formHook = usePostAdForm(!!editAdId, userId)
  return (
    <FormProvider {...formHook.form}>
      <PostAdProvider
        formHook={formHook}
        editAdId={editAdId}
      >
        {editAdId ? (
          <EditAdWrapper editId={editAdId}>
            <PostAdWizardContent navigateTo={navigateTo} />
          </EditAdWrapper>
        ) : (
          <PostAdWizardContent navigateTo={navigateTo} restored={formHook.restored && !formHook.watch("images")?.length} onDismiss={onDismiss} />
        )}
      </PostAdProvider>
    </FormProvider>
  )
}
