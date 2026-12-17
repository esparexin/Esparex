"use client";
import { useMemo, useState } from "react";

interface AdminPermissionScopeSelectorProps {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}

export function useAdminPermissionScopeSelectorModel({
    value,
    onChange,
    error,
}: AdminPermissionScopeSelectorProps) {

    const [customScope, setCustomScope] = useState("");

    const selectedScopes = useMemo(() => {
        return value.split(",").map((item) => item.trim()).filter(Boolean);
    }, [value]);

    const selectedSet = useMemo(() => new Set(selectedScopes), [selectedScopes]);

    const toggleScope = (scope: string) => {
        const updated = selectedSet.has(scope)
            ? selectedScopes.filter((s) => s !== scope)
            : Array.from(new Set([...selectedScopes, scope]));
        onChange(updated.join(", "));
    };

    const addCustomScope = () => {
        const trimmed = customScope.trim().toLowerCase();
        if (!trimmed || selectedSet.has(trimmed)) {
            setCustomScope("");
            return;
        }
        onChange(Array.from(new Set([...selectedScopes, trimmed])).join(", "));
        setCustomScope("");
    };

    const handleCustomKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addCustomScope();
        }
    };

    const removeScope = (scopeToRemove: string) => {
        onChange(selectedScopes.filter((s) => s !== scopeToRemove).join(", "));
    };

    return {
        onChange, error, customScope, setCustomScope, selectedScopes, selectedSet, toggleScope,
        addCustomScope, handleCustomKeyDown, removeScope,
    };
}
