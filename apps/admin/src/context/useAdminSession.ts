"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminApiError, AdminNetworkError, adminFetch, setAdminAccessToken, fetchCsrfToken, subscribeAdminAuthFailure } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import type { AdminUser } from "@/types/admin";
import logger from "@/lib/logger";
import { normalizeAdmin } from './adminIdentity';

export function useAdminSession({ children }: { children: React.ReactNode }) {

  const [state, setState] = useState<{
    admin: AdminUser | null;
    loading: boolean;
    error: AdminNetworkError | null;
  }>({
    admin: null,
    loading: true,
    error: null
  });
  const authRequestSeq = useRef(0);
  const beginRequest = useCallback(() => ++authRequestSeq.current, []);

  const refresh = useCallback(async () => {
    const requestId = ++authRequestSeq.current;
    try {
      try {
        await fetchCsrfToken();
      } catch {
        // ignored
      }

      const result = await adminFetch<unknown>(ADMIN_ROUTES.ME);
      const parsed = parseAdminResponse<never, { admin?: AdminUser }>(result);
      const nextAdmin = normalizeAdmin(parsed.data?.admin);

      if (requestId === authRequestSeq.current) {
        setState({ admin: nextAdmin, loading: false, error: null });
      }
    } catch (err: unknown) {
      if (requestId === authRequestSeq.current) {
        const isAuthFailure = (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) ||
                             (err && typeof err === 'object' && 'status' in err && (err['status'] === 401 || err['status'] === 403));

        if (isAuthFailure) {
          setAdminAccessToken(null);
          setState({ admin: null, loading: false, error: null });
        } else {
          const message = err instanceof Error ? err.message : String(err);
          const networkError = err instanceof AdminNetworkError ? err : new AdminNetworkError(message, err);
          setState(prev => ({ ...prev, loading: false, error: networkError }));
          logger.warn("[AdminAuth] Refresh failed. Preserving session state.", message);
        }
      }
    }
  }, []);

  useEffect(() => {
    void (async () => { await refresh(); })();
  }, [refresh]);

  // Subscribe to global 401 auth failures emitted by adminFetch across any feature/page
  useEffect(() => {
    const unsubscribe = subscribeAdminAuthFailure(() => {
      const requestId = ++authRequestSeq.current;
      if (requestId === authRequestSeq.current) {
        setState({ admin: null, loading: false, error: null });
      }
    });
    return unsubscribe;
  }, []);

  // Proactively revalidate session when admin tab regains focus or visibility
  useEffect(() => {
    if (!state.admin) return;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [refresh, state.admin]);

    return { children, state, setState, authRequestSeq, beginRequest, refresh };
}
