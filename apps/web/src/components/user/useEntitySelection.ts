"use client";
import { useState, useRef, useMemo, useCallback } from "react";
import { useIsMobile } from "@/hooks/useMobile";
import { useListKeyboardNavigation } from "@/hooks/useListKeyboardNavigation";
import { useDropdownPosition } from "@/hooks/useDropdownPosition";
import { type EntitySearchComboboxProps } from './entitySearchProps';

export function useEntitySelection<T>({
    items,
    loading = false,
    value,
    displayValue,
    placeholder = "Search...",
    title = "Select Option",
    emptyMessage = "No items found",
    disabled = false,
    isCustom = false,
    className,
    id,
    autoFocus = false,
    onSelect,
    onClear,
    onSearchChange,
    onProposeCustom,
    proposeType = 'brand',
    getLabel,
    getId,
    renderItem,
}: EntitySearchComboboxProps<T>) {

    const [search, setSearch] = useState("");
    const [isEditing, setIsEditing] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const mobileInputRef = useRef<HTMLInputElement>(null);
    // responsive-exception: dynamic sheet-vs-dropdown routing (layout itself is single-instance CSS).
    const isMobile = useIsMobile();

    const selectedName = displayValue || value || "";

    const sanitizedTitle = useMemo(
        () => title.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/(^-|-$)/g, "") || "options",
        [title]
    );
    const listboxId = `select-options-list-${sanitizedTitle}`;

    const filteredItems = useMemo(() => {
        if (!search) return items;
        const query = search.toLowerCase().trim();
        return items.filter((item) => getLabel(item).toLowerCase().includes(query));
    }, [items, search, getLabel]);

    const isListOpen = Boolean((isEditing || search) && !disabled);

    // F-Z7: portalled dropdown position (fixed, viewport-relative).
    const dropdownRect = useDropdownPosition(containerRef, isListOpen && !isMobile);

    const handleItemSelect = (item: T) => { onSelect(item); setSearch(""); setIsEditing(false); };
    const handleProposeCustom = (customName: string) => {
        if (!onProposeCustom || !customName.trim()) return;
        onProposeCustom(customName.trim());
        setSearch("");
        setIsEditing(false);
    };
    const handleClose = useCallback(() => { setIsEditing(false); setSearch(""); }, []);

    const { activeIndex, setActiveIndex, handleKeyDown } = useListKeyboardNavigation({
        items: filteredItems,
        isOpen: isListOpen,
        onSelect: handleItemSelect,
        onClose: handleClose,
    });

    const activeOptionId = activeIndex >= 0 ? `select-option-${sanitizedTitle}-${activeIndex}` : undefined;

    return {
        loading, value, placeholder, title, emptyMessage, disabled, isCustom, className, id, autoFocus,
        onClear, onSearchChange, onProposeCustom, proposeType, getLabel, getId, renderItem, search,
        setSearch, isEditing, setIsEditing, containerRef, mobileInputRef, isMobile, selectedName,
        sanitizedTitle, listboxId, filteredItems, isListOpen, dropdownRect, handleItemSelect,
        handleProposeCustom, handleClose, activeIndex, setActiveIndex, handleKeyDown, activeOptionId,
    };
}
