"use client";
import { getPreferredScrollBehavior } from "@/lib/utils";
import { useEffect } from "react";
import type { Location } from "@/lib/api/user/locations";

export function useLocationResultsView({
    query,
    showSkeleton,
    searchError,
    retryCount,
    locations,
    isSearching: _isSearching,
    selectedIndex,
    selectedLocation,
    onRetry,
    onSelect,
}: {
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

    useEffect(() => {
        if (selectedIndex < 0) return;
        const optionId = `location-option-${selectedIndex}`;
        const el = document.getElementById(optionId) || document.getElementById(`location-fallback-option-${selectedIndex}`);
        if (el) {
            el.scrollIntoView({ block: "nearest", behavior: getPreferredScrollBehavior() });
        }
    }, [selectedIndex, query]);

    const isCurrentLocation = (candidate: Location) => {
        const selectedId = selectedLocation?.locationId || selectedLocation?.id;
        return Boolean(selectedId && selectedId === (candidate.locationId || candidate.id));
    };

    return {
        query, showSkeleton, searchError, retryCount, locations, selectedIndex, onRetry, onSelect,
        isCurrentLocation,
    };
}
