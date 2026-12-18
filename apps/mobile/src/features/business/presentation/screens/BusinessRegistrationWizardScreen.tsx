import { useEffect } from 'react';
import { BackHandler, View, TouchableOpacity, ScrollView } from 'react-native';
import { Screen, AppText } from '@esparex/mobile-ui';
import { BusinessWizardStep } from '../../domain/BusinessWizardStep';
import { StepBusinessInfo } from '../steps/StepBusinessInfo';
import { StepLocationDetails } from '../steps/StepLocationDetails';
import { StepDocumentsUpload } from '../steps/StepDocumentsUpload';
import { StepBusinessReview } from '../steps/StepBusinessReview';
import { type BusinessRegistrationWizardScreenProps, useBusinessRegistration, STEPS_ORDER } from '../hooks/useBusinessRegistration';
import { renderRegistrationSignIn } from '../components/RenderRegistrationSignIn';

export function BusinessRegistrationWizardScreen(props: BusinessRegistrationWizardScreenProps) {
    const businessRegistrationState = useBusinessRegistration(props);
    const {
        currentStep, handleFormChange, handlePrev, handleNext, authStatus, isEditMode, currentStepIndex,
        setCurrentStepIndex, formState, isPending,
    } = businessRegistrationState;

  useEffect(() => {
    if (authStatus === 'anonymous') return;
    const onBackPress = () => {
      if (currentStepIndex > 0) {
        setCurrentStepIndex((prev) => prev - 1);
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [authStatus, currentStepIndex, setCurrentStepIndex]);

  if (authStatus === 'anonymous') {
    return (
      renderRegistrationSignIn(businessRegistrationState)
    );
  }

  const renderStepComponent = () => {
    switch (currentStep) {
      case BusinessWizardStep.INFO:
        return <StepBusinessInfo formState={formState} onChange={handleFormChange} />;
      case BusinessWizardStep.LOCATION:
        return <StepLocationDetails formState={formState} onChange={handleFormChange} />;
      case BusinessWizardStep.DOCUMENTS:
        return <StepDocumentsUpload formState={formState} onChange={handleFormChange} />;
      case BusinessWizardStep.REVIEW:
        return <StepBusinessReview formState={formState} />;
      default:
        return null;
    }
  };

  return (
    <Screen className="flex-1">
      <View className="flex-row items-center justify-between px-4 py-3 bg-card border-b border-border">
        <AppText variant="body-lg" className="font-bold text-foreground">
          {isEditMode ? 'Edit Business Profile' : 'Business Registration'}
        </AppText>
        <AppText variant="caption" className="font-semibold text-foreground-secondary">
          Step {currentStepIndex + 1} of {STEPS_ORDER.length}
        </AppText>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {renderStepComponent()}
      </ScrollView>

      <View className="flex-row items-center justify-between p-4 bg-card border-t border-border">
        <TouchableOpacity className="py-3 px-4" onPress={handlePrev}>
          <AppText variant="body" className="font-semibold text-foreground-secondary">
            {currentStepIndex === 0 ? 'Cancel' : 'Back'}
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          className={`py-3 px-6 rounded-xl ${isPending ? 'bg-muted opacity-60' : 'bg-brand-600 dark:bg-brand-500'}`}
          onPress={handleNext}
          disabled={isPending}
        >
          <AppText variant="body" className="font-bold text-white">
            {isPending
              ? isEditMode
                ? 'Saving...'
                : 'Submitting...'
              : currentStepIndex === STEPS_ORDER.length - 1
              ? isEditMode
                ? 'Save Changes'
                : 'Submit Application'
              : 'Continue'}
          </AppText>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}
