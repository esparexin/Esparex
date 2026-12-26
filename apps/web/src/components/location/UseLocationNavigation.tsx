"use client";
import { flushSync } from "react-dom";
import { useCallback } from "react";
import type { Location } from "@/lib/api/user/locations";
import { MAX_DROPDOWN_RESULTS } from "./locationSelectorCore.helpers";
import { LocationResultsList } from "./components/LocationResultsList";
import { useLocationPicker } from './useLocationPicker';

export function handleLocationOptionKey(
    e: React.KeyboardEvent,
    { query, searchApi, selectedIndex, setSelectedIndex }: Pick<ReturnType<typeof useLocationPicker>,
        "query" | "searchApi" | "selectedIndex" | "setSelectedIndex">,
    handleSelect: (loc: Location) => void,
) {
    const activeList = searchApi.suggestions || (query.trim().length >= 2 && !searchApi.isSearching && !searchApi.searchError)
        ? searchApi.locations.slice(0, MAX_DROPDOWN_RESULTS) : [];
    if (activeList.length === 0) return;
    switch (e.key) {
        case "ArrowDown":
            e.preventDefault();
            setSelectedIndex((prev) => (prev < activeList.length - 1 ? prev + 1 : prev));
            break;
        case "ArrowUp":
            e.preventDefault();
            setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
            break;
        case "Home":
            e.preventDefault();
            setSelectedIndex(0);
            break;
        case "End":
            e.preventDefault();
            setSelectedIndex(activeList.length - 1);
            break;
        case "Enter":
            if (selectedIndex >= 0 && activeList[selectedIndex]) {
                e.preventDefault();
                void handleSelect(activeList[selectedIndex]);
            }
            break;
    }
}

export function useLocationNavigation(locationPickerState: ReturnType<typeof useLocationPicker>) {
    const {
        onLocationSelect, disabled, onClose, isPanel, location, query, setQuery, isOpen, setIsOpen,
        selectedIndex, setSelectedIndex, setSelectedLabel, hasSelection, setHasSelection, inputRef,
        manuallyClearedRef, searchApi, handleSelect,
    } = locationPickerState;

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        const isInteractionActive = isPanel || (isOpen && !hasSelection);
        if (!isInteractionActive) return;
        if (e.key === "Escape") {
            e.preventDefault();
            if (isPanel) onClose?.();
            else setIsOpen(false);
            return;
        }
        handleLocationOptionKey(e, { query, searchApi, selectedIndex, setSelectedIndex }, handleSelect);
    }, [setIsOpen, setSelectedIndex, handleSelect, isPanel, isOpen, hasSelection, onClose, query, searchApi, selectedIndex]);

    const handleClear = useCallback(() => {
        manuallyClearedRef.current = true;
        setSelectedLabel("");
        // Make the control editable within the original tap before requesting focus.
        flushSync(() => setHasSelection(false));
        setQuery("");
        setIsOpen(true);
        searchApi.clearSearchSession();
        onLocationSelect?.(null);
        inputRef.current?.focus({ preventScroll: true });
    }, [inputRef, manuallyClearedRef, setHasSelection, setIsOpen, setQuery, setSelectedLabel, searchApi, onLocationSelect]);

    const handleSelectedFieldActivate = useCallback(() => {
        if (!hasSelection || disabled) return;
        handleClear();
    }, [hasSelection, disabled, handleClear]);

    const handleClearQuery = useCallback(() => setQuery(""), [setQuery]);

    const handlePanelDetect = useCallback(() => { void searchApi.handleDetect(); }, [searchApi]);

    const renderResults = (flat = false) => (
        <LocationResultsList
            flat={flat}
            query={query}
            showSkeleton={searchApi.showSkeleton}
            searchError={searchApi.searchError}
            retryCount={searchApi.retryCount}
            suggestions={searchApi.suggestions}
            locations={searchApi.locations}
            isSearching={searchApi.isSearching}
            selectedIndex={selectedIndex}
            selectedLocation={location}
            onRetry={searchApi.handleRetry}
            onSelect={(loc) => void handleSelect(loc)}
        />
    );

    return {
        handleKeyDown, handleClear, handleSelectedFieldActivate, handleClearQuery, handlePanelDetect,
        renderResults,
    };
}
