"use client";
import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { CatalogSelectFilter, CatalogSearchInput } from "@/components/catalog/primitives";
import { generateCatalogRequestsColumns } from "./CatalogRequestsColumns";
import { CatalogRequestsModals } from "./CatalogRequestsModals";
import { useCatalogRequestsTabModel } from './UseCatalogRequestsTabModel';

export default function CatalogRequestsTab() {
    const catalogRequestsTabModelState = useCatalogRequestsTabModel();
    const {
        initialStatus, searchInput, setSearchInput, requests, loading, error, handleApprove, pagination,
        replaceQueryState, rejectingRequest, setRejectingRequest, rejectionReason, setRejectionReason,
        isRejecting, deletingRequest, setDeletingRequest, isDeletingRequest, selectedIds,
        bulkRejectOpen, setBulkRejectOpen, bulkRejectionReason, setBulkRejectionReason, isBulkRejecting,
        bulkDuplicateOpen, setBulkDuplicateOpen, bulkDeleteOpen, setBulkDeleteOpen, isBulkDeleting,
        searchQuery, setSearchQuery, searchResults, searching, selectedTargetId, setSelectedTargetId,
        isBulkDuplicating, requestType, headerCheckedState, onToggleSelectAll, onToggleSelect,
        confirmReject, confirmBulkReject, confirmBulkDuplicate, confirmSingleDelete, confirmBulkDelete,
        bulkActions,
    } = catalogRequestsTabModelState;

  return (
    <>
      <CatalogPageTemplate<CatalogRequestItem, Record<string, never>>
        isNested={true}
        title="Catalog Requests"
        description="Manage user-submitted requests for new brands, models, or categories. Reviewing and approving these maintains the SSOT integrity."
        createLabel={null}
        csvFileName="catalog-requests.csv"
        items={requests}
        loading={loading}
        error={error}
        pagination={pagination}
        selectedCount={selectedIds.length}
        bulkActions={selectedIds.length > 0 ? bulkActions : undefined}
        setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
        handleCreate={async () => false}
        handleUpdate={async () => false}
        defaultFormData={{} as Record<string, never>}
        formRenderer={() => null}
        generateColumns={() =>
          generateCatalogRequestsColumns({
            headerCheckedState,
            onToggleSelectAll,
            selectedIds,
            onToggleSelect,
            handleApprove,
            onOpenRejectModal: (req) => {
              setRejectionReason("");
              setRejectingRequest(req);
            },
            onOpenDeleteModal: (req) => {
              setDeletingRequest(req);
            },
          })
        }
        filterLayoutClassName="md:grid-cols-2"
        filtersRenderer={
          <>
            <CatalogSearchInput
              value={searchInput}
              placeholder="Search requests..."
              onChange={setSearchInput}
            />
            <CatalogSelectFilter
              value={initialStatus}
              onChange={(status) =>
                replaceQueryState({
                  status: status !== "all" ? status : null,
                  page: null,
                })
              }
              options={[
                { value: "all", label: "All Status" },
                { value: "pending", label: "Pending" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
                { value: "merged", label: "Duplicate / Merged" },
                { value: "resolved", label: "Resolved (All)" },
              ]}
            />
          </>
        }
      />

      <CatalogRequestsModals
        rejectingRequest={rejectingRequest}
        setRejectingRequest={setRejectingRequest}
        rejectionReason={rejectionReason}
        setRejectionReason={setRejectionReason}
        isRejecting={isRejecting}
        confirmReject={confirmReject}
        deletingRequest={deletingRequest}
        setDeletingRequest={setDeletingRequest}
        isDeletingRequest={isDeletingRequest}
        confirmSingleDelete={confirmSingleDelete}
        bulkRejectOpen={bulkRejectOpen}
        setBulkRejectOpen={setBulkRejectOpen}
        selectedCount={selectedIds.length}
        bulkRejectionReason={bulkRejectionReason}
        setBulkRejectionReason={setBulkRejectionReason}
        confirmBulkReject={confirmBulkReject}
        isBulkRejecting={isBulkRejecting}
        bulkDuplicateOpen={bulkDuplicateOpen}
        setBulkDuplicateOpen={setBulkDuplicateOpen}
        requestType={requestType}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searching={searching}
        searchResults={searchResults}
        selectedTargetId={selectedTargetId}
        setSelectedTargetId={setSelectedTargetId}
        confirmBulkDuplicate={confirmBulkDuplicate}
        isBulkDuplicating={isBulkDuplicating}
        bulkDeleteOpen={bulkDeleteOpen}
        setBulkDeleteOpen={setBulkDeleteOpen}
        isBulkDeleting={isBulkDeleting}
        confirmBulkDelete={confirmBulkDelete}
      />
    </>
  );
}
