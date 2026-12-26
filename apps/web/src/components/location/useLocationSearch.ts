import { useCallback } from "react";
import { type Location } from "@/lib/api/user/locations";
import { useLocationSearchState } from './useLocationSearchState';
import { useLocationSearchEffect } from './useLocationSearchEffect';

export function useLocationSearch(...args: Parameters<typeof useLocationSearchState>) {
    const locationSearchStateState = useLocationSearchState(...args);
    useLocationSearchEffect(locationSearchStateState);
    const {
        retryNearby, suggestions, choices, isPanel, onApplySelection, onClose, detectLocation, locations, setLocations, isSearching,
        setIsSearching, searchError, setSearchError, showSkeleton, setShowSkeleton,
        setLocalDetectFeedback, successFeedback, setSuccessFeedback, retryCount, setRetryCount,
        setRetryNonce, abortControllerRef, isDetecting, detectFeedback,
    } = locationSearchStateState;

    const nearbyFailed = suggestions?.failed;
    const handleRetry = useCallback(() => {
        if (retryCount >= 3) {
            setSearchError({
                type: "unknown",
                message: "Maximum retry attempts reached. Please try again later.",
                retryable: false,
            });
            return;
        }
        setRetryCount((prev) => prev + 1);
        setSearchError(null);
        if (nearbyFailed) void retryNearby({ cancelRefetch: false });
        else setRetryNonce((prev) => prev + 1);
    }, [setRetryCount, setRetryNonce, setSearchError, retryCount, nearbyFailed, retryNearby]);

    const handleDetect = async (onDone?: () => void) => {
        setLocalDetectFeedback(null);
        setSuccessFeedback(null);
        const detectedLocation = await detectLocation(true, true);
        if (!detectedLocation) {
            setLocalDetectFeedback("Could not detect current location. Please search manually.");
            return;
        }

        setLocalDetectFeedback(null);
        setSuccessFeedback("✓ Current location updated");

        // Pass it up to the caller to handle local state (e.g. Post-Ad forms)
        const rawLoc: unknown = detectedLocation;
        onApplySelection(rawLoc as Location, "gps");

        setTimeout(() => {
            setSuccessFeedback(null);
            if (isPanel) onClose?.();
            else onDone?.();
        }, 1500);
    };

    const setOptions = setLocations;

    const clearSearchSession = useCallback(() => {
        abortControllerRef.current?.abort();
        setOptions([]);
        setIsSearching(false);
        setShowSkeleton(false);
        setSearchError(null);
        setRetryCount(0);
    }, [abortControllerRef, setIsSearching, setRetryCount, setSearchError, setShowSkeleton, setOptions]);

    return {
        suggestions, locations: suggestions ? choices : locations, setLocations: setOptions,
        isSearching, setIsSearching,
        searchError, setSearchError,
        showSkeleton,
        isDetecting,
        detectFeedback, setDetectFeedback: setLocalDetectFeedback,
        successFeedback,
        retryCount, handleRetry,
        handleDetect,
        clearSearchSession
    };
}
