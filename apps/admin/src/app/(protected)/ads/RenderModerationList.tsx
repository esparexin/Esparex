"use client";
import { AdsTable } from "@/components/moderation/AdsTable";
import { AdsBulkActionsBar } from "./components/AdsBulkActionsBar";
import { useModerationDirectory } from './useModerationDirectory';

export function renderModerationList(moderationDirectoryState: NonNullable<ReturnType<typeof useModerationDirectory>>) {
    const {
        listingType, entityLabelPlural, columnVisibility, setColumnVisibility, filters, page,
        replaceRoute, normalizedStatus, items, pagination, isLoading, selectedIds, selectedCount,
        toggleSelect, toggleSelectAll, handleView, openSingleReject, openBulkReject, handleApprove,
        handleDeactivate, handleActivate, handleDelete, handleBanSeller, handleBulkApprove,
        handleBulkDelete, handleBulkDeactivate, handleBulkExpire, handleBulkExtend,
        handleBulkResendWarnings, handleBulkResendSpotlightWarnings,
    } = moderationDirectoryState;
    return (
        <div className="min-h-0 flex-1">
            <AdsTable
                data={items}
                listingType={listingType}
                isLoading={isLoading}
                emptyMessage={`No ${entityLabelPlural} matched current moderation filters`}
                currentPage={page}
                totalPages={pagination.pages}
                totalItems={pagination.total}
                pageSize={pagination.limit}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
                onToggleSelectAll={toggleSelectAll}
                onPageChange={(nextPage) => replaceRoute({ page: nextPage })}
                onPageSizeChange={(size) => {
                    replaceRoute({ page: 1, limit: size });
                }}
                onView={handleView}
                onApprove={(item) => void handleApprove(item)}
                onReject={openSingleReject}
                onDeactivate={(item) => void handleDeactivate(item)}
                onActivate={(item) => void handleActivate(item)}
                onDelete={(item) => void handleDelete(item)}
                onBanSeller={(item) => void handleBanSeller(item)}
                showCheckboxes={true}
                columnVisibility={columnVisibility}
                onColumnVisibilityChange={setColumnVisibility}
                hideColumnVisibilityButton={true}
                bulkActions={
                    selectedCount > 0 ? (
                        <AdsBulkActionsBar
                            status={filters.status}
                            normalizedStatus={normalizedStatus}
                            listingType={listingType}
                            onBulkApprove={() => void handleBulkApprove()}
                            onBulkReject={openBulkReject}
                            onBulkDeactivate={() => void handleBulkDeactivate()}
                            onBulkExpire={() => void handleBulkExpire()}
                            onBulkExtend={() => void handleBulkExtend()}
                            onBulkResendWarnings={() => void handleBulkResendWarnings()}
                            onBulkResendSpotlightWarnings={() => void handleBulkResendSpotlightWarnings()}
                            onBulkDelete={() => void handleBulkDelete()}
                        />
                    ) : undefined
                }
            />
        </div>
    );
}
