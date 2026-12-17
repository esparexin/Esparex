"use client";
import { useAlertMonitoring } from './useAlertMonitoring';

export function renderAlertPagination(alertMonitoringState: ReturnType<typeof useAlertMonitoring>) {
    const { page, setPage, setSelectedIds, pagination } = alertMonitoringState;
    return (
        <div className="px-6 py-4 border-t border-border flex items-center justify-between bg-muted/20">
            <span className="text-caption font-medium text-foreground-tertiary">
                Showing page {page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
                <button
                    disabled={page === 1}
                    onClick={() => { setPage(p => p - 1); setSelectedIds(new Set()); }}
                    className="px-3 py-1.5 text-caption font-medium bg-card border border-border rounded-md shadow-sm hover:bg-muted/50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                    Previous
                </button>
                <button
                    disabled={page === pagination.pages}
                    onClick={() => { setPage(p => p + 1); setSelectedIds(new Set()); }}
                    className="px-3 py-1.5 text-caption font-medium bg-card border border-border rounded-md shadow-sm hover:bg-muted/50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                    Next
                </button>
            </div>
        </div>
    );
}
