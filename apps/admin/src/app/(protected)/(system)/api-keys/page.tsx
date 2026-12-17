"use client";
import { DataTable, AlertCircle } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { administrationTabs } from "@/components/layout/adminModuleTabSets";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { useApiKeysPage } from './UseApiKeysPage';
import { renderApiKeyForm } from './RenderApiKeyForm';

export default function ApiKeysPage() {
    const apiKeysPageState = useApiKeysPage();
    const { apiKeys, loading, error, statusFilter, setStatusFilter, columns } = apiKeysPageState;

    return (
        <AdminPageShell
            title="API Keys"
            description="Create and revoke server-side integration keys using the existing admin security API."
            tabs={<AdminModuleTabs tabs={administrationTabs} />}
            className="h-full overflow-y-auto pr-1"
        >
            <div className="space-y-6">
                {renderApiKeyForm(apiKeysPageState)}

                <AdminFilterToolbar
                    showSearch={false}
                    status={statusFilter}
                    onStatusChange={(value) => setStatusFilter(value)}
                    statusOptions={[
                        { value: "all", label: "All" },
                        { value: "active", label: "Active" },
                        { value: "revoked", label: "Revoked" },
                    ]}
                />

                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-body font-medium text-destructive">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                <DataTable
                    data={apiKeys}
                    columns={columns}
                    isLoading={loading}
                    emptyMessage="No API keys found."
                    enableColumnVisibility
                    enableCsvExport
                    csvFileName="api-keys.csv"
                />
            </div>
        </AdminPageShell>
    );
}
