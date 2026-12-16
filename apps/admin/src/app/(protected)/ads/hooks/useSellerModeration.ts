"use client";
import { type ModerationItem } from "@/components/moderation/moderationTypes";
import { activateAdminAd, approveAdminAd, blockAdminSeller, deactivateAdminAd, extendAdminListing, fetchAdminAdDetail, bulkApproveAds } from "@/lib/api/moderation";
import { normalizeModerationAd } from "@/components/moderation/normalizeModerationAd";
import { useAdReview } from './useAdReview';

export function useSellerModeration(adReviewState: ReturnType<typeof useAdReview>) {
    const {
        entityLabel, entityLabelPlural, refresh, selectedIds, setSelectedIds, setViewAd, runMutation,
        setBanModalOpen, banTargetSellerId, setBanTargetSellerId, setBanTargetSellerName,
    } = adReviewState;

    const openBanSellerModal = (item: ModerationItem) => {
        if (!item.sellerId) return;
        setBanTargetSellerId(item.sellerId);
        setBanTargetSellerName(item.sellerName || item.sellerId);
        setBanModalOpen(true);
    };

    const handleConfirmBan = async () => {
        if (!banTargetSellerId) return;
        await runMutation(
            () => blockAdminSeller(banTargetSellerId, "Blocked via Ads Moderation UX Hardening"),
            {
                successMessage: "Seller blocked successfully",
                failureMessage: "Failed to block seller",
                onSuccess: () => {
                    setBanModalOpen(false);
                    setBanTargetSellerId(null);
                    refresh();
                }
            }
        );
    };

    const handleBulkApprove = async () => {
        if (selectedIds.length === 0) return;
        await runMutation(
            async () => {
                await bulkApproveAds(selectedIds);
            },
            {
                successMessage: `Approved ${selectedIds.length} ${entityLabel}(s)`,
                failureMessage: `Failed to bulk approve ${entityLabelPlural}`,
                onSuccess: () => {
                    setSelectedIds([]);
                    refresh();
                }
            }
        );
    };

    // View Ad Modal Actions (Special because they update modal state too)
    const handleModalApprove = async (adId: string) => {
        await runMutation(
            () => approveAdminAd(adId),
            {
                successMessage: `${entityLabel} approved`,
                failureMessage: `Failed to approve ${entityLabel}`,
                onSuccess: async () => {
                    refresh();
                    try {
                        const detail = await fetchAdminAdDetail(adId);
                        setViewAd(normalizeModerationAd(detail));
                    } catch { /* table already refreshed */ }
                }
            }
        );
    };

    const handleModalDeactivate = async (adId: string) => {
        await runMutation(
            () => deactivateAdminAd(adId),
            {
                successMessage: `${entityLabel} deactivated`,
                failureMessage: `Failed to deactivate ${entityLabel}`,
                onSuccess: async () => {
                    refresh();
                    try {
                        const detail = await fetchAdminAdDetail(adId);
                        setViewAd(normalizeModerationAd(detail));
                    } catch { /* table already refreshed */ }
                }
            }
        );
    };

    const handleModalActivate = async (adId: string) => {
        await runMutation(
            () => activateAdminAd(adId),
            {
                successMessage: `${entityLabel} activated`,
                failureMessage: `Failed to activate ${entityLabel}`,
                onSuccess: async () => {
                    refresh();
                    try {
                        const detail = await fetchAdminAdDetail(adId);
                        setViewAd(normalizeModerationAd(detail));
                    } catch { /* table already refreshed */ }
                }
            }
        );
    };

    const handleModalBlockSeller = async (sellerId: string) => {
        await runMutation(
            () => blockAdminSeller(sellerId, "Blocked via Ads Moderation drawer"),
            {
                successMessage: "Seller blocked",
                failureMessage: "Failed to block seller",
                onSuccess: refresh
            }
        );
    };

    const handleModalExtend = async (adId: string) => {
        await runMutation(
            () => extendAdminListing(adId),
            {
                successMessage: `${entityLabel} expiry extended`,
                failureMessage: `Failed to extend ${entityLabel}`,
                onSuccess: async () => {
                    refresh();
                    try {
                        const detail = await fetchAdminAdDetail(adId);
                        setViewAd(normalizeModerationAd(detail));
                    } catch { /* table already refreshed */ }
                }
            }
        );
    };

    return {
        openBanSellerModal, handleConfirmBan, handleBulkApprove, handleModalApprove,
        handleModalDeactivate, handleModalActivate, handleModalBlockSeller, handleModalExtend,
    };
}
