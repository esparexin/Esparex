"use client";
import { CatalogActiveStatusFilter, CatalogSearchInput } from "@/components/catalog/primitives";
import { useCategoryDirectory } from './useCategoryDirectory';

export function renderCategoryFilters(categoryDirectoryState: NonNullable<ReturnType<typeof useCategoryDirectory>>) {
    const { initialStatus, searchInput, setSearchInput, replaceQueryState } = categoryDirectoryState;
    return (
        <>
            <CatalogSearchInput
                value={searchInput}
                placeholder="Search categories..."
                onChange={setSearchInput}
            />
            <CatalogActiveStatusFilter
                value={initialStatus}
                onChange={(status) =>
                    replaceQueryState({
                        status: status !== "all" ? status : null,
                        page: null,
                    })
                }
            />
        </>
    );
}
