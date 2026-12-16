"use client";
import { BellRing, Navigation } from "@esparex/ui";
import { formatAppDate, formatAppTime, formatPrice } from "@esparex/shared";
import { useAlertMonitoring } from './useAlertMonitoring';
import { type AlertLog } from './alertRecords';

export function renderAlertLogs(alertMonitoringState: ReturnType<typeof useAlertMonitoring>) {
    const { items } = alertMonitoringState;
    return (
        (items as AlertLog[]).map((log) => (
            <tr key={log._id} className="hover:bg-muted/40 transition-colors group">
                <td className="px-6 py-4 whitespace-nowrap">
                    {typeof log.alertId === "object" ? (
                        <div className="flex flex-col">
                            <span className="font-medium text-foreground flex items-center gap-2">
                                <BellRing className="h-3 w-3 text-success" />
                                {log.alertId.name || 'Unnamed Alert'}
                            </span>
                        </div>
                    ) : (
                        <span className="text-foreground-subtle font-mono text-caption">{log.alertId}</span>
                    )}
                </td>
                <td className="px-6 py-4">
                    {typeof log.adId === "object" ? (
                        <div className="flex flex-col">
                            <span className="font-medium text-foreground hover:text-primary cursor-pointer flex items-center gap-2 transition-colors">
                                <span className="line-clamp-1">{log.adId.title}</span>
                            </span>
                            <div className="flex items-center gap-1.5 mt-1.5">
                                {log.adId.location && (
                                    <>
                                        <Navigation className="h-3 w-3 text-foreground-subtle" />
                                        <span className="text-caption text-foreground-tertiary mr-1">{log.adId.location}</span>
                                    </>
                                )}
                                <span className="text-tiny font-bold text-success-dark bg-success/10 px-1.5 py-0.5 rounded">
                                    {(log.adId.price ?? 0) > 0 ? formatPrice(log.adId.price ?? 0) : "Free"}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <span className="text-foreground-subtle font-mono text-caption">{log.adId}</span>
                    )}
                </td>
                <td className="px-6 py-4">
                    {typeof log.alertId === "object" && log.alertId.criteria ? (
                        <div className="flex gap-1.5 flex-wrap">
                            {Object.entries(log.alertId.criteria).map(([k, v]) => {
                                if (!v) return null;
                                return (
                                    <span key={k} className="inline-flex items-center px-2 py-0.5 rounded text-tiny font-medium bg-muted text-foreground-secondary border border-border">
                                        <span className="text-foreground-subtle mr-1 capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}:</span>
                                        {String(v)}
                                    </span>
                                );
                            })}
                        </div>
                    ) : (
                        <span className="text-caption text-foreground-subtle italic">Unknown Criteria</span>
                    )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                        <span className="text-body font-medium text-foreground-secondary">
                            {formatAppDate(log.deliveredAt, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span className="text-caption text-foreground-subtle mt-0.5">
                            {formatAppTime(log.deliveredAt, { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>
                </td>
            </tr>
        ))
    );
}
