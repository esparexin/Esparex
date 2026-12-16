"use client";
import { useMemo } from "react";
import { Power, Trash2, Save, StatusChip, type ColumnDef } from "@esparex/ui";
import { USER_STATUS, Role } from "@esparex/contracts";
import { normalizeRole, formatAppDateTime } from "@esparex/shared";
import { getAdminStatusPresentation, type ManagedAdmin } from "@/components/system/adminUsers/adminUsers";
import { useAdminAccounts, ADMIN_IDENTITY_COLUMNS } from './UseAdminAccounts';

export function useAccountColumns(adminAccountsState: ReturnType<typeof useAdminAccounts>) {
    const { admins, isMutating, deletingAdminId, onStartEdit, confirmDelete, onToggleStatus } = adminAccountsState;

    const columns: ColumnDef<ManagedAdmin>[] = useMemo(
        () => [
            ...ADMIN_IDENTITY_COLUMNS,
            {
                header: "Status",
                cell: (admin) => {
                    const { status, label } = getAdminStatusPresentation(admin.status);
                    return <StatusChip status={status} label={label} />;
                },
            },
            {
                header: "Permissions",
                cell: (admin) => {
                    const isSuper = normalizeRole(admin.role) === Role.SUPER_ADMIN || admin.permissions.includes("all");
                    if (isSuper) {
                        return (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-tiny font-bold uppercase tracking-wider bg-primary/10 text-foreground">
                                All Permissions (Super Admin)
                            </span>
                        );
                    }
                    if (admin.permissions.length === 0) {
                        return <span className="text-caption italic text-foreground-subtle">No explicit permissions</span>;
                    }
                    const visible = admin.permissions.slice(0, 3);
                    const remaining = admin.permissions.length - 3;
                    return (
                        <div className="flex flex-wrap items-center gap-1 max-w-[280px]">
                            {visible.map((p) => (
                                <span key={p} className="rounded bg-muted px-1.5 py-0.5 font-mono text-tiny text-foreground-secondary">{p}</span>
                            ))}
                            {remaining > 0 && (
                                <span className="rounded bg-muted/60 px-1.5 py-0.5 text-tiny font-bold text-foreground-tertiary">
                                    +{remaining} more
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                header: "Last Login",
                cell: (admin) => (admin.lastLogin ? formatAppDateTime(admin.lastLogin) : "Never"),
            },
            {
                header: "Actions",
                cell: (admin) => (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onToggleStatus(admin)}
                            disabled={isMutating}
                            className="p-1.5 hover:bg-muted rounded-lg text-foreground-subtle hover:text-primary transition-all group cursor-pointer"
                            title={admin.status === "inactive" ? "Activate" : "Deactivate"}
                        >
                            <Power size={14} className={admin.status === "inactive" ? "text-foreground-subtle" : "text-success"} />
                        </button>
                        <button
                            onClick={() => onStartEdit(admin)}
                            disabled={isMutating}
                            className="p-1.5 hover:bg-muted rounded-lg text-foreground-subtle hover:text-primary transition-all cursor-pointer"
                            title="Edit Account"
                        >
                            <Save size={14} />
                        </button>
                        <button
                            onClick={() => confirmDelete(admin.id)}
                            disabled={isMutating}
                            className="p-1.5 hover:bg-destructive/10 rounded-lg text-foreground-subtle hover:text-destructive transition-all cursor-pointer"
                            title="Delete Account"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ),
            },
        ],
        [isMutating, onToggleStatus, onStartEdit, confirmDelete]
    );

    const superAdmins = admins.filter(a => normalizeRole(a.role) === Role.SUPER_ADMIN).length;
    const adminCount = admins.filter(a => normalizeRole(a.role) === Role.ADMIN).length;
    const moderators = admins.filter(a => normalizeRole(a.role) === Role.MODERATOR).length;
    const activeAdmins = admins.filter(a => a.status === USER_STATUS.LIVE || a.status === 'live' || a.status === 'active').length;
    const totalAdmins = admins.length;

    const deletingAdmin = admins.find(a => a.id === deletingAdminId);

    return { columns, superAdmins, adminCount, moderators, activeAdmins, totalAdmins, deletingAdmin };
}
