import { showAdminPopup } from "@/lib/popup/popupEvents";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { useBusinessListQuery, getErrorMessage } from './useBusinessListQuery';
import { useBusinessDecisions } from './useBusinessDecisions';

export function useAdminBusinessList<TOverview extends Record<string, number>>(...args: Parameters<typeof useBusinessListQuery<TOverview>>) {
    const businessListQueryState = useBusinessListQuery<TOverview>(...args);
    const businessDecisionsState = useBusinessDecisions<TOverview>(businessListQueryState);
    const {
        search, page, businesses, loading, error, setError, pagination, overview, selectedBusiness,
        setSelectedBusiness, rejectTarget, setRejectTarget, modifyTarget, setModifyTarget, deleteTarget,
        setDeleteTarget, fetchBusinesses,
    } = businessListQueryState;
    const { handleReject, handleModify, handleDelete, handleSuspend, handleActivate } = businessDecisionsState;

    const handleBulkApprove = async (ids: string[]) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_APPROVE, {
                method: "POST",
                body: { ids },
            });
            showAdminPopup({ type: "success", title: "Success", message: `${ids.length} businesses approved` });
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to approve businesses") });
        }
    };

    const handleBulkReject = async (ids: string[], reason: string) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_REJECT, {
                method: "POST",
                body: { ids, reason },
            });
            showAdminPopup({ type: "success", title: "Success", message: `${ids.length} businesses rejected` });
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to reject businesses") });
        }
    };

    const handleBulkDeactivate = async (ids: string[]) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_DEACTIVATE, {
                method: "POST",
                body: { ids },
            });
            showAdminPopup({ type: "success", title: "Success", message: `${ids.length} businesses deactivated` });
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to deactivate businesses") });
        }
    };

    const handleBulkExpire = async (ids: string[]) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_EXPIRE, {
                method: "POST",
                body: { ids },
            });
            showAdminPopup({ type: "success", title: "Success", message: `${ids.length} businesses expired` });
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to expire businesses") });
        }
    };

    const handleBulkRenew = async (ids: string[]) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_RENEW, {
                method: "POST",
                body: { ids },
            });
            showAdminPopup({ type: "success", title: "Success", message: `${ids.length} businesses renewed` });
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to renew businesses") });
        }
    };

    return {
        businesses,
        loading,
        error,
        setError,
        search,
        page,
        pagination,
        overview,
        selectedBusiness,
        setSelectedBusiness,
        rejectTarget,
        setRejectTarget,
        modifyTarget,
        setModifyTarget,
        deleteTarget,
        setDeleteTarget,
        fetchBusinesses,
        handleReject,
        handleModify,
        handleDelete,
        handleSuspend,
        handleActivate,
        handleBulkApprove,
        handleBulkReject,
        handleBulkDeactivate,
        handleBulkExpire,
        handleBulkRenew,
        handleBulkResendWarnings: async (ids: string[]) => {
            try {
                await adminFetch(ADMIN_ROUTES.BUSINESS_BULK_RESEND_WARNINGS, {
                    method: "POST",
                    body: { ids },
                });
                showAdminPopup({ type: "success", title: "Success", message: `Expiry warnings resent for ${ids.length} businesses` });
                await fetchBusinesses();
            } catch (err) {
                showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to resend business warnings") });
            }
        },
    };
}
