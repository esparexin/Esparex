"use client";
import { useState, useMemo, useRef, useEffect } from "react";

export interface MultiBrandSearchSelectProps {
    brands: string[];
    brandMap: Record<string, { id?: string; _id?: string; name?: string } | undefined>;
    values: string[];
    onChange: (selectedIds: string[], selectedNames: string[]) => void;
    disabled?: boolean;
    placeholder?: string;
    error?: string;
    id?: string;
}

export function useMultiBrandSearchSelectModel({
    brands,
    brandMap,
    values,
    onChange,
    disabled = false,
    placeholder = "Search and select compatible brands...",
    error,
    id = "multi-brand-select",
}: MultiBrandSearchSelectProps) {

    const [search, setSearch] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Rule: Strictly NO "Universal" or "All brands" options allowed
    const sanitizedBrands = useMemo(() => {
        return brands.filter((brand) => {
            const lower = brand.toLowerCase().trim();
            return lower !== "universal" && lower !== "all brands" && !lower.includes("universal");
        });
    }, [brands]);

    // Filter brands by query
    const filteredBrands = useMemo(() => {
        if (!search.trim()) return sanitizedBrands;
        const query = search.toLowerCase().trim();
        return sanitizedBrands.filter((b) => b.toLowerCase().includes(query));
    }, [sanitizedBrands, search]);

    // Resolve display names for selected values
    const selectedBrandEntries = useMemo(() => {
        return values.map((val) => {
            if (brandMap[val]?.name) {
                return { id: val, name: brandMap[val]?.name || val };
            }
            const found = Object.values(brandMap).find((b) => b?.id === val || b?._id === val);
            if (found?.name) {
                return { id: val, name: found.name };
            }
            return { id: val, name: val };
        });
    }, [values, brandMap]);

    // Handle outside click & escape key
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setSearch("");
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                setIsOpen(false);
                setSearch("");
            }
        };
        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleKeyDown);
        }
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen]);

    const handleToggleBrand = (brandName: string) => {
        const idOrName = brandMap[brandName]?.id ?? brandMap[brandName]?._id ?? brandName;
        if (values.includes(idOrName)) {
            // If already selected, clicking it unselects it
            handleRemoveBrand(idOrName);
        } else {
            // If not selected, select it
            const nextIds = [...values, idOrName];
            const nextNames = [...selectedBrandEntries.map((b) => b.name), brandName];
            onChange(nextIds, nextNames);
        }
        inputRef.current?.focus();
    };

    const handleRemoveBrand = (removeId: string) => {
        const nextIds = values.filter((id) => id !== removeId);
        const nextNames = selectedBrandEntries.filter((b) => b.id !== removeId).map((b) => b.name);
        onChange(nextIds, nextNames);
    };

    return {
        brandMap, values, disabled, placeholder, error, id, search, setSearch, isOpen, setIsOpen,
        containerRef, inputRef, filteredBrands, selectedBrandEntries, handleToggleBrand,
        handleRemoveBrand,
    };
}
