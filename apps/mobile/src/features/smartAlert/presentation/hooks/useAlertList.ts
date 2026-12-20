import { useState } from 'react';
import { useAuth } from '../../../../providers/AuthProvider';
import { useSmartAlertsList } from './useSmartAlertsList';
import { useDeleteSmartAlert } from './useDeleteSmartAlert';
import type { SmartAlertRecord as SmartAlert } from '@esparex/contracts';

export interface SmartAlertsScreenProps {
  onUpgradePlan?: () => void;
  onBack?: () => void;
}

export function useAlertList({ onUpgradePlan, onBack }: SmartAlertsScreenProps) {

  const { status: authStatus } = useAuth();
  const { data: alerts, isLoading } = useSmartAlertsList();
  const deleteMutation = useDeleteSmartAlert();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingAlert, setEditingAlert] = useState<SmartAlert | null>(null);

    return {
        onUpgradePlan, onBack, authStatus, alerts, isLoading, deleteMutation, modalVisible,
        setModalVisible, editingAlert, setEditingAlert,
    };
}
