"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useLocationStatus, useLocationDispatch, useLocationData } from "@/context/LocationContext";
import type { Location } from "@/lib/api/user/locations";
import { normalizeLocationName } from "@/lib/location/locationService";
import { type SelectorVariant, toFinalSelectedLocation } from "./locationSelectorCore.helpers";
import { useLocationSearch } from "./useLocationSearch";

type SnappedLocation = Location & { isSnapped?: boolean };

export interface LocationSelectorProps {
    variant: SelectorVariant;
    mode?: "search" | "profile" | "postAd";
    onLocationSelect?: (loc: Location | null) => void;
    currentDisplay?: string;
    error?: string;
    disabled?: boolean;
    className?: string;
    onClose?: () => void;
}

export function useLocationPicker({
    variant,
    mode = "search",
    onLocationSelect,
    currentDisplay,
    error,
    disabled,
    className,
    onClose,
}: LocationSelectorProps) {

    const isPanel = variant === "panel";
    const { detectError } = useLocationStatus();
    const { setManualLocation } = useLocationDispatch();
    const { location } = useLocationData();

    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [selectedLabel, setSelectedLabel] = useState(currentDisplay || "");
    const [hasSelection, setHasSelection] = useState(Boolean(currentDisplay));

    const inputRef = useRef<HTMLInputElement>(null);
    const manuallyClearedRef = useRef(false);

    const applySelection = useCallback((loc: Location, source: "manual" | "gps" = "manual") => {
        manuallyClearedRef.current = false;
        if (!isPanel) {
            const rawLabel = normalizeLocationName(loc.display || loc.name || loc.city);
            const prefix = (loc as SnappedLocation).isSnapped ? "~ " : "";
            setSelectedLabel(`${prefix}${rawLabel}`);
            setHasSelection(true);
            setIsOpen(false);
        }
        setQuery("");
        onLocationSelect?.(loc);

        if (mode === "postAd") return;

        const targetSource = source === "gps" ? "auto" : "manual";

        setManualLocation(loc, {
            persistProfile: mode === "profile", logSelectionAnalytics: mode === "search", source: targetSource,
        });
    }, [isPanel, mode, onLocationSelect, setManualLocation]);

    const searchApi = useLocationSearch({ isOpen, isPanel, query, onApplySelection: applySelection, onClose });

    useEffect(() => {
        if (!detectError) return;
        void (async () => { searchApi.setDetectFeedback(detectError); })();
    }, [detectError, searchApi]);

    useEffect(() => {
        if (isPanel || manuallyClearedRef.current) return;

        void (async () => {
            if (currentDisplay) {
                setSelectedLabel(currentDisplay);
                setHasSelection(true);
            } else if (!currentDisplay && !isOpen && !query) {
                setSelectedLabel("");
                setHasSelection(false);
            }
        })();
    }, [currentDisplay, isOpen, isPanel, query]);

    useEffect(() => {
        const interactionOpen = isPanel || isOpen;
        if (!interactionOpen) return;
        void (async () => { setSelectedIndex(-1); })();
    }, [isOpen, isPanel, query]);

    const handleSelect = useCallback(async (loc: Location) => {
        searchApi.setIsSearching(true);
        try {
            const finalLoc = toFinalSelectedLocation(loc);
            applySelection(finalLoc, "manual");
            if (isPanel) {
                onClose?.();
            }
        } finally {
            searchApi.setIsSearching(false);
        }
    }, [applySelection, isPanel, onClose, searchApi]);

    return {
        onLocationSelect, error, disabled, className, onClose, isPanel, location, query, setQuery,
        isOpen, setIsOpen, selectedIndex, setSelectedIndex, selectedLabel, setSelectedLabel,
        hasSelection, setHasSelection, inputRef, manuallyClearedRef, searchApi, handleSelect,
    };
}
