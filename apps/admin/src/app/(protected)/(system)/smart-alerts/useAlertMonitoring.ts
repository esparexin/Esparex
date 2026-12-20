"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAdminSmartAlerts } from "@/hooks/useAdminSmartAlerts";

export function useAlertMonitoring() {

    const searchParams = useSearchParams();
    const q = searchParams.get("q") || undefined;

    const [activeView, setActiveView] = useState<'logs' | 'management'>('logs');
    const [page, setPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const results = useAdminSmartAlerts({ view: activeView, page, q });
    const { alerts } = results;

    const toggleSelectAll = () => {
        if (selectedIds.size === alerts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(alerts.map(alert => alert.id)));
        }
    };

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    return {
        ...results, activeView, setActiveView,
        page, setPage, selectedIds, setSelectedIds,
        toggleSelectAll, toggleSelect,
    };
}
