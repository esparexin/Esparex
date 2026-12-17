"use client";
import { Field } from "@esparex/ui";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@esparex/ui";
import { Textarea } from "@esparex/ui";
import { cn } from "@/lib/utils";

interface ListingTitleFieldProps {
    label: string;
    error?: string;
    required?: boolean;
    registerProps: UseFormRegisterReturn;
    placeholder: string;
    valueLength: number;
    maxLength?: number;
}

export function ListingTitleField({ label, error, required = true, registerProps, placeholder, valueLength, maxLength = 60 }: ListingTitleFieldProps) {
    return (
        <Field label={label} labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" error={error} required={required}>
            <div className="relative">
                <Input
                    {...registerProps}
                    placeholder={placeholder}
                    maxLength={maxLength}
                    className="pr-16 h-11 text-body-lg md:text-body font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle border-border rounded-xl shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                />
                <span className={cn(
                    "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-tiny font-normal tabular-nums",
                    valueLength > (maxLength - 5) ? "text-destructive" : "text-foreground-subtle"
                )}>
                    {valueLength}/{maxLength}
                </span>
            </div>
        </Field>
    );
}

interface ListingDescriptionFieldProps {
    label?: string;
    error?: string;
    required?: boolean;
    registerProps: UseFormRegisterReturn;
    placeholder?: string;
    helperText?: string;
    valueLength: number;
    maxLength?: number;
}

export function ListingDescriptionField({ label = "Description", error, required = true, registerProps, placeholder, helperText, valueLength, maxLength = 2000 }: ListingDescriptionFieldProps) {
    return (
        <Field label={label} labelClassName="text-caption sm:text-small font-medium text-foreground-secondary" error={error} required={required}>
            <div className="space-y-1.5">
                <div className="relative">
                    <Textarea
                        {...registerProps}
                        placeholder={placeholder}
                        maxLength={maxLength}
                        className="min-h-[120px] pb-6 text-body-lg md:text-body font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle leading-relaxed border-border rounded-xl shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary resize-none"
                    />
                    <span className={cn(
                        "pointer-events-none absolute right-3 bottom-2 text-tiny font-normal tabular-nums",
                        valueLength > (maxLength - 100) ? "text-destructive" : "text-foreground-subtle"
                    )}>
                        {valueLength}/{maxLength}
                    </span>
                </div>
                {helperText && !error ? (
                    <p className="text-caption text-muted-foreground">{helperText}</p>
                ) : null}
            </div>
        </Field>
    );
}
