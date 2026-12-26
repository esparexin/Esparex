"use client";
import type { Location } from "@/lib/api/user/locations";
import LocationSkeleton from "../LocationSkeleton";
import { MAX_DROPDOWN_RESULTS } from "../locationSelectorCore.helpers";
import { useLocationResultsView } from './useLocationResultsView';
import { renderLocationOptions, renderResultRows } from './RenderLocationOptions';

export function LocationResultsList(props: {
    flat?: boolean;
    query: string;
    suggestions?: ReturnType<typeof import("../useLocationSearch").useLocationSearch>["suggestions"];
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

    const { suggestions } = props;
    const recent = suggestions?.recentCount ?? 0;
    const group = (title: string, start: number, end: number) => end > start && (
        <div role="group" aria-label={title} className="flex flex-col">
            <span aria-hidden="true" className="px-2 py-1 text-caption font-semibold text-muted-foreground">{title}</span>
            {renderResultRows(useLocationResultsViewState, end, false, start)}
        </div>
    );
    const length = query.trim().length;
    const searching = length >= 2;
    const hasResults = searching && !props.isSearching && !searchError && !showSkeleton && locations.length > 0;
    const busy = searching ? props.isSearching : suggestions?.loading || suggestions?.statesLoading;
    return (
        <>
            <div className="flex flex-col" aria-busy={busy} role="listbox" id="location-results-listbox" aria-label="Location search results">
                {hasResults && renderResultRows(useLocationResultsViewState, MAX_DROPDOWN_RESULTS)}
                {suggestions && (props.flat ? renderResultRows(useLocationResultsViewState, MAX_DROPDOWN_RESULTS) : (
                    <>
                        {group("Recent Locations", 0, recent)}
                        {group("Nearby Locations", recent, locations.length)}
                    </>
                ))}
            </div>
            {length === 1 ? (
                <p className="p-3 text-center text-foreground-subtle text-caption">Type at least 2 characters to search...</p>
            ) : searching ? (
                props.isSearching && !showSkeleton ? (
                    <span role="status" className="sr-only">Searching locations</span>
                ) : showSkeleton ? (
                    <LocationSkeleton count={1} />
                ) : searchError ? (
                    renderLocationOptions(useLocationResultsViewState)
                ) : !hasResults && (
                    <p className="p-4 text-center text-foreground-subtle text-caption">No locations found.</p>
                )
            ) : suggestions?.statesLoading ? (
                <p role="status" className="p-2 text-caption">Loading regions…</p>
            ) : suggestions?.loading ? (
                <p role="status" className="p-2 text-caption text-muted-foreground">Finding nearby locations…</p>
            ) : suggestions?.failed ? (
                renderLocationOptions({
                    ...useLocationResultsViewState, locations: [],
                    searchError: { message: "Could not load nearby locations.", retryable: true },
                })
            ) : (!suggestions || !locations.length) && (
                <p className="p-3 text-center text-foreground-subtle text-caption" role="status">
                    Search for your city, area or district.
                </p>
            )}
        </>
    );
}
