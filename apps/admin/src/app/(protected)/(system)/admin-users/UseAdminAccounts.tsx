"use client";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { type ColumnDef } from "@esparex/ui";
import { AdminUserIdentityCell } from "@/components/system/adminUsers/AdminUserIdentityCell";
import { AdminUserRoleBadge } from "@/components/system/adminUsers/AdminUserRoleBadge";
import { useAdminUsers } from "@/hooks/useAdminUsers";
import { type ManagedAdmin } from "@/components/system/adminUsers/adminUsers";
import type { AdminCreateUserFormValues, AdminEditUserFormValues } from "@/schemas/admin.schemas";

export const ADMIN_IDENTITY_COLUMNS: ColumnDef<ManagedAdmin>[] = [
    {
        header: "Admin",
        cell: (admin) => <AdminUserIdentityCell admin={admin} />,
    },
    {
        header: "Role",
        cell: (admin) => <AdminUserRoleBadge role={admin.role} />,
    },
];

export function useAdminAccounts() {

    const searchParams = useSearchParams();

    const {
        admins,
        loading,
        isMutating,
        handleCreate,
        handleUpdate,
        handleToggleStatus,
        handleDelete
    } = useAdminUsers();

    const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
    const [editingAdmin, setEditingAdmin] = useState<ManagedAdmin | null>(null);
    const [deletingAdminId, setDeletingAdminId] = useState<string | null>(null);
    const [showCreateForm, setShowCreateForm] = useState(false);

    const isPermissionsView = searchParams.get("view") === "permissions";

    const onCreate = useCallback(async (values: AdminCreateUserFormValues) => {
        const result = await handleCreate(values);
        if (result?.success) {
            setShowCreateForm(false);
        }
    }, [handleCreate]);

    const onStartEdit = useCallback((admin: ManagedAdmin) => {
        setEditingAdminId(admin.id);
        setEditingAdmin(admin);
        setShowCreateForm(false);
    }, []);

    const onCancelEdit = useCallback(() => {
        setEditingAdminId(null);
        setEditingAdmin(null);
    }, []);

    const onSaveEdit = useCallback(async (values: AdminEditUserFormValues) => {
        if (!editingAdminId) return;
        const result = await handleUpdate(editingAdminId, values);
        if (result?.success) {
            onCancelEdit();
        }
    }, [editingAdminId, handleUpdate, onCancelEdit]);

    const confirmDelete = useCallback((id: string) => {
        setDeletingAdminId(id);
    }, []);

    const onConfirmDelete = useCallback(async () => {
        if (!deletingAdminId) return;
        const result = await handleDelete(deletingAdminId);
        if (result?.success) {
            setDeletingAdminId(null);
        }
    }, [deletingAdminId, handleDelete]);

    const onToggleStatus = useCallback(async (admin: ManagedAdmin) => {
        await handleToggleStatus(admin.id);
    }, [handleToggleStatus]);

    const permissionsColumns: ColumnDef<ManagedAdmin>[] = useMemo(
        () => [
            ...ADMIN_IDENTITY_COLUMNS,
            {
                header: "Permissions",
                cell: (admin) => (
                    <div className="flex flex-wrap gap-1 max-w-[380px]">
                        {admin.permissions.length > 0
                            ? admin.permissions.map((p) => (
                                <span key={p} className="rounded bg-muted px-1.5 py-0.5 font-mono text-tiny text-foreground-secondary">{p}</span>
                            ))
                            : <span className="text-caption italic text-foreground-subtle">No explicit permissions</span>
                        }
                    </div>
                ),
            },
            {
                header: "Actions",
                cell: (admin) => (
                    <button
                        className="rounded-md border border-border px-2.5 py-1 text-caption font-medium text-foreground-secondary hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => onStartEdit(admin)}
                        disabled={isMutating}
                    >
                        Edit Permissions
                    </button>
                ),
            },
        ],
        [isMutating, onStartEdit]
    );

    return {
        admins, loading, isMutating, editingAdminId, editingAdmin, deletingAdminId, setDeletingAdminId,
        showCreateForm, setShowCreateForm, isPermissionsView, onCreate, onStartEdit, onCancelEdit,
        onSaveEdit, confirmDelete, onConfirmDelete, onToggleStatus, permissionsColumns,
    };
}
