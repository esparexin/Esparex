"use client";
import { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { z } from "zod";

export function validateListingPayload<T extends FieldValues>(form: UseFormReturn<T>, activeSchema: z.ZodTypeAny, finalPayload: unknown) {
    const validation = activeSchema.safeParse(finalPayload);

    if (!validation.success) {
        const { issues } = validation.error;
        const [firstIssue] = issues;

        issues.forEach((issue: z.ZodIssue) => {
            const fieldPath = issue.path
                .filter((segment): segment is string | number => typeof segment === "string" || typeof segment === "number")
                .join(".");

            if (fieldPath) {
                form.setError(fieldPath as Path<T>, {
                    type: "manual",
                    message: issue.message,
                });
            }
        });

        const firstPath = firstIssue?.path
            .filter((segment): segment is string | number => typeof segment === "string" || typeof segment === "number")
            .join(".");

        if (typeof document !== "undefined") {
            if (firstPath === "images") {
                document.querySelector("input[type='file']")?.scrollIntoView({ behavior: "smooth", block: "center" });
            } else if (firstPath) {
                const el = document.querySelector(`[name='${firstPath}']`);
                if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }

        return false;
    }
    return true;
}
