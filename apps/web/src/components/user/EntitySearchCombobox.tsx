"use client";
import { Button, Input, Loader2, X, Plus, ChevronDown } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { type EntitySearchComboboxProps } from './entitySearchProps';
import { useEntitySelection } from './useEntitySelection';
import { useEntityKeyboard } from './UseEntityKeyboard';
import { renderEntityOptions } from './RenderEntityOptions';

export { type EntitySearchComboboxProps } from './entitySearchProps';
export function EntitySearchCombobox<T>(props: EntitySearchComboboxProps<T>) {
    const entitySelectionState = useEntitySelection<T>(props);
    const entityKeyboardState = useEntityKeyboard<T>(entitySelectionState);
    const {
        loading, placeholder, disabled, className, id, autoFocus, onClear,
        canPropose, proposeType, search, setSearch, isEditing, setIsEditing, containerRef,
        isMobile, selectedName, listboxId, isListOpen, handleProposeCustom, handleKeyDown,
        activeOptionId,
    } = entitySelectionState;
    const { desktopDropdownContent } = entityKeyboardState;

    const customAction = canPropose && (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 text-primary"
            aria-label={`Add "${search.trim()}" as custom ${proposeType}`}
            onClick={() => handleProposeCustom(search)}
        >
            <Plus className="size-5" />
        </Button>
    );

    return (
        <div
            className={cn("relative", className)}
            ref={containerRef}
        >
            <div className={cn("relative group", disabled && "[&_.lucide-chevron-down]:hidden")}>
                {loading && (
                    <div className="absolute right-12 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                        <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    </div>
                )}
                <Input
                    id={id}
                    aria-invalid={props.errorId ? true : undefined}
                    aria-describedby={props.errorId}
                    readOnly={isMobile}
                    autoFocus={autoFocus && !isMobile}
                    value={isEditing && !isMobile ? search : selectedName}
                    onChange={e => setSearch(e.target.value)}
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
                        loading ? "pr-20" : "pr-12"
                    )}
                    role="combobox"
                    aria-expanded={isListOpen}
                    aria-haspopup="listbox"
                    aria-controls={isListOpen ? listboxId : undefined}
                    aria-activedescendant={activeOptionId}
                    autoComplete="off"
                />

                {!disabled && selectedName && !isEditing ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onClear}
                        aria-label="Remove selection"
                        className="absolute right-1 top-1/2 -translate-y-1/2 text-foreground-secondary hover:text-destructive"
                    >
                        <X className="size-4" />
                    </Button>
                ) : !isMobile && customAction ? customAction : (
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-foreground-subtle pointer-events-none" />
                )}
            </div>

            {/* Listbox overlay */}
            {isListOpen && (
                isMobile ? (
                    renderEntityOptions<T>(entitySelectionState, customAction)
                ) : (
                    desktopDropdownContent
                )
            )}
        </div>
    );
}
