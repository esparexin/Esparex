"use client";
import { AlertCircle, RefreshCcw, Button } from "@esparex/ui";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { moderationTabs } from "@/components/layout/adminModuleTabSets";
import { ModerationFilters } from "@/components/moderation/moderationTypes";
import { AdsColumnVisibilityMenu } from "./components/AdsColumnVisibilityMenu";
import { AdsFilterToolbarExtras } from "./components/AdsFilterToolbarExtras";
import { AdsModerationModals } from "./components/AdsModerationModals";
import { type AdsViewProps, useModerationDirectory } from './useModerationDirectory';
import { renderModerationList } from './RenderModerationList';

export default function AdsView(props: AdsViewProps) {
    const moderationDirectoryState = useModerationDirectory(props);
    const {
        listingType, presentation, entityLabel, entityLabelPlural, refresh, columnVisibility,
        setColumnVisibility, filters, updateFilter, clearFilters, items, error, moduleTabs,
        activeStatusOptions, viewAd, viewModalOpen, setViewModalOpen, viewLoading, viewError, setViewAd,
        setViewError, rejectModalOpen, setRejectModalOpen, rejectTitle, rejectTargetIds, isMutating,
        setRejectTargetIds, setRejectTitle, openSingleReject, handleRejectSubmit, handleModalApprove,
        handleModalDeactivate, handleModalActivate, handleModalBlockSeller, handleModalExtend,
        deleteModalOpen, setDeleteModalOpen, deleteTargetIds, deleteDisplayTitle, handleConfirmDelete,
        banModalOpen, setBanModalOpen, banTargetSellerName, handleConfirmBan, columnOptions,
    } = moderationDirectoryState;

    return (
        <AdminPageShell
            headerVariant="compact"
            title={listingType ? presentation.pageTitle : "Listings"}
            tabs={
                <div className="flex flex-col gap-4 mb-2">
                    <AdminModuleTabs tabs={moderationTabs} variant="primary" />
                    <AdminModuleTabs tabs={moduleTabs} variant="pills" />
                </div>
            }
            actions={
                <div className="flex items-center gap-2">
                    <AdsColumnVisibilityMenu
                        columnOptions={columnOptions}
                        columnVisibility={columnVisibility}
                        onChangeColumnVisibility={(id, visible) =>
                            setColumnVisibility((prev) => ({ ...prev, [id]: visible }))
                        }
                    />

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={refresh}
                        className="gap-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-all active:scale-95 cursor-pointer"
                    >
                        <RefreshCcw size={14} />
                        <span>Refresh</span>
                    </Button>
                </div>
            }
        >
            <div className="flex min-h-0 flex-1 flex-col gap-3">
                {/* Filter toolbar */}
                <AdminFilterToolbar
                    search={filters.search}
                    onSearchChange={(val) => updateFilter("search", val)}
                    searchPlaceholder="Search title, description, seller, phone"
                    status={filters.status}
                    onStatusChange={(val) => updateFilter("status", val as ModerationFilters["status"])}
                    statusOptions={activeStatusOptions}
                    extraFilters={
                        <AdsFilterToolbarExtras
                            filters={filters}
                            updateFilter={updateFilter}
                            clearFilters={clearFilters}
                        />
                    }
                />

                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-body font-medium text-destructive">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                {renderModerationList(moderationDirectoryState)}

                <AdsModerationModals
                    listingType={listingType}
                    entityLabel={entityLabel}
                    entityLabelPlural={entityLabelPlural}
                    isMutating={isMutating}
                    rejectModalOpen={rejectModalOpen}
                    rejectTitle={rejectTitle}
                    rejectTargetIds={rejectTargetIds}
                    onCloseReject={() => { setRejectModalOpen(false); setRejectTargetIds([]); setRejectTitle(undefined); }}
                    onSubmitReject={handleRejectSubmit}
                    deleteModalOpen={deleteModalOpen}
                    deleteTargetIds={deleteTargetIds}
                    deleteDisplayTitle={deleteDisplayTitle}
                    onCloseDelete={() => setDeleteModalOpen(false)}
                    onConfirmDelete={handleConfirmDelete}
                    banModalOpen={banModalOpen}
                    targetSellerName={banTargetSellerName}
                    onCloseBan={() => setBanModalOpen(false)}
                    onConfirmBan={handleConfirmBan}
                    viewModalOpen={viewModalOpen}
                    viewAd={viewAd}
                    viewLoading={viewLoading}
                    viewError={viewError}
                    onCloseView={() => { setViewModalOpen(false); setViewAd(null); setViewError(""); }}
                    onApproveView={handleModalApprove}
                    onRejectView={(adId) => {
                        const ad = items.find((item) => item.id === adId) || viewAd;
                        if (ad) openSingleReject(ad);
                    }}
                    onDeactivateView={handleModalDeactivate}
                    onActivateView={handleModalActivate}
                    onBlockSellerView={handleModalBlockSeller}
                    onExtendView={handleModalExtend}
                />
            </div>
        </AdminPageShell>
    );
}
