import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { Business } from "@esparex/contracts";
import { useBusinessListQuery, getErrorMessage } from './useBusinessListQuery';

export function useBusinessDecisions<TOverview extends Record<string, number>>(businessListQueryState: ReturnType<typeof useBusinessListQuery<TOverview>>) {
    const {
        rejectValidationMessage, setSelectedBusiness, setRejectTarget, setModifyTarget, setDeleteTarget,
        fetchBusinesses,
    } = businessListQueryState;

    const handleReject = async (id: string, reason: string) => {
        const validationMessage = rejectValidationMessage?.(reason);
        if (validationMessage) {
            showAdminPopup({ type: "error", title: "Error", message: validationMessage });
            throw new Error(validationMessage);
        }

        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_STATUS(id), {
                method: "PATCH",
                body: { status: "rejected", reason },
            });
            showAdminPopup({ type: "success", title: "Success", message: "Business rejected" });
            setRejectTarget(null);
            setSelectedBusiness(null);
            await fetchBusinesses();
        } catch (err) {
            const message = getErrorMessage(err, "Failed to reject business");
            showAdminPopup({ type: "error", title: "Error", message });
            throw err instanceof Error ? err : new Error(message);
        }
    };

    const handleModify = async (id: string, patch: Partial<Business>) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_UPDATE(id), {
                method: "PATCH",
                body: patch,
            });
            showAdminPopup({ type: "success", title: "Success", message: "Business updated" });
            setModifyTarget(null);
            setSelectedBusiness(null);
            await fetchBusinesses();
        } catch (err) {
            const message = getErrorMessage(err, "Failed to update business");
            showAdminPopup({ type: "error", title: "Error", message });
            throw err instanceof Error ? err : new Error(message);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await adminFetch(ADMIN_ROUTES.DELETE_BUSINESS(id), {
                method: "DELETE",
            });
            showAdminPopup({ type: "success", title: "Success", message: "Business deleted" });
            setDeleteTarget(null);
            setSelectedBusiness(null);
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: getErrorMessage(err, "Failed to delete business") });
        }
    };

    const handleSuspend = async (id: string, reason: string) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_STATUS(id), {
                method: "PATCH",
                body: { status: "suspended", reason },
            });
            showAdminPopup({ type: "success", title: "Success", message: "Business suspended" });
            setSelectedBusiness(null);
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: mapErrorToMessage(err, "Failed to suspend business") });
            throw err;
        }
    };

    const handleActivate = async (id: string) => {
        try {
            await adminFetch(ADMIN_ROUTES.BUSINESS_STATUS(id), {
                method: "PATCH",
                body: { status: "live" },
            });
            showAdminPopup({ type: "success", title: "Success", message: "Business reactivated successfully" });
            setSelectedBusiness(null);
            await fetchBusinesses();
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: mapErrorToMessage(err, "Failed to activate business") });
        }
    };

    return { handleReject, handleModify, handleDelete, handleSuspend, handleActivate };
}
