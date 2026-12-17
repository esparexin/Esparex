"use client";
import { useEffect, useState } from "react";
import { getLocationOptions } from "@/lib/api/locations";
import { type Location } from "@/types/location";

export type LocationFormLevel = "state" | "city" | "area";

export type LocationFormData = {
    name: string;
    level: LocationFormLevel;
    parentId: string;
    parentStateId: string;
    longitude: string;
    latitude: string;
    isActive: boolean;
    country: string;
};

export function useLocationFormFieldsModel({
    formData,
    setFormData,
    stateOptions,
}: {
    formData: LocationFormData;
    setFormData: React.Dispatch<React.SetStateAction<LocationFormData>>;
    stateOptions: Location[];
}) {

    const [cityOptions, setCityOptions] = useState<Location[]>([]);

    useEffect(() => {
        let active = true;

        const loadCities = async () => {
            if (formData.level !== "area" || !formData.parentStateId) {
                setCityOptions([]);
                return;
            }

            const parentState = stateOptions.find((option) => option.id === formData.parentStateId);
            if (!parentState?.name) {
                setCityOptions([]);
                return;
            }

            const nextCities = await getLocationOptions({
                level: "city",
                state: parentState.name,
                status: "active",
                limit: 100,
            });

            if (active) {
                setCityOptions(nextCities);
            }
        };

        void loadCities();

        return () => {
            active = false;
        };
    }, [formData.level, formData.parentStateId, stateOptions]);

    useEffect(() => {
        if (formData.level === "state" && (formData.parentId || formData.parentStateId)) {
            setFormData((prev) => ({ ...prev, parentId: "", parentStateId: "" }));
        }

        if (formData.level === "city" && formData.parentStateId) {
            setFormData((prev) => ({ ...prev, parentStateId: "" }));
        }
    }, [formData.level, formData.parentId, formData.parentStateId, setFormData]);

    return { formData, setFormData, stateOptions, cityOptions };
}
