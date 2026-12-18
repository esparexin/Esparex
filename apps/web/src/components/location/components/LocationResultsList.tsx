"use client";
import type { Location } from "@/lib/api/user/locations";
import LocationSkeleton from "../LocationSkeleton";
import { MAX_DROPDOWN_RESULTS } from "../locationSelectorCore.helpers";
import { useLocationResultsView } from './useLocationResultsView';
import { renderLocationOptions, renderResultRows } from './RenderLocationOptions';

export function LocationResultsList(props: {
    query: string;
    showSkeleton: boolean;
    searchError: { message: string; retryable?: boolean } | null;
    retryCount: number;
    locations: Location[];
    isSearching?: boolean;
    selectedIndex: number;
    selectedLocation?: import("@/types/location").AppLocation;
    onRetry: () => void;
    onSelect: (loc: Location) => void;
}) {
    const useLocationResultsViewState = useLocationResultsView(props);
    const {
        query, showSkeleton, searchError, locations,
    } = useLocationResultsViewState;

    return (
        <div className="py-1 flex flex-col gap-1" role="listbox" id="location-results-listbox" aria-label="Location search results">
            {query.trim().length === 1 ? (
                <div className="p-3 text-center text-foreground-subtle text-caption">
                    Type at least 2 characters to search...
                </div>
            ) : query.trim().length >= 2 ? (
                showSkeleton ? (
                    <LocationSkeleton count={4} />
                ) : searchError ? (
                    renderLocationOptions(useLocationResultsViewState)
                ) : locations.length > 0 ? (
                    <div className="flex flex-col gap-1">
                        <p className="text-tiny font-bold uppercase tracking-wider text-muted-foreground/80 px-3 pt-2 pb-0.5">Search Results</p>
                        {renderResultRows(useLocationResultsViewState, MAX_DROPDOWN_RESULTS)}
                    </div>
                ) : (
                    <div className="p-4 text-center text-foreground-subtle text-caption">
                        No locations found.
                    </div>
                )
            ) : (
                <p className="p-3 text-center text-foreground-subtle text-caption" role="status">
                    Search for your city, area or district.
                </p>
            )}
        </div>
    );
}
