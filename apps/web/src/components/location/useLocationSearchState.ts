import { readRecentLocations } from "@/context/hooks/locationStorage.helpers";
import { skipToken, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { isLocationCacheExpired, LOCATION_CACHE_EXPIRY_MS } from "@/lib/locationCache";
import { LocationFacade } from "@esparex/shared";
import { NearbyLocationSchema } from "@esparex/contracts";
import { locationRegions, nearbyLocations } from "@/lib/api/user/locations";
import { MAX_DROPDOWN_RESULTS } from "./locationSelectorCore.helpers";
import { useMemo, useState, useRef } from "react";
import { type Location } from "@/lib/api/user/locations";
import { useLocationData, useLocationStatus, useLocationDispatch } from "@/context/LocationContext";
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
    const origin = useMemo(() => {
        if (!suggest || location.source === "default" || location.source === "ip") return null;
        return NearbyLocationSchema.safeParse(location.coordinates).data ?? null;
    }, [suggest, location.source, location.coordinates]);
    const locationId = LocationFacade.resolveId(location);
    const nearby = useQuery({
        queryKey: queryKeys.locations.nearby(origin ? locationId : undefined, origin),
        // Let a brief close/reopen share the pending read. Late replies update only their own key.
        queryFn: origin ? () => nearbyLocations(origin) : skipToken,
        retry: false,
        gcTime: LOCATION_CACHE_EXPIRY_MS,
    });
    const rows = origin && !isLocationCacheExpired(nearby.dataUpdatedAt) ? nearby.data : undefined;
    const seen = new Set(recent.map(LocationFacade.resolveId));
    seen.add(locationId);
    const choices: Location[] = [...recent];
    for (const row of rows ?? []) {
        const id = LocationFacade.resolveId(row);
        if (!id || seen.has(id) || !row.isActive || row.verificationStatus === "rejected") continue;
        seen.add(id);
        choices.push(row);
        if (choices.length >= MAX_DROPDOWN_RESULTS) break;
    }
    const needStates = isPanel && isOpen && suggest && !choices.length && !nearby.isFetching && !nearby.isError;
    const states = useQuery({
        queryKey: queryKeys.locations.regions(),
        queryFn: needStates ? ({ signal }) => locationRegions(undefined, 1, signal) : skipToken,
        retry: false,
    });
    if (needStates) choices.push(...(states.data?.items ?? []).slice(0, MAX_DROPDOWN_RESULTS));
    const suggestions = suggest ? {
        recentCount: recent.length,
        loading: !rows && nearby.isFetching,
        statesLoading: needStates && states.isFetching,
        failed: !rows && nearby.isError,
    } : undefined;

    const isDetecting = globalDetecting;
    const detectFeedback = globalDetecting ? globalDetectFeedback : localDetectFeedback;

    return {
        retryNearby: nearby.refetch, suggestions, choices, isOpen, isPanel, query, onApplySelection, onClose, detectLocation, locations, setLocations,
        isSearching, setIsSearching, searchError, setSearchError, showSkeleton, setShowSkeleton,
        setLocalDetectFeedback, successFeedback, setSuccessFeedback, retryCount, setRetryCount,
        retryNonce, setRetryNonce, abortControllerRef, isDetecting, detectFeedback,
    };
}
