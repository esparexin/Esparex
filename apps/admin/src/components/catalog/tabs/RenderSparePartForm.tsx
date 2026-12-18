"use client";
import { LISTING_TYPE } from "@esparex/contracts";
import { CatalogBoundNameCategoryFields } from "@/components/catalog/CatalogNameCategoryFields";
import { CatalogActiveCheckboxField } from "@/components/catalog/primitives";
import { buildSpareCategoryDisplayRows } from "@/components/catalog/catalogDomainUtils";
import { SparePart } from "@esparex/contracts";
import { useSparePartDirectory, type SparePartFormData } from './useSparePartDirectory';

export function renderSparePartForm(sparePartDirectoryState: NonNullable<ReturnType<typeof useSparePartDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<SparePart, SparePartFormData>['formRenderer']> {
    const { categories, assignableSpareCategories, assignableSpareCategoryIds } = sparePartDirectoryState;
    return function SparePartForm(formData, setFormData) {
                    const displayCategories = buildSpareCategoryDisplayRows(
                        categories,
                        assignableSpareCategories,
                        formData.categoryIds,
                        assignableSpareCategoryIds
                    );

                    return (
                        <>
                            <CatalogBoundNameCategoryFields
          formData={formData}
          setFormData={setFormData}
          nameLabel="Part Name"
          namePlaceholder="e.g. Battery"
          categoryLabel="Associated Categories"
          categoryLayout="list"
          categoryOptions={displayCategories.map((category) => ({
              id: category.id,
              name: category.name,
              hint: category.errorHint,
              tone: category.isInvalid ? "danger" : "default",
              title: category.isInvalid ? "This category is inactive or invalid for spare parts" : undefined,
          }))}
          categoryFooter={
              formData.categoryIds.some((id) => !assignableSpareCategoryIds.has(id)) ? (
                  <p className="text-tiny text-destructive font-bold animate-pulse">
                      * Please uncheck red-highlighted categories to save changes.
                  </p>
              ) : null
          }
                            />

                            <div className="space-y-1.5">
          <label className="text-tiny font-bold text-foreground-tertiary uppercase tracking-wider">
              Visible In
          </label>
          <div className="flex gap-4 p-3 bg-muted/20 border border-border rounded-lg">
              {[
                  { id: LISTING_TYPE.AD, label: "Device Ad Flow" },
                  { id: LISTING_TYPE.SPARE_PART, label: "Spare Parts Marketplace" },
              ].map((listingType) => (
                  <label key={listingType.id} className="flex items-center gap-2 cursor-pointer group">
                      <input
                          type="checkbox"
                          className="w-4 h-4 rounded text-primary border-input focus-visible:ring-2 focus-visible:ring-primary/40"
                          checked={formData.listingType.includes(listingType.id as "ad" | "spare_part")}
                          onChange={() => {
                              setFormData((prev) => ({
                                  ...prev,
                                  listingType: prev.listingType.includes(listingType.id as "ad" | "spare_part")
                                      ? prev.listingType.filter((item) => item !== listingType.id)
                                      : [...prev.listingType, listingType.id as "ad" | "spare_part"],
                              }));
                          }}
                      />
                      <span className="text-body font-medium text-foreground-secondary group-hover:text-primary transition-colors">
                          {listingType.label}
                      </span>
                  </label>
              ))}
          </div>
          {formData.listingType.length === 0 ? (
              <p className="text-tiny font-bold italic text-warning">
                  * No visibility selected will hide this part from all workflows.
              </p>
          ) : null}
                            </div>

                            <div className="space-y-1">
          <label className="text-caption font-bold text-foreground-tertiary uppercase tracking-wider">Status</label>
          <CatalogActiveCheckboxField
              checked={formData.isActive}
              onChange={(checked) => setFormData((prev) => ({ ...prev, isActive: checked }))}
              label={
                  <div className="flex flex-col">
                      <span className="text-body font-semibold">Active Status</span>
                      <span className="text-tiny text-foreground-tertiary font-medium">Inactive parts are hidden from the public catalog and ad creation steps.</span>
                  </div>
              }
          />
                            </div>
                        </>
                    );
    };
}
