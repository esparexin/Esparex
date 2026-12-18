"use client";
import { createContext, useCallback, useContext, useMemo } from "react";
import { adminFetch, setAdminAccessToken } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import type { AdminUser } from "@/types/admin";
import { type AdminAuthState, type LoginInput, normalizeAdmin } from './adminIdentity';
import { useAdminSession } from './useAdminSession';

const AdminAuthContext = createContext<AdminAuthState | undefined>(undefined);

export function AdminAuthProvider(props: { children: React.ReactNode }) {
    const adminSessionState = useAdminSession(props);
    const { children, state, setState, authRequestSeq, beginRequest, refresh } = adminSessionState;

  const login = useCallback(async (input: LoginInput) => {
    const requestId = beginRequest();
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await adminFetch<unknown>(ADMIN_ROUTES.LOGIN, {
        method: "POST",
        body: input
      });
      const parsed = parseAdminResponse<never, { admin?: AdminUser; accessToken?: string }>(result);
      const accessToken = typeof parsed.data?.accessToken === "string" ? parsed.data.accessToken : null;
      setAdminAccessToken(accessToken);

      let nextAdmin = normalizeAdmin(parsed.data?.admin);
      if (!nextAdmin) {
        const meResult = await adminFetch<unknown>(ADMIN_ROUTES.ME);
        const meParsed = parseAdminResponse<never, { admin?: AdminUser }>(meResult);
        nextAdmin = normalizeAdmin(meParsed.data?.admin);
      }

      if (!nextAdmin) throw new Error("Login succeeded but admin profile could not be loaded.");

      if (requestId === authRequestSeq.current) {
        setState({ admin: nextAdmin, loading: false, error: null });
      }
    } catch (error) {
      setAdminAccessToken(null);
      if (requestId === authRequestSeq.current) {
        setState(prev => ({ ...prev, loading: false, error: null }));
      }
      throw error;
    }
  }, [authRequestSeq, beginRequest, setState]);

  const logout = useCallback(async () => {
    const requestId = beginRequest();
    setState(prev => ({ ...prev, loading: true }));
    try {
      await adminFetch<never>(ADMIN_ROUTES.LOGOUT, { method: "POST" });
    } finally {
      setAdminAccessToken(null);
      if (requestId === authRequestSeq.current) {
        setState({ admin: null, loading: false, error: null });
      }
    }
  }, [authRequestSeq, beginRequest, setState]);

  const value = useMemo<AdminAuthState>(
    () => ({
      admin: state.admin,
      loading: state.loading,
      error: state.error,
      login,
      logout,
      refresh
    }),
    [state.admin, state.loading, state.error, login, logout, refresh]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
