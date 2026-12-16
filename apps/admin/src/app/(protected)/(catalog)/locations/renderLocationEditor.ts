"use client";
import { type Location } from "@/types/location";
import { type LocationFormData } from "./components/LocationFormFields";
import { useLocationDirectory } from './useLocationDirectory';

export function renderLocationEditor(locationDirectoryState: ReturnType<typeof useLocationDirectory>): NonNullable<import('@/components/catalog/CatalogPageTemplate').CatalogPageTemplateProps<Location, LocationFormData>['onModalOpen']> {
    const { stateOptions } = locationDirectoryState;
    return (
        (item, setFormData) => {
                    if (!item) return;

                    const level =
                        item.level === "state" || item.level === "city" || item.level === "area"
                            ? item.level
                            : "city";
                    const parentStateId =
                        level === "area"
                            ? item.path?.find((entry) => stateOptions.some((state) => state.id === entry)) ||
         item.path?.[0] ||
         ""
                            : "";

                    setFormData({
                        name: item.name,
                        level,
                        parentId: item.parentId || "",
                        parentStateId,
                        longitude: item.coordinates?.coordinates?.[0]?.toString() || "",
                        latitude: item.coordinates?.coordinates?.[1]?.toString() || "",
                        isActive: item.isActive,
                        country: item.country || "India",
                    });
                }
    );
}
