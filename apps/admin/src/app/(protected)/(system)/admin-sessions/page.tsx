"use client";
import { DataTable, AlertCircle } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { administrationTabs } from "@/components/layout/adminModuleTabSets";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { useAdminSessionsPage } from './UseAdminSessionsPage';
import { renderSessionModal } from './RenderSessionModal';

export default function AdminSessionsPage() {
    const adminSessionsPageState = useAdminSessionsPage();
    const { sessions, loading, error, statusFilter, setStatusFilter, columns } = adminSessionsPageState;

    return (
        <AdminPageShell
            title="Admin Sessions"
            description="Review active, revoked, and expired admin authentication sessions."
            tabs={<AdminModuleTabs tabs={administrationTabs} />}
            className="h-full overflow-y-auto pr-1"
        >
            <div className="space-y-5">
                <AdminFilterToolbar
                    showSearch={false}
                    status={statusFilter}
                    onStatusChange={(val) => setStatusFilter(val)}
                    statusOptions={[
                        { value: "active", label: "Active" },
                        { value: "revoked", label: "Revoked" },
                        { value: "expired", label: "Expired" },
                        { value: "all", label: "All" },
                    ]}
                />

                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-body font-medium text-destructive">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                <DataTable
                    data={sessions}
                    columns={columns}
                    isLoading={loading}
                    emptyMessage="No admin sessions found."
                    enableColumnVisibility
                    enableCsvExport
                    csvFileName="admin-sessions.csv"
                />
            </div>

            {renderSessionModal(adminSessionsPageState)}
        </AdminPageShell>
    );
}
