"use client";
import { AlertCircle } from "@esparex/ui";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { UserActionDialog } from "@/components/system/users/UserActionDialog";
import { UserQuickDetailsPanel } from "@/components/system/users/UserQuickDetailsPanel";
import { normalizeUserManagementStatusFilter } from "@/components/system/users/userManagement";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useUserDirectory, USER_STATUS_OPTIONS } from './useUserDirectory';
import { useUserColumns } from './UseUserColumns';
import { renderUserStats } from './RenderUserStats';
import { renderUserFilters } from './RenderUserFilters';
import { renderUserList } from './RenderUserList';

export default function UsersPage() {
    const userDirectoryState = useUserDirectory();
    const userColumnsState = useUserColumns(userDirectoryState);
    const {
        router, isMutating, error, overview, searchInput, setSearchInput, selectedUser, setSelectedUser,
        actionModal, statusFilter, roleFilter, verifiedFilter, committedSearch, closeActionModal,
        executeAction,
    } = userDirectoryState;

    return (
        <AdminPageShell
            title="User Management"
            description="Review, verify and manage platform accounts"
            showGlobalSearch={false}
            tabs={
                <AdminModuleTabs
                    tabs={[
                        { label: "All Users", href: ADMIN_UI_ROUTES.users() },
                        { label: "Active", href: ADMIN_UI_ROUTES.users({ status: "live" }), count: overview.activeUsers },
                        { label: "Suspended", href: ADMIN_UI_ROUTES.users({ status: "suspended" }), count: overview.suspendedUsers },
                        { label: "Banned", href: ADMIN_UI_ROUTES.users({ status: "banned" }), count: overview.bannedUsers },
                        { label: "Verified", href: ADMIN_UI_ROUTES.users({ isVerified: "true" }), count: overview.verifiedUsers },
                    ]}
                />
            }
            className="h-full overflow-hidden"
        >
        <div className="relative flex h-full min-h-0 overflow-hidden">
            <div className={`flex min-h-0 flex-1 flex-col overflow-hidden transition-all duration-300 ${selectedUser ? 'pr-[400px]' : ''}`}>
                <div className="flex min-h-0 flex-1 flex-col gap-3">

                    {renderUserStats(userDirectoryState)}

                    <AdminFilterToolbar
                        search={searchInput}
                        onSearchChange={setSearchInput}
                        searchPlaceholder="Search by name, email or mobile..."
                        status={statusFilter}
                        onStatusChange={(value) => {
                            const nextStatus = normalizeUserManagementStatusFilter(value);
                            void router.replace(
                                ADMIN_UI_ROUTES.users({
                                    status: nextStatus !== "all" ? nextStatus : undefined,
                                    role: roleFilter !== "all" ? roleFilter : undefined,
                                    isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined,
                                    q: committedSearch || undefined,
                                }),
                                { scroll: false }
                            );
                        }}
                        statusOptions={USER_STATUS_OPTIONS}
                        extraFilters={
                            renderUserFilters(userDirectoryState)
                        }
                    />

                    {error ? (
                        <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-body text-destructive">
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </div>
                    ) : null}

                    {renderUserList(userDirectoryState, userColumnsState)}
                </div>
            </div>

            {selectedUser ? (
                <UserQuickDetailsPanel user={selectedUser} onClose={() => setSelectedUser(null)} />
            ) : null}

            <UserActionDialog
                open={actionModal.isOpen}
                user={actionModal.user}
                actionType={actionModal.type}
                isSubmitting={isMutating}
                onClose={closeActionModal}
                onConfirm={executeAction}
            />
        </div>
        </AdminPageShell>
    );
}
