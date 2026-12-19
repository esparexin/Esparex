"use client";

import { AlertCircle, Search, Target, X } from "@esparex/ui";
import { Button, Spinner } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { cn } from "@/lib/utils";

export function LocationSelectorPanel({
    className,
    onClose,
    isDetecting,
    successFeedback,
    detectFeedback,
    handlePanelDetect,
    location,
    selectedIndex,
    query,
    setQuery,
    disabled,
    isSearching,
    handleClearQuery,
    onKeyDown,
    children,
}: {
    className?: string;
    onClose?: () => void;
    isDetecting: boolean;
    successFeedback?: string | null;
    detectFeedback?: string | null;
    handlePanelDetect: () => void;
    location?: import("@/types/location").AppLocation | null;
    selectedIndex: number;
    query: string;
    setQuery: (val: string) => void;
    disabled?: boolean;
    isSearching: boolean;
    handleClearQuery: () => void;
    onKeyDown?: (e: React.KeyboardEvent) => void;
    children: React.ReactNode;
}) {
    return (
        <div className={cn("flex h-full min-h-0 flex-col bg-background", className)} onKeyDown={onKeyDown}>
            {/* Sticky Header: 1. Title Row -> 2. Search Field -> 3. Auto-Detect / GPS Tile */}
            <div className="sticky top-0 z-10 border-b border-border/80 bg-background/95 p-3.5 pb-3 backdrop-blur flex flex-col gap-2.5 landscape:flex-row landscape:items-center landscape:gap-2 landscape:p-2">
                {/* Title and Close Button */}
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 landscape:sr-only">
                        <p aria-hidden="true" className="text-body-lg font-semibold text-foreground">Choose location</p>
                        <p className="text-caption text-foreground-subtle">Use GPS or search by city and state.</p>
                    </div>
                    {onClose ? (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11 shrink-0 rounded-full hover:bg-muted cursor-pointer"
                            onClick={onClose}
                            aria-label="Close location selector"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    ) : null}
                </div>

                {/* 1. Crisp Search Field (On Top) */}
                <div className="relative landscape:min-w-0 landscape:flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        id="location-selector-search-input"
                        placeholder="Search city, area or district..."
                        className="h-11 rounded-xl pl-9 pr-11 text-body-lg bg-background border border-border shadow-sm hover:border-primary/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        role="combobox"
                        aria-label="Search city, area or district"
                        aria-expanded={true}
                        aria-autocomplete="list"
                        aria-controls="location-results-listbox"
                        aria-activedescendant={selectedIndex >= 0 && query.trim().length >= 2 && !isSearching ? `location-option-${selectedIndex}` : undefined}
                        disabled={disabled}
                    />
                    {isSearching ? (
                        <Spinner
                            size="sm"
                            className="absolute right-3 top-1/2 -translate-y-1/2"
                        />
                    ) : query ? (
                        <button onClick={handleClearQuery} className="absolute right-0 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer grid size-11 place-items-center rounded-md" type="button" aria-label="Clear search">
                            <X className="size-[theme(spacing[3.5])]" />
                        </button>
                    ) : null}
                </div>

                {/* 2. Auto-Detect / GPS Tile (Directly Below Search) */}
                <Button
                    type="button"
                    variant="outline"
                    className={cn(
                        "h-auto min-h-11 w-full landscape:w-auto landscape:max-w-[40%] justify-between rounded-xl border-primary/25 bg-primary/5 px-3 py-2 text-body font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer",
                        isDetecting && "border-primary/50 bg-primary/10"
                    )}
                    disabled={disabled || isDetecting || !!successFeedback}
                    onClick={handlePanelDetect}
                >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {successFeedback ? (
                            <Target className="h-4 w-4 shrink-0 text-success-dark dark:text-success" />
                        ) : (
                            <Target className={cn("h-4 w-4 shrink-0 text-primary", isDetecting && "animate-spin")} />
                        )}
                        <div className="flex flex-col items-start leading-tight min-w-0 flex-1 text-left">
                            {successFeedback ? (
                                <span className="text-success-dark dark:text-success font-semibold truncate w-full text-body">{successFeedback}</span>
                            ) : isDetecting ? (
                                <span className="truncate w-full text-caption text-primary">{detectFeedback || "Detecting location..."}</span>
                            ) : (location?.source === "auto" || location?.source === "ip") && location?.display ? (
                                <>
                                    <span className="truncate w-full font-semibold text-foreground text-body">{location.display}</span>
                                    <span className="text-tiny font-medium text-success-dark dark:text-success mt-0.5 w-full truncate">Auto-Detected Location</span>
                                </>
                            ) : (
                                <span className="truncate w-full font-semibold text-foreground text-body">Use Current Location</span>
                            )}
                        </div>
                    </div>
                </Button>

                {/* Error Feedback */}
                {detectFeedback && !isDetecting && (
                    <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-2.5 py-1.5">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 size-[theme(spacing[3.5])] shrink-0 text-destructive" />
                            <p className="text-caption font-medium leading-4 text-destructive">{detectFeedback}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Scrollable Results Area */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain py-1.5 px-1 flex flex-col gap-0.5 focus:outline-none", isSearching && "opacity-60")}>
                    {children}
                </div>
            </div>
        </div>
    );
}
