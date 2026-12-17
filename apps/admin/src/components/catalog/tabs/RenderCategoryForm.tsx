"use client";
import { CatalogCheckboxCard, CatalogCheckboxGroupField, CatalogTextInputField } from "@/components/catalog/primitives";
import { Category } from "@esparex/contracts";
import { type CategoryFormData, deriveSlug, listingTypeOptions, isListingTypeValue } from './useCategoryDirectory';

export function renderCategoryForm(): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Category, CategoryFormData>['formRenderer']> {

    return function CategoryForm(formData, setFormData, isEditing) {
                    return (
                        <>
                            <CatalogTextInputField
          label="Category Name"
          placeholder="e.g. Smartphones"
          value={formData.name}
          maxLength={50}
          onChange={(name) => setFormData((prev) => ({ ...prev, name }))}
                            />

                            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
          <p className="text-tiny font-medium uppercase tracking-wider text-foreground-subtle">URL Slug</p>
          <p className="mt-0.5 font-mono text-body text-foreground-secondary break-all">
              {isEditing && formData._editingSlug
                  ? formData._editingSlug
                  : deriveSlug(formData.name) || "auto-generated from name"}
          </p>
          {isEditing && (
              <p className="mt-1 text-tiny text-warning">
                  ⚠ Slug is fixed on create. Changing name will not change the slug.
              </p>
          )}
                            </div>

                            <CatalogCheckboxGroupField
          label="Listing Types"
          options={listingTypeOptions}
          selectedValues={formData.listingType}
          onChange={(listingType) =>
              setFormData((prev) => ({
                  ...prev,
                  listingType: listingType.filter(isListingTypeValue),
              }))
          }
                            />

                            <div className="grid grid-cols-2 gap-4">
          <CatalogCheckboxCard
              checked={formData.isActive}
              onChange={(isActive) => setFormData((prev) => ({ ...prev, isActive }))}
              label="Active"
          />

          <CatalogCheckboxCard
              checked={formData.hasScreenSizes}
              onChange={(hasScreenSizes) => setFormData((prev) => ({ ...prev, hasScreenSizes }))}
              label="Screen Sizes"
          />
                            </div>
                        </>
                    );
    };
}
