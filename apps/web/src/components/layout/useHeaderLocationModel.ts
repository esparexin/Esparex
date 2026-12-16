"use client";
import { useState, useRef } from "react";
import { useLocationData, useLocationDispatch, useLocationStatus } from "@/context/LocationContext";
import { getHeaderLocationText } from "@/lib/location/locationService";
import { useMounted } from "@esparex/shared";
import { DEFAULT_APP_LOCATION } from "@/types/location";

interface HeaderLocationProps {
    isOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    query?: string;
    onQueryChange?: (val: string) => void;
    onClick?: () => void;
}

export function useHeaderLocationModel({
    isOpen = false,
    onOpenChange,
    query = "",
    onQueryChange,
    onClick,
}: HeaderLocationProps) {

    const { location } = useLocationData();
    const { detectLocation } = useLocationDispatch();
    const { loading: isDetecting } = useLocationStatus();
    const mounted = useMounted();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isFocused, setIsFocused] = useState(false);

    const { headerText, tooltipText } = getHeaderLocationText(location);
    const resolvedHeaderText = mounted ? (headerText || DEFAULT_APP_LOCATION.display) : DEFAULT_APP_LOCATION.display;
    const isCustomLocation = mounted && location.source !== "default" && location.display !== DEFAULT_APP_LOCATION.display;
    const shouldShowX = isCustomLocation && !isOpen && !isFocused;

    // Handle 1-click GPS auto-detection or opening dropdown on X click
    const handleActionClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();

        if (shouldShowX) {
            // When X is clicked: focus input, clear local query, and open location dropdown
            inputRef.current?.focus();
            setIsFocused(true);
            if (onQueryChange) onQueryChange("");
            if (onOpenChange) onOpenChange(true);
            if (onClick) onClick();
        } else {
            // When Target (Auto-Detect) is clicked: trigger GPS auto-detection
            inputRef.current?.blur();
            setIsFocused(false);
            if (onQueryChange) onQueryChange("");
            if (onOpenChange) onOpenChange(false);
            void detectLocation(true);
        }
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
        inputRef.current?.focus();
        if (onOpenChange) onOpenChange(true);
        if (onClick) onClick();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Escape") {
            setIsFocused(false);
            if (onQueryChange) onQueryChange("");
            if (onOpenChange) onOpenChange(false);
            inputRef.current?.blur();
        }
    };

    const displayValue = isFocused || (isOpen && query) ? query : resolvedHeaderText;

    return {
        isOpen, onOpenChange, onQueryChange, isDetecting, mounted, inputRef, tooltipText,
        resolvedHeaderText, shouldShowX, handleActionClick, handleFocus, handleBlur,
        handleContainerClick, handleKeyDown, displayValue,
    };
}
