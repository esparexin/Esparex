"use client";
import { type ColumnDef, Shield, User, Database, Calendar, Terminal } from "@esparex/ui";
import { useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { AdminLog } from "@/types/audit";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import { formatAppDate, formatAppTime } from "@esparex/shared";
import { ACTION_OPTIONS } from './auditLogOptions';

export function useAuditLogsPage() {

    const searchParams = useSearchParams();

    const {
        logs,
        loading,
        error,
        pagination,
        getAuditLogs
    } = useAuditLogs();

    const rawSearch = searchParams.get("q") ?? searchParams.get("search");
    const rawAction = searchParams.get("action");
    const rawTargetType = searchParams.get("targetType");
    const rawPage = searchParams.get("page");

    const search = normalizeSearchParamValue(rawSearch);
    const actionFilter = normalizeSearchParamValue(rawAction) || "all";
    const targetTypeFilter = normalizeSearchParamValue(rawTargetType) || "all";
    const page = parsePositiveIntParam(rawPage, 1);

    const { replaceQueryState } = useAdminQuerySync({
        loading,
        initialPage: page,
        totalPages: pagination.pages,
    });

    const statusOptions = useMemo(() => {
        if (actionFilter === "all" || ACTION_OPTIONS.some((option) => option.value === actionFilter)) {
            return ACTION_OPTIONS;
        }

        return [
            { value: actionFilter, label: actionFilter.replace(/_/g, " ") },
            ...ACTION_OPTIONS,
        ];
    }, [actionFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void getAuditLogs({
                q: search,
                action: actionFilter,
                targetType: targetTypeFilter,
                page,
                limit: 50,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [actionFilter, targetTypeFilter, page, search, getAuditLogs]);

    const columns: ColumnDef<AdminLog>[] = [
        {
            header: "Admin",
            cell: (log) => {
                const admin = (log.adminId && typeof log.adminId === 'object') ? log.adminId : null;
                return (
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-foreground-subtle">
                            <User size={14} />
                        </div>
                        <div>
                            <div className="font-bold text-foreground leading-none mb-1">
                                {admin?.firstName ? `${admin.firstName} ${admin.lastName || ''}` : 'System'}
                            </div>
                            <div className="text-tiny text-foreground-subtle">{admin?.email || 'automated-task'}</div>
                        </div>
                    </div>
                );
            }
        },
        {
            header: "Action",
            cell: (log) => (
                <div className="flex flex-col">
                    <span className="font-bold text-caption text-primary uppercase tracking-tight">{log.action.replace(/_/g, ' ')}</span>
                    <span className="text-tiny text-foreground-subtle flex items-center gap-1">
                        <Database size={10} /> {log.targetType}
                    </span>
                </div>
            )
        },
        {
            header: "Target ID",
            cell: (log) => (
                <div className="font-mono text-tiny text-foreground-tertiary truncate max-w-[120px]">
                    {log.targetId || 'N/A'}
                </div>
            )
        },
        {
            header: "Details",
            cell: (log) => (
                <div className="max-w-[300px] truncate text-tiny text-foreground-tertiary italic bg-muted/40 p-1 rounded border border-border overflow-hidden">
                    {log.metadata ? JSON.stringify(log.metadata) : 'No extra data'}
                </div>
            )
        },
        {
            header: "Security",
            cell: (log) => (
                <div className="text-tiny text-foreground-subtle">
                    <div className="flex items-center gap-1"><Shield size={10} /> {log.ipAddress || 'unknown'}</div>
                    <div className="flex items-center gap-1 truncate max-w-[150px]"><Terminal size={10} /> {log.userAgent || 'unknown'}</div>
                </div>
            )
        },
        {
            header: "Timestamp",
            cell: (log) => (
                <div className="text-caption text-foreground-tertiary font-medium">
                    <div className="flex items-center gap-1"><Calendar size={12} className="text-foreground-subtle" /> {formatAppDate(log.createdAt)}</div>
                    <div className="text-tiny ml-4">{formatAppTime(log.createdAt, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
                </div>
            )
        }
    ];

    return {
        logs, loading, error, pagination, search, actionFilter, targetTypeFilter, page,
        replaceQueryState, statusOptions, columns,
    };
}
