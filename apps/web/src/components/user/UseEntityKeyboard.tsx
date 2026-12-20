"use client";
import { getPreferredScrollBehavior } from "@/lib/utils";
import { useEffect } from "react";
import { DesktopDropdownPortal } from "./DesktopDropdownPortal";
import { useEntitySelection } from './useEntitySelection';

export function useEntityKeyboard<T>(entitySelectionState: ReturnType<typeof useEntitySelection<T>>) {
    const {
        loading, title, value, emptyMessage, getLabel, getId, renderItem, containerRef,
        isMobile, sanitizedTitle, listboxId, filteredItems, isListOpen, dropdownRect, handleItemSelect,
        handleClose, activeIndex, setActiveIndex,
    } = entitySelectionState;

    // Pre-focus matching item on opening when a value is pre-selected
    useEffect(() => {
        if (!isListOpen || !value) return;
        const idx = filteredItems.findIndex((item) => getId(item) === value || getLabel(item) === value);
        if (idx >= 0) setActiveIndex(idx);
    }, [isListOpen, value, filteredItems, getId, getLabel, setActiveIndex]);

    // Synchronize keyboard focus / activeIndex with auto-scrolling
    useEffect(() => {
        if (activeIndex < 0 || !isListOpen) return;
        document.getElementById(`select-option-${sanitizedTitle}-${activeIndex}`)?.scrollIntoView({ block: "nearest", behavior: getPreferredScrollBehavior() });
    }, [activeIndex, isListOpen, sanitizedTitle]);

    // Close dropdown on click outside for desktop listbox
    useEffect(() => {
        if (!isListOpen || isMobile) return;
        const handleClickOutside = (event: MouseEvent | TouchEvent) => {
            const container = containerRef.current;
            const dropdownEl = document.getElementById(listboxId);
            const target = event.target as Node;
            if (container && !container.contains(target) && dropdownEl && !dropdownEl.contains(target)) handleClose();
        };
        const evts: Array<"mousedown" | "touchstart"> = ["mousedown", "touchstart"];
        evts.forEach((e) => document.addEventListener(e, handleClickOutside));
        return () => evts.forEach((e) => document.removeEventListener(e, handleClickOutside));
    }, [containerRef, handleClose, isListOpen, isMobile, listboxId]);

    const desktopDropdownContent = dropdownRect ? (
        <DesktopDropdownPortal
            title={title}
            listboxId={listboxId}
            dropdownRect={dropdownRect}
            items={filteredItems}
            loading={loading}
            activeIndex={activeIndex}
            emptyMessage={emptyMessage}
            sanitizedTitle={sanitizedTitle}
            getLabel={getLabel}
            getId={getId}
            renderItem={renderItem}
            onSelect={handleItemSelect}
        />
    ) : null;

    return { desktopDropdownContent };
}
