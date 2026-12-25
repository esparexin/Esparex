import { readRecentLocations } from "@/context/hooks/locationStorage.helpers";
import { useLocationData } from "@/context/LocationContext";
import { LocationFacade } from "@esparex/shared";
import { NearbyLocationSchema } from "@esparex/contracts";
import { nearbyLocations } from "@/lib/api/user/locations";
import { MAX_DROPDOWN_RESULTS } from "./locationSelectorCore.helpers";
import { useMemo, useEffect, useState, useRef } from "react";
import { type Location } from "@/lib/api/user/locations";
import { useLocationStatus, useLocationDispatch } from "@/context/LocationContext";
import { type LocationError } from "./locationSelectorCore.helpers";

export function useLocationSearchState({
    isOpen,
    isPanel = false,
    marketplace = false,
    query,
    onApplySelection,
    onClose,
}: {
    isOpen: boolean;
    isPanel?: boolean;
    marketplace?: boolean;
    query: string;
    onApplySelection: (loc: Location, source?: "manual" | "gps") => void;
    onClose?: () => void;
}) {

    const { loading: globalDetecting, detectFeedback: globalDetectFeedback } = useLocationStatus();
    const { detectLocation } = useLocationDispatch();

    const [locations, setLocations] = useState<Location[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [searchError, setSearchError] = useState<LocationError | null>(null);
    const [showSkeleton, setShowSkeleton] = useState(false);

    const [localDetectFeedback, setLocalDetectFeedback] = useState<string | null>(null);
    const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

    const [retryCount, setRetryCount] = useState(0);
    const [retryNonce, setRetryNonce] = useState(0);

    const abortControllerRef = useRef<AbortController | null>(null);

    const suggest = marketplace && (isPanel || isOpen) && !query.trim();
    const { location } = useLocationData();
    const recent = useMemo(() => suggest ? readRecentLocations() : [], [suggest]);
    const request = useMemo(() => {
        if (!suggest || location.source === "default" || location.source === "ip") return null;
        const point = NearbyLocationSchema.safeParse(location.coordinates);
        return point.success ? { origin: point.data, retryNonce } : null;
    }, [suggest, location.source, location.coordinates, retryNonce]);
    const [nearby, setNearby] = useState<{ request: typeof request; rows: Location[]; failed: boolean }>();
    useEffect(() => {
        if (!request) return;
        const controller = new AbortController();
        const { signal } = controller;
        void nearbyLocations(request.origin, signal).then(rows => {
            if (!signal.aborted) setNearby({ request, rows, failed: false });
        }).catch(() => {
            if (!signal.aborted) setNearby({ request, rows: [], failed: true });
        });
        return () => controller.abort();
    }, [request]);

    const result = request && nearby?.request === request ? nearby : undefined;
    const seen = new Set(recent.map(LocationFacade.resolveId));
    seen.add(LocationFacade.resolveId(location));
    const choices: Location[] = [...recent];
    for (const row of result?.rows ?? []) {
        const id = LocationFacade.resolveId(row);
        if (!id || seen.has(id) || !row.isActive || row.verificationStatus === "rejected") continue;
        seen.add(id);
        choices.push(row);
        if (choices.length >= MAX_DROPDOWN_RESULTS) break;
    }
    const suggestions = suggest ? {
        recentCount: recent.length, loading: Boolean(request && !result), failed: Boolean(result?.failed),
    } : undefined;

    const isDetecting = globalDetecting;
    const detectFeedback = globalDetecting ? globalDetectFeedback : localDetectFeedback;

    return {
        suggestions, choices, isOpen, isPanel, query, onApplySelection, onClose, detectLocation, locations, setLocations,
        isSearching, setIsSearching, searchError, setSearchError, showSkeleton, setShowSkeleton,
        setLocalDetectFeedback, successFeedback, setSuccessFeedback, retryCount, setRetryCount,
        retryNonce, setRetryNonce, abortControllerRef, isDetecting, detectFeedback,
    };
}
