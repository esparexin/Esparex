"use client";
import { useState, useRef } from "react";
import { useLocationData, useLocationDispatch, useLocationStatus } from "@/context/LocationContext";
import { getHeaderLocationText } from "@/lib/location/locationService";
import { useMounted } from "@esparex/shared";
import { DEFAULT_APP_LOCATION } from "@/types/location";

interface HeaderLocationProps {
    isOpen?: boolean;
    isSearching?: boolean;
    onOpenChange?: (open: boolean) => void;
    query?: string;
    onQueryChange?: (val: string) => void;
    activeOption?: string;
    onOptionKey?: React.KeyboardEventHandler<HTMLInputElement>;
    onClick?: () => void;
}

export function useHeaderLocationModel({
    isOpen = false, isSearching,
    onOpenChange,
    query = "",
    onQueryChange,
    onClick, activeOption, onOptionKey,
}: HeaderLocationProps) {

    const { location } = useLocationData();
    const { detectLocation } = useLocationDispatch();
    const { loading: isDetecting } = useLocationStatus();
    const mounted = useMounted();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isFocused, setIsFocused] = useState(false);

    const { headerText, tooltipText } = getHeaderLocationText(location);
    const resolvedHeaderText = mounted ? (headerText || DEFAULT_APP_LOCATION.display) : DEFAULT_APP_LOCATION.display;
    const handleActionClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        inputRef.current?.blur();
        setIsFocused(false);
        onQueryChange?.("");
        onOpenChange?.(false);
        void detectLocation(true);
    };

    const handleFocus = () => {
        setIsFocused(true);
        if (onOpenChange) onOpenChange(true);
        if (onClick) onClick();
    };

    const handleBlur = () => {
        setIsFocused(false);
    };

    const handleContainerClick = () => {
        inputRef.current?.focus({ preventScroll: true });
        if (onOpenChange) onOpenChange(true);
        if (onClick) onClick();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (isOpen) onOptionKey?.(e);
        if (e.key === "Escape") {
            setIsFocused(false);
            if (onQueryChange) onQueryChange("");
            if (onOpenChange) onOpenChange(false);
            inputRef.current?.blur();
        }
    };

    const displayValue = isFocused || (isOpen && query) ? query : resolvedHeaderText;

    return {
        editing: Boolean(isOpen && query), isSearching, activeOption, isOpen, onOpenChange, onQueryChange, isDetecting, mounted, inputRef, tooltipText,
        resolvedHeaderText, handleActionClick, handleFocus, handleBlur,
        handleContainerClick, handleKeyDown, displayValue,
    };
}
