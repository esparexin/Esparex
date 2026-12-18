"use client";
import { useLocationActionHandlers } from "./hooks/useLocationActionHandlers";
import type { LocationStatus, LocationData } from "@/types/location";

export type LocationDataContextType = {
    location: LocationData;
    isLoaded: boolean;
};

export type LocationStatusContextType = {
    status: LocationStatus;
    detectError: string | null;
    loading: boolean;
    detectFeedback: string | null;
    promptDismissed: boolean;
};

export type LocationDispatchContextType = {
    detectLocation: (persist?: boolean, force?: boolean, isAutoPrompt?: boolean) => Promise<LocationData | null>;
    setManualLocation: ReturnType<typeof useLocationActionHandlers>["setManualLocation"];
    clearLocation: () => void;
};

export type LocationActionsContextType = LocationDispatchContextType;

export const getLocationStatus = (source: LocationData["source"]): LocationStatus =>
    source === "manual" ? "manual_selection" : "granted";
