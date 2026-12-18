"use client";
import { bulkUpdateAdStatus, bulkExtendAds, bulkResendListingWarnings, bulkResendSpotlightWarnings } from "@/lib/api/moderation";
import { useAdReview } from './useAdReview';
import { useAdDecisions } from './useAdDecisions';
import { useSellerModeration } from './useSellerModeration';

export function useAdActions(...args: Parameters<typeof useAdReview>) {
    const adReviewState = useAdReview(...args);
    const adDecisionsState = useAdDecisions(adReviewState);
    const sellerModerationState = useSellerModeration(adReviewState);
    const {
        entityLabel, entityLabelPlural, refresh, selectedIds, setSelectedIds, viewModalOpen,
        setViewModalOpen, viewAd, setViewAd, viewLoading, viewError, setViewError, isMutating,
        runMutation, rejectModalOpen, setRejectModalOpen, rejectTargetIds, setRejectTargetIds,
        rejectTitle, setRejectTitle, deleteModalOpen, setDeleteModalOpen, deleteTargetIds,
        deleteDisplayTitle, banModalOpen, setBanModalOpen, banTargetSellerName, handleView,
    } = adReviewState;
    const {
        handleApprove, openSingleReject, openBulkReject, handleRejectSubmit, handleDeactivate,
        handleActivate, openSingleDelete, openBulkDelete, handleConfirmDelete,
    } = adDecisionsState;
    const {
        openBanSellerModal, handleConfirmBan, handleBulkApprove, handleModalApprove,
        handleModalDeactivate, handleModalActivate, handleModalBlockSeller, handleModalExtend,
    } = sellerModerationState;

    async function runBulk<T>(operation: () => Promise<T>, successMessage: string, failureMessage: string) {
        if (selectedIds.length === 0) return;
        await runMutation(operation, {
            successMessage,
            failureMessage,
            onSuccess: () => {
                setSelectedIds([]);
                refresh();
            },
        });
    }

    return {
        // View Modal
        viewAd,
        viewModalOpen,
        setViewModalOpen,
        viewLoading,
        viewError,
        handleView,
        setViewAd,
        setViewError,

        // Reject Modal
        rejectModalOpen,
        setRejectModalOpen,
        rejectTitle,
        rejectTargetIds,
        isMutating, // Refactored to unified mutation state
        setRejectTargetIds,
        setRejectTitle,
        openSingleReject,
        openBulkReject,
        handleRejectSubmit,

        // Hardened Confirmation States
        deleteModalOpen,
        setDeleteModalOpen,
        deleteTargetIds,
        deleteDisplayTitle,
        openSingleDelete,
        openBulkDelete,
        handleConfirmDelete,

        banModalOpen,
        setBanModalOpen,
        banTargetSellerName,
        openBanSellerModal,
        handleConfirmBan,

        // Handlers
        handleApprove,
        handleDeactivate,
        handleActivate,
        handleDelete: openSingleDelete,
        handleBanSeller: openBanSellerModal,
        handleBulkApprove,
        handleBulkDelete: openBulkDelete,
        handleBulkDeactivate: () => runBulk(
            () => bulkUpdateAdStatus(selectedIds, 'deactivated'),
            `Deactivated ${selectedIds.length} ${entityLabel}(s)`,
            `Failed to bulk deactivate ${entityLabelPlural}`,
        ),
        handleBulkExpire: () => runBulk(
            () => bulkUpdateAdStatus(selectedIds, 'expired'),
            `Marked ${selectedIds.length} ${entityLabel}(s) as expired`,
            `Failed to bulk expire ${entityLabelPlural}`,
        ),
        handleBulkExtend: () => runBulk(
            () => bulkExtendAds(selectedIds),
            `Extended ${selectedIds.length} ${entityLabel}(s)`,
            `Failed to bulk extend ${entityLabelPlural}`,
        ),
        handleBulkResendWarnings: () => runBulk(
            () => bulkResendListingWarnings(selectedIds),
            `Resent expiry warnings for ${selectedIds.length} ${entityLabel}(s)`,
            `Failed to resend ${entityLabel} warnings`,
        ),
        handleBulkResendSpotlightWarnings: () => runBulk(
            () => bulkResendSpotlightWarnings(selectedIds),
            `Resent spotlight warnings for ${selectedIds.length} ${entityLabel}(s)`,
            `Failed to resend spotlight warnings`,
        ),

        // Modal Specific
        handleModalApprove,
        handleModalDeactivate,
        handleModalActivate,
        handleModalBlockSeller,
        handleModalExtend
    };
}
