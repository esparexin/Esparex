"use client";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { liveFieldValidation, type LucideIcon } from "@esparex/ui";
import type { AdminCreateFormState, AdminEditFormState } from "@/components/system/adminUsers/adminUsers";
import { adminCreateUserFormSchema, adminEditUserFormSchema, type AdminCreateUserFormValues, type AdminEditUserFormValues } from "@/schemas/admin.schemas";

type AdminUserFormCardProps =
    | {
        mode: "create";
        title?: string;
        values: AdminCreateFormState;
        submitLabel: string;
        secondaryLabel: string;
        submitIcon: LucideIcon;
        secondaryIcon: LucideIcon;
        isSubmitting: boolean;
        permissionsPlaceholder?: string;
        onSubmit: (values: AdminCreateUserFormValues) => void | Promise<void>;
        onSecondary: () => void;
    }
    | {
        mode: "edit";
        title?: string;
        values: AdminEditFormState;
        submitLabel: string;
        secondaryLabel: string;
        submitIcon: LucideIcon;
        secondaryIcon: LucideIcon;
        isSubmitting: boolean;
        permissionsPlaceholder?: string;
        onSubmit: (values: AdminEditUserFormValues) => void | Promise<void>;
        onSecondary: () => void;
    };

type AdminUserFormValues = {
    firstName: string;
    lastName: string;
    email: string;
    role: AdminCreateUserFormValues["role"];
    permissionsText: string;
    password?: string;
    status?: AdminEditUserFormValues["status"];
};

export function useAdminUserFormCardModel(props: AdminUserFormCardProps) {

    const {
        title,
        submitLabel,
        secondaryLabel,
        submitIcon: SubmitIcon,
        secondaryIcon: SecondaryIcon,
        isSubmitting,
        onSecondary,
        mode,
        values
    } = props;

    const { firstName, lastName, email, role, permissionsText } = values;
    const password = "password" in values ? values.password : undefined;
    const status = "status" in values ? values.status : undefined;

    const normalizedValues = useMemo<AdminUserFormValues>(() => (
        mode === "create"
            ? { firstName, lastName, email, password, role, permissionsText }
            : { firstName, lastName, email, role, status, permissionsText }
    ), [mode, firstName, lastName, email, password, role, status, permissionsText]);

    const validationSchema: z.ZodType<AdminUserFormValues, AdminUserFormValues> = mode === "create" ? adminCreateUserFormSchema : adminEditUserFormSchema;

    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<AdminUserFormValues>({
        ...liveFieldValidation,
        resolver: zodResolver(validationSchema),
        defaultValues: normalizedValues,
    });

    useEffect(() => {
        reset(normalizedValues);
    }, [normalizedValues, reset]);

    const inputClassName = "w-full rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-body focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

    const onValidSubmit = handleSubmit((formValues) => {
        return mode === "create"
            ? props.onSubmit(formValues as AdminCreateUserFormValues)
            : props.onSubmit(formValues as AdminEditUserFormValues);
    });

    return {
        title, submitLabel, secondaryLabel, SubmitIcon, SecondaryIcon, isSubmitting, onSecondary, mode,
        normalizedValues, register, control, reset, errors, inputClassName, onValidSubmit,
    };
}
