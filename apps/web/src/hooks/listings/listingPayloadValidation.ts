"use client";
import { focusFieldError } from "@/lib/formHelpers";
import { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { z } from "zod";

export function validateListingPayload<T extends FieldValues>(form: UseFormReturn<T>, activeSchema: z.ZodTypeAny, finalPayload: unknown) {
    const validation = activeSchema.safeParse(finalPayload);

    if (!validation.success) {
        const { issues } = validation.error;
        let firstPath: string | undefined;

        issues.forEach((issue: z.ZodIssue) => {
            const fieldPath = issue.path
                .filter((segment): segment is string | number => typeof segment === "string" || typeof segment === "number")
                .join(".");

            if (fieldPath) {
                firstPath ??= fieldPath;
                form.setError(fieldPath as Path<T>, {
                    type: "manual",
                    message: issue.message,
                });
            }
        });

        if (firstPath) focusFieldError(firstPath);

        return false;
    }
    return true;
}
