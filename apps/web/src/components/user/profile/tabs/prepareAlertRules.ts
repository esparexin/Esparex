"use client";
import type { SavedSearch } from "@/lib/api/user/savedSearches";
import type { SmartAlertQuotaDTO } from "@esparex/contracts";
import type { SmartAlertListItem } from "../types";

export interface SmartAlertRulesSectionProps {
    smartAlerts: SmartAlertListItem[];
    savedSearches: SavedSearch[];
    pendingDeleteId: string | null;
    setPendingDeleteId: (id: string | null) => void;
    handleOpenCreateModal?: () => void;
    handleOpenEditModal: (alert: SmartAlertListItem) => void;
    handleToggleAlertStatus: (id: string) => void;
    handleDeleteAlert: (id: string) => void;
    handleDeleteSavedSearch: (id: string) => void;
    handleViewMatchesForAlert: (alert: SmartAlertListItem) => void;
    setActiveTab: (tab: string) => void;
    quota?: SmartAlertQuotaDTO | null;
}

export function formatAlertLocation(location?: string, radiusKm?: number, alertName?: string): string {
    const isUnknown = !location || location === "Unknown Location" || location.trim() === "";
    if (isUnknown) {
        if (alertName) {
            const firstWord = alertName.split(" ")[0];
            if (firstWord && !["smart", "all", "phone", "car", "service", "spare"].includes(firstWord.toLowerCase())) {
                return radiusKm ? `${firstWord} (${radiusKm} km)` : firstWord;
            }
        }
        return radiusKm ? `Within ${radiusKm} km` : "Any location";
    }
    return radiusKm ? `${location} (${radiusKm} km)` : location;
}

export function prepareAlertRules({
    smartAlerts,
    savedSearches,
    pendingDeleteId,
    setPendingDeleteId,
    handleOpenEditModal,
    handleToggleAlertStatus,
    handleDeleteAlert,
    handleDeleteSavedSearch,
    handleViewMatchesForAlert,
    setActiveTab,
    quota,
}: SmartAlertRulesSectionProps) {

    const isAtSlotLimit = quota
        ? quota.remaining <= 0
        : smartAlerts.length >= 2;

    return {
        smartAlerts, savedSearches, pendingDeleteId, setPendingDeleteId, handleOpenEditModal,
        handleToggleAlertStatus, handleDeleteAlert, handleDeleteSavedSearch, handleViewMatchesForAlert,
        setActiveTab, isAtSlotLimit,
    };
}
