"use client";
import { CatalogSearchAndCategoryFilters, CatalogSelectFilter } from "@/components/catalog/primitives";
import { useSparePartDirectory } from './useSparePartDirectory';

export function renderSparePartFilters(sparePartDirectoryState: NonNullable<ReturnType<typeof useSparePartDirectory>>) {
    const { initialCategoryId, initialIsActive, categories, searchInput, setSearchInput, replaceQueryState } = sparePartDirectoryState;
    return (
        <>
            <CatalogSearchAndCategoryFilters
                searchValue={searchInput}
                onSearchChange={setSearchInput}
                searchPlaceholder="Search parts catalog..."
                categories={categories}
                categoryValue={initialCategoryId}
                onCategoryChange={(categoryId) =>
                    replaceQueryState({
                        categoryId: categoryId !== "all" ? categoryId : null,
                        page: null,
                    })
                }
            />
            <CatalogSelectFilter
                value={initialIsActive}
                onChange={(isActive) =>
                    replaceQueryState({
                        isActive: isActive !== "all" ? isActive : null,
                        page: null,
                    })
                }
                options={[
                    { value: "all", label: "All Status" },
                    { value: "true", label: "Active" },
                    { value: "false", label: "Inactive (Hidden)" },
                ]}
            />
        </>
    );
}
