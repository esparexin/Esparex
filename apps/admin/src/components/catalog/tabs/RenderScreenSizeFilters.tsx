"use client";
import { CatalogSearchAndCategoryFilters } from "@/components/catalog/primitives";
import { useScreenSizeDirectory } from './useScreenSizeDirectory';

export function renderScreenSizeFilters(screenSizeDirectoryState: NonNullable<ReturnType<typeof useScreenSizeDirectory>>) {
    const {
        initialCategoryId, initialStatus, searchInput, setSearchInput, replaceQueryState,
        categoryOptions,
    } = screenSizeDirectoryState;
    return (
        <CatalogSearchAndCategoryFilters
            searchValue={searchInput}
            searchPlaceholder="Search screen sizes..."
            onSearchChange={setSearchInput}
            categories={categoryOptions}
            categoryValue={initialCategoryId}
            onCategoryChange={(categoryId) =>
                replaceQueryState({
                    categoryId: categoryId !== "all" ? categoryId : null,
                    page: null,
                })
            }
            withCategoryFilterIcon
            statusValue={initialStatus}
            onStatusChange={(status) =>
                replaceQueryState({
                    status: status !== "all" ? status : null,
                    page: null,
                })
            }
        />
    );
}
