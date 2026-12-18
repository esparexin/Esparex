"use client";
import { createContext, useContext, ReactNode, useMemo } from "react";
import { useLocationInit } from "./hooks/useLocationInit";
import { useMultiTabLocationSync } from "./hooks/useMultiTabLocationSync";
import type { LocationStatus, LocationData } from "@/types/location";
import { type LocationActionsContextType, type LocationDataContextType, type LocationStatusContextType, getLocationStatus, type LocationDispatchContextType } from './locationState';
import { useLocationPersistence } from './useLocationPersistence';
import { useLocationDetection } from './useLocationDetection';

export { type LocationDataContextType, type LocationStatusContextType, type LocationDispatchContextType } from './locationState';
export type { LocationStatus, LocationData };

/* -------------------------------------------------------------------------- */
/* CONTEXT */
/* -------------------------------------------------------------------------- */
const LocationActionsContext = createContext<LocationActionsContextType | undefined>(undefined);

const LocationDataContext = createContext<LocationDataContextType | undefined>(undefined);

const LocationStatusContext = createContext<LocationStatusContextType | undefined>(undefined);

/* -------------------------------------------------------------------------- */
/* PROVIDER */
/* -------------------------------------------------------------------------- */
export function LocationProvider(props: {
    children: ReactNode;
    initialHasAuthCookie?: boolean;
}) {
    const locationPersistenceState = useLocationPersistence(props);
    const locationDetectionState = useLocationDetection(locationPersistenceState);
    const {
        children, initialHasAuthCookie, location, setLocation, status, setStatus, detectError,
        _promptDismissed, setPromptDismissed, readStoredLocation, logAnalytics,
        readPermissionBlockedFlag, setPermissionBlockedFlag, applyResolvedLocation,
    } = locationPersistenceState;
    const { isDetecting, detectFeedback, detectLocation, setManualLocation, clearLocation } = locationDetectionState;

    // ── Initialization & Storage Sync Sub-Hooks ───────────────────────────────
    useLocationInit({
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
    });

    useMultiTabLocationSync({
        setLocation,
        setStatus,
        setPromptDismissed,
        getLocationStatus,
    });

    // ── Context Values ────────────────────────────────────────────────────────

    const isLoaded = status !== "checking" && status !== "unknown";

    const dataValue = useMemo<LocationDataContextType>(
        () => ({
            location,
            isLoaded,
        }),
        [location, isLoaded]
    );

    const statusContextValue = useMemo<LocationStatusContextType>(
        () => ({
            status,
            detectError,
            loading: isDetecting,
            detectFeedback,
            promptDismissed: _promptDismissed,
        }),
        [status, detectError, isDetecting, detectFeedback, _promptDismissed]
    );

    const actionsValue = useMemo(
        () => ({
            detectLocation,
            setManualLocation,
            clearLocation,
        }),
        [clearLocation, detectLocation, setManualLocation]
    );

    return (
        <LocationDataContext.Provider value={dataValue}>
            <LocationStatusContext.Provider value={statusContextValue}>
                <LocationActionsContext.Provider value={actionsValue}>
                    {children}
                </LocationActionsContext.Provider>
            </LocationStatusContext.Provider>
        </LocationDataContext.Provider>
    );
}

/* -------------------------------------------------------------------------- */
/* HOOKS ──────────────────────────────────────────────────────────────────── */
export function useLocationDispatch(): LocationDispatchContextType {
    const ctx = useContext(LocationActionsContext);
    if (!ctx) throw new Error("useLocationDispatch must be used within LocationProvider");
    return ctx;
}

export function useLocationData(): LocationDataContextType {
    const ctx = useContext(LocationDataContext);
    if (!ctx) throw new Error("useLocationData must be used within LocationProvider");
    return ctx;
}

export function useLocationStatus(): LocationStatusContextType {
    const ctx = useContext(LocationStatusContext);
    if (!ctx) throw new Error("useLocationStatus must be used within LocationProvider");
    return ctx;
}
