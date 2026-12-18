"use client";
import { AlertCircle, DataTable, Shield, Activity } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { administrationTabs } from "@/components/layout/adminModuleTabSets";
import { useAuditLogsPage } from './UseAuditLogsPage';
import { renderAuditFilters } from './RenderAuditFilters';

export default function AuditLogsPage() {
    const auditLogsPageState = useAuditLogsPage();
    const { logs, loading, error, pagination, page, replaceQueryState, columns } = auditLogsPageState;

    return (
        <AdminPageShell
            title="System Audit Logs"
            description="Review administrative activities and security events."
            tabs={<AdminModuleTabs tabs={administrationTabs} />}
            actions={
                <div className="p-2 bg-success/10 text-success-dark rounded-lg border border-success/20 flex items-center gap-2 text-caption font-bold">
                    <Shield size={16} /> Integrity Verified
                </div>
            }
            className="h-full overflow-y-auto pr-1"
        >
        <div className="space-y-6">

            {renderAuditFilters(auditLogsPageState)}

            {error ? (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-body text-destructive">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                </div>
            ) : null}

            <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                <div className="p-4 border-b border-border bg-muted/20 flex items-center gap-2 text-foreground">
                    <Activity size={18} className="text-foreground-subtle" />
                    <h2 className="text-body font-bold text-foreground-secondary">Audit Trail</h2>
                </div>
                <DataTable
                    data={logs}
                    columns={columns}
                    isLoading={loading}
                    emptyMessage="Zero activity logs found in the selected range"
                    pagination={{
                        currentPage: page,
                        totalPages: pagination.pages,
                        totalItems: pagination.total,
                        pageSize: pagination.limit,
                        onPageChange: (nextPage) => replaceQueryState({ page: nextPage > 1 ? nextPage : null }),
                    }}
                    enableColumnVisibility
                    enableCsvExport
                    csvFileName="audit-logs.csv"
                />
            </div>
        </div>
        </AdminPageShell>
    );
}
