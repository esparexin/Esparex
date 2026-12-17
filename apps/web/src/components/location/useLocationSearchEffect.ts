import { useEffect } from "react";
import { searchLocations, type Location } from "@/lib/api/user/locations";
import { getSearchCacheKey, getCacheEntry, setCacheEntry, isCacheAvailable } from "@/lib/locationCache";
import { type ErrorType, ERROR_MESSAGES, SEARCH_DEBOUNCE_MS } from "./locationSelectorCore.helpers";
import { useLocationSearchState } from './useLocationSearchState';

export function useLocationSearchEffect(locationSearchStateState: ReturnType<typeof useLocationSearchState>) {
    const {
        isOpen, isPanel, query, setLocations, setIsSearching, setSearchError, setShowSkeleton,
        setLocalDetectFeedback, retryNonce, abortControllerRef,
    } = locationSearchStateState;

    // Search effect
    useEffect(() => {
        const interactionOpen = isPanel || isOpen;
        if (!interactionOpen) return;

        if (query.length < 2) {
            void (async () => {
                setLocations([]);
                setIsSearching(false);
                setSearchError(null);
                setShowSkeleton(false);
            })();
            abortControllerRef.current?.abort();
            return;
        }

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        void (async () => {
            setSearchError(null);
            setLocalDetectFeedback(null);
        })();

        if (isCacheAvailable()) {
            const cached = getCacheEntry<Location[]>(getSearchCacheKey(query));
            if (cached && !signal.aborted) {
                void (async () => {
                    setLocations(cached);
                    setIsSearching(false);
                    setShowSkeleton(false);
                })();
                return;
            }
        }

        const skeletonTimer = setTimeout(() => {
            if (!signal.aborted) {
                setShowSkeleton(true);
            }
        }, SEARCH_DEBOUNCE_MS);

        setIsSearching(true);
        const debounce = setTimeout(async () => {
            let requestTimeoutId: ReturnType<typeof setTimeout> | null = null;
            try {
                const timeoutPromise = new Promise<never>((_, reject) => {
                    requestTimeoutId = setTimeout(() => reject(new Error("timeout")), 10000);
                });

                const backendResults = (await Promise.race([
                    searchLocations(query),
                    timeoutPromise,
                ])) as Location[];

                if (!signal.aborted) {
                    setLocations(backendResults);
                    if (isCacheAvailable() && backendResults.length > 0) {
                        setCacheEntry(getSearchCacheKey(query), backendResults);
                    }
                    if (backendResults.length === 0) {
                        setSearchError({
                            type: "not_found",
                            message: ERROR_MESSAGES.not_found,
                            retryable: false,
                        });
                    }
                }
            } catch (errorUnknown) {
                const runtimeError = errorUnknown as Error;
                if (runtimeError.name !== "AbortError" && !signal.aborted) {
                    let errorType: ErrorType = "unknown";
                    const errorStatus = (runtimeError as { response?: { status?: number } }).response?.status;
                    if (runtimeError.message === "timeout") {
                        errorType = "timeout";
                    } else if (!navigator.onLine) {
                        errorType = "network";
                    } else if (typeof errorStatus === "number" && errorStatus >= 500) {
                        errorType = "server";
                    }

                    setSearchError({
                        type: errorType,
                        message: ERROR_MESSAGES[errorType],
                        retryable: true,
                    });

                    if (isCacheAvailable()) {
                        const cached = getCacheEntry<Location[]>(getSearchCacheKey(query));
                        if (cached) setLocations(cached);
                        else setLocations([]);
                    } else {
                        setLocations([]);
                    }
                }
            } finally {
                if (requestTimeoutId) clearTimeout(requestTimeoutId);
                clearTimeout(skeletonTimer);
                setIsSearching(false);
                setShowSkeleton(false);
            }
        }, SEARCH_DEBOUNCE_MS);

        return () => {
            clearTimeout(debounce);
            clearTimeout(skeletonTimer);
            abortControllerRef.current?.abort();
            setIsSearching(false);
            setShowSkeleton(false);
        };
    }, [abortControllerRef, setIsSearching, setLocalDetectFeedback, setLocations, setSearchError, setShowSkeleton, isOpen, isPanel, query, retryNonce]);
}
