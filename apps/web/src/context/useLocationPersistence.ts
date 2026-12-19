"use client";
import { useState, ReactNode, useRef, useCallback } from "react";
import { DEFAULT_APP_LOCATION } from "@/types/location";
import { useLocationStorage, GEO_DETECTED_STORAGE_KEY, LOCATION_PROMPT_DISMISSED_KEY } from "./hooks/useLocationStorage";
import { popupBus } from "@/lib/popup/popupBus";
import type { LocationStatus, LocationData } from "@/types/location";
import { getLocationStatus } from './locationState';

export function useLocationPersistence({
    children,
    initialHasAuthCookie = false,
}: {
    children: ReactNode;
    initialHasAuthCookie?: boolean;
}) {

    // ── Core State ────────────────────────────────────────────────────────────
    const [location, setLocation] = useState<LocationData>(DEFAULT_APP_LOCATION);
    const [status, setStatus] = useState<LocationStatus>("unknown");
    const [detectError, setDetectError] = useState<string | null>(null);
    const [_promptDismissed, setPromptDismissed] = useState(false);

    const genericLocationRefreshKeyRef = useRef<string | null>(null);
    const autoDetectedRef = useRef(false);

    // ── Logic Hooks ───────────────────────────────────────────────────────────
    const {
        readStoredLocation,
        writeStoredLocation,
        clearStoredLocation,
        logAnalytics,
        setPromptDismissedFlag,
        readPermissionBlockedFlag,
        setPermissionBlockedFlag
    } = useLocationStorage();

    const persistPromptDismissed = useCallback((dismissed: boolean) => {
        setPromptDismissed(dismissed);
        setPromptDismissedFlag(dismissed);

        if (dismissed && typeof window !== "undefined") {
            const expiry = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
            localStorage.setItem(LOCATION_PROMPT_DISMISSED_KEY + "_expiry", expiry.toString());
            logAnalytics?.({ source: 'default', city: 'Unknown', state: 'Unknown', reason: 'prompt_dismissed', eventType: 'location_prompt_dismissed' });
        }
    }, [setPromptDismissedFlag, logAnalytics]);

    const applyResolvedLocation = useCallback((nextLocation: LocationData, persist = false) => {
        setLocation(nextLocation);
        setStatus(getLocationStatus(nextLocation.source));
        setDetectError(null);
        persistPromptDismissed(true);

        if (typeof window !== "undefined" && nextLocation.source === "auto") {
            sessionStorage.setItem(GEO_DETECTED_STORAGE_KEY, "true");
        }

        if (persist) {
            writeStoredLocation(nextLocation);
        }
    }, [persistPromptDismissed, writeStoredLocation]);

    const handleSuccess = useCallback((loc: LocationData, persist?: boolean) => {
        autoDetectedRef.current = true;
        setPermissionBlockedFlag(false);
        applyResolvedLocation(loc, persist);
        logAnalytics?.({ source: 'auto', city: loc.city || 'Unknown', state: loc.state || 'Unknown', reason: 'permission_granted', eventType: 'location_permission_granted' });
    }, [applyResolvedLocation, setPermissionBlockedFlag, logAnalytics]);

    const handleError = useCallback((msg: string) => {
        setStatus(location.source === "manual" ? "manual_selection" : "prompt");
        setDetectError(msg);
    }, [location.source]);

    const handlePermissionBlocked = useCallback((isAutoPrompt: boolean) => {
        setStatus("denied");
        const blockedMessage = "Looks like your geolocation permissions are blocked. Please, provide geolocation access in your browser settings.";
        setDetectError(blockedMessage);
        setPermissionBlockedFlag(true);
        // Automatic detection must not steal focus from an open form.
        if (!isAutoPrompt) popupBus.show({ type: "warning", title: "Geolocation is blocked", message: blockedMessage });
        logAnalytics?.({ source: 'default', city: 'Unknown', state: 'Unknown', reason: 'permission_denied', eventType: 'location_permission_denied' });
    }, [setPermissionBlockedFlag, logAnalytics]);

    return {
        children, initialHasAuthCookie, location, setLocation, status, setStatus, detectError,
        setDetectError, _promptDismissed, setPromptDismissed, genericLocationRefreshKeyRef,
        autoDetectedRef, readStoredLocation, writeStoredLocation, clearStoredLocation, logAnalytics,
        readPermissionBlockedFlag, setPermissionBlockedFlag, persistPromptDismissed,
        applyResolvedLocation, handleSuccess, handleError, handlePermissionBlocked,
    };
}
