import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { SmartAlertRecord as SmartAlert, SmartAlertCreatePayload, SmartAlertUpdatePayload } from '@esparex/contracts';
import { services } from '../../../../bootstrap';

type SaveAlert = { id: string; payload: SmartAlertUpdatePayload } | { payload: SmartAlertCreatePayload };

export function useCreateSmartAlert() {
  const queryClient = useQueryClient();

  return useMutation<SmartAlert, Error, SaveAlert>({
    retry: false,
    mutationFn: action => 'id' in action
      ? services.smartAlertService.updateSmartAlert(action.id, action.payload)
      : services.smartAlertService.createSmartAlert(action.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smart-alerts', 'list'] });
    },
  });
}
