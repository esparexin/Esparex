"use client";
import { useState } from "react";
import { createPurchaseOrder, verifyPurchaseOrder } from "@/lib/api/user/plans";
import { getWalletSummary } from "@/lib/api/user/users";
import { loadRazorpay, type RazorpayOptions, type RazorpayHandlerResponse } from "@/lib/payments/razorpay";
import { waitForWalletCredit } from "@/lib/payments/waitForWalletCredit";
import logger from "@/lib/logger";
import { mapErrorToMessage } from "@/lib/errorMapper";
import { type WaitForCreditConfig } from './creditPolling';
import { isPaymentFailedResponse, mapRazorpayPaymentFailure } from './paymentFailure';

export { type RazorpayErrorDetail, mapRazorpayPaymentFailure } from './paymentFailure';
type StartPlanCheckoutInput = {
  planId: string;
  amount: number;
  currency?: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  waitForCredit?: WaitForCreditConfig;
  onCreditPending?: () => void;
  onPaymentVerified: () => Promise<void> | void;
  onPaymentFailed?: (reason: string) => void;
  onDismiss?: () => void;
};

export function usePlanCheckout() {
  const [isProcessing, setIsProcessing] = useState(false);

  const startPlanCheckout = async (input: StartPlanCheckoutInput): Promise<void> => {
    const {
      planId,
      amount,
      currency = "INR",
      description,
      prefill,
      waitForCredit,
      onCreditPending,
      onPaymentVerified,
      onPaymentFailed,
      onDismiss,
    } = input;

    setIsProcessing(true);

    try {
      const baselineWallet = waitForCredit ? await getWalletSummary() : null;
      const order = await createPurchaseOrder(planId);

      // P1-F24: zero-cost completes locally (server fulfills inline); mock dev-only (Phase 5 ADR).
      const isMockOrder = typeof order.orderId === "string" && order.orderId.startsWith("order_mock_");

      if (amount === 0 || (isMockOrder && process.env.NEXT_PUBLIC_MOCK_PAYMENTS === "true")) {
        await onPaymentVerified();
        setIsProcessing(false);
        return;
      }

      const loaded = await loadRazorpay();

      if (!loaded || !window.Razorpay) {
        throw new Error("Payment gateway failed to load");
      }

      const options: RazorpayOptions = {
        key: order.keyId,
        amount: Math.round(amount * 100),
        currency: order.currency || currency,
        name: "Esparex",
        description,
        order_id: order.orderId,
        prefill: prefill ?? {
          name: order.userName,
          email: order.userEmail,
          contact: order.userPhone,
        },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            if (response?.razorpay_payment_id && response?.razorpay_order_id && response?.razorpay_signature) {
              await verifyPurchaseOrder({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              });
            } else {
              throw new Error("Incomplete Razorpay response");
            }
          } catch (verifyError) {
            // P1-F24: failed verification must abort, never count as success.
            logger.error("Client signature verification failed", verifyError);
            onPaymentFailed?.(verifyError instanceof Error ? verifyError.message : "Payment verification failed");
            setIsProcessing(false);
            return;
          }

          if (waitForCredit) {
            const baseline = baselineWallet?.[waitForCredit.field] ?? 0;
            const wallet = await waitForWalletCredit(
              waitForCredit.field,
              baseline,
              waitForCredit.minimumDelta ?? 1,
              waitForCredit.timeoutMs ?? 15000,
              waitForCredit.intervalMs ?? 1500
            );
            if (!wallet) {
              onCreditPending?.();
              setIsProcessing(false);
              return;
            }
          }

          await onPaymentVerified();
          setIsProcessing(false);
        },
        modal: {
          ondismiss: () => {
            onDismiss?.();
            setIsProcessing(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on?.("payment.failed", (response: unknown) => {
        const errorDetail = isPaymentFailedResponse(response) ? response.error : undefined;
        logger.error("Payment failed detail", errorDetail);

        const userFriendlyReason = mapRazorpayPaymentFailure(errorDetail);

        onPaymentFailed?.(userFriendlyReason);
        setIsProcessing(false);
      });
      razorpay.open();
    } catch (error) {
      logger.error("Checkout initialization failed detail", error);
      const userMessage = mapErrorToMessage(error, "Payment couldn't be started right now. Please try again in a few moments.");
      onPaymentFailed?.(userMessage);
      setIsProcessing(false);
    }
  };

  return {
    isProcessing,
    setIsProcessing,
    startPlanCheckout,
  };
}
