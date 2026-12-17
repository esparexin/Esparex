"use client";
import { RefreshCw, History } from "@esparex/ui";
import { useAlertMonitoring } from './useAlertMonitoring';

export function renderAlertFilters(alertMonitoringState: ReturnType<typeof useAlertMonitoring>) {
    const {
        activeView, setActiveView, getLogs, getAlerts, handleBulkResend, page, setPage, selectedIds,
        setSelectedIds, isLoading,
    } = alertMonitoringState;
    return (
        <div className="flex items-center justify-between">
            <div className="inline-flex p-1 bg-muted rounded-xl border border-border">
                <button
                    onClick={() => { setActiveView('logs'); setPage(1); setSelectedIds(new Set()); }}
                    className={`px-4 py-2 rounded-lg text-body font-bold transition-all ${activeView === 'logs' ? 'bg-white text-foreground shadow-sm' : 'text-foreground-tertiary hover:text-foreground-secondary'}`}
                >
                    Delivery Logs
                </button>
                <button
                    onClick={() => { setActiveView('management'); setPage(1); setSelectedIds(new Set()); }}
                    className={`px-4 py-2 rounded-lg text-body font-bold transition-all ${activeView === 'management' ? 'bg-white text-foreground shadow-sm' : 'text-foreground-tertiary hover:text-foreground-secondary'}`}
                >
                    Alert Management
                </button>
            </div>

            <div className="flex items-center gap-2">
                {activeView === 'management' && selectedIds.size > 0 && (
                    <button
                        onClick={() => {
                            void handleBulkResend(Array.from(selectedIds));
                            setSelectedIds(new Set());
                        }}
                        className="flex items-center gap-2 px-3 py-1.5 text-body bg-primary text-white rounded-lg shadow-sm hover:bg-primary-hover transition-colors font-bold"
                    >
                        <History className="h-4 w-4" />
                        Resend Warnings ({selectedIds.size})
                    </button>
                )}
                <button
                    onClick={() => activeView === 'logs' ? getLogs({ page, limit: 50 }) : getAlerts({ page, limit: 50 })}
                    disabled={isLoading}
                    className="flex items-center gap-2 px-3 py-1.5 text-body bg-card border border-border rounded-lg shadow-sm hover:bg-muted/50 transition-colors text-foreground-secondary font-medium cursor-pointer"
                >
                    <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-foreground-subtle' : 'text-foreground-tertiary'}`} />
                    Refresh
                </button>
            </div>
        </div>
    );
}
