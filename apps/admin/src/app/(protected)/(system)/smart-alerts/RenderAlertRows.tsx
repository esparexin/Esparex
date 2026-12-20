"use client";
import { Trash2 } from "@esparex/ui";
import { formatAppDate, formatAppDateTime } from "@esparex/shared";
import { useAlertMonitoring } from './useAlertMonitoring';

export function renderAlertRows(alertMonitoringState: ReturnType<typeof useAlertMonitoring>) {
    const { handleDeleteAlert, selectedIds, alerts, toggleSelect } = alertMonitoringState;
    return (
        alerts.map((alert) => (
            <tr key={alert.id} className="hover:bg-muted/40 transition-colors group">
                <td className="px-4 py-4">
                    <input
                        type="checkbox"
                        aria-label={`Select alert ${alert.name || alert.id}`}
                        checked={selectedIds.has(alert.id)}
                        onChange={() => toggleSelect(alert.id)}
                        className="rounded border-input text-primary focus-visible:ring-primary/40 h-4 w-4"
                    />
                </td>
                <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className="font-bold text-foreground">{alert.name || 'Unnamed Alert'}</span>
                        <span className="text-tiny text-foreground-subtle font-mono">UID: {alert.userId}</span>
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="flex gap-1 flex-wrap max-w-xs">
                        {Object.entries(alert.criteria || {}).map(([k, v]) =>
                            v != null && v !== "" ? (
                                <span key={k} className="px-1.5 py-0.5 bg-muted text-foreground-secondary rounded text-tiny border border-border">
                                    {k}: {String(v)}
                                </span>
                            ) : null
                        )}
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className={`text-tiny font-bold uppercase px-1.5 py-0.5 rounded w-fit ${alert.isActive ? 'bg-success/10 text-success border border-success/20' : 'bg-destructive/10 text-destructive border border-destructive/20'}`}>
                            {alert.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <span className="text-caption text-foreground-tertiary mt-1">Exp: {alert.expiresAt ? formatAppDate(new Date(alert.expiresAt)) : 'Never'}</span>
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className="text-caption font-medium text-foreground-secondary">Count: {alert.expiryWarningCount || 0}</span>
                        {alert.expiryWarningSentAt && (
                            <span className="text-tiny text-foreground-subtle italic">{formatAppDateTime(new Date(alert.expiryWarningSentAt))}</span>
                        )}
                    </div>
                </td>
                <td className="px-6 py-4 text-right">
                    <button
                        aria-label={`Delete alert ${alert.name || alert.id}`}
                        onClick={() => handleDeleteAlert(alert.id)}
                        className="p-1.5 text-foreground-subtle hover:text-destructive transition-colors"
                    >
                        <Trash2 size={16} />
                    </button>
                </td>
            </tr>
        ))
    );
}
