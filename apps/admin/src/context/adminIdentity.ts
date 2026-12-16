"use client";
import { AdminNetworkError } from "@/lib/api/adminClient";
import type { AdminUser } from "@/types/admin";
import { normalizeRole } from "@esparex/shared";

export type LoginInput = {
  email: string;
  password: string;
  twoFactorCode?: string;
};

export type AdminAuthState = {
  admin: AdminUser | null;
  loading: boolean;
  error: AdminNetworkError | null;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

export function normalizeAdmin(payload: unknown): AdminUser | null {
  if (!payload || typeof payload !== "object") return null;
  const item = payload as Record<string, unknown>;
  const id = item.id || item._id;
  if (!id || typeof item.email !== "string" || typeof item.role !== "string") return null;

  const normalizedRole = normalizeRole(item.role as string);

  return {
    id: String(id),
    email: item.email,
    role: normalizedRole as AdminUser['role'],
    firstName: typeof item.firstName === "string" ? item.firstName : undefined,
    lastName: typeof item.lastName === "string" ? item.lastName : undefined,
    permissions: Array.isArray(item.permissions) ? item.permissions.filter((p): p is string => typeof p === "string") : []
  };
}
