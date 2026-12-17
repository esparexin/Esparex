"use client";
import { Button, Calendar, Compass, Edit2, MapPin, Power, Tag, Trash2 } from "@esparex/ui";
import { formatDate } from "@/lib/formatters";
import { prepareAlertRules, formatAlertLocation } from './prepareAlertRules';

export function renderAlertRules(prepareAlertRulesState: NonNullable<ReturnType<typeof prepareAlertRules>>) {
    const {
        smartAlerts, pendingDeleteId, setPendingDeleteId, handleOpenEditModal, handleToggleAlertStatus,
        handleDeleteAlert, handleViewMatchesForAlert,
    } = prepareAlertRulesState;
    return (
        <div className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border overflow-hidden">
            {smartAlerts.map((alert) => {
                const formattedLoc = formatAlertLocation(alert.location, alert.radiusKm, alert.name);
                const isPaused = alert.active === false;

                return (
                    <div
                        key={alert.id}
                        className="p-4 hover:bg-muted/30 transition-colors space-y-2.5"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2 min-w-0">
                                <span className={`size-[theme(spacing[2.5])] rounded-full shrink-0 ${isPaused ? "bg-muted-foreground" : "bg-success animate-pulse"}`} />
                                <h4 className="font-semibold text-foreground text-body truncate">
                                    {alert.name}
                                </h4>
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-tiny font-semibold border shrink-0 ${isPaused ? "bg-muted text-foreground-secondary border-border" : "bg-success/10 text-foreground border-success/30"}`}>
                                    {isPaused ? "Paused" : "Active"}
                                </span>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto flex-wrap">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2.5 text-caption font-semibold rounded-lg bg-primary/10 text-primary hover:bg-primary/20 gap-1.5 whitespace-nowrap"
                                    onClick={() => handleViewMatchesForAlert(alert)}
                                    title="View delivered matched listings for this alert"
                                    aria-label={`View matching listings for ${alert.name}`}
                                >
                                    <Compass className="size-[theme(spacing[3.5])]" aria-hidden="true" /> View Matches
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-caption font-medium rounded-lg text-foreground-secondary hover:text-foreground"
                                    onClick={() => handleOpenEditModal(alert)}
                                    title="Edit Alert"
                                >
                                    <Edit2 className="size-[theme(spacing[3.5])]" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 px-2 text-caption font-medium rounded-lg text-foreground-secondary hover:text-foreground"
                                    onClick={() => handleToggleAlertStatus(alert.id)}
                                    title={isPaused ? "Resume Alert" : "Pause Alert"}
                                >
                                    <Power className={`size-[theme(spacing[3.5])] ${isPaused ? "text-success" : "text-warning"}`} />
                                </Button>
                                {pendingDeleteId === alert.id ? (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="h-8 px-2.5 text-tiny font-semibold rounded-lg"
                                        onClick={() => { setPendingDeleteId(null); handleDeleteAlert(alert.id); }}
                                    >
                                        Confirm
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 px-2 text-caption font-medium rounded-lg text-destructive hover:bg-destructive/10"
                                        onClick={() => setPendingDeleteId(alert.id)}
                                        title="Delete Alert"
                                    >
                                        <Trash2 className="size-[theme(spacing[3.5])]" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Criteria Details */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-tiny text-foreground-secondary">
                            <div className="flex items-center gap-1">
                                <Tag className="h-3 w-3 text-foreground-subtle shrink-0" />
                                <span>{alert.category || "All Categories"}</span>
                            </div>
                            <span className="text-border hidden sm:inline">•</span>
                            <div className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-foreground-subtle shrink-0" />
                                <span>{formattedLoc}</span>
                            </div>
                            {alert.keywords && (
                                <>
                                    <span className="text-border hidden sm:inline">•</span>
                                    <span className="truncate">Keywords: <strong className="text-foreground">{alert.keywords}</strong></span>
                                </>
                            )}
                            {alert.createdAt && (
                                <>
                                    <span className="text-border hidden sm:inline">•</span>
                                    <div className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3 text-foreground-subtle shrink-0" />
                                        <span>Created {formatDate(alert.createdAt)}</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
