import { useState, useCallback } from "react";
import { fetchAuditLogs } from "@/lib/api/auditLogs";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import type { AdminLog } from "@/types/audit";

interface AuditLogFilters {
    q?: string;
    action?: string;
    targetType?: string;
    page: number;
    limit: number;
}

export function useAuditLogs() {
    const [logs, setLogs] = useState<AdminLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pagination, setPagination] = useState({
        total: 0,
        pages: 1,
        limit: 50,
    });

    const getAuditLogs = useCallback(async (filters: AuditLogFilters, signal?: AbortSignal) => {
        setLoading(true);
        setError("");
        try {
            const { items, pagination: nextPagination } = await fetchAuditLogs({
                q: filters.q ?? "",
                action: filters.action ?? "all",
                targetType: filters.targetType ?? "all",
                page: filters.page,
                limit: filters.limit,
            });
            if (signal?.aborted) return;
            setLogs(items);
            setPagination({
                total: nextPagination.total,
                pages: nextPagination.pages,
                limit: nextPagination.limit,
            });
        } catch (err) {
            if (!signal?.aborted) setError(mapErrorToMessage(err, "Failed to load audit logs"));
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    return {
        logs,
        loading,
        error,
        pagination,
        getAuditLogs
    };
}
