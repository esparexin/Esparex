"use client";
import { useEffect, useState } from "react";
import { type ColumnDef, StatusChip } from "@esparex/ui";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import type { ApiKeyItem } from "@/types/adminSession";
import { useApiKeys } from "@/hooks/useApiKeys";
import { formatAppDateTime } from "@esparex/shared";

export function useApiKeysPage() {

    const [name, setName] = useState("");
    const [scopes, setScopes] = useState("");
    const [newKey, setNewKey] = useState<string | null>(null);

    const {
        items: apiKeys,
        loading,
        isMutating,
        error,
        statusFilter,
        setStatusFilter,
        fetchApiKeys,
        handleCreateKey,
        handleRevokeKey
    } = useApiKeys("all");

    useEffect(() => {
        void fetchApiKeys();
    }, [fetchApiKeys]);

    const onCreateKey = async () => {
        if (!name.trim()) {
            showAdminPopup({ type: "error", title: "Error", message: "API key name is required" });
            return;
        }

        const scopeList = scopes
            .split(",")
            .map((scope) => scope.trim())
            .filter(Boolean);

        const result = await handleCreateKey(name.trim(), scopeList);
        if (result.success) {
            setNewKey(result.key || null);
            setName("");
            setScopes("");
        }
    };

    const columns: ColumnDef<ApiKeyItem>[] = [
        {
            header: "Key",
            cell: (item) => (
                <div>
                    <div className="font-semibold text-foreground">{item.name}</div>
                    <div className="font-mono text-caption text-foreground-tertiary">{item.keyPrefix}</div>
                </div>
            ),
        },
        {
            header: "Scopes",
            cell: (item) => (
                <div className="max-w-[300px] text-caption text-foreground-secondary">
                    {item.scopes.length > 0 ? item.scopes.join(", ") : "No scopes"}
                </div>
            ),
        },
        {
            header: "Status",
            cell: (item) => <StatusChip status={item.status} />,
        },
        {
            header: "Created",
            cell: (item) => formatAppDateTime(item.createdAt),
        },
        {
            header: "Last Used",
            cell: (item) => item.lastUsedAt ? formatAppDateTime(item.lastUsedAt) : "Never",
        },
        {
            header: "Actions",
            cell: (item) => (
                <button
                    type="button"
                    disabled={item.status === "revoked" || isMutating}
                    onClick={() => void handleRevokeKey(item.id)}
                    className="rounded-md border border-destructive/20 px-2 py-1 text-caption font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                >
                    Revoke
                </button>
            ),
        },
    ];

    return {
        name, setName, scopes, setScopes, newKey, apiKeys, loading, isMutating, error, statusFilter,
        setStatusFilter, onCreateKey, columns,
    };
}
