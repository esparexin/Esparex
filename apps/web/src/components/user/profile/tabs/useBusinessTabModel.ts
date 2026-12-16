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
    const [isDeactivating, setIsDeactivating] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    const handleConfirmDeactivate = async () => {
        if (!onDeactivate) return;
        setIsDeactivating(true);
        try {
            await onDeactivate();
            setShowDeactivateDialog(false);
        } finally {
            setIsDeactivating(false);
        }
    };

    const handleConfirmClose = async () => {
        if (!onClose) return;
        setIsClosing(true);
        try {
            await onClose();
            setShowCloseDialog(false);
        } finally {
            setIsClosing(false);
        }
    };

    return {
        businessData, isLoading, isFetched, navigateTo, onDeactivate, onReactivate, onClose, onRenew,
        showDeactivateDialog, setShowDeactivateDialog, showCloseDialog, setShowCloseDialog,
        isDeactivating, isClosing, handleConfirmDeactivate, handleConfirmClose,
    };
}
