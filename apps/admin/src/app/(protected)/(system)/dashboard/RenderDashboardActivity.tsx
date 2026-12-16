"use client";
import { Users } from "@esparex/ui";
import { formatAppTime } from "@esparex/shared";
import { useDashboardData } from './useDashboardData';

export function renderDashboardActivity(dashboardDataState: ReturnType<typeof useDashboardData>) {
    const { liveLogs, error } = dashboardDataState;
    return (
        <div className="lg:col-span-1 flex flex-col gap-4">
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-body font-bold text-foreground">Live Activity</h3>
                <p className="text-tiny text-foreground-tertiary">Real-time audit log stream</p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success/10 text-success-dark text-tiny font-bold uppercase tracking-wider">
                <span className="size-[theme(spacing[1.5])] rounded-full bg-success animate-pulse" /> Live
              </span>
            </div>
            {error ? (
              <p className="text-destructive text-caption italic">{error}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {liveLogs.length > 0 ? liveLogs.map((log) => (
                  <div key={log.id} className="flex items-center gap-2.5 pb-2.5 border-b border-border/60 last:border-0 last:pb-0">
                    <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-foreground-subtle shrink-0">
                      <Users size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-caption font-bold text-foreground truncate">{log.action.replace(/_/g, ' ')}</p>
                      <p className="text-tiny text-foreground-subtle font-medium truncate">
                        {log.adminId && typeof log.adminId === 'object'
                          ? `${log.adminId.firstName} ${log.adminId.lastName || ''}`
                          : 'System'} • {log.targetType}
                      </p>
                    </div>
                    <span className="text-tiny font-bold text-foreground-subtle uppercase tracking-tighter shrink-0">
                      {formatAppTime(log.createdAt, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )) : (
                  <p className="text-caption text-foreground-subtle italic py-4 text-center">No recent activity detected.</p>
                )}
              </div>
            )}
          </div>
        </div>
    );
}
