import { BusinessWizardValidator } from '../../application/BusinessWizardValidator';
import { useState } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../../../../providers/AuthProvider';
import { Business } from '@esparex/contracts';
import { BusinessWizardStep } from '../../domain/BusinessWizardStep';
import { BusinessFormState, INITIAL_BUSINESS_FORM_STATE, businessToFormState } from '../../domain/BusinessFormState';
import { useSubmitBusinessRegistration } from './useSubmitBusinessRegistration';
import { useUpdateBusinessProfile } from './useUpdateBusinessProfile';

export interface BusinessRegistrationWizardScreenProps {
  initialBusiness?: Business | null;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const STEPS_ORDER = [
  BusinessWizardStep.INFO,
  BusinessWizardStep.LOCATION,
  BusinessWizardStep.DOCUMENTS,
  BusinessWizardStep.REVIEW,
];

export function useBusinessRegistration({ initialBusiness, onSuccess, onCancel }: BusinessRegistrationWizardScreenProps) {

  const { status: authStatus } = useAuth();
  const isEditMode = Boolean(initialBusiness?.id);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [formState, setFormState] = useState<BusinessFormState>(() =>
    initialBusiness ? businessToFormState(initialBusiness) : INITIAL_BUSINESS_FORM_STATE
  );

  const submitMutation = useSubmitBusinessRegistration();
  const updateMutation = useUpdateBusinessProfile();
  const isPending = submitMutation.isPending || updateMutation.isPending;

  // Android hardware back button handling: step backward instead of exiting wizard
  const currentStep = STEPS_ORDER[currentStepIndex];

  const handleFormChange = (updates: Partial<BusinessFormState>) => {
    setFormState((prev) => ({ ...prev, ...updates }));
  };

  const validateCurrentStep = (): boolean => {
    const error = BusinessWizardValidator.validate(currentStep, formState, isEditMode);
    if (error) {
      Alert.alert(error.title, error.message);
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;

    if (currentStepIndex < STEPS_ORDER.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    } else if (onCancel) {
      onCancel();
    }
  };

  const handleSubmit = () => {
    if (isEditMode && initialBusiness?.id) {
      updateMutation.mutate(
        { businessId: initialBusiness.id, state: formState },
        {
          onSuccess: () => {
            Alert.alert(
              'Profile Updated',
              'Your business profile has been updated successfully.',
              [{ text: 'OK', onPress: () => onSuccess && onSuccess() }]
            );
          },
          onError: (err: Error) => {
            Alert.alert('Update Error', err?.message || 'Unable to update business profile. Please try again.');
          },
        }
      );
    } else {
      submitMutation.mutate(formState, {
        onSuccess: () => {
          Alert.alert(
            'Application Submitted',
            'Your business application has been submitted successfully for verification.',
            [{ text: 'OK', onPress: () => onSuccess && onSuccess() }]
          );
        },
        onError: (err: Error) => {
          Alert.alert('Submission Error', err?.message || 'Unable to submit business application. Please try again.');
        },
      });
    }
  };

  return {
    currentStep, handleFormChange, handlePrev, handleNext, onCancel, authStatus, isEditMode,
    currentStepIndex, setCurrentStepIndex, formState, isPending,
  };
}
