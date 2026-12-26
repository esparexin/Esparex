"use client";
import { ChevronDown, MapPin, Target, X } from "@esparex/ui";
import { Input, Spinner } from "@esparex/ui";
import { DEFAULT_APP_LOCATION } from "@/types/location";
import { cn } from "@/lib/utils";
import { useHeaderLocationModel } from './useHeaderLocationModel';

export function HeaderLocation(...args: Parameters<typeof useHeaderLocationModel>) {
    const headerLocationModelState = useHeaderLocationModel(...args);
    const {
        editing, isSearching, activeOption, isOpen, onOpenChange, onQueryChange, isDetecting, mounted, inputRef, tooltipText,
        resolvedHeaderText, handleActionClick, handleFocus, handleBlur,
        handleContainerClick, handleKeyDown, displayValue,
    } = headerLocationModelState;

    return (
        <div
            onClick={handleContainerClick}
            className={cn(
                "flex items-center gap-0 rounded-xl border border-border bg-background pl-2 h-11 shadow-sm transition-colors w-40 lg:w-64 cursor-text",
                isOpen
                    ? "border-primary ring-2 ring-primary/20 bg-background"
                    : "hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
            )}
            title={mounted ? (tooltipText || resolvedHeaderText) : DEFAULT_APP_LOCATION.display}
        >
            <span className={cn("mr-1 shrink-0 items-center", editing ? "flex" : "hidden lg:flex")}>
                {editing && isSearching ? <Spinner size="sm" label="Searching locations" /> : (
                    <MapPin aria-hidden="true" className="size-4 text-primary" />
                )}
            </span>

            <Input
                ref={inputRef}
                type="text"
                value={displayValue}
                placeholder="Search city..."
                onChange={(e) => {
                    if (onQueryChange) onQueryChange(e.target.value);
                    if (!isOpen && onOpenChange) onOpenChange(true);
                }}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                className="min-w-0 flex-1 bg-transparent border-0 p-0 h-auto shadow-none focus-visible:ring-0 text-body-lg md:text-body font-medium text-foreground placeholder:text-foreground-subtle focus:outline-none truncate cursor-text"
                role="combobox"
                aria-autocomplete="list"
                aria-activedescendant={activeOption}
                aria-haspopup="listbox"
                aria-label="Location search and selection"
                aria-expanded={isOpen}
                aria-controls={isOpen ? "location-results-listbox" : undefined}
            />

            {editing ? (
                <button
                    type="button"
                    aria-label="Clear search"
                    onClick={(event) => {
                        event.stopPropagation();
                        onQueryChange?.("");
                        inputRef.current?.focus({ preventScroll: true });
                    }}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                    <X className="size-4" />
                </button>
            ) : (
                <>
                    {/* GPS action has one consistent purpose. */}
                    <button
                        type="button"
                        onClick={handleActionClick}
                        disabled={isDetecting}
                        title="Detect current location using GPS"
                        aria-label="Detect current location using GPS"
                        className="flex items-center justify-center size-11 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors shrink-0 cursor-pointer p-0.5"
                    >
                        {isDetecting ? (
                            <Spinner size="sm" className="size-[theme(spacing[3.5])] text-primary" />
                        ) : (
                            <Target className="h-4 w-4 text-primary shrink-0" />
                        )}
                    </button>

                    {/* Dropdown Chevron */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenChange) onOpenChange(!isOpen);
                        }}
                        id="header-location-toggle"
                        aria-label={isOpen ? "Close location dropdown" : "Open location dropdown"}
                        className="flex items-center justify-center size-11 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                    >
                        <ChevronDown className={cn("size-[theme(spacing[3.5])] transition-transform duration-200", isOpen && "rotate-180")} />
                    </button>
                </>
            )}
        </div>
    );
}
