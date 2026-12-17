"use client";
import { useCallback } from "react";
import { getLocationPrimaryLabel, getLocationSecondaryLabel } from "./locationSelectorCore.helpers";
import { LocationResultsList, POPULAR_CITIES } from "./components/LocationResultsList";
import { useLocationPicker } from './useLocationPicker';

export function useLocationNavigation(locationPickerState: ReturnType<typeof useLocationPicker>) {
    const {
        onLocationSelect, disabled, onClose, isPanel, location, query, setQuery, isOpen, setIsOpen,
        selectedIndex, setSelectedIndex, setSelectedLabel, hasSelection, setHasSelection, inputRef,
        manuallyClearedRef, searchApi, handleSelect,
    } = locationPickerState;

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        const activeList = query.trim() ? searchApi.locations : POPULAR_CITIES;
        const isInteractionActive = isPanel || (isOpen && !hasSelection);
        if (!isInteractionActive || activeList.length === 0) return;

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
            case "Escape":
                e.preventDefault();
                if (isPanel) {
                    onClose?.();
                } else {
                    setIsOpen(false);
                }
                break;
        }
    }, [setIsOpen, setSelectedIndex, handleSelect, isPanel, isOpen, hasSelection, onClose, query, searchApi.locations, selectedIndex]);

    const handleClear = useCallback(() => {
        manuallyClearedRef.current = true;
        setSelectedLabel("");
        setHasSelection(false);
        setQuery("");
        setIsOpen(true);
        searchApi.clearSearchSession();
        onLocationSelect?.(null);
        setTimeout(() => inputRef.current?.focus(), 50);
    }, [inputRef, manuallyClearedRef, setHasSelection, setIsOpen, setQuery, setSelectedLabel, searchApi, onLocationSelect]);

    const handleSelectedFieldActivate = useCallback(() => {
        if (!hasSelection || disabled) return;
        handleClear();
    }, [hasSelection, disabled, handleClear]);

    const handleClearQuery = useCallback(() => setQuery(""), [setQuery]);

    const handlePanelDetect = useCallback(() => { void searchApi.handleDetect(); }, [searchApi]);

    const renderResults = () => (
        <LocationResultsList
            query={query}
            showSkeleton={searchApi.showSkeleton}
            searchError={searchApi.searchError}
            retryCount={searchApi.retryCount}
            locations={searchApi.locations}
            isSearching={searchApi.isSearching}
            selectedIndex={selectedIndex}
            selectedCityName={location?.city || location?.name}
            onRetry={searchApi.handleRetry}
            onSelect={(loc) => void handleSelect(loc)}
            getLocationPrimaryLabel={getLocationPrimaryLabel}
            getLocationSecondaryLabel={getLocationSecondaryLabel}
        />
    );

    return {
        handleKeyDown, handleClear, handleSelectedFieldActivate, handleClearQuery, handlePanelDetect,
        renderResults,
    };
}
