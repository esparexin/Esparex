"use client";
import { useCallback } from "react";
import type { User } from "@esparex/contracts";
import { authApi } from "@/lib/api/auth";
import logger from "@/lib/logger";
import { AUTH_SESSION_STORAGE_KEY, isValidUser, isBenignLogoutError } from "./auth/authHelpers";
import { useAuthSession } from './useAuthSession';

export function useAuthActions(authSessionState: ReturnType<typeof useAuthSession>) {
    const {
        setUser, setError, setHasAuthHint, setStatus, authBannerShownRef, wasAuthenticatedRef,
        staleSessionCleanupRef, networkRetryTimerRef, networkRetryCountRef,
    } = authSessionState;

  /* ------------------------------------------------------------------------ */
  /* Manual Update                                                            */
  /* ------------------------------------------------------------------------ */

  const updateUser = useCallback(
    (newUser: User) => {
      if (!isValidUser(newUser)) {
        logger.error(
          "[Auth] Invalid user payload:",
          newUser
        );
        return;
      }

      setUser(newUser);
      setStatus("authenticated");
      setError(null);
      setHasAuthHint(true);
      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_SESSION_STORAGE_KEY, "1");
      }
      wasAuthenticatedRef.current = true;
    },
    [setError, setStatus, setUser, wasAuthenticatedRef, setHasAuthHint]
  );

  /* ------------------------------------------------------------------------ */
  /* Logout                                                                   */
  /* ------------------------------------------------------------------------ */

  const logout = useCallback(async (options?: { skipServerLogout?: boolean }) => {
    if (networkRetryTimerRef.current) {
      clearTimeout(networkRetryTimerRef.current);
      networkRetryTimerRef.current = null;
    }
    networkRetryCountRef.current = 0;
    try {
      if (!options?.skipServerLogout) {
        await authApi.logout();
      }
    } catch (logoutError) {
      if (isBenignLogoutError(logoutError)) {
        logger.info("[Auth] Logout skipped: session already cleared.");
      } else {
        logger.error("[Auth] Logout failed:", logoutError);
      }
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
        localStorage.removeItem("esparex_fcm_token");
        localStorage.removeItem("esparex_fcm_registration_v1");
      }
      setUser(null);
      setStatus("unauthenticated");
      setError(null);
      setHasAuthHint(false);
      wasAuthenticatedRef.current = false;
      authBannerShownRef.current = false;
      staleSessionCleanupRef.current = false;
    }
  }, [authBannerShownRef, networkRetryCountRef, networkRetryTimerRef, setError, setStatus, setUser, staleSessionCleanupRef, wasAuthenticatedRef, setHasAuthHint]);

    return { updateUser, logout };
}
