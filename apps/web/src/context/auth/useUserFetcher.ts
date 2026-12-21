import { useCallback, useEffect } from "react";
import { normalizeError } from "@/lib/api/normalizeError";
import { authApi } from "@/lib/api/auth";
import logger from "@/lib/logger";
import { AUTH_SESSION_STORAGE_KEY, isValidUser, getDevUser, cleanupUnauthorizedSession } from "./authHelpers";
import { useUserRequestState } from './useUserRequestState';

export function useUserFetcher(...args: Parameters<typeof useUserRequestState>) {
    const userRequestStateState = useUserRequestState(...args);
    const {
        backendReady, setBackendReady, setHasAuthHint, setUser, setStatus, setError, routerRef,
        fetchingRef, authBannerShownRef, wasAuthenticatedRef, staleSessionCleanupRef,
        networkRetryTimerRef, networkRetryCountRef, userRef, abortControllerRef,
    } = userRequestStateState;

  const cancelRefresh = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    fetchingRef.current = false;
    if (networkRetryTimerRef.current !== null) clearTimeout(networkRetryTimerRef.current);
    networkRetryTimerRef.current = null;
    networkRetryCountRef.current = 0;
  }, [abortControllerRef, fetchingRef, networkRetryCountRef, networkRetryTimerRef]);

  useEffect(() => {
    const timer = networkRetryTimerRef;
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
    };
  }, [networkRetryTimerRef]);

  const fetchUser = useCallback(async function doFetch(): Promise<void> {
    if (!backendReady) {
      if (process.env.NEXT_PUBLIC_LOCAL_DEV_AUTH === "true" && process.env.NODE_ENV !== "production") {
        logger.warn("⚠️ LOCAL DEV AUTH ENABLED — DO NOT DEPLOY");
        setUser(getDevUser());
        setStatus("authenticated");
        setBackendReady(true);
        setError(null);
        return;
      }
      setStatus("loading");
      return;
    }

    if (fetchingRef.current) return;
    fetchingRef.current = true;
    if (!userRef.current) setStatus("loading");

    if (networkRetryTimerRef.current !== null) {
      clearTimeout(networkRetryTimerRef.current);
      networkRetryTimerRef.current = null;
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await authApi.me({ silent: true, signal: controller.signal });
      if (controller.signal.aborted) return;
      networkRetryCountRef.current = 0;
      const rawUser = response.user;

      if (isValidUser(rawUser)) {
        setUser(rawUser);
        setStatus("authenticated");
        setError(null);
        setHasAuthHint(true);
        if (typeof window !== "undefined") localStorage.setItem(AUTH_SESSION_STORAGE_KEY, "1");
        authBannerShownRef.current = false;
        wasAuthenticatedRef.current = true;
        staleSessionCleanupRef.current = false;
      } else {
        setUser(null);
        setStatus("unauthenticated");
        setHasAuthHint(false);
      }
    } catch (rawError: unknown) {
      if (controller.signal.aborted || (rawError as { name?: string })?.name === "AbortError") {
        return;
      }

      const err = normalizeError(rawError);

      if (err.response?.status === 401 || err.response?.status === 403) {
        const hadActiveSession = wasAuthenticatedRef.current;
        if (!staleSessionCleanupRef.current) {
          staleSessionCleanupRef.current = true;
          void cleanupUnauthorizedSession(routerRef.current, hadActiveSession && !authBannerShownRef.current);
          if (hadActiveSession) authBannerShownRef.current = true;
        }
        setUser(null);
        setStatus("unauthenticated");
        setError(null);
        setHasAuthHint(false);
        wasAuthenticatedRef.current = false;
        return;
      }

      if (!err.response) {
        const MAX_NETWORK_RETRIES = 3;
        if (networkRetryCountRef.current < MAX_NETWORK_RETRIES) {
          networkRetryCountRef.current += 1;
          const delay = networkRetryCountRef.current * 5_000;
          if (process.env.NODE_ENV === "development") {
            logger.warn(`[Auth] Network error — retrying in ${delay / 1000}s (attempt ${networkRetryCountRef.current}/${MAX_NETWORK_RETRIES})`);
          }
          networkRetryTimerRef.current = setTimeout(() => {
            networkRetryTimerRef.current = null;
            void doFetch();
          }, delay);
          return;
        }
        networkRetryCountRef.current = 0;
        setUser(null);
        setStatus("unauthenticated");
        return;
      }

      if (err.isExpected || err.response?.status === 429) {
        setUser(null);
        setStatus("unauthenticated");
        setError(null);
        return;
      }

      if (process.env.NODE_ENV === "development") {
        logger.error("[Auth] Fetch failed:", err.message);
      }

      setError(new Error(err.message || "Authentication failed"));
      setUser(null);
      setStatus("unauthenticated");
      setHasAuthHint(false);
    } finally {
      if (!controller.signal.aborted) {
        fetchingRef.current = false;
      }
    }
  }, [abortControllerRef, userRef,
    backendReady, setBackendReady, setHasAuthHint, setUser, setStatus, setError,
    routerRef, fetchingRef, authBannerShownRef, wasAuthenticatedRef,
    staleSessionCleanupRef, networkRetryTimerRef, networkRetryCountRef,
  ]);

  return { fetchUser, cancelRefresh };
}
