import { useRef, useState } from 'react';
import { ZodError } from 'zod';
import { CreateSmartAlertMapper } from '../../application/mappers/CreateSmartAlertMapper';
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
  const saving = useRef(false);
  const saveMutation = useCreateSmartAlert();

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
    if (saving.current) return;
    if (!formState.name.trim() && !formState.keywords.trim() && !formState.category.trim()) {
      Alert.alert('Validation Error', 'Please specify an alert name, search keyword, or category.');
      return;
    }

    let action;
    try {
      action = initialAlert
        ? { id: initialAlert.id, payload: CreateSmartAlertMapper.toUpdate(formState, initialAlert) }
        : { payload: CreateSmartAlertMapper.toPayload(formState) };
    } catch (err) {
      const reason = err instanceof ZodError ? err.issues[0].message : err instanceof Error ? err.message : 'Check your alert.';
      Alert.alert('Validation Error', reason);
      return;
    }
    saving.current = true;
    saveMutation.mutate(action, {
      onSettled: () => { saving.current = false; },
      onSuccess: () => {
        if (initialAlert) Alert.alert('Smart Alert Updated', 'Your changes have been saved.');
        else Alert.alert('Smart Alert Created', 'You will receive instant push notifications when matching ads are posted.');
        onClose();
      },
      onError: (err: unknown) => {
        const errorObj = err as { response?: { status?: number }; message?: string };
        if (!initialAlert && (errorObj?.response?.status === 403 || errorObj?.message?.includes('SMART_ALERT_LIMIT_EXCEEDED'))) {
          Alert.alert(
            'Alert Limit Reached',
            'You have reached your smart alert quota limit. Upgrade your credit plan to create more alerts.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Upgrade Plan', onPress: () => onQuotaExceeded && onQuotaExceeded() },
            ]
          );
        } else {
          Alert.alert(initialAlert ? 'Update Failed' : 'Creation Failed', errorObj?.message || 'Please try again.');
        }
      },
    });
  };

  const close = () => { if (!saving.current) onClose(); };
  return { visible, onClose: close, initialAlert, formState, setFormState, saveMutation, handleSubmit };
}
