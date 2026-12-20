import { useState } from 'react';
import { Alert } from 'react-native';
import { SmartAlertFormState, INITIAL_SMART_ALERT_FORM_STATE } from '../../domain/SmartAlertFormState';
import { useCreateSmartAlert } from '../hooks/useCreateSmartAlert';
import type { SmartAlertRecord as SmartAlert } from '@esparex/contracts';

interface CreateSmartAlertModalProps {
  visible: boolean;
  onClose: () => void;
  initialAlert?: SmartAlert | null;
  onQuotaExceeded?: () => void;
}

export function useCreateSmartAlertModalModel({
  visible,
  onClose,
  initialAlert,
  onQuotaExceeded,
}: CreateSmartAlertModalProps) {

  const [formState, setFormState] = useState<SmartAlertFormState>(INITIAL_SMART_ALERT_FORM_STATE);
  const createMutation = useCreateSmartAlert();

  const [prevSyncKey, setPrevSyncKey] = useState<string | null>(null);
  const currentSyncKey = visible ? (initialAlert ? initialAlert.id : '__NEW__') : null;
  if (currentSyncKey !== prevSyncKey) {
    setPrevSyncKey(currentSyncKey);
    if (initialAlert) {
      setFormState({
        name: initialAlert.name || '',
        keywords: initialAlert.criteria?.keywords || '',
        category: initialAlert.criteria?.category || '',
        minPrice: String(initialAlert.criteria?.minPrice ?? ''),
        maxPrice: String(initialAlert.criteria?.maxPrice ?? ''),
        location: initialAlert.criteria?.location || '',
        radiusKm: initialAlert.radiusKm ?? INITIAL_SMART_ALERT_FORM_STATE.radiusKm,
        frequency: initialAlert.frequency ?? INITIAL_SMART_ALERT_FORM_STATE.frequency,
      });
    } else {
      setFormState(INITIAL_SMART_ALERT_FORM_STATE);
    }
  }

  const handleSubmit = () => {
    if (!formState.name.trim() && !formState.keywords.trim() && !formState.category.trim()) {
      Alert.alert('Validation Error', 'Please specify an alert name, search keyword, or category.');
      return;
    }

    if (formState.minPrice && formState.maxPrice) {
      const minP = parseFloat(formState.minPrice);
      const maxP = parseFloat(formState.maxPrice);
      if (maxP < minP) {
        Alert.alert('Validation Error', 'Maximum price must be greater than or equal to minimum price.');
        return;
      }
    }

    createMutation.mutate(formState, {
      onSuccess: () => {
        Alert.alert('Smart Alert Created', 'You will receive instant push notifications when matching ads are posted.');
        onClose();
      },
      onError: (err: unknown) => {
        const errorObj = err as { response?: { status?: number }; message?: string };
        if (errorObj?.response?.status === 403 || errorObj?.message?.includes('SMART_ALERT_LIMIT_EXCEEDED')) {
          Alert.alert(
            'Alert Limit Reached',
            'You have reached your smart alert quota limit. Upgrade your credit plan to create more alerts.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Upgrade Plan', onPress: () => onQuotaExceeded && onQuotaExceeded() },
            ]
          );
        } else {
          Alert.alert('Creation Failed', errorObj?.message || 'Unable to create smart alert. Please try again.');
        }
      },
    });
  };

    return { visible, onClose, initialAlert, formState, setFormState, createMutation, handleSubmit };
}
