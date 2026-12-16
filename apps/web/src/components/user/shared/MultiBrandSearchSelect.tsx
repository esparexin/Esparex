"use client";
import { Search, X, Check, ChevronDown, Z_INDEX } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useMultiBrandSearchSelectModel } from './useMultiBrandSearchSelectModel';

export { type MultiBrandSearchSelectProps } from './useMultiBrandSearchSelectModel';
export function MultiBrandSearchSelect(...args: Parameters<typeof useMultiBrandSearchSelectModel>) {
    const multiBrandSearchSelectModelState = useMultiBrandSearchSelectModel(...args);
    const {
        brandMap, values, disabled, placeholder, error, id, search, setSearch, isOpen, setIsOpen,
        containerRef, inputRef, filteredBrands, selectedBrandEntries, handleToggleBrand,
        handleRemoveBrand,
    } = multiBrandSearchSelectModelState;

    return (
        <div ref={containerRef} className="relative w-full space-y-2">
            {/* Input trigger area */}
            <div
                onClick={() => {
                    if (!disabled) {
                        setIsOpen(true);
                        inputRef.current?.focus();
                    }
                }}
                className={cn(
                    "flex min-h-11 w-full items-center gap-2 rounded-xl border border-border bg-background px-3 py-1.5 shadow-sm transition-all cursor-text",
                    isOpen && "ring-2 ring-primary/20 border-primary",
                    error && "border-destructive ring-destructive/20",
                    disabled && "cursor-not-allowed opacity-60 bg-muted/30"
                )}
            >
                <Search className="h-4 w-4 shrink-0 text-foreground-subtle" />
                <input
                    ref={inputRef}
                    id={id}
                    type="text"
                    disabled={disabled}
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        if (!isOpen) setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    placeholder={values.length === 0 ? placeholder : "Add another brand..."}
                    className="flex-1 bg-transparent text-body-lg md:text-body font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle focus:outline-none min-w-[120px]"
                />
                <ChevronDown
                    className={cn(
                        "h-4 w-4 shrink-0 text-foreground-subtle transition-transform duration-200",
                        isOpen && "rotate-180"
                    )}
                />
            </div>

            {/* Selected Brand Chips */}
            {selectedBrandEntries.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {selectedBrandEntries.map((brand) => (
                        <span
                            key={brand.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-2.5 py-1 text-caption font-medium text-primary shadow-sm"
                        >
                            <span>{brand.name}</span>
                            {!disabled && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveBrand(brand.id);
                                    }}
                                    aria-label={`Remove ${brand.name}`}
                                    className="rounded-full hover:bg-primary/20 p-1.5 text-primary relative before:absolute before:-inset-2 before:content-[''] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                        </span>
                    ))}
                </div>
            )}

            {/* Dropdown list */}
            {isOpen && (
                <div
                    role="listbox"
                    aria-multiselectable="true"
                    className="absolute top-full left-0 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95"
                    // design-token-ignore: z-index must use Z_INDEX token via inline style per zIndex.ts governance
                    style={{ zIndex: Z_INDEX.alertDialogOverlay }}
                >
                    {filteredBrands.length === 0 ? (
                        <div className="p-3 text-center text-caption text-foreground-subtle">
                            {search ? `No brands matching "${search}"` : "No brands available"}
                        </div>
                    ) : (
                        filteredBrands.map((brandName) => {
                            const idOrName = brandMap[brandName]?.id ?? brandMap[brandName]?._id ?? brandName;
                            const isSelected = values.includes(idOrName);
                            return (
                                <button
                                    key={brandName}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => handleToggleBrand(brandName)}
                                    className={cn(
                                        "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-body transition-colors select-none",
                                        isSelected
                                            ? "bg-primary/10 font-medium text-primary"
                                            : "text-foreground hover:bg-muted hover:text-primary cursor-pointer"
                                    )}
                                >
                                    <span>{brandName}</span>
                                    {isSelected && <Check className="h-4 w-4 stroke-2 text-primary" />}
                                </button>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
}
