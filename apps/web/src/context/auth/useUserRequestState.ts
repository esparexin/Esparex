import { useEffect, useRef, type MutableRefObject, type Dispatch, type SetStateAction } from "react";
import type { useRouter } from "next/navigation";
import type { User } from "@esparex/contracts";
import type { AuthStatus } from "./authTypes";

type RouterInstance = ReturnType<typeof useRouter>;

interface UseUserFetcherParams {
  backendReady: boolean;
  setBackendReady: (ready: boolean) => void;
  setHasAuthHint: (hint: boolean) => void;
  user: User | null;
  setUser: Dispatch<SetStateAction<User | null>>;
  setStatus: Dispatch<SetStateAction<AuthStatus>>;
  setError: Dispatch<SetStateAction<Error | null>>;
  routerRef: MutableRefObject<RouterInstance>;
  fetchingRef: MutableRefObject<boolean>;
  authBannerShownRef: MutableRefObject<boolean>;
  wasAuthenticatedRef: MutableRefObject<boolean>;
  staleSessionCleanupRef: MutableRefObject<boolean>;
  networkRetryTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  networkRetryCountRef: MutableRefObject<number>;
}

export function useUserRequestState({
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
}: UseUserFetcherParams) {

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const activeRequest = abortControllerRef;
    return () => {
      if (activeRequest.current) {
        activeRequest.current.abort();
      }
    };
  }, []);

    return {
        backendReady, setBackendReady, setHasAuthHint, setUser, setStatus, setError, routerRef,
        fetchingRef, authBannerShownRef, wasAuthenticatedRef, staleSessionCleanupRef,
        networkRetryTimerRef, networkRetryCountRef, userRef, abortControllerRef,
    };
}
