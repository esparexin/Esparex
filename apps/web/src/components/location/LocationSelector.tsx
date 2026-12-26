"use client";
import { LocationRegions } from "./components/LocationRegions";
import { LocationSelectorPanel } from "./components/LocationSelectorPanel";
import { LocationSelectorDropdown } from "./components/LocationSelectorDropdown";
import { type LocationSelectorProps, useLocationPicker } from './useLocationPicker';
import { useLocationNavigation } from './UseLocationNavigation';

export default function LocationSelector(props: LocationSelectorProps) {
    const locationPickerState = useLocationPicker(props);
    const locationNavigationState = useLocationNavigation(locationPickerState);
    const {
        error, disabled, className, onClose, isPanel, location, query, setQuery, isOpen, setIsOpen,
        selectedIndex, selectedLabel, hasSelection, inputRef, searchApi, handleSelect,
    } = locationPickerState;
    const {
        handleKeyDown, handleClear, handleSelectedFieldActivate, handleClearQuery, handlePanelDetect,
        renderResults,
    } = locationNavigationState;

    if (isPanel) {
        return (
            <LocationSelectorPanel
                active={isOpen}
                onActiveChange={setIsOpen}
                className={className}
                onClose={onClose}
                isDetecting={searchApi.isDetecting}
                successFeedback={searchApi.successFeedback}
                detectFeedback={searchApi.detectFeedback}
                handlePanelDetect={handlePanelDetect}
                location={location}
                selectedIndex={selectedIndex}
                query={query}
                setQuery={setQuery}
                disabled={disabled}
                isSearching={searchApi.isSearching}
                handleClearQuery={handleClearQuery}
                onKeyDown={handleKeyDown}
            >
                {isOpen ? renderResults(true) : (
                    <LocationRegions onSelect={handleSelect} onClose={onClose}>
                        {renderResults()}
                    </LocationRegions>
                )}
            </LocationSelectorPanel>
        );
    }

    return (
        <LocationSelectorDropdown
            inputRef={inputRef}
            hasSelection={hasSelection}
            selectedLabel={selectedLabel}
            query={query}
            setQuery={setQuery}
            isOpen={isOpen}
            setIsOpen={setIsOpen}
            selectedIndex={selectedIndex}
            disabled={disabled}
            error={error}
            className={className}
            isSearching={searchApi.isSearching}
            isDetecting={searchApi.isDetecting}
            detectFeedback={searchApi.detectFeedback}
            handleClear={handleClear}
            handleSelectedFieldActivate={handleSelectedFieldActivate}
            handleKeyDown={handleKeyDown}
            onDetect={() => void searchApi.handleDetect(() => setIsOpen(false))}
        >
            {renderResults()}
        </LocationSelectorDropdown>
    );
}
