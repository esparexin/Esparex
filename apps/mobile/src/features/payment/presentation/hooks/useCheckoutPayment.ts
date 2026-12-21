import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PAYMENT_STATUS, type Plan } from '@esparex/contracts';
import { services } from '../../../../bootstrap';

export interface CheckoutInput {
  plan?: Plan;
  resume?: boolean;
}

export function useCheckoutPayment(userId?: string) {
  const queryClient = useQueryClient();
  const busy = useRef(false);
  const mutation = useMutation({
    retry: false,
    mutationFn: ({ plan, resume }: CheckoutInput) => {
      if (!userId) throw new Error('Sign in to check your purchase');
      return services.paymentService.processCheckout(userId, plan, resume);
    },
    onSuccess: state => {
      if (state !== PAYMENT_STATUS.SUCCESS) return;
      queryClient.invalidateQueries({ queryKey: ['payment', 'wallet'] });
      queryClient.invalidateQueries({ queryKey: ['payment', 'history'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'profile'] });
    },
    onSettled: () => { busy.current = false; },
  });
  const { mutate, reset } = mutation;
  useEffect(() => {
    reset();
    if (!userId) return;
    const resume = () => {
      if (busy.current) return;
      busy.current = true;
      mutate({ resume: true });
    };
    resume();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') resume();
    });
    return () => subscription.remove();
  }, [userId, mutate, reset]);

  const check = (plan?: Plan) => {
    if (!userId || busy.current) return;
    busy.current = true;
    mutate({ plan });
  };
  const pending = mutation.data === PAYMENT_STATUS.PENDING || mutation.isError;
  return { ...mutation, check, pending, disabled: !userId || mutation.isIdle || mutation.isPending || pending };
}
