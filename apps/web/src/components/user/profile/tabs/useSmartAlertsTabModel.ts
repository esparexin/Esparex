"use client";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SavedSearch } from "@/lib/api/user/savedSearches";
import type { SmartAlertFieldErrors, SmartAlertFormData, SmartAlertListItem } from "../types";
import type { Location } from "@/lib/api/user/locations";
import { useSmartAlertModal } from "@/context/SmartAlertModalContext";
import { useSmartAlertMatches } from "@/hooks/useSmartAlertMatches";
import type { SmartAlertQuotaDTO } from "@esparex/contracts";

type SmartAlertSelection = Pick<Location, "id" | "locationId" | "name" | "display" | "city" | "coordinates">;

interface SmartAlertsTabProps {
    smartAlerts: SmartAlertListItem[];
    savedSearches: SavedSearch[];
    smartAlertForm: SmartAlertFormData;
    updateSmartAlertForm: (updates: Partial<SmartAlertFormData>) => void;
    handleCreateAlert: (location: SmartAlertSelection | null) => Promise<{ success: boolean; error?: string } | void>;
    handleToggleAlertStatus: (id: string) => void;
    handleDeleteAlert: (id: string) => void;
    handleDeleteSavedSearch: (id: string) => void;
    handleEditAlert: (alert: SmartAlertListItem) => void;
    editingAlertId: string | null;
    resetAlertForm: () => void;
    setActiveTab: (tab: string) => void;
    userPlan?: string;
    loading?: boolean;
    quota?: SmartAlertQuotaDTO | null;
    smartAlertErrors?: SmartAlertFieldErrors;
    smartAlertGlobalError?: string | null;
    clearSmartAlertError?: (field: keyof SmartAlertFieldErrors) => void;
}

export function useSmartAlertsTabModel({
    smartAlerts,
    savedSearches,
    smartAlertForm,
    updateSmartAlertForm,
    handleCreateAlert,
    handleToggleAlertStatus,
    handleDeleteAlert,
    handleDeleteSavedSearch,
    handleEditAlert,
    editingAlertId,
    resetAlertForm,
    setActiveTab,
    userPlan: _userPlan = "Free",
    loading,
    quota,
    smartAlertErrors,
    smartAlertGlobalError,
}: SmartAlertsTabProps) {

    const router = useRouter();
    const searchParams = useSearchParams();
    const { registerTabHandler, isSmartAlertOpen, closeSmartAlertModal } = useSmartAlertModal();
    const isCreateAction = searchParams?.get("action") === "create";
    const [isInternalOpen, setIsInternalOpen] = useState(false);
    const isDialogOpen = isInternalOpen || isCreateAction;
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

    // Sub-tab navigation: "rules" vs "matches"
    const [activeSubTab, setActiveSubTab] = useState<"rules" | "matches">("rules");
    const [selectedAlertFilter, setSelectedAlertFilter] = useState<string | undefined>(undefined);
    const [matchesPage, setMatchesPage] = useState<number>(1);

    const {
        data: matchesData,
        isLoading: isLoadingMatches,
    } = useSmartAlertMatches({
        page: matchesPage,
        limit: 4,
        alertId: selectedAlertFilter,
    });

    // Register tab handler with global modal context
    useEffect(() => {
        registerTabHandler(() => { resetAlertForm(); setIsInternalOpen(true); });
        return () => registerTabHandler(null);
    }, [registerTabHandler, resetAlertForm]);

    // Ensure global context modal is closed if tab modal becomes active
    useEffect(() => {
        if (isDialogOpen && isSmartAlertOpen) closeSmartAlertModal();
    }, [isDialogOpen, isSmartAlertOpen, closeSmartAlertModal]);

    const activeAlerts = smartAlerts.filter((alert) => alert.active !== false).length;
    const isEditing = Boolean(editingAlertId);

    const handleCloseDialog = () => {
        setIsInternalOpen(false);
        if (isCreateAction) {
            router.replace("/account/alerts", { scroll: false });
        }
    };

    const handleOpenCreateModal = () => { resetAlertForm(); setIsInternalOpen(true); };
    const handleOpenEditModal = (alert: SmartAlertListItem) => { handleEditAlert(alert); setIsInternalOpen(true); };

    const handleSubmitForm = async (location: SmartAlertSelection | null) => {
        const res = await handleCreateAlert(location);
        if (res?.success) {
            handleCloseDialog();
        }
    };

    const handleViewMatchesForAlert = (alert: SmartAlertListItem) => {
        setSelectedAlertFilter(alert.id);
        setMatchesPage(1);
        setActiveSubTab("matches");
    };

    return {
        smartAlerts, savedSearches, smartAlertForm, updateSmartAlertForm, handleToggleAlertStatus,
        handleDeleteAlert, handleDeleteSavedSearch, resetAlertForm, setActiveTab, loading, quota,
        smartAlertErrors, smartAlertGlobalError, router, setIsInternalOpen, isDialogOpen,
        pendingDeleteId, setPendingDeleteId, activeSubTab, setActiveSubTab, selectedAlertFilter,
        setSelectedAlertFilter, setMatchesPage, matchesData, isLoadingMatches, activeAlerts, isEditing,
        handleCloseDialog, handleOpenCreateModal, handleOpenEditModal, handleSubmitForm,
        handleViewMatchesForAlert,
    };
}
