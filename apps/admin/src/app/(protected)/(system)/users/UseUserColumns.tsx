"use client";
import { User as UserIcon, Mail, StatusChip, type ColumnDef } from "@esparex/ui";
import { UserActionMenu } from "@/components/system/users/UserActionMenu";
import { getUserStatusPresentation, type ManagedUser } from "@/components/system/users/userManagement";
import { formatAppDate } from "@esparex/shared";
import { AdminUserRoleBadge } from "@/components/system/adminUsers/AdminUserRoleBadge";
import { useUserDirectory } from './useUserDirectory';

export function useUserColumns(userDirectoryState: ReturnType<typeof useUserDirectory>) {
    const { setSelectedUser, openActionModal } = userDirectoryState;

    const columns: ColumnDef<ManagedUser>[] = [
        {
            header: "User Name",
            cell: (user) => (
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-foreground-subtle">
                        <UserIcon size={20} />
                    </div>
                    <div>
                        <div className="font-bold text-foreground">{user.name || "Unknown"}</div>
                        <div className="text-tiny text-foreground-tertiary">ID: {user.id}</div>
                    </div>
                </div>
            )
        },
        {
            header: "Mobile",
            cell: (user) => (
                <div className="text-body font-medium text-foreground-secondary flex items-center gap-1">
                    {user.mobile}
                </div>
            )
        },
        {
            header: "Email",
            cell: (user) => (
                <div className="text-caption text-foreground-secondary flex items-center gap-1">
                    <Mail size={12} className="text-foreground-subtle" />
                    {user.email || "No email"}
                </div>
            )
        },
        {
            header: "Role",
            cell: (user) => <AdminUserRoleBadge role={user.role} />
        },
        {
            header: "Status",
            cell: (user) => {
                const { status, label } = getUserStatusPresentation(user.status);
                return <StatusChip status={status} label={label} />;
            }
        },
        {
            header: "Joined Date",
            cell: (user) => formatAppDate(user.createdAt as string)
        },
        {
            header: "Total Ads Posted",
            cell: (user) => (
                <span className="text-caption font-semibold text-foreground-secondary">
                    {Number(user.totalAdsPosted ?? user.totalAds ?? 0)}
                </span>
            )
        },
        {
            header: "",
            cell: (user) => (
                <UserActionMenu
                    user={user}
                    onOpenDetails={setSelectedUser}
                    onOpenAction={openActionModal}
                />
            ),
        }
    ];

    return { columns };
}
