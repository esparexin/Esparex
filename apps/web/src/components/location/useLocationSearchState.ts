import { useState, useRef } from "react";
import { type Location } from "@/lib/api/user/locations";
import { useLocationStatus, useLocationDispatch } from "@/context/LocationContext";
import { type LocationError } from "./locationSelectorCore.helpers";

export function useLocationSearchState({
    isOpen,
    isPanel = false,
    query,
    onApplySelection,
    onClose,
}: {
    isOpen: boolean;
    isPanel?: boolean;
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

    const isDetecting = globalDetecting;
    const detectFeedback = globalDetecting ? globalDetectFeedback : localDetectFeedback;

    return {
        isOpen, isPanel, query, onApplySelection, onClose, detectLocation, locations, setLocations,
        isSearching, setIsSearching, searchError, setSearchError, showSkeleton, setShowSkeleton,
        setLocalDetectFeedback, successFeedback, setSuccessFeedback, retryCount, setRetryCount,
        retryNonce, setRetryNonce, abortControllerRef, isDetecting, detectFeedback,
    };
}
