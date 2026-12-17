"use client";
import { AlertCircle, Check, MapPin, RefreshCw } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useLocationResultsView } from './useLocationResultsView';
import { formatLocationLine } from './locationResultsListSupport';

export function renderLocationOptions(useLocationResultsViewState: NonNullable<ReturnType<typeof useLocationResultsView>>) {
    const {
        searchError, retryCount, locations, onRetry,
    } = useLocationResultsViewState;
    if (!searchError) return null;
    return (
        <div className="p-3 text-center flex flex-col gap-2">
            <div className="flex justify-center">
                <AlertCircle className="w-7 h-7 text-destructive/60" />
            </div>
            <div className="flex flex-col gap-0.5">
                <p className="text-caption font-medium text-destructive">{searchError.message}</p>
                {searchError.retryable && (
                    <p className="text-tiny text-muted-foreground">
                        {retryCount > 0 && `Attempt ${retryCount} of 3`}
                    </p>
                )}
            </div>
            {searchError.retryable && retryCount < 3 && (
                <Button type="button" variant="outline" onClick={onRetry} className="gap-1.5 h-8 text-caption">
                    <RefreshCw className="size-[theme(spacing[3.5])]" /> Try Again
                </Button>
            )}
            {locations.length > 0 && (
                <div className="pt-2 border-t border-border/60">
                    <p className="text-tiny font-bold uppercase tracking-wider text-muted-foreground/80 px-3 mb-1">Cached results:</p>
                    <div className="flex flex-col gap-1">
                        {renderResultRows(useLocationResultsViewState, 3, true)}
                    </div>
                </div>
            )}
        </div>
    );
}

export function renderResultRows(state: ReturnType<typeof useLocationResultsView>, limit: number, cached = false) {
    const { locations, selectedIndex, isCurrentCity, getLocationPrimaryLabel, getLocationSecondaryLabel, onSelect } = state;
    return locations.slice(0, limit).map((loc, index) => {
        const isSelected = selectedIndex === index || isCurrentCity(loc.city || loc.name);
        const { main, sub } = formatLocationLine(
            getLocationPrimaryLabel(loc),
            getLocationSecondaryLabel(loc)
        );
        return (
            <button
                key={`${cached ? "fallback" : "loc"}-${loc.id || index}`}
                id={`${cached ? "location-fallback" : "location"}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                type="button"
                onClick={() => void onSelect(loc)}
                className={cn(
                    "flex items-center justify-between gap-2.5 w-full px-3 py-2.5 text-left transition-colors rounded-lg cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    isSelected ? "bg-primary/10 text-primary border border-primary/20" : "hover:bg-muted/80 active:bg-muted"
                )}
            >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                    <MapPin className={cn("h-4 w-4 shrink-0", isSelected ? "text-primary" : "text-muted-foreground")} />
                    <span className="min-w-0 flex-1 truncate text-caption font-semibold text-foreground">
                        {main}
                        {sub ? <span className="font-normal text-muted-foreground text-caption">{sub}</span> : null}
                    </span>
                </div>
                {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
            </button>
        );
    });
}
