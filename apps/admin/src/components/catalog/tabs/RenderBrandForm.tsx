"use client";
import { CatalogBoundNameCategoryFields } from "@/components/catalog/CatalogNameCategoryFields";
import { CatalogActiveCheckboxField, CatalogArchivedCategoryNotice } from "@/components/catalog/primitives";
import { Brand } from "@esparex/contracts";
import { useBrandDirectory } from './useBrandDirectory';

export function renderBrandForm(brandDirectoryState: NonNullable<ReturnType<typeof useBrandDirectory>>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Brand, { name: string; categoryIds: string[]; isActive: boolean }>['formRenderer']> {
    const { categoryOptions, archivedCategoryCount } = brandDirectoryState;
    return function BrandForm(formData, setFormData) {
        return (
                    <>
                        <CatalogBoundNameCategoryFields
                            formData={formData}
                            setFormData={setFormData}
                            nameLabel="Brand Name"
                            namePlaceholder="e.g. Samsung"
                            categoryLabel="Assigned Categories"
                            categoryOptions={categoryOptions}
                            categoryNotice={
          <CatalogArchivedCategoryNotice
              archivedCategoryCount={archivedCategoryCount}
              suffix="Select active categories and save to clean up the brand."
          />
                            }
                        />
                        <CatalogActiveCheckboxField
                            checked={formData.isActive}
                            onChange={(isActive) => setFormData((prev) => ({ ...prev, isActive }))}
                            label="Active Status"
                        />
                    </>
        );
    };
}
