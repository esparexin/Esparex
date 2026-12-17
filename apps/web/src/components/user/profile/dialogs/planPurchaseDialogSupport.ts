"use client";

type PlanPurchaseItem = {
    id: string;
    name: string;
    type: string;
    features: string[];
    price: number;
};

export interface PlanPurchaseDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedPlan: string | null;
    plans: PlanPurchaseItem[];
    formatCurrency: (amount: number) => string;
    onConfirm?: () => void;
}

export const planTypeToWalletField = (type: string) => {
    const t = (type || "").toUpperCase();
    if (t.includes("SPOTLIGHT")) return "spotlightCredits" as const;
    if (t.includes("ALERT")) return "smartAlertSlots" as const;
    return "adCredits" as const;
};
