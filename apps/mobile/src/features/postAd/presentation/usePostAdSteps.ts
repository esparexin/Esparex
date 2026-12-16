import React, { useCallback, useEffect } from 'react';
import { Alert, BackHandler } from 'react-native';
import { useAuth } from '../../../providers/AuthProvider';
import { usePostAdDraft } from '../usePostAdDraft';
import { PostAdValidator } from '../application/PostAdValidator';
import { WizardStep } from '../domain/WizardStep';
import { StepCategory } from './steps/StepCategory';
import { StepDetails } from './steps/StepDetails';
import { StepImages } from './steps/StepImages';
import { useSubmitAd } from './hooks/useSubmitAd';
import { navigationRef } from '../../../navigation/navigationRef';
import { ROUTES } from '../../../navigation/routes';

// ---------------------------------------------------------------------------
// Step router — maps WizardStep enum to the correct step component (3 Steps)
// ---------------------------------------------------------------------------
const STEP_COMPONENTS: Record<WizardStep, React.ComponentType> = {
  [WizardStep.CATEGORY]: StepCategory,
  [WizardStep.DETAILS]: StepDetails,
  [WizardStep.PHOTOS]: StepImages,
};

// ---------------------------------------------------------------------------
// Status-to-label mapping for WizardNavBar
// ---------------------------------------------------------------------------
const SUBMIT_LABELS: Record<string, string> = {
  uploading: 'Uploading photos\u2026',
  creating: 'Publishing listing\u2026',
};

export function usePostAdSteps() {

  const { status: authStatus } = useAuth();
  const { state, nextStep, previousStep } = usePostAdDraft();
  const { currentStep, draft } = state;
  const { submit, status, submitError, resetError } = useSubmitAd();

  const isLastStep = currentStep === WizardStep.PHOTOS;
  const isSubmitting = status === 'uploading' || status === 'creating';
  const canGoNext = PostAdValidator.canAdvanceFrom(currentStep, draft);
  const StepComponent = STEP_COMPONENTS[currentStep];

  // Android hardware back button handling: step backward instead of exiting wizard
  useEffect(() => {
    const onBackPress = () => {
      if (currentStep !== WizardStep.CATEGORY) {
        previousStep();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [currentStep, previousStep]);

  // Derive a status-aware label; undefined falls back to WizardNavBar's default.
  const nextLabel: string | undefined = SUBMIT_LABELS[status];

  // On the last step, onNext triggers submission instead of step advancement.
  // PostAdScreen owns the navigate-on-success decision; useSubmitAd owns the
  // mutation state and returns a typed SubmitResult.
  const handleNext = useCallback(() => {
    if (isLastStep) {
      void submit().then((result) => {
        if (result.success) {
          navigationRef.current?.reset({
            index: 0,
            routes: [
              {
                name: ROUTES.MAIN_STACK,
                state: {
                  routes: [
                    {
                      name: ROUTES.MAIN_TABS,
                      state: { routes: [{ name: ROUTES.HOME_TAB }] },
                    },
                  ],
                },
              },
            ],
          });
        }
        // Failure is surfaced via submitError effect below
      });
    } else {
      nextStep();
    }
  }, [isLastStep, submit, nextStep]);

  // Surface submission errors as a dismissable Alert.
  // The user presses "Try again" → resetError() resets status to idle.
  useEffect(() => {
    if (submitError) {
      Alert.alert(
        'Submission failed',
        submitError.message,
        [{ text: 'Try again', onPress: resetError }],
      );
    }
  }, [submitError, resetError]);

    return {
        authStatus, previousStep, currentStep, isLastStep, isSubmitting, canGoNext, StepComponent,
        nextLabel, handleNext,
    };
}
