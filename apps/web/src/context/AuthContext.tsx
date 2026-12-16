"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { AuthStatus, AuthStatusContextType, AuthUserContextType, AuthContextType, BackendReadyContextType } from "./auth/authTypes";
import { useAuthSession } from './useAuthSession';
import { useAuthActions } from './useAuthActions';

export type {
  AuthStatus,
  AuthStatusContextType,
  AuthUserContextType,
  AuthContextType,
};

/* -------------------------------------------------------------------------- */
/* Contexts                                                                   */
/* -------------------------------------------------------------------------- */
const AuthContext =
  createContext<AuthContextType | undefined>(undefined);

const AuthStatusContext =
  createContext<AuthStatusContextType | undefined>(undefined);

const AuthUserContext =
  createContext<AuthUserContextType | undefined>(undefined);

const BackendReadyContext =
  createContext<BackendReadyContextType | undefined>(undefined);

/* -------------------------------------------------------------------------- */
/* Provider                                                                   */
/* -------------------------------------------------------------------------- */
export function AuthProvider(props: {
  children: ReactNode;
  initialHasAuthCookie?: boolean;
}) {
    const authSessionState = useAuthSession(props);
    const authActionsState = useAuthActions(authSessionState);
    const { children, user, error, backendReady, status, fetchUser } = authSessionState;
    const { updateUser, logout } = authActionsState;

  /* ------------------------------------------------------------------------ */
  /* Provider Values                                                          */
  /* ------------------------------------------------------------------------ */

  const statusValue = useMemo<AuthStatusContextType>(
    () => ({
      status,
      isAuthResolved: status !== "loading",
      error,
      refreshUser: fetchUser,
      logout,
    }),
    [error, fetchUser, logout, status]
  );

  const userValue = useMemo<AuthUserContextType>(
    () => ({
      user,
      updateUser,
    }),
    [user, updateUser]
  );

  const combinedValue = useMemo<AuthContextType>(
    () => ({
      user,
      status,
      isAuthResolved: status !== "loading",
      error,
      refreshUser: fetchUser,
      updateUser,
      logout,
    }),
    [error, fetchUser, logout, status, updateUser, user]
  );

  const backendReadyValue = useMemo(
    () => ({ backendReady }),
    [backendReady]
  );

  return (
    <BackendReadyContext.Provider value={backendReadyValue}>
      <AuthStatusContext.Provider value={statusValue}>
        <AuthUserContext.Provider value={userValue}>
          <AuthContext.Provider value={combinedValue}>
            {children}
          </AuthContext.Provider>
        </AuthUserContext.Provider>
      </AuthStatusContext.Provider>
    </BackendReadyContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Hooks                                                                      */
/* -------------------------------------------------------------------------- */
export function useAuthStatus(): AuthStatusContextType {
  const ctx = useContext(AuthStatusContext);
  if (!ctx) throw new Error("useAuthStatus must be used within AuthProvider");
  return ctx;
}

export function useAuthUser(): AuthUserContextType {
  const ctx = useContext(AuthUserContext);
  if (!ctx) throw new Error("useAuthUser must be used within AuthProvider");
  return ctx;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return ctx;
}

export function useBackendReady(): boolean {
  const ctx = useContext(BackendReadyContext);
  if (!ctx) throw new Error("useBackendReady must be used within AuthProvider");
  return ctx.backendReady;
}
