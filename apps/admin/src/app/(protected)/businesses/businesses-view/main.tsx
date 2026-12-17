"use client";
import { ChartBar, XCircle } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { BusinessReasonModal } from "@/components/business/BusinessReasonModal";
import { BusinessAdminModals } from "@/components/business/BusinessAdminModals";
import { BusinessListTable, BusinessSearchToolbar } from "@/components/business/BusinessListPrimitives";
import { useBusinessesViewModel } from './UseBusinessesViewModel';
import { COLOR_VARIANTS } from './businessOverviewStyles';

export default function BusinessesView() {
    const businessesViewModelState = useBusinessesViewModel();
    const {
        suspendTarget, setSuspendTarget, selectedIds, setSelectedIds, bulkRejectReason,
        setBulkRejectReason, rawExpiringIn3Days, rawWarningSent, rawWarningNotSent, search,
        locationIdFilter, page, replaceQueryState, businessList, businesses, loading, error, pagination,
        handleSuspend, handleActivate, handleBulkReject, columns, handleCardClick, hasActiveFilters,
        handleClearAllFilters, overviewCards, bulkActions,
    } = businessesViewModelState;

    return (
        <AdminPageShell title="Business Master" description="Manage all business accounts" headerVariant="compact">
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-3xl">
                    {overviewCards.map(({ key, label, value, isActive, color }) => (
                        <button
                            type="button"
                            key={key}
                            onClick={() => handleCardClick(key)}
                            className={`rounded-lg border px-2.5 py-1.5 flex items-center gap-2 shadow-sm text-left transition-all cursor-pointer ${
                                isActive
                                    ? "bg-primary/10 border-primary/40 ring-2 ring-primary/20 shadow-sm"
                                    : "bg-card border-border hover:border-border/80 hover:bg-muted/40"
                            }`}
                        >
                            <ChartBar size={14} className={isActive ? "text-primary shrink-0" : "text-foreground-subtle shrink-0"} />
                            <div>
                                <div className={`text-body font-bold leading-tight ${color}`}>{value}</div>
                                <div className="text-tiny text-foreground-subtle font-semibold uppercase tracking-wider leading-none">{label}</div>
                            </div>
                        </button>
                    ))}
                </div>
                <BusinessSearchToolbar search={search} onSearchChange={(v) => replaceQueryState({ q: v, page: null })} placeholder="Search by name, mobile, email..." summary={<>{pagination.total} results</>} wrap searchClassName="relative flex-1 min-w-[200px] max-w-sm"
                    extraFilters={
                        <><input type="text" placeholder="Filter by location ID..." className="px-3 py-2 bg-background border border-input rounded-lg text-body-lg md:text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-all w-52" value={locationIdFilter} onChange={(e) => replaceQueryState({ locationId: e.target.value, page: null })} aria-label="Filter by location ID" />
                        <div className="flex items-center gap-2">
                            {[
                                { key: "expiringIn3Days", raw: rawExpiringIn3Days, label: "Expiring (3d)", c1: "rose" },
                                { key: "warningSent", raw: rawWarningSent, label: "Warning Sent", c1: "emerald" },
                                { key: "warningNotSent", raw: rawWarningNotSent, label: "No Warning", c1: "amber" },
                            ].map(({ key, raw, label, c1 }) => (
                                <button key={key} onClick={() => replaceQueryState({ [key]: raw === "true" ? null : "true", page: null, ...(key !== "expiringIn3Days" ? { [key === "warningSent" ? "warningNotSent" : "warningSent"]: null } : {}) })}
                                    className={`px-3 py-2 border rounded-lg text-caption font-bold transition-all cursor-pointer ${raw === "true" ? `${COLOR_VARIANTS[c1]} shadow-sm` : "bg-card border-border text-foreground-secondary hover:bg-muted/50"}`}>
                                    {label}
                                </button>
                            ))}
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleClearAllFilters}
                                    className="px-2.5 py-2 text-caption font-semibold text-foreground-subtle hover:text-foreground transition-colors cursor-pointer"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div></>
                    } />
                <BusinessListTable data={businesses} columns={columns} isLoading={loading} page={page} setPage={(np) => replaceQueryState({ page: np > 1 ? np : null })} pagination={pagination} onRowClick={(b) => businessList.setSelectedBusiness(b)} emptyMessage={error || "No businesses found."} selectedCount={selectedIds.size} bulkActions={bulkActions} />
            </div>
            {bulkRejectReason && (
                <BusinessReasonModal
                    businessName={`${selectedIds.size} Selected Businesses`}
                    title="Bulk Reject Businesses"
                    description="This action will reject"
                    notice="All associated listings for selected businesses will be expired upon rejection."
                    label="Rejection Reason"
                    placeholder="e.g. Incomplete documentation, duplicate registration, invalid GST number..."
                    requiredMessage="Rejection reason is required."
                    minLength={5}
                    minLengthMessage="Please provide a more descriptive reason."
                    submitLabel="Confirm Bulk Reject"
                    submittingLabel="Rejecting..."
                    failureMessage="Failed to reject businesses"
                    icon={XCircle}
                    tone="danger"
                    onClose={() => setBulkRejectReason(false)}
                    onConfirm={async (reason) => {
                        await handleBulkReject(Array.from(selectedIds), reason);
                        setBulkRejectReason(false);
                        setSelectedIds(new Set());
                    }}
                />
            )}
            <BusinessAdminModals
                businesses={businesses}
                selectedBusiness={businessList.selectedBusiness}
                rejectTarget={businessList.rejectTarget}
                modifyTarget={businessList.modifyTarget}
                deleteTarget={businessList.deleteTarget}
                suspendTarget={suspendTarget}
                setSelectedBusiness={businessList.setSelectedBusiness}
                setRejectTarget={businessList.setRejectTarget}
                setModifyTarget={businessList.setModifyTarget}
                setDeleteTarget={businessList.setDeleteTarget}
                setSuspendTarget={setSuspendTarget}
                handleReject={businessList.handleReject}
                handleModify={businessList.handleModify}
                handleDelete={businessList.handleDelete}
                handleSuspend={handleSuspend}
                onApproveFromDetails={(b) => void handleActivate(b.id)}
                onSuspendFromDetails={(b) => setSuspendTarget(b)}
                onActivateFromDetails={(id) => void handleActivate(id)}
                deleteDescription={<>Soft-deletes the business and expires all listings.</>}
            />
        </AdminPageShell>
    );
}
