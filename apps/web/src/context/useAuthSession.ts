"use client";
import { useState, useEffect, type ReactNode, useRef } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@esparex/contracts";
import { useBackendReadyPoller } from "./auth/useBackendReadyPoller";
import { useUserFetcher } from "./auth/useUserFetcher";
import { useSessionSync } from "./auth/useSessionSync";
import type { AuthStatus } from "./auth/authTypes";

export function useAuthSession({
  children,
  initialHasAuthCookie = false,
}: {
  children: ReactNode;
  initialHasAuthCookie?: boolean;
}) {

  const router = useRouter();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const { backendReady, setBackendReady, hasAuthHint, setHasAuthHint } =
    useBackendReadyPoller(initialHasAuthCookie);

  const [status, setStatus] = useState<AuthStatus>(
    initialHasAuthCookie ? "loading" : "unauthenticated"
  );

  const fetchingRef = useRef(false);
  const authBannerShownRef = useRef(false);
  const wasAuthenticatedRef = useRef(false);
  const staleSessionCleanupRef = useRef(false);
  const networkRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const networkRetryCountRef = useRef(0);

  const { fetchUser } = useUserFetcher({
    backendReady,
    setBackendReady,
    setHasAuthHint,
    user,
    setUser,
    setStatus,
    setError,
    routerRef,
    fetchingRef,
    authBannerShownRef,
    wasAuthenticatedRef,
    staleSessionCleanupRef,
    networkRetryTimerRef,
    networkRetryCountRef,
  });

  useSessionSync({
    backendReady,
    hasAuthHint,
    fetchUser,
    setUser,
    setStatus,
    setError,
  });

    return {
        children, user, setUser, error, setError, backendReady, setHasAuthHint, status, setStatus,
        authBannerShownRef, wasAuthenticatedRef, staleSessionCleanupRef, networkRetryTimerRef,
        networkRetryCountRef, fetchUser,
    };
}
