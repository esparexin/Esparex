"use client";

import { Input, Field } from "@esparex/ui";
import type { UseFormRegister } from "react-hook-form";
import type { PersonalProfileValues } from "@esparex/contracts";

interface PersonalProfileEmailSectionProps {
    register: UseFormRegister<PersonalProfileValues>;
    emailError?: string;
}

export function PersonalProfileEmailSection({
    register,
    emailError,
}: PersonalProfileEmailSectionProps) {
    return (
        <Field id="profile-email" error={emailError} labelClassName="text-body font-semibold text-foreground-secondary"
            label={
                <>
                    <span className="sm:hidden">Email</span>
                    <span className="hidden sm:inline">Notification & Invoice Email</span>
                    <span className="text-tiny font-normal text-muted-foreground ml-1">(Optional)</span>
                </>
            }
        >
            <Input
                type="email"
                placeholder="your@email.com"
                {...register("email")}
                className="h-11 rounded-xl bg-card border-border px-3.5 text-body-lg md:text-body font-normal text-foreground placeholder:text-body-lg md:placeholder:text-body placeholder:text-foreground-subtle scroll-mt-[calc(7.5rem+env(safe-area-inset-top,0px))]"
                autoComplete="email"
            />
        </Field>
    );
}
