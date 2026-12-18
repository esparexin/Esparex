"use client";
import { CatalogModal } from "@/components/catalog/CatalogModal";
import { getAdminDisplayName } from "@/components/system/adminUsers/adminUsers";
import { useAdminAccounts } from './UseAdminAccounts';
import { useAccountColumns } from './UseAccountColumns';

export function renderAdminEditor(adminAccountsState: ReturnType<typeof useAdminAccounts>, accountColumnsState: ReturnType<typeof useAccountColumns>) {
    const { isMutating, deletingAdminId, setDeletingAdminId, onConfirmDelete } = adminAccountsState;
    const { deletingAdmin } = accountColumnsState;
    return (
        <CatalogModal
            isOpen={!!deletingAdminId}
            onClose={() => setDeletingAdminId(null)}
            title="Confirm Account Deletion"
        >
            <div className="p-6">
                <p className="text-body text-foreground-secondary mb-6 leading-relaxed">
                    Are you sure you want to delete the administrator account for <span className="font-bold text-foreground">{deletingAdmin ? getAdminDisplayName(deletingAdmin) : "this user"}</span>? This action is permanent and will immediately revoke all access.
                </p>
                <div className="flex justify-end gap-3">
                    <button
                        onClick={() => setDeletingAdminId(null)}
                        disabled={isMutating}
                        className="px-5 py-2 rounded-xl border border-border text-foreground-secondary font-semibold hover:bg-muted/50 transition-all text-body cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirmDelete}
                        disabled={isMutating}
                        className="px-5 py-2 rounded-xl bg-destructive text-destructive-foreground font-semibold hover:bg-destructive/90 shadow-sm transition-all text-body flex items-center gap-2 cursor-pointer"
                    >
                        {isMutating ? "Deleting..." : "Confirm Delete"}
                    </button>
                </div>
            </div>
        </CatalogModal>
    );
}
