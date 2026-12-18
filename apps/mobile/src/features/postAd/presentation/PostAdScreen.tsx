import { View, KeyboardAvoidingView, Platform } from 'react-native';
import { Screen, Container, AppText, AppButton, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { WizardProgress } from './components/WizardProgress';
import { WizardNavBar } from './components/WizardNavBar';
import { navigate } from '../../../navigation/navigationRef';
import { ROUTES } from '../../../navigation/routes';
import { usePostAdSteps } from './usePostAdSteps';

// ---------------------------------------------------------------------------
// PostAdScreen — wizard orchestrator
// ---------------------------------------------------------------------------
export const PostAdScreen = () => {
    const postAdStepsState = usePostAdSteps();
    const {
        authStatus, previousStep, currentStep, isLastStep, isSubmitting, canGoNext, StepComponent,
        nextLabel, handleNext,
    } = postAdStepsState;

  if (authStatus === 'anonymous') {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <Container className="flex-1 justify-center items-center px-6">
          <View className="w-16 h-16 rounded-full bg-muted items-center justify-center mb-4">
            <AppIcon name="PlusCircle" size={32} color={base.brand[500]} />
          </View>
          <AppText variant="h2" className="font-bold text-foreground text-center mb-2">
            Post an Ad on Esparex
          </AppText>
          <AppText variant="body" className="text-foreground-secondary text-center mb-6">
            Sign in to create your listing, upload photos, and connect with verified buyers across India.
          </AppText>
          <AppButton
            label="Sign In / Register"
            onPress={() => navigate(ROUTES.AUTH_STACK)}
            className="w-full"
            accessibilityLabel="Sign in to post an ad"
          />
        </Container>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Progress indicator */}
        <WizardProgress currentStep={currentStep} />

        {/* Active step content */}
        <View className="flex-1">
          <StepComponent />
        </View>

        {/* Navigation controls */}
        <WizardNavBar
          currentStep={currentStep}
          canGoNext={canGoNext}
          isLastStep={isLastStep}
          isLoading={isSubmitting}
          nextLabel={nextLabel}
          onBack={previousStep}
          onNext={handleNext}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
