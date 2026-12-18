"use client";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import type { GoogleAdPlacementDTO } from "@esparex/contracts";
import { useAdPlacements } from './useAdPlacements';

export function usePlacementActions(adPlacementsState: ReturnType<typeof useAdPlacements>) {
    const { setIsModalOpen, editingPlacement, setEditingPlacement, fetchPlacements } = adPlacementsState;

    const handleCreate = () => {
        setEditingPlacement(null);
        setIsModalOpen(true);
    };

    const handleEdit = (placement: GoogleAdPlacementDTO) => {
        setEditingPlacement(placement);
        setIsModalOpen(true);
    };

    const handleSave = async (data: Partial<GoogleAdPlacementDTO>): Promise<boolean> => {
        try {
            if (editingPlacement) {
                await adminFetch(ADMIN_ROUTES.GOOGLE_ADS_PLACEMENT_BY_ID(editingPlacement.id), {
                    method: "PATCH",
                    body: data,
                });
                showAdminPopup({ type: "success", title: "Saved", message: "Ad placement updated successfully" });
            } else {
                await adminFetch(ADMIN_ROUTES.GOOGLE_ADS_PLACEMENTS, {
                    method: "POST",
                    body: data,
                });
                showAdminPopup({ type: "success", title: "Created", message: "Ad placement created successfully" });
            }
            fetchPlacements();
            return true;
        } catch (err: unknown) {
            showAdminPopup({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "Failed to save placement",
            });
            return false;
        }
    };

    const handleToggleStatus = async (placement: GoogleAdPlacementDTO) => {
        const nextStatus = placement.status === "active" ? "paused" : "active";
        try {
            await adminFetch(ADMIN_ROUTES.GOOGLE_ADS_PLACEMENT_STATUS(placement.id), {
                method: "PATCH",
                body: { status: nextStatus },
            });
            showAdminPopup({
                type: "success",
                title: "Status Updated",
                message: `Ad placement is now ${nextStatus}`,
            });
            fetchPlacements();
        } catch (err: unknown) {
            showAdminPopup({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "Failed to toggle placement status",
            });
        }
    };

    const handleDelete = async (placement: GoogleAdPlacementDTO) => {
        if (!confirm(`Are you sure you want to delete '${placement.name}'?`)) return;
        try {
            await adminFetch(ADMIN_ROUTES.GOOGLE_ADS_PLACEMENT_BY_ID(placement.id), {
                method: "DELETE",
            });
            showAdminPopup({ type: "success", title: "Deleted", message: "Ad placement deleted successfully" });
            fetchPlacements();
        } catch (err: unknown) {
            showAdminPopup({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "Failed to delete placement",
            });
        }
    };

    return { handleCreate, handleEdit, handleSave, handleToggleStatus, handleDelete };
}
