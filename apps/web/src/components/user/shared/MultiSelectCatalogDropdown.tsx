"use client";
import { Input, useFieldContext, Check, ChevronDown, X, Search, Z_INDEX } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useMultiSelectCatalogDropdownModel } from './useMultiSelectCatalogDropdownModel';
export { type CatalogItem, type MultiSelectCatalogDropdownProps } from './useMultiSelectCatalogDropdownModel';
export function MultiSelectCatalogDropdown(...args: Parameters<typeof useMultiSelectCatalogDropdownModel>) {
    const field = useFieldContext();
    const {
        value, placeholder, disabled, error, id, open, setOpen, search, setSearch, containerRef,
        triggerRef, searchRef, listId, activeId, handleKeyDown, setActiveIndex, listboxRef, filteredItems, handleToggleItem, handleRemoveChip, selectedItems,
    } = useMultiSelectCatalogDropdownModel(...args);
    return (
        <div ref={containerRef} onBlur={event => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }} className="relative w-full space-y-2">
            <button
                type="button" id={id}
                ref={triggerRef}
                aria-invalid={Boolean(error)}
                aria-describedby={field?.hasError ? field.errorId : undefined}
                aria-controls={open ? listId : undefined}
                onKeyDown={event => {
                    if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setSearch("");
                        setOpen(true);
                    }
                }}
                disabled={disabled}
                // Keep WebKit from blurring the search and closing the list before this click toggles it.
                onMouseDown={event => { if (open) event.preventDefault(); }}
                onClick={() => { setSearch(""); setOpen(!open); }}
                aria-expanded={open} aria-haspopup="listbox"
                className={cn(
                    "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-left text-body-lg md:text-body font-normal text-foreground shadow-sm transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary",
                    error && "border-destructive ring-destructive/20",
                    disabled && "cursor-not-allowed opacity-60"
                )}
            >
                <span className={cn("truncate", value.length === 0 && "text-foreground-secondary")}>
                    {value.length === 0
                        ? placeholder
                        : `${value.length} selected (${selectedItems.map((i) => i.name).join(", ")})`}
                </span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-foreground-subtle transition-transform duration-200", open && "rotate-180")} />
            </button>
            {selectedItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedItems.map((item) => {
                        const itemId = item.id || (item._id as string);
                        return (
                            <span
                                key={itemId}
                                className="inline-flex items-center rounded-lg border border-primary/20 bg-primary/10 pl-2.5 text-caption font-medium text-link-dark shadow-sm"
                            >
                                <span>{item.name}</span>
                                {!disabled && (
                                    <button
                                        type="button" onClick={(e) => handleRemoveChip(itemId, e)}
                                        aria-label={`Remove ${item.name}`}
                                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-primary/20 text-primary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                )}
                            </span>
                        );
                    })}
                </div>
            )}
            {open && (
                <div
                    ref={listboxRef}
                    className="absolute top-full left-0 mt-1.5 flex max-h-60 w-full flex-col rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 scroll-mb-6"
                    // design-token-ignore: z-index must use Z_INDEX token via inline style per zIndex.ts governance
                    style={{ zIndex: Z_INDEX.alertDialogOverlay }}
                >
                    <div className="flex shrink-0 items-center gap-2 bg-popover p-1">
                        <Search aria-hidden className="size-4 shrink-0 text-foreground-subtle" />
                        <Input
                            ref={searchRef}
                            id={id + "-search"}
                            role="combobox"
                            aria-label={placeholder}
                            aria-expanded
                            aria-controls={listId}
                            aria-activedescendant={activeId}
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            placeholder="Search options…"
                            onKeyDown={event => {
                                if (event.key === "Enter") event.preventDefault();
                                if (!search && (event.key === "Home" || event.key === "End")) {
                                    event.preventDefault();
                                    setActiveIndex(event.key === "Home" ? 0 : filteredItems.length - 1);
                                } else handleKeyDown(event);
                            }}
                        />
                    </div>
                    <div className="min-h-0 overflow-y-auto overscroll-contain" id={listId} role="listbox" aria-label={placeholder} aria-multiselectable="true">
                    {filteredItems.length === 0 ? (
                        <div role="option" aria-disabled="true" aria-selected="false" className="p-3 text-center text-caption text-foreground-subtle">
                            {search ? `No options matching "${search}"` : "No options available"}
                        </div>
                    ) : (
                        filteredItems.map((item, index) => {
                            const itemId = item.id || (item._id as string);
                            const isSelected = value.includes(itemId);
                            return (
                                <button
                                    key={itemId}
                                    type="button" id={listId + "-" + index}
                                    tabIndex={-1}
                                    onMouseDown={event => event.preventDefault()}
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => {
                                        handleToggleItem(itemId);
                                        searchRef.current?.focus({ preventScroll: true });
                                    }}
                                    className={cn(
                                        "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-body transition-colors select-none",
                                        activeId === listId + "-" + index && "ring-2 ring-inset ring-ring",
                                        isSelected
                                            ? "bg-primary/10 font-medium text-link-dark"
                                            : "text-foreground hover:bg-muted hover:text-primary cursor-pointer"
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                                            isSelected
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border bg-card"
                                        )}
                                    >
                                        {isSelected && <Check className="h-3 w-3 stroke-2" />}
                                    </div>
                                    <span className="truncate">{item.name}</span>
                                </button>
                            );
                        })
                    )}
                    </div>
                </div>
            )}
        </div>
    );
}
