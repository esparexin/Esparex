"use client";
import React, { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { getUserStatusPresentation, normalizeManagedUser, type ManagedUser } from "@/components/system/users/userManagement";
import { User } from "@esparex/contracts";
import { normalizeBusinessStatus } from "@esparex/shared";

type Props = {
    params: Promise<{
        id: string;
    }>;
};

export function useUserDetails({ params }: Props) {

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [user, setUser] = useState<ManagedUser | null>(null);

    const { id: userId } = React.use(params);

    const normalizeUser = (raw: Record<string, unknown>): ManagedUser => {
        const normalizedUser: ManagedUser = {
            id: String(raw.id || raw._id || ""),
            name: String(raw.name || ""),
            email: String(raw.email || ""),
            mobile: typeof raw.mobile === "string" ? raw.mobile : "",
            role: typeof raw.role === "string" ? (raw.role as User["role"]) : "user",
            status: typeof raw.status === "string" ? (raw.status as User["status"]) : "live",
            isVerified: Boolean(raw.isVerified),
            isPhoneVerified: Boolean(raw.isPhoneVerified),
            isEmailVerified: Boolean(raw.isEmailVerified),
            businessStatus:
                raw.businessStatus == null
                    ? undefined
                    : normalizeBusinessStatus(raw.businessStatus),
            totalAdsPosted: typeof raw.totalAdsPosted === "number" ? raw.totalAdsPosted : undefined,
            createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date(0).toISOString(),
            updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date(0).toISOString(),
        };

        return normalizeManagedUser(normalizedUser);
    };

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError("");
            try {
                const response = await adminFetch<unknown>(ADMIN_ROUTES.USER_BY_ID(userId));
                const parsed = parseAdminResponse<never, Record<string, unknown>>(response);
                const payload = parsed.data || null;
                const resolvedUser = payload ? normalizeUser(payload) : null;

                if (cancelled) return;
                setUser(resolvedUser);
                if (!resolvedUser) {
                    setError("User not found");
                }
            } catch (fetchError) {
                if (cancelled) return;
                setError(fetchError instanceof Error ? fetchError.message : "Failed to load user details");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void load();
        return () => {
            cancelled = true;
        };
    }, [userId]);

    const statusPresentation = user ? getUserStatusPresentation(user.status) : null;

    return { loading, error, user, statusPresentation };
}
