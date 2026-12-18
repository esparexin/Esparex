"use client";
import { CatalogModal } from "@/components/catalog/CatalogModal";
import { adminBrandSchema } from "@/schemas/admin.schemas";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { CatalogDeleteModal } from "@/components/catalog/CatalogDeleteModal";
import { resolveModalAssignableCategoryState } from "@/components/catalog/catalogDomainUtils";
import { CatalogRejectSuggestionForm } from "@/components/catalog/primitives";
import { Brand } from "@esparex/contracts";
import { useBrandDirectory } from './useBrandDirectory';
import { renderBrandColumns } from './RenderBrandColumns';
import { renderBrandFilters } from './RenderBrandFilters';
import { renderBrandForm } from './RenderBrandForm';
import { renderBrandConflict } from './RenderBrandConflict';

export default function BrandsTab() {
    const brandDirectoryState = useBrandDirectory();
    const {
        brands, loading, error, handleCreate, handleUpdate, pagination, deletingBrand, isDeleting,
        closeDelete, rejectingBrand, rejectionReason, setRejectionReason, isRejecting, closeReject,
        replaceQueryState, deleteError, setDeleteError, confirmDelete, confirmReject,
        assignableCategoryIdSet, setArchivedCategoryCount,
    } = brandDirectoryState;

    return (
        <>
            <CatalogPageTemplate<Brand, { name: string; categoryIds: string[]; isActive: boolean }>
                isNested={true}
                title="Brand Management"
                description="Manage product brands and their category assignments."
                createLabel="Add Brand"
                csvFileName="brands.csv"
                items={brands}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={handleCreate}
                handleUpdate={handleUpdate}
                defaultFormData={{ name: "", categoryIds: [], isActive: true }}
                validationSchema={adminBrandSchema}
                onModalOpen={(item, setFormData) => {
                    if (item) {
                        const { assignableCategoryIds, archivedCategoryCount } = resolveModalAssignableCategoryState(
                            item,
                            assignableCategoryIdSet
                        );
                        setArchivedCategoryCount(archivedCategoryCount);
                        setFormData({
                            name: item.name,
                            categoryIds: assignableCategoryIds,
                            isActive: item.isActive,
                        });
                    } else {
                        setArchivedCategoryCount(0);
                    }
                }}
                generateColumns={renderBrandColumns(brandDirectoryState)}
                filterLayoutClassName="md:grid-cols-3"
                filtersRenderer={
                    renderBrandFilters(brandDirectoryState)
                }
                formRenderer={renderBrandForm(brandDirectoryState)}
            />

            <CatalogDeleteModal
                isOpen={!!deletingBrand}
                itemName={deletingBrand?.name || ""}
                isDeleting={isDeleting || !!deleteError}
                onClose={() => { closeDelete(); setDeleteError(null); }}
                onConfirm={confirmDelete}
                customContent={renderBrandConflict(brandDirectoryState)}
            />

            <CatalogModal
                isOpen={!!rejectingBrand}
                onClose={closeReject}
                title="Reject Brand Application"
            >
                <CatalogRejectSuggestionForm
                    itemName={rejectingBrand?.name}
                    rejectionReason={rejectionReason}
                    onRejectionReasonChange={setRejectionReason}
                    onCancel={closeReject}
                    onConfirm={() => void confirmReject()}
                    isSubmitting={isRejecting}
                    placeholder="e.g. Logo missing, Invalid category mapping..."
                />
            </CatalogModal>
        </>
    );
}
