"use client";
import { UserPlus } from "@esparex/ui";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { administrationTabs } from "@/components/layout/adminModuleTabSets";
import { useAdminAccounts } from './UseAdminAccounts';
import { useAccountColumns } from './UseAccountColumns';
import { renderAdminDirectory } from './RenderAdminDirectory';
import { renderAdminEditor } from './RenderAdminEditor';

export default function AdminUsersPage() {
    const adminAccountsState = useAdminAccounts();
    const accountColumnsState = useAccountColumns(adminAccountsState);
    const { editingAdminId, showCreateForm, setShowCreateForm, isPermissionsView } = adminAccountsState;
    const { superAdmins, adminCount, moderators, activeAdmins, totalAdmins } = accountColumnsState;

    return (
        <AdminPageShell
            title={isPermissionsView ? "Roles & Permissions" : "Admin User Management"}
            description={isPermissionsView
                ? "Manage admin roles and explicit permission strings."
                : "Create, update, deactivate, and review administrator accounts."}
            actions={!showCreateForm && !editingAdminId && (
                <button
                    onClick={() => setShowCreateForm(true)}
                    className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 text-body font-bold cursor-pointer"
                >
                    <UserPlus size={18} />
                    <span>New Admin</span>
                </button>
            )}
        >
            <AdminModuleTabs tabs={administrationTabs} />

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3 xl:grid-cols-5 mt-3 max-w-4xl">
                <div className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 shadow-sm">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-foreground">Super Admins</p>
                    <p className="mt-0.5 text-h4 font-bold text-foreground">{superAdmins}</p>
                </div>
                <div className="rounded-lg border border-primary/20 bg-primary-subtle/40 px-3 py-2 shadow-sm">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-primary">Admins</p>
                    <p className="mt-0.5 text-h4 font-bold text-primary">{adminCount}</p>
                </div>
                <div className="rounded-lg border border-warning/20 bg-warning/10 px-3 py-2 shadow-sm">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-warning-dark">Moderators</p>
                    <p className="mt-0.5 text-h4 font-bold text-warning-dark">{moderators}</p>
                </div>
                <div className="rounded-lg border border-success/20 bg-success/10 px-3 py-2 shadow-sm">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-success-dark">Active</p>
                    <p className="mt-0.5 text-h4 font-bold text-success-dark">{activeAdmins}</p>
                </div>
                <div className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 shadow-sm">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-foreground">Total Accounts</p>
                    <p className="mt-0.5 text-h4 font-bold text-foreground">{totalAdmins}</p>
                </div>
            </div>

            {renderAdminDirectory(adminAccountsState, accountColumnsState)}

            {/* Delete Confirmation Modal */}
            {renderAdminEditor(adminAccountsState, accountColumnsState)}
        </AdminPageShell>
    );
}
