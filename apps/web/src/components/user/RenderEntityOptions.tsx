"use client";
import { focusSheetInput } from "@/hooks/useVisualViewport";
import { Search, Plus } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { Sheet, SheetContent, SheetTitle } from "@esparex/ui";
import { EntitySearchOptionsList } from "./EntitySearchOptionsList";
import { useEntitySelection } from './useEntitySelection';

export function renderEntityOptions<T>(entitySelectionState: NonNullable<ReturnType<typeof useEntitySelection<T>>>) {
    const {
        loading, placeholder, title, emptyMessage, onSearchChange, onProposeCustom, proposeType,
        getLabel, getId, renderItem, search, setSearch, sanitizedTitle, listboxId,
        filteredItems, handleItemSelect, handleProposeCustom, handleClose, activeIndex, activeOptionId, handleKeyDown,
    } = entitySelectionState;
    return (
        <Sheet open={true} onOpenChange={(open) => { if (!open) handleClose(); }}>
            <SheetContent
                side="bottom"
                layer="selection"
                onOpenAutoFocus={focusSheetInput}
                data-keyboard-anchor="bottom"
                className="transition-none !animate-none max-h-[min(65vh,calc(var(--visual-viewport-height,100dvh)-1rem))] px-2 pb-2"
            >
                <SheetTitle className="sr-only">{title}</SheetTitle>
                <div className="flex min-h-0 flex-col">
                    <div className="sticky top-0 shrink-0 bg-surface pt-1 pb-3 pl-1 pr-12 z-10 border-b border-border mb-2">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-subtle" />
                        <Input
                            role="combobox"
                            aria-label={placeholder}
                            aria-expanded={true}
                            aria-controls={listboxId}
                            aria-activedescendant={activeOptionId}
                            onKeyDown={handleKeyDown}
                            id={`drawer-search-input-${sanitizedTitle}`}
                            value={search}
                            onChange={(e) => {
                                 const val = e.target.value;
                                 setSearch(val);
                                 onSearchChange?.(val);
                            }}
                            placeholder={placeholder}
                            className="pl-9 pr-10 h-11 text-body-lg font-normal text-foreground border-border rounded-xl shadow-sm placeholder:font-normal placeholder:text-foreground-subtle"
                        />
                        {search.trim() && onProposeCustom && (
                            <button
                                 type="button"
                                 onClick={() => handleProposeCustom(search)}
                                 title={`Add "${search.trim()}" as custom ${proposeType}`}
                                 aria-label={`Add "${search.trim()}" as custom ${proposeType}`}
                                 className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-8 min-w-8 p-1.5 rounded-md text-primary hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                 <Plus className="w-5 h-5 font-bold stroke-[2.5]" />
                            </button>
                        )}
                    </div>
                </div>
                <div id={listboxId} role="listbox" aria-label={title} className="flex flex-col gap-1 overflow-y-auto flex-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <EntitySearchOptionsList
                        items={filteredItems}
                        loading={loading}
                        activeIndex={activeIndex}
                        isMobileView
                        emptyMessage={emptyMessage}
                        sanitizedTitle={sanitizedTitle}
                        getLabel={getLabel}
                        getId={getId}
                        renderItem={renderItem}
                        onSelect={handleItemSelect}
                    />
                </div>
            </div>
            </SheetContent>
        </Sheet>
    );
}
