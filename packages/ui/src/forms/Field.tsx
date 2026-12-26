"use client";

import * as React from "react";
import { cn } from "../utils";
import { FormError } from "./FormError";

export interface FieldContextValue {
    id: string;
    errorId: string;
    hasError: boolean;
    error?: string;
    required?: boolean;
}

export const FieldContext = React.createContext<FieldContextValue | null>(null);

export function useFieldContext() {
    return React.useContext(FieldContext);
}

export function useFieldControlProps(props: React.AriaAttributes & { id?: string }) {
    const field = useFieldContext();
    const errorId = field?.hasError ? field.errorId : undefined;
    const describedBy = [props["aria-describedby"], errorId].filter(Boolean).join(" ");
    return {
        id: props.id ?? field?.id,
        "aria-invalid": props["aria-invalid"] ?? (field?.hasError || undefined),
        "aria-required": props["aria-required"] ?? field?.required,
        "aria-describedby": describedBy ? [...new Set(describedBy.split(/\s+/))].join(" ") : undefined,
    };
}

/** Context for uncontrolled and non-RHF fields. Controller consumers use FieldRoot. */
export function Field({
    id: customId,
    label,
    error,
    required,
    headerExtra,
    children,
    className,
    labelClassName,
}: {
    id?: string;
    label?: React.ReactNode;
    error?: string;
    required?: boolean;
    headerExtra?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    labelClassName?: string;
}) {
    const reactId = React.useId().replace(/:/g, "");
    const resolvedId = customId ?? `field-${reactId}`;
    const errorId = `error-${resolvedId}`;

    return (
        <FieldContext.Provider
            value={{
                id: resolvedId,
                errorId,
                hasError: !!error,
                error,
                required,
            }}
        >
            <div className={cn("space-y-1.5", className)}>
                {label && (
                    <div className="flex items-center justify-between gap-2">
                        <label
                            htmlFor={resolvedId}
                            className={cn(
                                "text-small font-medium leading-snug text-foreground-secondary peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
                                labelClassName
                            )}
                        >
                            {label}
                            {required && <span aria-hidden="true" className="text-destructive ml-1">*</span>}
                        </label>
                        {headerExtra}
                    </div>
                )}
                {children}
                <FormError id={errorId} message={error} className="text-caption font-normal text-destructive" />
            </div>
        </FieldContext.Provider>
    );
}
Field.displayName = "Field";
