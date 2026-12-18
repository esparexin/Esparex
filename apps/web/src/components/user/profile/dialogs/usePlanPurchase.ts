"use client";
import { useState } from "react";
import { notify } from "@/lib/feedback";
import logger from "@/lib/logger";
import { usePlanCheckout } from "@/hooks/usePlanCheckout";
import { computeInvoiceTax, GSTIN_REGEX } from "@esparex/contracts";
import { type PlanPurchaseDialogProps, planTypeToWalletField } from './planPurchaseDialogSupport';

export function usePlanPurchase({
    open,
    onOpenChange,
    selectedPlan,
    plans,
    formatCurrency,
    onConfirm,
}: PlanPurchaseDialogProps) {

    const { isProcessing, startPlanCheckout } = usePlanCheckout();
    const [wantsGst, setWantsGst] = useState(false);
    const [gstin, setGstin] = useState("");
    const [sendEmailReceipt, setSendEmailReceipt] = useState(true);

    if (!selectedPlan) return null;
    const plan = plans.find((p) => p.id === selectedPlan);
    if (!plan) return null;

    const isGstValid = GSTIN_REGEX.test(gstin.trim());
    const taxResult = computeInvoiceTax(plan.price, wantsGst && isGstValid ? gstin.trim() : undefined);

    const handleConfirm = async () => {
        try {
            // Dismiss dialog first to release Radix body scroll locks before Razorpay launches
            onOpenChange(false);
            await startPlanCheckout({
                planId: plan.id,
                amount: plan.price,
                description: plan.name,
                waitForCredit: {
                    field: planTypeToWalletField(plan.type),
                    minimumDelta: 1,
                },
                onCreditPending: () => {
                    notify.info("Payment received. Credits will appear after verification shortly.");
                    onConfirm?.();
                },
                onPaymentVerified: async () => {
                    notify.success("Plan purchased successfully!");
                    onConfirm?.();
                    if (typeof window !== "undefined") {
                        window.location.href = "/account/wallet";
                    }
                },
                onPaymentFailed: (reason: string) => {
                    notify.error(reason);
                },
                onDismiss: () => {
                    notify.info("Payment process was closed.");
                },
            });
        } catch (error) {
            logger.error("Plan purchase failed", error);
        }
    };

    return {
        open, onOpenChange, formatCurrency, isProcessing, wantsGst, setWantsGst, gstin, setGstin,
        sendEmailReceipt, setSendEmailReceipt, plan, isGstValid, taxResult, handleConfirm,
    };
}
