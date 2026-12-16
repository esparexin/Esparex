import { useState } from 'react';
import { useAuth } from '../../../../providers/AuthProvider';
import { usePaymentPlans } from './usePaymentPlans';
import { useWalletSummary } from './useWalletSummary';
import { useCheckoutPayment } from './useCheckoutPayment';

export interface PlanSelectionScreenProps {
  onSuccess?: () => void;
  onBack?: () => void;
}

export function usePlanSelection({ onSuccess, onBack }: PlanSelectionScreenProps) {

  const { status: authStatus } = useAuth();
  const { data: plans, isLoading: loadingPlans } = usePaymentPlans();
  const { data: wallet } = useWalletSummary();
  const checkoutMutation = useCheckoutPayment();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

    return {
        onSuccess, onBack, authStatus, plans, loadingPlans, wallet, checkoutMutation, selectedPlanId,
        setSelectedPlanId,
    };
}
