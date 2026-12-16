"use client";
import { CatalogActiveStatusFilter, CatalogSearchInput, CatalogSelectFilter } from "@/components/catalog/primitives";
import { useLocationDirectory } from './useLocationDirectory';

export function renderLocationFilters(locationDirectoryState: ReturnType<typeof useLocationDirectory>) {
    const { searchInput, setSearchInput, filters, states, replaceQueryState } = locationDirectoryState;
    return (
        <>
            <CatalogSearchInput
                className="col-span-1 md:col-span-2"
                value={searchInput}
                placeholder="Search location name or slug..."
                onChange={setSearchInput}
            />
            <CatalogActiveStatusFilter
                withFilterIcon
                value={filters.status ?? "all"}
                onChange={(status) =>
                    replaceQueryState({ status: status === "all" ? null : status, page: null })
                }
            />
            <CatalogSelectFilter
                value={filters.state ?? "all"}
                onChange={(state) =>
                    replaceQueryState({ state: state === "all" ? null : state, page: null })
                }
                options={[
                    { value: "all", label: "All States" },
                    ...states.map((state) => ({ value: state, label: state })),
                ]}
            />
            <CatalogSelectFilter
                value={filters.level ?? "all"}
                onChange={(level) =>
                    replaceQueryState({ level: level === "all" ? null : level, page: null })
                }
                options={[
                    { value: "all", label: "All Levels" },
                    { value: "state", label: "State" },
                    { value: "city", label: "City" },
                    { value: "area", label: "Area" },
                ]}
            />
        </>
    );
}
