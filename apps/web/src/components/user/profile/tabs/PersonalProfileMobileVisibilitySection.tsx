"use client";

import { Controller, type Control } from "react-hook-form";
import type { PersonalProfileValues } from "@esparex/contracts";

interface PersonalProfileMobileVisibilitySectionProps {
    control: Control<PersonalProfileValues>;
}

const VISIBILITY_OPTIONS = [
    { value: 'show', label: 'Show' },
    { value: 'on_request', label: 'On Request' },
    { value: 'hide', label: 'Hide' },
] as const;

export function PersonalProfileMobileVisibilitySection({
    control,
}: PersonalProfileMobileVisibilitySectionProps) {
    return (
        <div className="space-y-1 scroll-mt-[calc(6rem+env(safe-area-inset-top,0px))]">
            <span className="text-body font-semibold text-foreground-secondary">
                Phone Number Privacy
            </span>
            <Controller
                name="mobileVisibility"
                control={control}
                render={({ field }) => (
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1" role="radiogroup" aria-label="Phone Number Privacy">
                        {VISIBILITY_OPTIONS.map(opt => (
                            <label key={opt.value} className="relative flex cursor-pointer">
                                <input type="radio" name={field.name} value={opt.value} checked={field.value === opt.value}
                                    onChange={field.onChange} onBlur={field.onBlur} className="peer absolute inset-0 size-full cursor-pointer opacity-0" />
                                <span className="flex min-h-11 w-full items-center justify-center rounded-lg px-1 text-center text-caption font-semibold text-foreground-secondary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                                    {opt.label}
                                </span>
                            </label>
                        ))}
                    </div>
                )}
            />
        </div>
    );
}
