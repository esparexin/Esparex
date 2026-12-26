"use client";

import { useRef } from "react";
import { AlertCircle, Search, Target, X } from "@esparex/ui";
import { Button, Spinner } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { cn } from "@/lib/utils";

export function LocationSelectorPanel({
    active = false, onActiveChange, className,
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
    active?: boolean;
    onActiveChange?: (value: boolean) => void;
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
    const field = useRef<HTMLInputElement>(null);
    const close = useRef<HTMLButtonElement>(null);
    const editing = active || Boolean(query);
    const cancel = () => {
        handleClearQuery();
        onActiveChange?.(false);
        close.current?.focus({ preventScroll: true });
    };
    return (
        <div className={cn("flex h-full min-h-0 flex-col bg-background", className)}>
            <div className="relative flex min-h-12 shrink-0 items-center justify-center border-b border-border">
                {onClose && (
                    <button ref={close} type="button" onClick={onClose}
                        className="absolute left-2 grid size-11 place-items-center rounded-full hover:bg-muted" aria-label="Close location selector">
                        <X className="size-5" />
                    </button>
                )}
                <h2 className="text-body-lg font-semibold">Location</h2>
            </div>
            <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
                <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
                        {isSearching ? <Spinner size="sm" label="Searching locations" /> : <Search className="size-4 text-muted-foreground" />}
                    </span>
                    <Input
                        ref={field}
                        onFocus={() => onActiveChange?.(true)}
                        onKeyDown={onKeyDown}
                        enterKeyHint="search"
                        id="location-selector-search-input"
                        placeholder={editing ? "Search location" : "Search city, area or district"}
                        className="h-11 rounded-xl pl-9 pr-12 text-body-lg bg-background border border-border shadow-sm hover:border-primary/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        role="combobox"
                        aria-label="Search city, area or district"
                        aria-expanded={editing}
                        aria-autocomplete="list"
                        aria-controls="location-results-listbox"
                        aria-activedescendant={selectedIndex >= 0 && query.trim().length !== 1 && !isSearching ? `location-option-${selectedIndex}` : undefined}
                        disabled={disabled}
                    />
                    {query ? (
                        <button onClick={() => {
                            handleClearQuery();
                            field.current?.focus({ preventScroll: true });
                        }} className="absolute right-0 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer grid size-11 place-items-center rounded-md" type="button" aria-label="Clear search">
                            <X className="size-[theme(spacing[3.5])]" />
                        </button>
                    ) : null}
                </div>

                {editing && <Button variant="ghost" type="button" onClick={cancel} className="h-11 px-2">Cancel</Button>}
            </div>
            <div key={editing ? "search" : "browse"}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                {!editing && (
                    <Button type="button" variant="ghost" disabled={disabled || isDetecting || !!successFeedback}
                        onClick={handlePanelDetect}
                        className="h-auto min-h-11 w-full justify-start gap-3 rounded-none border-b border-border px-2 py-3 text-primary">
                        <Target className={cn("size-5 shrink-0", isDetecting && "motion-safe:animate-spin")} />
                        <span className="min-w-0 text-left">
                            <span className="block text-body font-semibold">
                                {successFeedback || (isDetecting ? detectFeedback || "Detecting location..." : "Use Current Location")}
                            </span>
                            {location?.source === "auto" && (
                                <span className="block whitespace-normal text-caption text-foreground">{location.formattedAddress}</span>
                            )}
                        </span>
                    </Button>
                )}
                {/* Error Feedback */}
                {!editing && detectFeedback && !isDetecting && (
                    <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-2.5 py-1.5">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="mt-0.5 size-[theme(spacing[3.5])] shrink-0 text-destructive" />
                            <p className="text-caption font-medium leading-4 text-destructive">{detectFeedback}</p>
                        </div>
                    </div>
                )}
                {children}
            </div>
        </div>
    );
}
