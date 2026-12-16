import { createArea, createCity, createLocation, createState, toggleLocationStatus, deleteLocation, updateLocation } from "@/lib/api/locations";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { useLocationList, type MutableLocationPayload, stripLocationFormHelpers } from './useLocationList';

export function useAdminLocations(...args: Parameters<typeof useLocationList>) {
    const locationListState = useLocationList(...args);
    const { locations, states, loading, error, pagination, refresh } = locationListState;

    const handleToggleStatus = async (id: string) => {
        try {
            const response = await toggleLocationStatus(id);
            if (!response.success) {
                showAdminPopup({ type: "error", title: "Error", message: response.message || "Failed to update location status" });
                return;
            }

            await refresh();
            showAdminPopup({ type: "success", title: "Success", message: "Location status updated" });
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to update location status" });
        }
    };

    const handleCreate = async (data: MutableLocationPayload) => {
        try {
            const payload = stripLocationFormHelpers(data);
            let response;

            if (payload.level === "state") {
                response = await createState({ name: payload.name || "", ...payload });
            } else if (payload.level === "city") {
                if (!payload.parentId) {
                    throw new Error("State is required for city creation");
                }
                response = await createCity({
                    name: payload.name || "",
                    stateId: payload.parentId,
                    ...payload,
                });
            } else if (payload.level === "area") {
                if (!payload.parentId) {
                    throw new Error("City is required for area creation");
                }
                response = await createArea({
                    name: payload.name || "",
                    cityId: payload.parentId,
                    ...payload,
                });
            } else {
                response = await createLocation(payload);
            }

            if (!response.success) {
                showAdminPopup({ type: "error", title: "Error", message: response.message || "Failed to create location" });
                return false;
            }

            await refresh();
            showAdminPopup({ type: "success", title: "Success", message: "Location created successfully" });
            return true;
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to create location" });
            return false;
        }
    };

    const handleUpdate = async (id: string, data: MutableLocationPayload) => {
        try {
            const response = await updateLocation(id, stripLocationFormHelpers(data));
            if (!response.success) {
                showAdminPopup({ type: "error", title: "Error", message: response.message || "Failed to update location" });
                return false;
            }

            await refresh();
            showAdminPopup({ type: "success", title: "Success", message: "Location updated successfully" });
            return true;
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to update location" });
            return false;
        }
    };

    const handleDelete = async (id: string) => {
        try {
            const response = await deleteLocation(id);
            if (!response.success) {
                showAdminPopup({ type: "error", title: "Error", message: response.message || "Failed to delete location" });
                return false;
            }

            await refresh();
            showAdminPopup({ type: "success", title: "Success", message: "Location deleted successfully" });
            return true;
        } catch (err) {
            showAdminPopup({ type: "error", title: "Error", message: err instanceof Error ? err.message : "Failed to delete location" });
            return false;
        }
    };

    return {
        locations,
        states,
        loading,
        error,
        pagination,
        refresh,
        handleToggleStatus,
        handleDelete,
        handleCreate,
        handleUpdate,
    };
}
