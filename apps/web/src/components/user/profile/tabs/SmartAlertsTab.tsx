"use client";
import { Button } from "@esparex/ui";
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
                    <span className="text-body text-foreground-secondary">{activeAlerts} active</span>
                </div>

                <Button
                    type="button"
                    onClick={handleOpenCreateModal}
                    variant="contrast"
                    className="px-3 sm:px-4 shadow-sm gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
                >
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
