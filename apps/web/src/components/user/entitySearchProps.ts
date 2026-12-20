"use client";
import { type ReactNode } from "react";

export interface EntitySearchComboboxProps<T> {
    items: T[];
    loading?: boolean;
    value: string;
    displayValue?: string;
    placeholder?: string;
    title?: string;
    emptyMessage?: string;
    disabled?: boolean;
    isCustom?: boolean;
    className?: string;
    id?: string;
    errorId?: string;
    onSelect: (item: T) => void;
    onClear?: () => void;
    onSearchChange?: (search: string) => void;
    onProposeCustom?: (customName: string) => void;
    proposeType?: 'brand' | 'model';
    autoFocus?: boolean;
    getLabel: (item: T) => string;
    getId: (item: T) => string;
    renderItem?: (item: T, isSelected: boolean) => ReactNode;
}
