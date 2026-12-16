"use client";
import { useEffect } from "react";
import type { Location } from "@/lib/api/user/locations";
import { getModels } from "@/lib/api/user/masterData";
import { useAlertLocation } from './useAlertLocation';

export function useAlertLocationHandlers(alertLocationState: ReturnType<typeof useAlertLocation>) {
    const {
        formData, updateFormData, setSelectedLocation, radiusRef, locationWrapperRef, brands, setModels,
        setIsLoadingModels,
    } = alertLocationState;

    // Fetch models when brand changes
    useEffect(() => {
        const brandObj = brands.find((b) => b.name === formData.brand || b.id === formData.brand);
        const brandId = brandObj?.id || brandObj?._id;
        let active = true;
        const load = async () => {
            if (!brandId) {
                if (active) setModels([]);
                return;
            }
            if (active) setIsLoadingModels(true);
            try {
                const res = await getModels(brandId);
                if (active) setModels(res);
            } catch {
                if (active) setModels([]);
            } finally {
                if (active) setIsLoadingModels(false);
            }
        };
        void load();
        return () => { active = false; };
    }, [setIsLoadingModels, setModels, formData.brand, brands]);

    const handleLocationSelect = (loc: Location | null) => {
        if (!loc?.coordinates) {
            setSelectedLocation(null);
            updateFormData({ location: "", locationId: null });
            return;
        }

        setSelectedLocation({
            id: loc.id,
            locationId: loc.locationId,
            name: loc.name,
            display: loc.display,
            city: loc.city,
            coordinates: loc.coordinates,
        });
        updateFormData({
            location: loc.display || loc.name || loc.city || "",
            locationId: loc.locationId || loc.id || null,
        });

        setTimeout(() => {
            radiusRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 120);
    };

    const handleLocationFocus = () => {
        setTimeout(() => {
            locationWrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
    };

    return { handleLocationSelect, handleLocationFocus };
}
