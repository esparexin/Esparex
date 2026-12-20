"use client";
import { useAlertMonitoring } from './useAlertMonitoring';

export function renderAlertHeadings(alertMonitoringState: ReturnType<typeof useAlertMonitoring>) {
    const { activeView, alerts, selectedIds, toggleSelectAll } = alertMonitoringState;
    return (
        <thead className="text-caption text-foreground-tertiary uppercase bg-muted/30 border-b border-border">
            {activeView === 'logs' ? (
                <tr>
                    <th className="px-6 py-4 font-semibold">Alert Owner</th>
                    <th className="px-6 py-4 font-semibold">Matched Listing</th>
                    <th className="px-6 py-4 font-semibold tracking-wider">Alert Configuration</th>
                    <th className="px-6 py-4 font-semibold">Delivered At</th>
                </tr>
            ) : (
                <tr>
                    <th className="px-4 py-4 w-10">
                        <input
                            type="checkbox"
                            aria-label="Select all alerts on this page"
                            checked={alerts.length > 0 && selectedIds.size === alerts.length}
                            onChange={toggleSelectAll}
                            className="rounded border-input text-primary focus-visible:ring-primary/40 h-4 w-4"
                        />
                    </th>
                    <th className="px-6 py-4 font-semibold">Alert Name / User</th>
                    <th className="px-6 py-4 font-semibold">Criteria</th>
                    <th className="px-6 py-4 font-semibold">Lifecycle</th>
                    <th className="px-6 py-4 font-semibold">Last Warning</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
            )}
        </thead>
    );
}
