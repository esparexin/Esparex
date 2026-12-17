"use client";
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
    selectedCityName,
    onRetry,
    onSelect,
    getLocationPrimaryLabel,
    getLocationSecondaryLabel,
}: {
    query: string;
    showSkeleton: boolean;
    searchError: { message: string; retryable?: boolean } | null;
    retryCount: number;
    locations: Location[];
    isSearching?: boolean;
    selectedIndex: number;
    selectedCityName?: string;
    onRetry: () => void;
    onSelect: (loc: Location) => void;
    getLocationPrimaryLabel: (loc: Location) => string;
    getLocationSecondaryLabel: (loc: Location) => string;
}) {

    useEffect(() => {
        if (selectedIndex < 0) return;
        const optionId = query ? `location-option-${selectedIndex}` : `popular-option-${selectedIndex}`;
        const el = document.getElementById(optionId) || document.getElementById(`location-fallback-option-${selectedIndex}`);
        if (el) {
            el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
    }, [selectedIndex, query]);

    const isCurrentCity = (cityName?: string) => {
        if (!cityName || !selectedCityName) return false;
        return cityName.trim().toLowerCase() === selectedCityName.trim().toLowerCase();
    };

    return {
        query, showSkeleton, searchError, retryCount, locations, selectedIndex, onRetry, onSelect,
        getLocationPrimaryLabel, getLocationSecondaryLabel, isCurrentCity,
    };
}
