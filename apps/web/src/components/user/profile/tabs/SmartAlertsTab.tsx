"use client";
import { Button, Plus } from "@esparex/ui";
import { CreateSmartAlertDialog } from "../dialogs/CreateSmartAlertDialog";
import { SmartAlertRulesSection } from "./SmartAlertRulesSection";
import { SmartAlertMatchesSection } from "./SmartAlertMatchesSection";
import { useSmartAlertsTabModel } from './useSmartAlertsTabModel';

export function SmartAlertsTab(...args: Parameters<typeof useSmartAlertsTabModel>) {
    const smartAlertsTabModelState = useSmartAlertsTabModel(...args);
    const {
        smartAlerts, savedSearches, smartAlertForm, updateSmartAlertForm, handleToggleAlertStatus,
        handleDeleteAlert, handleDeleteSavedSearch, resetAlertForm, setActiveTab, loading, quota,
        smartAlertErrors, smartAlertGlobalError, router, setIsInternalOpen, isDialogOpen,
        pendingDeleteId, setPendingDeleteId, activeSubTab, setActiveSubTab, selectedAlertFilter,
        setSelectedAlertFilter, setMatchesPage, matchesData, isLoadingMatches, activeAlerts, isEditing,
        handleCloseDialog, handleOpenCreateModal, handleOpenEditModal, handleSubmitForm,
        handleViewMatchesForAlert,
    } = smartAlertsTabModelState;

    if (loading) return <div className="p-12 text-center text-muted-foreground animate-pulse">Loading Alerts...</div>;

    return (
        <div className="w-full max-w-3xl space-y-5">
            {/* Header Row */}
            <div className="flex items-center justify-between gap-3 pb-1">
                <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                    <h3 className="text-body-lg sm:text-h4 font-semibold text-foreground">Smart Alerts</h3>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-tiny font-semibold bg-success/10 text-success-dark dark:text-success border border-success/30 shrink-0">
                        <span className="size-[theme(spacing[1.5])] rounded-full bg-success animate-pulse" />
                        {activeAlerts} Active
                    </span>
                </div>

                <Button
                    type="button"
                    onClick={handleOpenCreateModal}
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-caption h-9 px-3 sm:px-4 rounded-xl shadow-sm gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
                >
                    <Plus className="h-4 w-4" />
                    <span>Create Alert</span>
                </Button>
            </div>

            {/* Clean Underline Sub-Tabs (Esparex Design System SSOT) */}
            <div className="flex gap-6 border-b border-border overflow-x-auto scrollbar-hide" role="tablist" aria-label="Smart alert views">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === "rules"}
                    onClick={() => setActiveSubTab("rules")}
                    className={`pb-3 text-body font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        activeSubTab === "rules"
                            ? "border-primary text-primary"
                            : "border-transparent text-foreground-secondary hover:text-primary"
                    }`}
                >
                    <span>Alert Rules ({smartAlerts.length})</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubTab === "matches"}
                    onClick={() => { setActiveSubTab("matches"); setMatchesPage(1); }}
                    className={`pb-3 text-body font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        activeSubTab === "matches"
                            ? "border-primary text-primary"
                            : "border-transparent text-foreground-secondary hover:text-primary"
                    }`}
                >
                    <span>Matched Listings ({matchesData?.total ?? 0})</span>
                </button>
            </div>

            {/* Sub-Tab 1: Alert Rules */}
            {activeSubTab === "rules" && (
                <SmartAlertRulesSection
                    smartAlerts={smartAlerts}
                    savedSearches={savedSearches}
                    pendingDeleteId={pendingDeleteId}
                    setPendingDeleteId={setPendingDeleteId}
                    handleOpenCreateModal={handleOpenCreateModal}
                    handleOpenEditModal={handleOpenEditModal}
                    handleToggleAlertStatus={handleToggleAlertStatus}
                    handleDeleteAlert={handleDeleteAlert}
                    handleDeleteSavedSearch={handleDeleteSavedSearch}
                    handleViewMatchesForAlert={handleViewMatchesForAlert}
                    setActiveTab={setActiveTab}
                    quota={quota}
                />
            )}

            {/* Sub-Tab 2: Matched Listings */}
            {activeSubTab === "matches" && (
                <SmartAlertMatchesSection
                    smartAlerts={smartAlerts}
                    selectedAlertFilter={selectedAlertFilter}
                    onClearFilter={() => {
                        setSelectedAlertFilter(undefined);
                        setMatchesPage(1);
                    }}
                    isLoadingMatches={isLoadingMatches}
                    matchesData={matchesData}
                    onPageChange={(p) => setMatchesPage(p)}
                    onNavigateToAd={(url) => router.push(url)}
                />
            )}

            {/* Dedicated Creation / Edit Modal */}
            <CreateSmartAlertDialog
                open={isDialogOpen}
                onOpenChange={(nextOpen) => { if (!nextOpen) handleCloseDialog(); else setIsInternalOpen(true); }}
                formData={smartAlertForm}
                updateFormData={updateSmartAlertForm}
                onSubmit={handleSubmitForm}
                onCancel={() => {
                    resetAlertForm();
                    handleCloseDialog();
                }}
                isEditing={isEditing}
                errors={smartAlertErrors}
                globalError={smartAlertGlobalError}
            />
        </div>
    );
}
