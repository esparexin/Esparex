"use client";

import type { ReactNode } from "react";
import { Field, Input } from "@esparex/ui";

export function CatalogTextInputField({
    label, value, onChange, placeholder, required = true, maxLength,
}: {
    label: ReactNode; value: string; onChange: (value: string) => void; placeholder: string; required?: boolean; maxLength?: number;
}) {
    return (
        <Field label={label} required={required} labelClassName="text-tiny font-bold text-foreground-tertiary uppercase tracking-wider">
            <Input required={required} type="text" maxLength={maxLength}
                className="px-4 font-medium"
                placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)}
            />
        </Field>
    );
}
