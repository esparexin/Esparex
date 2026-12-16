"use client";
import { Button } from "@esparex/ui";
import { renderAlertMatches } from './RenderAlertMatches';
import { type SmartAlertMatchesSectionProps } from './smartAlertMatchesSectionTypes';

export { type SmartAlertMatchesSectionProps } from './smartAlertMatchesSectionTypes';
export function SmartAlertMatchesSection(props: SmartAlertMatchesSectionProps) {
    const { smartAlerts, selectedAlertFilter, onClearFilter, isLoadingMatches, matchesData } = props;

    return (
        <div className="space-y-4">
            {selectedAlertFilter && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/20 text-caption">
                    <span className="text-foreground">
                        Filtered by: <strong className="text-foreground">{smartAlerts.find((a) => a.id === selectedAlertFilter)?.name || "Selected Alert"}</strong>
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-tiny text-primary hover:bg-primary/10 font-medium"
                        onClick={onClearFilter}
                    >
                        Clear Filter
                    </Button>
                </div>
            )}

            {isLoadingMatches ? (
                <div className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border overflow-hidden">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="p-4 animate-pulse h-20" />
                    ))}
                </div>
            ) : !matchesData?.matches || matchesData.matches.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 sm:p-12 rounded-2xl border border-dashed border-border bg-card text-center space-y-1.5">
                    <h4 className="font-semibold text-body-lg text-foreground">No matched listings yet</h4>
                    <p className="text-caption text-foreground-secondary max-w-sm mx-auto">
                        {selectedAlertFilter
                            ? "No listings have matched this alert yet."
                            : "Matching listings will appear here when published."}
                    </p>
                    {selectedAlertFilter && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-caption font-semibold rounded-xl"
                            onClick={onClearFilter}
                        >
                            View All Matches
                        </Button>
                    )}
                </div>
            ) : (
                renderAlertMatches(props)
            )}
        </div>
    );
}
