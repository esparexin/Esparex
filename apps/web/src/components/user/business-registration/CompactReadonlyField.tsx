import { type ReactNode } from "react";
import { FormError } from "@esparex/ui";
import { Input } from "@esparex/ui";

export function CompactReadonlyField({
    id,
    label,
    value,
    placeholder,
    helperText,
    error,
    badge,
    fieldAction,
    children,
}: {
    id: string;
    label: string;
    value: string;
    placeholder?: string;
    helperText?: string;
    error?: string;
    badge?: ReactNode;
    fieldAction?: ReactNode;
    children?: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
                <label className="text-body font-semibold text-foreground-secondary" htmlFor={id}>
                    {label}
                </label>
                {badge}
            </div>
            {helperText ? <p className="text-caption leading-normal text-foreground-subtle">{helperText}</p> : null}
            <div className="flex items-center gap-2">
                <Input
                    id={id}
                    value={value}
                    readOnly
                    placeholder={placeholder}
                    className="h-11 flex-1 rounded-xl border-border bg-muted/40 font-normal text-body-lg md:text-body text-foreground-secondary placeholder:text-foreground-subtle focus-visible:ring-2 focus-visible:ring-primary/20"
                    aria-invalid={Boolean(error)}
                />
                {fieldAction ? <div className="shrink-0">{fieldAction}</div> : null}
            </div>
            {children}
            <FormError message={error} className="text-caption font-medium text-destructive" />
        </div>
    );
}
