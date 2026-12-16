"use client";
import { type Location } from "@/types/location";
import { adminLocationSchema } from "@/schemas/admin.schemas";
import { type LocationFormData } from "./components/LocationFormFields";

export function renderLocationValidation(): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Location, LocationFormData>['customSubmitValidation']> {

    return (
        (formData) => {
                    const validation = adminLocationSchema.safeParse({
                        name: formData.name,
                        level: formData.level,
                        parentId: formData.level === "state" ? null : formData.parentId,
                        longitude: formData.longitude,
                        latitude: formData.latitude,
                    });

                    if (!validation.success) {
                        return validation.error.issues[0]?.message || "Invalid form data";
                    }

                    if (formData.level === "area" && !formData.parentStateId) {
                        return "State is required for area creation";
                    }

                    return null;
                }
    );
}
