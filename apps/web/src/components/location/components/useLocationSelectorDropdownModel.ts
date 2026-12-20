"use client";
import { useEffect, useRef } from "react";

export interface LocationSelectorDropdownProps {
    inputRef: React.RefObject<HTMLInputElement | null>;
    hasSelection: boolean;
    selectedLabel: string;
    query: string;
    setQuery: (val: string) => void;
    isOpen: boolean;
    setIsOpen: (val: boolean) => void;
    selectedIndex: number;
    disabled?: boolean;
    error?: string;
    className?: string;
    isSearching: boolean;
    isDetecting: boolean;
    detectFeedback?: string | null;
    handleClear: () => void;
    handleSelectedFieldActivate: () => void;
    handleKeyDown: (event: React.KeyboardEvent) => void;
    onDetect: () => void;
    children: React.ReactNode;
}

export function useLocationSelectorDropdownModel({
    inputRef,
    hasSelection,
    selectedLabel,
    query,
    setQuery,
    isOpen,
    setIsOpen,
    selectedIndex,
    disabled,
    error,
    className,
    isSearching,
    isDetecting,
    detectFeedback,
    handleClear,
    handleSelectedFieldActivate,
    handleKeyDown,
    onDetect,
    children,
}: LocationSelectorDropdownProps) {

    const containerRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent | TouchEvent | PointerEvent) => {
            const target = event.target as Node;
            if (containerRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
            setIsOpen(false);
            if (!hasSelection && query.length < 2) setQuery("");
        };

        const timeoutId = setTimeout(() => {
            document.addEventListener("pointerdown", handleClickOutside);
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("touchstart", handleClickOutside);
        }, 0);

        return () => {
            clearTimeout(timeoutId);
            document.removeEventListener("pointerdown", handleClickOutside);
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
        };
    }, [hasSelection, isOpen, query, setIsOpen, setQuery]);

    return {
        inputRef, hasSelection, selectedLabel, query, setQuery, isOpen, setIsOpen, selectedIndex,
        disabled, error, className, isSearching, isDetecting, detectFeedback, handleClear,
        handleSelectedFieldActivate, handleKeyDown, onDetect, children, containerRef, dropdownRef,
    };
}
