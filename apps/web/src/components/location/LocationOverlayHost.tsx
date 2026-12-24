"use client";
import { focusSheetInput } from "@/hooks/useVisualViewport";

import { useState, useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { useIsMobile } from "@/hooks/useMobile";
import LocationSelector from "@/components/location/LocationSelector";
import { Sheet, SheetContent, SheetDescription, SheetTitle, Z_INDEX } from "@esparex/ui";
import { useDismissableLayer } from "@/hooks/useDismissableLayer";
import { LocationResultsList } from "@/components/location/components/LocationResultsList";
import type { useLocationSearch } from "@/components/location/useLocationSearch";
import { useLocationData } from "@/context/LocationContext";
import { useBottomSheetManager } from "@/context/BottomSheetManagerContext";
import type { Location } from "@/lib/api/user/locations";

interface LocationOverlayHostProps {
    isOpen: boolean;
    onClose: () => void;
    /** Only used for desktop dropdown positioning */
    containerRef: RefObject<HTMLDivElement | null>;
    locationQuery?: string;
    desktopSearchApi: ReturnType<typeof useLocationSearch>;
    selectedIndex: number;
    handleSelect: (loc: Location) => void;
}

/**
 * LocationOverlayHost: single overlay owner; mobile Sheet vs desktop dropdown share useLocationSearch + LocationResultsList parity.
 */
export function LocationOverlayHost({
    isOpen,
    onClose,
    containerRef,
    locationQuery = "",
    desktopSearchApi, selectedIndex, handleSelect,
}: LocationOverlayHostProps) {
    // responsive-exception: dynamic sheet-vs-dropdown routing (layout itself is single-instance CSS).
    const isMobile = useIsMobile(isOpen);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { location } = useLocationData();
    const { activeSheetId, registerSheet, unregisterSheet, openSheet, closeSheet } = useBottomSheetManager();
    const onCloseRef = useRef(onClose);
    useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

    // Register the location sheet on mount
    useEffect(() => {
        registerSheet("location", { onClose: () => onCloseRef.current() });
        return () => unregisterSheet("location");
    }, [registerSheet, unregisterSheet]);

    // Synchronize BottomSheetManager when isOpen changes on mobile
    useEffect(() => {
        if (!isMobile) return;
        if (isOpen) openSheet("location");
        else closeSheet("location");
    }, [isMobile, isOpen, openSheet, closeSheet]);

    // Anchor position for the desktop dropdown — anchored flush 2px below input bounds with matched width.
    const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
    useEffect(() => {
        if (!isOpen || isMobile) return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
            setDropdownStyle({
                position: "fixed",
                top: rect.bottom + 2,
                left: rect.left,
                width: rect.width,
            });
        }
    }, [isOpen, isMobile, containerRef]);

    useDismissableLayer({
        isOpen: isOpen && !isMobile,
        containerRef: [containerRef, dropdownRef],
        onDismiss: onClose,
    });

    if (!isOpen) return null;

    const isMobileSheetActive = activeSheetId === "location";

    // Mobile View: Visual-viewport-aware bottom sheet drawer (controlled by BottomSheetManager)
    if (isMobile) {
        if (!isMobileSheetActive) return null;
        return (
            <Sheet open={true} onOpenChange={(open) => { if (!open) { closeSheet("location"); onClose(); } }}>
                <SheetContent
                    side="bottom"
                    hideClose
                    onOpenAutoFocus={focusSheetInput}
                    data-keyboard-anchor="bottom"
                    className="location-sheet transition-none !animate-none h-auto max-h-[min(480px,calc(var(--visual-viewport-height,100dvh)-1rem))] overflow-hidden rounded-t-2xl border-t-0 p-0 shadow-2xl mx-auto max-w-sm sm:max-w-lg w-full sm:max-h-[min(520px,calc(var(--visual-viewport-height,100dvh)-2rem))]"
                >
                    <SheetTitle className="sr-only">Select Location</SheetTitle>
                    <SheetDescription className="sr-only">Choose your city</SheetDescription>
                    <LocationSelector variant="panel" className="location-panel" onClose={() => { closeSheet("location"); onClose(); }} />
                </SheetContent>
            </Sheet>
        );
    }

    // Desktop View: Pure city suggestions list dropdown anchored flush below header input
    return (
        <div
            ref={dropdownRef}
            /* design-token-ignore: dynamic anchored dropdown positioning */
            style={{ zIndex: Z_INDEX.userHeaderDropdown, ...dropdownStyle }} /* design-token-ignore: dynamic anchored dropdown positioning */
            className="max-h-[min(380px,65vh)] bg-popover border border-border rounded-xl shadow-md overflow-hidden flex flex-col overscroll-contain"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-1.5 focus:outline-none">
                <LocationResultsList
                    query={locationQuery}
                    showSkeleton={desktopSearchApi.showSkeleton}
                    searchError={desktopSearchApi.searchError}
                    retryCount={desktopSearchApi.retryCount}
                    locations={desktopSearchApi.locations}
                    isSearching={desktopSearchApi.isSearching}
                    selectedIndex={selectedIndex}
                    selectedLocation={location}
                    onRetry={desktopSearchApi.handleRetry}
                    onSelect={handleSelect}
                />
            </div>
        </div>
    );
}