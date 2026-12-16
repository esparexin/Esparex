"use client";
import { useState, useCallback, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { deleteListing, markListingAsSold } from "@/lib/api/user/listings";
import { notify } from "@/lib/feedback";
import logger from "@/lib/logger";
import { ROUTES } from "@/lib/routeUtils";
import { buildOwnerMissingListingRoute, DEFAULT_LISTING_UNAVAILABLE_MESSAGE, isListingUnavailableError } from "@/lib/listings/listingUnavailable";
import { useAuthModal } from "@/context/AuthModalContext";
import { type UseListingDetailActionsProps } from './listingDetailOptions';

export function useListingManagementActions({
    ad,
    user,
    isAuthResolved,
    isOwner,
    isFavorited,
    adStatus,
    categoryLabel,
    navigateTo,
    navigateBack,
    refetch,
    setSoldOverride,
    setShowReportDialog,
    setShowBoostDialog,
    setShowSoldDialog,
}: UseListingDetailActionsProps) {

    const queryClient = useQueryClient();
    const router = useRouter();
    const { showLogin } = useAuthModal();

    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [listingUnavailableMessage, setListingUnavailableMessage] = useState<string | null>(null);
    const [isStartingChat, setIsStartingChat] = useState(false);
    const pendingChatIntentRef = useRef(false);

    const handleListingUnavailable = useCallback((message = DEFAULT_LISTING_UNAVAILABLE_MESSAGE) => {
        setShowDeleteDialog(false);
        setShowReportDialog(false);
        setShowBoostDialog(false);
        setShowSoldDialog(false);

        if (ad && isOwner) {
            void router.replace(buildOwnerMissingListingRoute(ad));
            return;
        }

        setListingUnavailableMessage(message);
    }, [ad, isOwner, router, setShowBoostDialog, setShowReportDialog, setShowSoldDialog]);

    const handleEdit = () => {
        if (!ad) return;
        if (adStatus.isSold) {
            notify.error("Cannot edit a sold ad");
            return;
        }
        const editRoute =
            ad.listingType === "service" ? ROUTES.EDIT_SERVICE :
            ad.listingType === "spare_part" ? ROUTES.EDIT_SPARE_PART :
            ROUTES.EDIT_AD;
        navigateTo(editRoute, String(ad.id));
    };

    const handleMarkSoldClick = () => {
        if (!ad) return;
        if (!adStatus.isSold) {
            setShowSoldDialog(true);
        }
    };

    const handleSoldConfirm = async (platform: string): Promise<boolean> => {
        if (!ad) return false;

        try {
            const soldReason = (platform === "on_platform" || platform === "sold_on_platform")
                ? "sold_on_platform"
                : (platform === "outside" || platform === "sold_outside")
                ? "sold_outside"
                : "no_longer_available";
            const result = await markListingAsSold(ad.id, soldReason);
            if (result) {
                setSoldOverride({
                    adId: String(ad.id),
                    isSold: true,
                    soldPlatform: platform,
                    soldAt: new Date().toISOString(),
                });

                refetch();
                return true;
            } else {
                throw new Error("Failed to mark as sold");
            }
        } catch (error) {
            if (isListingUnavailableError(error)) {
                handleListingUnavailable();
                return false;
            }
            logger.error("Error marking ad as sold:", error);
            throw error;
        }
    };

    const handlePromote = () => {
        setShowBoostDialog(true);
    };

    const handleDeleteClick = () => {
        setShowDeleteDialog(true);
    };

    const handleDeleteConfirm = async () => {
        if (!ad) return;
        setIsDeleting(true);
        try {
            await deleteListing(ad.id);
            notify.success("Ad deleted successfully");
            setShowDeleteDialog(false);
            if (navigateBack) {
                navigateBack();
            } else {
                navigateTo("my-ads");
            }
        } catch (deleteError) {
            if (isListingUnavailableError(deleteError)) {
                handleListingUnavailable();
                return;
            }
            notify.error(deleteError instanceof Error ? deleteError.message : "Failed to delete ad");
        } finally {
            setIsDeleting(false);
        }
    };

    return {
        ad, user, isAuthResolved, isOwner, isFavorited, categoryLabel, setShowReportDialog, queryClient,
        router, showLogin, showDeleteDialog, setShowDeleteDialog, isDeleting, listingUnavailableMessage,
        isStartingChat, setIsStartingChat, pendingChatIntentRef, handleListingUnavailable, handleEdit,
        handleMarkSoldClick, handleSoldConfirm, handlePromote, handleDeleteClick, handleDeleteConfirm,
    };
}
