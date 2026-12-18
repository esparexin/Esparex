"use client";
import { LISTING_TYPE } from "@esparex/contracts";
import { CatalogPageTemplate } from "@/components/catalog/CatalogPageTemplate";
import { adminCategorySchema } from "@/schemas/admin.schemas";
import { Category } from "@esparex/contracts";
import { useCategoryDirectory, type CategoryFormData, deriveSlug, isListingTypeValue } from './useCategoryDirectory';
import { renderCategoryColumns } from './RenderCategoryColumns';
import { renderCategoryFilters } from './RenderCategoryFilters';
import { renderCategoryForm } from './RenderCategoryForm';
import { renderCategoryDelete } from './RenderCategoryDelete';

export default function CategoriesTab() {
    const categoryDirectoryState = useCategoryDirectory();
    const { categories, loading, error, handleCreate, handleUpdate, pagination, replaceQueryState } = categoryDirectoryState;

    return (
        <>
            <CatalogPageTemplate<Category, CategoryFormData>
                isNested={true}
                title="Categories"
                description="Root device categories — the SSOT for Post Ad step 1, search filters, alert matching, and fraud detection. Every brand, model, and spare part is anchored to a category here."
                createLabel="Add Category"
                csvFileName="categories.csv"
                items={categories}
                loading={loading}
                error={error}
                pagination={pagination}
                setPage={(page) => replaceQueryState({ page: page > 1 ? page : null })}
                handleCreate={(data) => {
                    const payload: Record<string, unknown> = { ...data };
                    delete payload._editingSlug;
                    delete payload._editingId;
                    const rawPayload: unknown = payload;
                    return handleCreate(rawPayload as Parameters<typeof handleCreate>[0]);
                }}
                handleUpdate={(id, data) => {
                    const payload: Record<string, unknown> = { ...data };
                    delete payload._editingSlug;
                    delete payload._editingId;
                    const rawPayload: unknown = payload;
                    return handleUpdate(id, rawPayload as Parameters<typeof handleUpdate>[1]);
                }}
                defaultFormData={{
                    name: "",
                    isActive: true,
                    hasScreenSizes: false,
                    listingType: [LISTING_TYPE.AD],
                    _editingId: "",
                    _editingSlug: "",
                }}
                customSubmitValidation={(formData) => {
                    const slug = formData._editingSlug || deriveSlug(formData.name);
                    const validation = adminCategorySchema.safeParse({
                        name: formData.name,
                        slug,
                        listingType: formData.listingType,
                        hasScreenSizes: formData.hasScreenSizes,
                    });
                    if (!validation.success) return validation.error.issues[0]?.message || "Invalid form data";
                    if (formData.listingType.length === 0) return "At least one listing type is required";
                    return null;
                }}
                onModalOpen={(item, setFormData) => {
                    if (item) {
                        setFormData({
                            name: item.name,
                            isActive: item.isActive,
                            hasScreenSizes: item.hasScreenSizes || false,
                            listingType: Array.isArray(item.listingType)
                                ? item.listingType.filter(isListingTypeValue)
                                : [],
                            _editingId: item.id,
                            _editingSlug: item.slug,
                        });
                    }
                }}
                generateColumns={renderCategoryColumns(categoryDirectoryState)}
                filterLayoutClassName="md:grid-cols-3"
                filtersRenderer={
                    renderCategoryFilters(categoryDirectoryState)
                }
                formRenderer={renderCategoryForm()}
            />

            {renderCategoryDelete(categoryDirectoryState)}
        </>
    );
}
