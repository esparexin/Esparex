"use client";
import { UserPlus, Save, XCircle, DataTable } from "@esparex/ui";
import { AdminUserFormCard } from "@/components/system/adminUsers/AdminUserFormCard";
import { DEFAULT_CREATE_FORM, toEditableAdminFormState, getAdminDisplayName } from "@/components/system/adminUsers/adminUsers";
import { useAdminAccounts } from './UseAdminAccounts';
import { useAccountColumns } from './UseAccountColumns';

export function renderAdminDirectory(adminAccountsState: ReturnType<typeof useAdminAccounts>, accountColumnsState: ReturnType<typeof useAccountColumns>) {
    const {
        admins, loading, isMutating, editingAdminId, editingAdmin, showCreateForm, setShowCreateForm,
        isPermissionsView, onCreate, onCancelEdit, onSaveEdit, permissionsColumns,
    } = adminAccountsState;
    const { columns } = accountColumnsState;
    return (
        <div className="space-y-6 mt-6">
            {showCreateForm && (
                <AdminUserFormCard
                    mode="create"
                    values={DEFAULT_CREATE_FORM}
                    submitLabel="Create Admin"
                    secondaryLabel="Cancel"
                    submitIcon={UserPlus}
                    secondaryIcon={XCircle}
                    isSubmitting={isMutating}
                    permissionsPlaceholder="Comma-separated permission scopes (e.g. users:read, listings:write)"
                    onSubmit={onCreate}
                    onSecondary={() => setShowCreateForm(false)}
                />
            )}

            {editingAdminId && editingAdmin && (
                <AdminUserFormCard
                    mode="edit"
                    title={`Edit Admin: ${getAdminDisplayName(editingAdmin)}`}
                    values={toEditableAdminFormState(editingAdmin)}
                    submitLabel="Save Changes"
                    secondaryLabel="Cancel"
                    submitIcon={Save}
                    secondaryIcon={XCircle}
                    isSubmitting={isMutating}
                    permissionsPlaceholder="Permissions, comma separated"
                    onSubmit={onSaveEdit}
                    onSecondary={onCancelEdit}
                />
            )}

            <DataTable
                columns={isPermissionsView ? permissionsColumns : columns}
                data={admins}
                isLoading={loading}
            />
        </div>
    );
}
