"use client";
import { Loader2, X, Plus, ChevronDown } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { Input } from "@esparex/ui";
import { type EntitySearchComboboxProps } from './entitySearchProps';
import { useEntitySelection } from './useEntitySelection';
import { useEntityKeyboard } from './UseEntityKeyboard';
import { renderEntityOptions } from './RenderEntityOptions';

export { type EntitySearchComboboxProps } from './entitySearchProps';
export function EntitySearchCombobox<T>(props: EntitySearchComboboxProps<T>) {
    const entitySelectionState = useEntitySelection<T>(props);
    const entityKeyboardState = useEntityKeyboard<T>(entitySelectionState);
    const {
        loading, placeholder, disabled, isCustom, className, id, autoFocus, onClear, onSearchChange,
        onProposeCustom, proposeType, search, setSearch, isEditing, setIsEditing, containerRef,
        isMobile, selectedName, listboxId, isListOpen, handleProposeCustom, handleKeyDown,
        activeOptionId,
    } = entitySelectionState;
    const { desktopDropdownContent } = entityKeyboardState;

    return (
        <div
            className={cn("relative", className)}
            ref={containerRef}
        >
            <div className={cn("relative group", disabled && "[&_.lucide-chevron-down]:hidden")}>
                {loading && (
                    <div className="absolute right-9 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                        <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    </div>
                )}
                <Input
                    id={id}
                    aria-invalid={props.errorId ? true : undefined}
                    aria-describedby={props.errorId}
                    readOnly={isMobile}
                    autoFocus={autoFocus && !isMobile}
                    value={search || (isEditing ? "" : selectedName)}
                    onChange={(e) => {
                        const val = e.target.value;
                        setSearch(val);
                        onSearchChange?.(val);
                    }}
                    onClick={() => {
                        if (!disabled) setIsEditing(true);
                    }}
                    onFocus={() => {
                        if (!isMobile && !disabled) setIsEditing(true);
                    }}
                    onKeyDown={(event) => {
                        if (isMobile && !isListOpen && (event.key === "Enter" || event.key === "ArrowDown")) {
                            event.preventDefault();
                            setIsEditing(true);
                            return;
                        }
                        handleKeyDown(event);
                    }}
                    placeholder={loading ? "Loading options..." : placeholder}
                    disabled={disabled}
                    className={cn(
                        "pl-3 h-11 text-body-lg md:text-body font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle border-border rounded-xl shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary cursor-pointer",
                        loading ? "pr-14" : "pr-9"
                    )}
                    role="combobox"
                    aria-expanded={isListOpen}
                    aria-haspopup="listbox"
                    aria-controls={isListOpen ? listboxId : undefined}
                    aria-activedescendant={activeOptionId}
                    autoComplete="off"
                />

                {/* Clean inline + / X controls on the right side of the input field */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                    {!disabled && (isCustom || (selectedName && !isEditing)) ? (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setSearch("");
                                onClear?.();
                            }}
                            title="Remove selection"
                            aria-label="Remove selection"
                            className="min-h-8 min-w-8 p-1.5 rounded-md text-foreground-secondary hover:text-destructive hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    ) : !disabled && search.trim() && onProposeCustom ? (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleProposeCustom(search);
                            }}
                            title={`Add "${search.trim()}" as custom ${proposeType}`}
                            aria-label={`Add "${search.trim()}" as custom ${proposeType}`}
                            className="min-h-8 min-w-8 p-1.5 rounded-md text-destructive hover:text-destructive hover:bg-destructive-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <Plus className="w-5 h-5 font-bold stroke-[2.5]" />
                        </button>
                    ) : (
                        <ChevronDown className="w-4 h-4 text-foreground-subtle pointer-events-none" />
                    )}
                </div>
            </div>

            {/* Listbox overlay */}
            {isListOpen && (
                isMobile ? (
                    renderEntityOptions<T>(entitySelectionState)
                ) : (
                    desktopDropdownContent
                )
            )}
        </div>
    );
}
