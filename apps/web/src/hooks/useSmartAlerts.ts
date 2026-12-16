"use client";
import { useCallback } from "react";
import { notify } from "@/lib/feedback";
import { removeSavedSearch } from "@/lib/api/user/savedSearches";
import { deleteSmartAlert as deleteSmartAlertApi, toggleSmartAlertStatus } from "@/lib/api/user/smartAlerts";
import { type SmartAlert, mapAlertToListItem, deriveSmartAlertName } from "./smartAlertHelpers";
import { useSmartAlertEditor } from './useSmartAlertEditor';
import { useAlertSave } from './useAlertSave';

export type { SmartAlert };

export { deriveSmartAlertName };

export function useSmartAlerts(...args: Parameters<typeof useSmartAlertEditor>) {
    const smartAlertEditorState = useSmartAlertEditor(...args);
    const alertSaveState = useAlertSave(smartAlertEditorState);
    const {
        smartAlerts, setSmartAlerts, quota, savedSearches, setSavedSearches, isMutating, setIsMutating,
        loading, smartAlertForm, setSmartAlertForm, smartAlertErrors, setSmartAlertErrors,
        smartAlertGlobalError, setSmartAlertGlobalError, editingAlertId, setEditingAlertId,
        refreshQuota, resetAlertForm, updateSmartAlertForm, clearSmartAlertError,
        createSmartAlertApiCall, updateSmartAlertApiCall, handleEditAlert,
    } = smartAlertEditorState;
    const { handleCreateAlert } = alertSaveState;

    const handleToggleSmartAlertStatus = useCallback(async (smartAlertId: string) => {
        setIsMutating(true);
        const prevAlerts = [...smartAlerts];
        const idx = smartAlerts.findIndex(a => a.id === smartAlertId);
        if (idx === -1) { setIsMutating(false); return; }
        if (smartAlerts[idx]) {
            const prevStatus = typeof smartAlerts[idx].active === "boolean" ? smartAlerts[idx].active : true;
            const updatedAlerts = [...smartAlerts];
            updatedAlerts[idx] = { ...updatedAlerts[idx], active: !prevStatus, id: smartAlerts[idx].id ?? "" };
            setSmartAlerts(updatedAlerts);
        }
        try {
            const updated = await toggleSmartAlertStatus(smartAlertId);
            if (updated) { setSmartAlerts(alerts => alerts.map(a => a.id === smartAlertId ? { ...a, ...updated } : a)); }
            else { setSmartAlerts(prevAlerts); }
        } catch {
            setSmartAlerts(prevAlerts);
        } finally {
            setIsMutating(false);
        }
    }, [setIsMutating, setSmartAlerts, smartAlerts]);

    const deleteSmartAlert = useCallback(async (id: string) => {
        setIsMutating(true);
        try {
            await deleteSmartAlertApi(id);
            setSmartAlerts(prev => prev.filter((alert) => alert.id !== id));
        } catch (err) {
            notify.error(err, "Failed to delete alert. Please try again.");
        } finally {
            setIsMutating(false);
        }
    }, [setIsMutating, setSmartAlerts]);

    const deleteSavedSearch = useCallback(async (id: string) => {
        setIsMutating(true);
        try {
            await removeSavedSearch(id);
            setSavedSearches(prev => prev.filter(s => s.id !== id));
        } catch (err) {
            notify.error(err, "Failed to remove saved search. Please try again.");
        } finally {
            setIsMutating(false);
        }
    }, [setIsMutating, setSavedSearches]);

    return {
        // List/Data states
        smartAlerts,
        smartAlertItems: smartAlerts.map(mapAlertToListItem),
        savedSearches,
        quota,
        refreshQuota,
        loading,
        isMutating,

        // Form states
        smartAlertForm, setSmartAlertForm, updateSmartAlertForm,
        smartAlertErrors, setSmartAlertErrors,
        smartAlertGlobalError, setSmartAlertGlobalError,
        editingAlertId, setEditingAlertId,
        resetAlertForm,
        clearSmartAlertError,

        // Actions
        handleEditAlert,
        handleCreateAlert,
        createSmartAlert: createSmartAlertApiCall,
        updateSmartAlert: updateSmartAlertApiCall,
        toggleSmartAlertStatus: handleToggleSmartAlertStatus,
        deleteSmartAlert,
        deleteSavedSearch,
    };
}
