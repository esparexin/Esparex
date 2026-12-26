"use client";
import { useEffect, useCallback } from "react";
import { isGenericDetectedLocation } from "@/lib/location/locationService";
import { useUnifiedLocationDetection } from "@/hooks/useUnifiedLocationDetection";
import { useLocationActionHandlers } from "./hooks/useLocationActionHandlers";
import type { LocationData } from "@/types/location";
import { useLocationPersistence } from './useLocationPersistence';

export function useLocationDetection(locationPersistenceState: ReturnType<typeof useLocationPersistence>) {
    const {
        location, setLocation, setStatus, setDetectError, genericLocationRefreshKeyRef, autoDetectedRef,
        writeStoredLocation, clearStoredLocation, logAnalytics, persistPromptDismissed,
        applyResolvedLocation, handleSuccess, handleError, handlePermissionBlocked,
    } = locationPersistenceState;

    const { detect: unifiedDetect, cancel, isDetecting, feedback: detectFeedback } = useUnifiedLocationDetection({
        onSuccess: handleSuccess,
        onError: handleError,
        onPermissionBlocked: handlePermissionBlocked,
        logAnalytics
    });

    const detectLocation = useCallback(async (persist = false, force = false, isAutoPrompt = false): Promise<LocationData | null> => {
        if (isDetecting && !force) {
            return null;
        }
        setStatus("checking");

        logAnalytics?.({
            source: 'default',
            city: 'Unknown',
            state: 'Unknown',
            reason: 'requesting_permission',
            eventType: 'location_permission_requested'
        });

        const result = await unifiedDetect({ persist, force, isAutoPrompt });

        if (isAutoPrompt && result?.failure) {
            if (typeof navigator !== "undefined" && navigator.permissions) {
                try {
                    const permResult = await navigator.permissions.query({ name: 'geolocation' });
                    if (permResult.state === "prompt" && (result.failure.reason === "timeout" || result.failure.reason === "position_unavailable")) {
                        persistPromptDismissed(true);
                    }
                } catch {
                    // Ignore Safari permission query errors
                }
            }
        }

        return result?.location || null;
    }, [setStatus, isDetecting, unifiedDetect, logAnalytics, persistPromptDismissed]);

    const performReverseGeocode = useCallback(async (lat: number, lng: number) => {
        try {
            const { reverseGeocode: reverseGeocodeLocation } = await import("@/lib/location/locationService");
            const refreshedLocation = await reverseGeocodeLocation(lat, lng);
            if (!refreshedLocation || isGenericDetectedLocation(refreshedLocation)) return;
            applyResolvedLocation({ ...refreshedLocation, source: "auto" }, true);
        } catch {
            /* silent self-heal */
        }
    }, [applyResolvedLocation]);

    const {
        setManualLocation: applyManualLocation,
        clearLocation
    } = useLocationActionHandlers({
        setLocation,
        setStatus,
        setDetectError,
        persistPromptDismissed,
        writeStoredLocation,
        clearStoredLocation,
        logAnalytics,
        autoDetectedRef
    });

    const setManualLocation = useCallback((...args: Parameters<typeof applyManualLocation>) => {
        cancel();
        applyManualLocation(...args);
    }, [cancel, applyManualLocation]);

    // ── Auto-Heal: Reverse Geocode Imprecise Coordinates ──────────────────────
    useEffect(() => {
        const coordinates = location.coordinates?.coordinates;
        if (!coordinates || coordinates.length < 2) return;

        const [lng, lat] = coordinates;
        const staleDetectedLocation = {
            source: location.source,
            formattedAddress: location.formattedAddress,
            display: location.display,
            name: location.name,
            city: location.city,
        };
        if (!isGenericDetectedLocation(staleDetectedLocation)) return;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const refreshKey = `${location.source}:${lat.toFixed(6)}:${lng.toFixed(6)}`;
        if (genericLocationRefreshKeyRef.current === refreshKey) return;
        genericLocationRefreshKeyRef.current = refreshKey;

        void performReverseGeocode(lat, lng);
    }, [genericLocationRefreshKeyRef, location, performReverseGeocode]);

    return { isDetecting, detectFeedback, detectLocation, setManualLocation, clearLocation };
}
