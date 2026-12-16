"use client";
import type { ScreenSize } from "@esparex/contracts";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { CatalogDeleteModal } from "@/components/catalog/CatalogDeleteModal";
import type { ScreenSizeMutationPayload } from "@/lib/api/screenSizes";
import { useScreenSizeDirectory } from './useScreenSizeDirectory';
import { renderScreenSizeColumns } from './RenderScreenSizeColumns';
import { renderScreenSizeFilters } from './RenderScreenSizeFilters';
import { renderScreenSizeForm } from './RenderScreenSizeForm';

export default function ScreenSizesTab() {
    const screenSizeDirectoryState = useScreenSizeDirectory();
    const {
        screenSizes, loading, error, pagination, handleCreate, handleUpdate, deletingScreenSize,
        isDeleting, closeDelete, replaceQueryState, confirmDelete,
    } = screenSizeDirectoryState;

    return (
        <>
            <CatalogPageTemplate<ScreenSize, ScreenSizeMutationPayload>
                isNested={true}
                title="Screen Sizes"
                description="Manage screen-size master data by category."
                createLabel="Add Screen Size"
                csvFileName="screen-sizes.csv"
                items={screenSizes}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={handleCreate}
                handleUpdate={handleUpdate}
                defaultFormData={{ size: "", name: "", value: 1, categoryId: "", isActive: true }}
                customSubmitValidation={(formData) => {
                    if (!formData.categoryId) return "Category is required";
                    return null;
                }}
                onModalOpen={(item, setFormData) => {
                    if (item) {
                        setFormData({
                            size: item.size,
                            name: item.name || "",
                            value: item.value,
                            categoryId: item.categoryId,
                            isActive: item.isActive,
                        });
                    }
                }}
                generateColumns={renderScreenSizeColumns(screenSizeDirectoryState)}
                filterLayoutClassName="md:grid-cols-3"
                filtersRenderer={
                    renderScreenSizeFilters(screenSizeDirectoryState)
                }
                formRenderer={renderScreenSizeForm(screenSizeDirectoryState)}
            />

            <CatalogDeleteModal
                isOpen={!!deletingScreenSize}
                itemName={deletingScreenSize?.size || ""}
                isDeleting={isDeleting}
                onClose={closeDelete}
                onConfirm={confirmDelete}
            />
        </>
    );
}
