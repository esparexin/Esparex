"use client";
import { useCallback } from "react";
import { useFavoriteStatus } from "./useFavoriteAd";
import { useSavedAdMutation } from "@/hooks/queries/useListingsQuery";
import { notify } from "@/lib/feedback";
import { isListingUnavailableError } from "@/lib/listings/listingUnavailable";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { getListingPricePresentation } from "@/lib/formatters";
import { useListingManagementActions } from './useListingManagementActions';
import { useListingChat } from './useListingChat';

export { type UseListingDetailActionsProps } from './listingDetailOptions';
export function useListingDetailActions(...args: Parameters<typeof useListingManagementActions>) {
    const listingManagementActionsState = useListingManagementActions(...args);
    const listingChatState = useListingChat(listingManagementActionsState);
    const {
        ad, user, isOwner, categoryLabel, setShowReportDialog, showLogin,
        showDeleteDialog, setShowDeleteDialog, isDeleting, listingUnavailableMessage, isStartingChat,
        handleListingUnavailable, handleEdit, handleMarkSoldClick, handleSoldConfirm, handlePromote,
        handleDeleteClick, handleDeleteConfirm,
    } = listingManagementActionsState;
    const { handleChatWithSeller } = listingChatState;

    const { changeSaved } = useSavedAdMutation();
    const { isSaved: isFavorited, retry } = useFavoriteStatus(ad?.id, Boolean(user) && !isOwner);
    const handleFavorite = async () => {
        if (!ad) return;
        if (isOwner) return;
        if (!user) {
            const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
            showLogin(returnTo);
            return;
        }

        if (typeof isFavorited !== "boolean") {
            if (isFavorited === "unavailable") await retry();
            return;
        }
        try {
            if (await changeSaved({ id: ad.id, remove: isFavorited, listing: ad })) {
                notify.success(isFavorited ? "Removed from favorites" : "Added to favorites");
            }
        } catch (favoriteError) {
            if (isListingUnavailableError(favoriteError)) {
                handleListingUnavailable();
                return;
            }
            notify.error("Failed to update favorite status");
        }
    };

    const handleShare = async () => {
        if (!ad) return;
        try {
            const shareUrl = `${window.location.origin}${buildPublicListingDetailRoute({
                id: ad.id,
                listingType: ad.listingType,
                seoSlug: ad.seoSlug,
                title: ad.title,
            })}`;
            const shareText = `Check out this ${categoryLabel}: ${ad.title} - ${getListingPricePresentation(ad).label}`;

            if (navigator.share) {
                try {
                    await navigator.share({
                        title: ad.title,
                        text: shareText,
                        url: shareUrl,
                    });
                    notify.success("Shared successfully!");
                } catch (error) {
                    if ((error as Error).name !== "AbortError") {
                        const waText = encodeURIComponent(`${shareText}\n${shareUrl}`);
                        window.open(`https://wa.me/?text=${waText}`, "_blank", "noopener,noreferrer");
                    }
                }
            } else {
                await navigator.clipboard.writeText(shareUrl);
                notify.success("Link copied to clipboard!");
            }
        } catch {
            notify.error("Failed to share. Please try again.");
        }
    };

    const handleReport = useCallback(() => {
        if (!user) {
            const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
            showLogin(returnTo);
            return;
        }

        setShowReportDialog(true);
    }, [user, setShowReportDialog, showLogin]);

    return {
        showDeleteDialog,
        setShowDeleteDialog,
        isDeleting,
        listingUnavailableMessage,
        isStartingChat,
        handleListingUnavailable,
        handleEdit,
        handleMarkSoldClick,
        handleSoldConfirm,
        handlePromote,
        handleDeleteClick,
        handleDeleteConfirm,
        handleChatWithSeller,
        handleFavorite, isFavorited,
        handleShare,
        handleReport,
    };
}
