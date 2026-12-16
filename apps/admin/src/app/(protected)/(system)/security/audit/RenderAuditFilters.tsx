"use client";
import { Database } from "@esparex/ui";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { useAuditLogsPage } from './UseAuditLogsPage';
import { TARGET_TYPE_OPTIONS } from './auditLogOptions';

export function renderAuditFilters(auditLogsPageState: ReturnType<typeof useAuditLogsPage>) {
    const { search, actionFilter, targetTypeFilter, replaceQueryState, statusOptions } = auditLogsPageState;
    return (
        <AdminFilterToolbar
            search={search}
            onSearchChange={(value) => replaceQueryState({ q: value, search: null, page: null })}
            searchPlaceholder="Search by Action, Admin or ID..."
            status={actionFilter}
            onStatusChange={(value) => replaceQueryState({ action: value === "all" ? null : value, page: null })}
            statusOptions={statusOptions}
            extraFilters={
                <div className="flex items-center gap-1.5 ml-2 border-l border-border pl-4">
                    <Database className="shrink-0 text-foreground-subtle" size={14} aria-hidden="true" />
                    <select
                        value={targetTypeFilter}
                        onChange={(e) => replaceQueryState({ targetType: e.target.value === "all" ? null : e.target.value, page: null })}
                        className="rounded-lg border border-input bg-background py-1.5 pl-2.5 pr-7 text-body font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                        {TARGET_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            }
        />
    );
}
