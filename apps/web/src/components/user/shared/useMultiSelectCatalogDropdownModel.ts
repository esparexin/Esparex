"use client";
import { useListKeyboardNavigation } from "@/hooks/useListKeyboardNavigation";
import React, { useState, useRef, useEffect } from "react";

export interface CatalogItem {
    id?: string;
    _id?: string;
    name?: string;
}

export interface MultiSelectCatalogDropdownProps {
    items: CatalogItem[];
    value: string[];
    onChange: (val: string[]) => void;
    placeholder: string;
    disabled: boolean;
    error?: string;
    id: string;
}

export function useMultiSelectCatalogDropdownModel({
    items,
    value,
    onChange,
    placeholder,
    disabled,
    error,
    id,
}: MultiSelectCatalogDropdownProps) {

    const [open, setOpen] = useState(false);
    const [search, updateSearch] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const listboxRef = useRef<HTMLDivElement>(null);

    const filteredItems = React.useMemo(() => {
        if (!search.trim()) return items;
        const query = search.toLowerCase().trim();
        return items.filter((item) => (item.name || "").toLowerCase().includes(query));
    }, [items, search]);

    const triggerRef = useRef<HTMLButtonElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listId = id + "-options";

    const handleToggleItem = (itemId: string) => {
        const next = value.includes(itemId)
            ? value.filter((id) => id !== itemId)
            : [...value, itemId];
        onChange(next);
    };

    const handleRemoveChip = (itemId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(value.filter((id) => id !== itemId));
        triggerRef.current?.focus({ preventScroll: true });
    };

    const { activeIndex, setActiveIndex, handleKeyDown } = useListKeyboardNavigation({
        items: filteredItems,
        isOpen: open,
        onSelect: item => handleToggleItem(item.id || item._id!),
        onClose: () => {
            setOpen(false);
            triggerRef.current?.focus({ preventScroll: true });
        },
    });
    const setSearch = (next: string) => {
        setActiveIndex(-1);
        updateSearch(next);
    };
    const activeId = filteredItems[activeIndex] ? listId + "-" + activeIndex : undefined;

    useEffect(() => {
        if (!open) return;
        searchRef.current?.focus({ preventScroll: true });
        listboxRef.current?.scrollIntoView({ block: "nearest" });
        const outside = (event: PointerEvent) => {
            if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", outside);
        return () => document.removeEventListener("pointerdown", outside);
    }, [open]);

    useEffect(() => {
        if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
    }, [activeId]);

    const selectedItems = items.filter((item) => {
        const itemId = item.id || (item._id as string);
        return value.includes(itemId);
    });

    const summary = value.length ? `${value.length} selected` : placeholder;
    const names = selectedItems.map(item => item.name).filter(Boolean).join(", ");

    return {
        triggerLabel: disabled && names ? names : summary,
        selectedItems: disabled ? [] : selectedItems,
        value, placeholder, disabled, error, id, open, setOpen, search, setSearch, containerRef,
        triggerRef, searchRef, listId, activeId, handleKeyDown, setActiveIndex, listboxRef, filteredItems, handleToggleItem, handleRemoveChip,
    };
}
