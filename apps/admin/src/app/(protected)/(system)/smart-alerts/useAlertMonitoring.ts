"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSmartAlertLogs } from "@/hooks/useSmartAlertLogs";
import { useAdminSmartAlerts } from "@/hooks/useAdminSmartAlerts";

export function useAlertMonitoring() {

    const searchParams = useSearchParams();
    const q = searchParams.get("q") || undefined;

    const [activeView, setActiveView] = useState<'logs' | 'management'>('logs');
    const { logs, loading: logsLoading, error: logsError, pagination: logsPagination, getLogs } = useSmartAlertLogs();
    const { alerts, loading: alertsLoading, error: alertsError, pagination: alertsPagination, getAlerts, handleDeleteAlert, handleBulkResend } = useAdminSmartAlerts();

    const [page, setPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (activeView === 'logs') {
            getLogs({ page, limit: 50, q });
        } else {
            getAlerts({ page, limit: 50, q });
        }
    }, [page, activeView, getLogs, getAlerts, q]);

    const isLoading = activeView === 'logs' ? logsLoading : alertsLoading;
    const error = activeView === 'logs' ? logsError : alertsError;
    const pagination = activeView === 'logs' ? logsPagination : alertsPagination;
    const items = activeView === 'logs' ? logs : alerts;

    const toggleSelectAll = () => {
        if (selectedIds.size === alerts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(alerts.map(a => a._id || a.id).filter((id): id is string => typeof id === 'string')));
        }
    };

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    return {
        activeView, setActiveView, getLogs, alerts, getAlerts, handleDeleteAlert, handleBulkResend,
        page, setPage, selectedIds, setSelectedIds, isLoading, error, pagination, items,
        toggleSelectAll, toggleSelect,
    };
}
