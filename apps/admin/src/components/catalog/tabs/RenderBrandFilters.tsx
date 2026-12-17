"use client";
import { CatalogSelectFilter, CatalogSearchAndCategoryFilters } from "@/components/catalog/primitives";
import { useBrandDirectory } from './useBrandDirectory';

export function renderBrandFilters(brandDirectoryState: NonNullable<ReturnType<typeof useBrandDirectory>>) {
    const {
        initialCategoryId, initialStatus, searchInput, setSearchInput, replaceQueryState,
        categoryOptions,
    } = brandDirectoryState;
    return (
        <>
            <CatalogSearchAndCategoryFilters
                searchValue={searchInput}
                searchPlaceholder="Search brands..."
                onSearchChange={setSearchInput}
                categories={categoryOptions}
                categoryValue={initialCategoryId}
                onCategoryChange={(categoryId) =>
                    replaceQueryState({
                        categoryId: categoryId !== "all" ? categoryId : null,
                        page: null,
                    })
                }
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
                    { value: "live", label: "Live Only" },
                    { value: "inactive", label: "Inactive Only" },
                    { value: "pending", label: "Pending Only" },
                    { value: "rejected", label: "Rejected Only" },
                ]}
            />
        </>
    );
}
