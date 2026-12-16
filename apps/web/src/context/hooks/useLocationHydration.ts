"use client";
import { useCallback, useRef } from "react";
import { getMe } from "@/lib/api/user/users";
import { normalizeToAppLocation as normalizeLocation } from "@/lib/location/locationService";
import type { LocationData, LocationStatus } from "@/types/location";
import { useLocationStorage, LOCATION_PROMPT_DISMISSED_KEY } from "./useLocationStorage";

export function useLocationHydration({
    initialHasAuthCookie,
    readStoredLocation,
    applyResolvedLocation,
    readPermissionBlockedFlag,
    setPermissionBlockedFlag,
    setStatus,
    setLocation,
    setPromptDismissed,
    logAnalytics,
    detectLocation,
}: {
    initialHasAuthCookie: boolean;
    readStoredLocation: () => LocationData | null;
    applyResolvedLocation: (loc: LocationData, persist?: boolean) => void;
    readPermissionBlockedFlag: () => boolean;
    setPermissionBlockedFlag: (flag: boolean) => void;
    setStatus: React.Dispatch<React.SetStateAction<LocationStatus>>;
    setLocation: (loc: LocationData) => void;
    setPromptDismissed: (dismissed: boolean) => void;
    logAnalytics?: ReturnType<typeof useLocationStorage>["logAnalytics"];
    detectLocation: (persist?: boolean, force?: boolean, isAutoPrompt?: boolean) => Promise<LocationData | null>;
}) {

    const initializedRef = useRef(false);
    const promptDelayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const hydrateProfileLocation = useCallback(async (): Promise<LocationData | null> => {
        if (!initialHasAuthCookie) return null;
        try {
            const user = await getMe({ silent: true });
            if (!user?.location?.city) return null;

            return normalizeLocation(
                {
                    city: user.location.city,
                    state: user.location.state,
                    coordinates: user.location.coordinates,
                    locationId: user.locationId || user.location.id,
                    source: "manual",
                    name: user.location.city,
                    display: user.location.city,
                },
                "manual"
            );
        } catch {
            return null;
        }
    }, [initialHasAuthCookie]);

    const readPromptDismissedFromStorage = useCallback(() => {
        if (typeof window === "undefined") return false;

        const isDismissed = localStorage.getItem(LOCATION_PROMPT_DISMISSED_KEY) === "true";
        if (!isDismissed) return false;

        const expiryStr = localStorage.getItem(LOCATION_PROMPT_DISMISSED_KEY + "_expiry");
        if (expiryStr) {
            const expiry = parseInt(expiryStr, 10);
            if (!isNaN(expiry) && Date.now() > expiry) {
                localStorage.removeItem(LOCATION_PROMPT_DISMISSED_KEY);
                localStorage.removeItem(LOCATION_PROMPT_DISMISSED_KEY + "_expiry");
                return false;
            }
        }

        return true;
    }, []);

    return {
        readStoredLocation, applyResolvedLocation, readPermissionBlockedFlag, setPermissionBlockedFlag,
        setStatus, setLocation, setPromptDismissed, logAnalytics, detectLocation, initializedRef,
        promptDelayTimeoutRef, hydrateProfileLocation, readPromptDismissedFromStorage,
    };
}
