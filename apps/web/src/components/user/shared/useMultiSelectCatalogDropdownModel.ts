"use client";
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
    const [search, setSearch] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const listboxRef = useRef<HTMLDivElement>(null);

    const filteredItems = React.useMemo(() => {
        if (!search.trim()) return items;
        const query = search.toLowerCase().trim();
        return items.filter((item) => (item.name || "").toLowerCase().includes(query));
    }, [items, search]);

    useEffect(() => {
        if (!open) return;
        const timer = setTimeout(() => {
            listboxRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
            });
        }, 60);
        return () => clearTimeout(timer);
    }, [open]);

    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setSearch("");
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && open) {
                setOpen(false);
            }
        };
        if (open) {
            document.addEventListener("mousedown", handleOutsideClick);
            document.addEventListener("keydown", handleKeyDown);
        }
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    const handleToggleItem = (itemId: string) => {
        const next = value.includes(itemId)
            ? value.filter((id) => id !== itemId)
            : [...value, itemId];
        onChange(next);
    };

    const handleRemoveChip = (itemId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(value.filter((id) => id !== itemId));
    };

    const selectedItems = items.filter((item) => {
        const itemId = item.id || (item._id as string);
        return value.includes(itemId);
    });

    return {
        items, value, placeholder, disabled, error, id, open, setOpen, search, setSearch, containerRef,
        listboxRef, filteredItems, handleToggleItem, handleRemoveChip, selectedItems,
    };
}
