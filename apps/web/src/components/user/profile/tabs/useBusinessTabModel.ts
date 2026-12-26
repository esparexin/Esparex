import { notify } from "@/lib/feedback";
import { useState } from "react";
import { type Business } from "@/lib/api/user/businesses";
import { type UserPage } from "@/lib/routeUtils";

interface BusinessTabProps {
    businessData: Business | null;
    businessStats?: { totalServices: number; approvedServices: number; pendingServices: number; views: number };
    isLoading?: boolean;
    isFetched?: boolean;
    navigateTo: (page: UserPage, adId?: string | number, category?: string, sellerIdOrBusinessId?: string) => void;
    onDeactivate?: () => Promise<void>;
    onReactivate?: () => Promise<void>;
    onClose?: () => Promise<void>;
    onRenew?: (id: string) => Promise<unknown>;
}

export function useBusinessTabModel({
    businessData,
    businessStats: _businessStats,
    isLoading,
    isFetched,
    navigateTo,
    onDeactivate,
    onReactivate,
    onClose,
    onRenew,
}: BusinessTabProps) {

    const [showDeactivateDialog, setShowDeactivateDialog] = useState(false);
    const [showCloseDialog, setShowCloseDialog] = useState(false);
    const [pending, setPending] = useState<"deactivate" | "close" | "reactivate" | null>(null);

    const changeStatus = async (
        action: NonNullable<typeof pending>, submit: (() => Promise<void>) | undefined, message: string
    ) => {
        if (!submit || pending) return;
        setPending(action);
        try {
            await submit();
            setShowDeactivateDialog(false);
            setShowCloseDialog(false);
            notify.success(message);
        } catch {
            notify.error(`Couldn’t ${action} your business. Try again.`);
        } finally {
            setPending(null);
        }
    };

    return {
        businessData, isLoading, isFetched, navigateTo, onDeactivate, onClose, onRenew,
        showDeactivateDialog, setShowDeactivateDialog, showCloseDialog, setShowCloseDialog,
        isDeactivating: pending === "deactivate", isClosing: pending === "close",
        handleConfirmDeactivate: () => changeStatus("deactivate", onDeactivate, "Business deactivated"),
        handleConfirmClose: () => changeStatus("close", onClose, "Business closed"),
        onReactivate: onReactivate && (() => changeStatus("reactivate", onReactivate, "Business reactivated")),
    };
}
