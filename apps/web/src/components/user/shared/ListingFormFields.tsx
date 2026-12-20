"use client";
import { Field, MapPin, FormError } from "@esparex/ui";
import { cn } from "@/lib/utils";

export { ListingTitleField, ListingDescriptionField } from './ListingTextFields';
export { ListingImagesField } from "./ListingImagesField";

export { ListingPriceField } from "./ListingPriceField";

interface ListingLocationFieldProps {
    display: string;
    placeholder?: string;
    fixedLabel?: string;
    error?: string;
    helperText?: string;
}

export function ListingLocationField({
    display,
    placeholder,
    fixedLabel = "Fixed",
    error,
    helperText,
}: ListingLocationFieldProps) {
    return (
        <Field label="Listing Location" labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" error={error}>
            <div className="space-y-2">
                {display ? (
                    <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 text-body text-foreground-secondary">
                        <MapPin className="w-4 h-4 text-foreground-subtle shrink-0" />
                        <span className="truncate">{display}</span>
                        <span className="ml-auto shrink-0 rounded bg-muted px-2 py-0.5 text-tiny font-medium uppercase text-foreground-secondary">
                            {fixedLabel}
                        </span>
                    </div>
                ) : (
                    placeholder
                        ? (
                            <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 text-body text-foreground-secondary">
                                <MapPin className="w-4 h-4 text-foreground-subtle shrink-0" />
                                <span className="truncate">{placeholder}</span>
                                <span className="ml-auto shrink-0 rounded bg-muted px-2 py-0.5 text-tiny font-medium uppercase text-foreground-secondary">
                                    {fixedLabel}
                                </span>
                            </div>
                        )
                        : <div className="h-10 rounded-xl bg-muted animate-pulse" />
                )}
                {helperText && !error ? (
                    <p className="text-caption text-muted-foreground">{helperText}</p>
                ) : null}
            </div>
        </Field>
    );
}

interface CategorySelectorGridProps {
    "aria-errormessage"?: string;
    id?: string;
    categories: Array<{ id?: string; name?: string; icon?: React.ComponentType<{ className?: string }> }>;
    selectedCategoryId?: string;
    onSelect: (id: string) => void;
    disabled?: boolean;
    defaultIcon: React.ComponentType<{ className?: string }>;
    error?: string;
}

export function CategorySelectorGrid({
    id,
    categories,
    selectedCategoryId,
    onSelect,
    disabled = false,
    defaultIcon: DefaultIcon,
    "aria-errormessage": fieldErrorId,
    error
}: CategorySelectorGridProps) {
    const errorId = fieldErrorId ?? (error && id ? id + "-error" : undefined);
    return (
        <div className="space-y-1.5">
            <div className={cn(
                "grid grid-cols-3 sm:grid-cols-4 gap-2.5 rounded-xl",
                error ? "ring-2 ring-destructive/20 bg-destructive/5 p-1" : ""
            )}>
            {categories.map((cat, index) => {
                const Icon = cat.icon || DefaultIcon;
                const selected = cat.id === selectedCategoryId;
                return (
                    <button
                        key={cat.id}
                        id={index === 0 ? id : undefined}
                        aria-invalid={index === 0 && (error || errorId) ? true : undefined}
                        aria-describedby={errorId}
                        type="button"
                        onClick={() => {
                            // F-K2: removed e.currentTarget.blur() — it dropped
                            // focus to document.body on Enter/Space activation,
                            // losing focus inside the trap and breaking
                            // screen-reader context.
                            onSelect(cat.id || "");
                        }}
                        disabled={disabled}
                        aria-label={cat.name}
                        aria-pressed={selected}
                        className={cn(
                            "flex flex-col items-center justify-center gap-1 h-[56px] sm:h-[60px] py-1 px-2 rounded-xl transition-all duration-200 cursor-pointer select-none group border",
                            selected
                                ? "bg-primary/10 border border-primary text-primary font-medium shadow-sm"
                                : "bg-card hover:bg-muted border-border text-foreground hover:border-border shadow-sm",
                            disabled && !selected ? "opacity-40 cursor-not-allowed" : ""
                        )}
                    >
                        <Icon className={cn("w-4 h-4 sm:w-5 sm:h-5 transition-colors", selected ? "text-primary stroke-2" : "text-foreground-subtle group-hover:text-primary")} />
                        <span className={cn(
                            "text-tiny sm:text-caption text-center leading-tight tracking-tight w-full px-0.5",
                            selected ? "text-link-dark font-medium" : "text-foreground font-normal group-hover:text-primary line-clamp-2"
                        )}>
                            {cat.name}
                        </span>
                    </button>
                );
            })}
            </div>
            {error && <FormError id={id && id + "-error"} message={error} className="px-1" />}
        </div>
    );
}

export function getFirstFormErrorMessage(error: unknown): string | undefined {
    if (!error) return undefined;
    if (typeof error === "string") return error;
    if (Array.isArray(error)) {
        for (const item of error) {
            const nested = getFirstFormErrorMessage(item);
            if (nested) return nested;
        }
        return undefined;
    }
    if (typeof error === "object") {
        const record = error as Record<string, unknown>;
        if (typeof record.message === "string" && record.message.trim().length > 0) {
            return record.message;
        }
        for (const value of Object.values(record)) {
            const nested = getFirstFormErrorMessage(value);
            if (nested) return nested;
        }
    }
    return undefined;
}
