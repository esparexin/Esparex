"use client";

import { clearRecentLocations, rememberLocation } from "./locationStorage.helpers";
import type { Location } from "@esparex/contracts";
import { useCallback } from "react";
import { apiClient } from "@/lib/api/client";
import { API_ROUTES } from "@/lib/api/routes";
import { DEFAULT_APP_LOCATION, type AppLocation, type AppLocationSource } from "@/types/location";
import { normalizeToAppLocation as normalizeLocation } from "@/lib/location/locationService";

interface UseLocationActionHandlersProps {
    setLocation: (loc: AppLocation) => void;
    setStatus: (status: "unknown" | "checking" | "prompt" | "granted" | "denied" | "manual_selection") => void;
    setDetectError: (err: string | null) => void;
    persistPromptDismissed: (dismissed: boolean) => void;
    writeStoredLocation: (loc: AppLocation) => void;
    clearStoredLocation: () => void;
    logAnalytics: (data: {
        source: "auto" | "ip" | "manual" | "default";
        city: string;
        state: string;
        reason: string;
        eventType?: 
            | "location_search" 
            | "ad_view" 
            | "ad_post"
            | "location_prompt_dismissed"
            | "location_permission_granted"
            | "location_prompt_shown"
            | "location_permission_denied"
            | "location_permission_requested";
        locationId?: string;
    }) => void;
    autoDetectedRef: { current: boolean };
}

export function useLocationActionHandlers({
    setLocation,
    setStatus,
    setDetectError,
    persistPromptDismissed,
    writeStoredLocation,
    clearStoredLocation,
    logAnalytics,
    autoDetectedRef
}: UseLocationActionHandlersProps) {
    const setManualLocation = useCallback((location: Location | null, options?: {
        silent?: boolean;
        persistProfile?: boolean;
        logSelectionAnalytics?: boolean;
        source?: AppLocationSource;
    }) => {
        const targetSource = options?.source || "manual";

        const normalized = location ? normalizeLocation(location, targetSource) : DEFAULT_APP_LOCATION;

        if (!normalized) return;

        setLocation(normalized);
        setStatus("manual_selection");
        setDetectError(null);
        autoDetectedRef.current = false;
        persistPromptDismissed(true);

        writeStoredLocation(normalized);
        if (!location) return;
        if (targetSource === "manual" && options?.logSelectionAnalytics && !options.persistProfile) {
            rememberLocation(location);
        }

        if (options?.persistProfile) {
            void apiClient
                .patch(API_ROUTES.USER.USERS_ME, {
                    city: normalized.city,
                    state: normalized.state,
                    ...(normalized.locationId ? { locationId: normalized.locationId } : {}),
                    ...(normalized.coordinates ? { coordinates: normalized.coordinates } : {}),
                })
                .catch(() => {/* unauthenticated — ignore */ });
        }

        if (!options?.silent && options?.logSelectionAnalytics !== false) {
            logAnalytics({
                source: "manual",
                city: normalized.city,
                state: normalized.state || "Unknown",
                reason: "manual_override",
                eventType: "location_search",
                locationId: normalized.locationId,
            });
        }
    }, [setLocation, setStatus, setDetectError, autoDetectedRef, persistPromptDismissed, writeStoredLocation, logAnalytics]);

    const clearLocation = useCallback(() => {
        setLocation(DEFAULT_APP_LOCATION);
        setStatus("prompt");
        setDetectError(null);
        autoDetectedRef.current = false;

        clearStoredLocation();
        if (typeof window !== "undefined") {
            clearRecentLocations();
            sessionStorage.removeItem("esparex_geo_detected");
        }
    }, [setLocation, setStatus, setDetectError, autoDetectedRef, clearStoredLocation]);

    return {
        setManualLocation,
        clearLocation
    };
}
