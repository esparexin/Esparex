"use client";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { notificationsTabs } from "@/components/layout/adminModuleTabSets";
import { Loader2, BellRing } from "@esparex/ui";
import { useAlertMonitoring } from './useAlertMonitoring';
import { renderAlertFilters } from './RenderAlertFilters';
import { renderAlertHeadings } from './RenderAlertHeadings';
import { renderAlertLogs } from './RenderAlertLogs';
import { renderAlertRows } from './RenderAlertRows';
import { renderAlertPagination } from './RenderAlertPagination';

export default function SmartAlertsPage() {
    const alertMonitoringState = useAlertMonitoring();
    const { activeView, isLoading, error, pagination, items } = alertMonitoringState;

    return (
        <AdminPageShell
            title="Smart Alerts"
            description="Manage saved search alerts and monitor real-time delivery performance."
            tabs={<AdminModuleTabs tabs={notificationsTabs} />}
        >
            <div className="flex flex-col gap-6">
                {/* View Switcher */}
                {renderAlertFilters(alertMonitoringState)}

                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-body text-left text-foreground-secondary">
                            {renderAlertHeadings(alertMonitoringState)}
                            <tbody className="divide-y divide-border/60">
                                {isLoading && items.length === 0 ? (
                                    <tr>
                                        <td colSpan={activeView === 'logs' ? 4 : 6} className="h-48 text-center text-foreground-subtle">
                                            <div className="flex flex-col items-center gap-3">
                                                <Loader2 className="h-6 w-6 animate-spin text-foreground-subtle" />
                                                <span className="text-body font-medium">Fetching data...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : error ? (
                                    <tr>
                                        <td colSpan={activeView === 'logs' ? 4 : 6} className="h-48 text-center text-destructive">
                                            <div className="flex flex-col items-center gap-2">
                                                <span className="font-semibold text-destructive bg-destructive/10 px-3 py-1 rounded-md mb-1">Error fetching data</span>
                                                <span className="text-body">{error}</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : items.length === 0 ? (
                                    <tr>
                                        <td colSpan={activeView === 'logs' ? 4 : 6} className="h-48 text-center bg-muted/20">
                                            <div className="flex flex-col items-center justify-center gap-3 py-6">
                                                <div className="h-12 w-12 rounded-full bg-muted border border-border flex items-center justify-center">
                                                    <BellRing className="h-5 w-5 text-foreground-subtle" />
                                                </div>
                                                <div>
                                                    <p className="text-foreground-secondary font-medium">{activeView === 'logs' ? 'No Alerts Delivered Yet' : 'No Alerts Found'}</p>
                                                    <p className="text-caption text-foreground-subtle mt-1 max-w-sm">
                                                        {activeView === 'logs'
                                                            ? 'When an active listing matches a user\'s saved criteria, the delivery log will appear here.'
                                                            : 'There are no active or expired smart alerts in the system.'}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ) : activeView === 'logs' ? (
                                    renderAlertLogs(alertMonitoringState)
                                ) : (
                                    renderAlertRows(alertMonitoringState)
                                )}
                            </tbody>
                        </table>
                    </div>
                    {pagination.pages > 1 && (
                        renderAlertPagination(alertMonitoringState)
                    )}
                </div>
            </div>
        </AdminPageShell>
    );
}
