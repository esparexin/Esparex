"use client";
import { type ModerationItem } from "@/components/moderation/moderationTypes";
import { activateAdminAd, approveAdminAd, deactivateAdminAd, deleteAdminAd, bulkUpdateAdStatus } from "@/lib/api/moderation";
import { useAdReview } from './useAdReview';

export function useAdDecisions(adReviewState: ReturnType<typeof useAdReview>) {
    const {
        entityLabel, entityLabelPlural, refresh, selectedIds, setSelectedIds, runMutation,
        setRejectModalOpen, rejectTargetIds, setRejectTargetIds, setRejectTitle, setDeleteModalOpen,
        deleteTargetIds, setDeleteTargetIds, setDeleteDisplayTitle,
    } = adReviewState;

    const handleApprove = async (item: ModerationItem) => {
        return runMutation(
            () => approveAdminAd(item.id),
            {
                successMessage: `${entityLabel} approved`,
                failureMessage: `Failed to approve ${entityLabel}`,
                onSuccess: refresh
            }
        );
    };

    const openSingleReject = (item: ModerationItem) => {
        setRejectTitle(item.title);
        setRejectTargetIds([item.id]);
        setRejectModalOpen(true);
    };

    const openBulkReject = () => {
        if (selectedIds.length === 0) return;
        setRejectTitle(undefined);
        setRejectTargetIds(selectedIds);
        setRejectModalOpen(true);
    };

    const handleRejectSubmit = async (reason: string) => {
        if (rejectTargetIds.length === 0) return;
        await runMutation(
            async () => {
                await bulkUpdateAdStatus(rejectTargetIds, 'rejected', reason);
            },
            {
                successMessage: `Rejected ${rejectTargetIds.length} ${entityLabel}(s)`,
                failureMessage: `Failed to reject ${entityLabel}`,
                onSuccess: () => {
                    setRejectModalOpen(false);
                    setRejectTargetIds([]);
                    setRejectTitle(undefined);
                    setSelectedIds([]);
                    refresh();
                }
            }
        );
    };

    const handleDeactivate = async (item: ModerationItem) => {
        await runMutation(
            () => deactivateAdminAd(item.id),
            {
                successMessage: `${entityLabel} deactivated`,
                failureMessage: `Failed to deactivate ${entityLabel}`,
                onSuccess: refresh
            }
        );
    };

    const handleActivate = async (item: ModerationItem) => {
        await runMutation(
            () => activateAdminAd(item.id),
            {
                successMessage: `${entityLabel} activated`,
                failureMessage: `Failed to activate ${entityLabel}`,
                onSuccess: refresh
            }
        );
    };

    // Replace window.confirm with state-triggered modals
    const openSingleDelete = (item: ModerationItem) => {
        setDeleteTargetIds([item.id]);
        setDeleteDisplayTitle(item.title);
        setDeleteModalOpen(true);
    };

    const openBulkDelete = () => {
        if (selectedIds.length === 0) return;
        setDeleteTargetIds(selectedIds);
        setDeleteDisplayTitle(undefined);
        setDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (deleteTargetIds.length === 0) return;
        await runMutation(
            async () => {
                await Promise.all(deleteTargetIds.map(id => deleteAdminAd(id)));
            },
            {
                successMessage: `${entityLabel}(s) deleted successfully`,
                failureMessage: `Failed to delete ${entityLabelPlural}`,
                onSuccess: () => {
                    setDeleteModalOpen(false);
                    setDeleteTargetIds([]);
                    setSelectedIds([]);
                    refresh();
                }
            }
        );
    };

    return {
        handleApprove, openSingleReject, openBulkReject, handleRejectSubmit, handleDeactivate,
        handleActivate, openSingleDelete, openBulkDelete, handleConfirmDelete,
    };
}
