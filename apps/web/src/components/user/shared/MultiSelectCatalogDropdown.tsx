"use client";
import { Check, ChevronDown, X, Search, Z_INDEX } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useMultiSelectCatalogDropdownModel } from './useMultiSelectCatalogDropdownModel';

export { type CatalogItem, type MultiSelectCatalogDropdownProps } from './useMultiSelectCatalogDropdownModel';
export function MultiSelectCatalogDropdown(...args: Parameters<typeof useMultiSelectCatalogDropdownModel>) {
    const multiSelectCatalogDropdownModelState = useMultiSelectCatalogDropdownModel(...args);
    const {
        items, value, placeholder, disabled, error, id, open, setOpen, search, setSearch, containerRef,
        listboxRef, filteredItems, handleToggleItem, handleRemoveChip, selectedItems,
    } = multiSelectCatalogDropdownModelState;

    return (
        <div ref={containerRef} className="relative w-full space-y-2">
            <button
                type="button"
                id={id}
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="listbox"
                className={cn(
                    "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-left text-body-lg md:text-body font-normal text-foreground shadow-sm transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary",
                    error && "border-destructive ring-destructive/20",
                    disabled && "cursor-not-allowed opacity-60"
                )}
            >
                <span className={cn("truncate", value.length === 0 && "text-foreground-subtle")}>
                    {value.length === 0
                        ? placeholder
                        : `${value.length} selected (${selectedItems.map((i) => i.name).join(", ")})`}
                </span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-foreground-subtle transition-transform duration-200", open && "rotate-180")} />
            </button>

            {/* Selected chips summary for fast review & removal */}
            {selectedItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedItems.map((item) => {
                        const itemId = item.id || (item._id as string);
                        return (
                            <span
                                key={itemId}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 text-caption font-medium text-primary shadow-sm"
                            >
                                <span>{item.name}</span>
                                {!disabled && (
                                    <button
                                        type="button"
                                        onClick={(e) => handleRemoveChip(itemId, e)}
                                        aria-label={`Remove ${item.name}`}
                                        className="rounded-full hover:bg-primary/20 p-1.5 text-primary relative before:absolute before:-inset-2 before:content-[''] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                )}
                            </span>
                        );
                    })}
                </div>
            )}

            {/* Dropdown Options List */}
            {open && (
                <div
                    ref={listboxRef}
                    role="listbox"
                    aria-multiselectable="true"
                    className="absolute top-full left-0 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 scroll-mb-6"
                    // design-token-ignore: z-index must use Z_INDEX token via inline style per zIndex.ts governance
                    style={{ zIndex: Z_INDEX.alertDialogOverlay }}
                >
                    {items.length > 5 && (
                        <div className="p-1 mb-1 border-b border-border">
                            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border">
                                <Search className="size-[theme(spacing[3.5])] text-foreground-subtle shrink-0" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search options..."
                                    className="w-full bg-transparent text-body-lg md:text-caption font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle focus:outline-none"
                                />
                            </div>
                        </div>
                    )}
                    {filteredItems.length === 0 ? (
                        <div className="p-3 text-center text-caption text-foreground-subtle">
                            {search ? `No options matching "${search}"` : "No options available"}
                        </div>
                    ) : (
                        filteredItems.map((item) => {
                            const itemId = item.id || (item._id as string);
                            const isSelected = value.includes(itemId);
                            return (
                                <button
                                    key={itemId}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => handleToggleItem(itemId)}
                                    className={cn(
                                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-body transition-colors select-none",
                                        isSelected
                                            ? "bg-primary/10 font-medium text-primary"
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
            )}
        </div>
    );
}
