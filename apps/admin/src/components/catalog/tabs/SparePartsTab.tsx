"use client";
import { LISTING_TYPE } from "@esparex/contracts";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { getEntityCategoryIds, validateRequiredCategoryIds } from "@/components/catalog/catalogDomainUtils";
import { SparePart } from "@esparex/contracts";
import { useSparePartDirectory, type SparePartFormData, isSparePartListingType } from './useSparePartDirectory';
import { renderSparePartColumns } from './RenderSparePartColumns';
import { renderSparePartFilters } from './RenderSparePartFilters';
import { renderSparePartForm } from './RenderSparePartForm';
import { renderPartDeletion } from './RenderPartDeletion';

export default function SparePartsTab() {
    const sparePartDirectoryState = useSparePartDirectory();
    const {
        parts, loading, error, handleCreate, handleUpdate, pagination, assignableSpareCategoryIds,
        replaceQueryState,
    } = sparePartDirectoryState;

    return (
        <>
            <CatalogPageTemplate<SparePart, SparePartFormData>
                isNested={true}
                title="Spare Parts"
                description="Global master list of spare parts — the SSOT for Post Ad Power-Off flow, spare parts marketplace, and repair service linking."
                createLabel="Add Master Part"
                csvFileName="spare-parts-catalog.csv"
                items={parts}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={handleCreate}
                handleUpdate={handleUpdate}
                defaultFormData={{
                    name: "",
                    categoryIds: [],
                    listingType: [LISTING_TYPE.SPARE_PART],
                    isActive: true,
                    sortOrder: 0,
                }}
                customSubmitValidation={(formData) => {
                    const categoryError = validateRequiredCategoryIds(formData.categoryIds);
                    if (categoryError) return categoryError;
                    const hasInactiveCategory = formData.categoryIds.some((categoryId) => !assignableSpareCategoryIds.has(categoryId));
                    if (hasInactiveCategory) {
                        return "Invalid or inactive categories cannot be assigned. Please uncheck categories marked with errors.";
                    }
                    return null;
                }}
                onModalOpen={(item, setFormData) => {
                    if (item) {
                        setFormData({
                            name: item.name,
                            categoryIds: getEntityCategoryIds(item),
                            listingType: (Array.isArray(item.listingType)
                                ? item.listingType.filter(isSparePartListingType)
                                : [LISTING_TYPE.SPARE_PART]) as ("ad" | "spare_part")[],
                            isActive: item.isActive !== false,
                            sortOrder: item.sortOrder || 0,
                        });
                    }
                }}
                generateColumns={renderSparePartColumns(sparePartDirectoryState)}
                filterLayoutClassName="md:grid-cols-3"
                filtersRenderer={
                    renderSparePartFilters(sparePartDirectoryState)
                }
                formRenderer={renderSparePartForm(sparePartDirectoryState)}
            />

            {renderPartDeletion(sparePartDirectoryState)}
        </>
    );
}
