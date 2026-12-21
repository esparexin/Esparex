import { useProfile } from '../../../user/presentation/hooks/useProfile';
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
  const profile = useProfile(authStatus === 'authenticated');
  const checkoutMutation = useCheckoutPayment(authStatus === 'authenticated' ? profile.data?.id : undefined);

  return { onSuccess, onBack, authStatus, plans, loadingPlans, wallet, checkoutMutation, profile };
}
