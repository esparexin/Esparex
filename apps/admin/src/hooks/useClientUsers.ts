import { useState, useCallback, useRef } from "react";
import { adminFetch } from "@/lib/api/adminClient";
import { AdminApiError } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { 
    normalizeManagedUser, 
    type ManagedUser, 
    type UserActionType 
} from "@/components/system/users/userManagement";

interface UserFilters {
    q?: string;
    status?: string;
    role?: string;
    isVerified?: string;
    page?: number;
    limit?: number;
}

type UsersOverview = {
    totalUsers?: number;
    activeUsers?: number;
    suspendedUsers?: number;
    bannedUsers?: number;
    verifiedUsers?: number;
    individuals?: number;
    businesses?: number;
    verifiedBusinesses?: number;
    blockedUsers?: number;
};

export function useClientUsers() {
    const [users, setUsers] = useState<ManagedUser[]>([]);
    const latest = useRef(0);
    const [loading, setLoading] = useState(false);
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState({
        total: 0,
        pages: 1,
        limit: 20,
    });
    const [overview, setOverview] = useState({
        totalUsers: 0,
        activeUsers: 0,
        suspendedUsers: 0,
        bannedUsers: 0,
        verifiedUsers: 0,
        individuals: 0,
        businesses: 0,
        verifiedBusinesses: 0,
        blockedUsers: 0,
    });
    const fetchUsers = useCallback(async (filters: UserFilters = {}) => {
        const request = ++latest.current;
        setLoading(true);
        setError(null);
        try {
            const queryParams = new URLSearchParams({
                page: String(filters.page || 1),
                limit: String(filters.limit || 20),
            });
            if (filters.q) queryParams.set("q", filters.q);
            if (filters.status && filters.status !== "all") queryParams.set("status", filters.status);
            if (filters.role && filters.role !== "all") queryParams.set("role", filters.role);
            if (filters.isVerified && filters.isVerified !== "all") queryParams.set("isVerified", filters.isVerified);
            const [response, overviewResponse] = await Promise.all([
                adminFetch<ManagedUser[] | { items?: ManagedUser[] }>(`${ADMIN_ROUTES.USERS}?${queryParams.toString()}`),
                adminFetch<UsersOverview>(ADMIN_ROUTES.USER_OVERVIEW)
            ]);
            if (request !== latest.current) return;
            const parsed = parseAdminResponse<ManagedUser>(response);
            setUsers(parsed.items.map(normalizeManagedUser));
            
            if (parsed.pagination) {
                setPagination({
                    total: parsed.pagination.total ?? 0,
                    pages: parsed.pagination.pages ?? parsed.pagination.totalPages ?? 1,
                    limit: parsed.pagination.limit ?? 20
                });
            }
            const ov = parseAdminResponse<never, UsersOverview>(overviewResponse).data || {};
            setOverview({
                totalUsers: Number(ov.totalUsers || 0),
                activeUsers: Number(ov.activeUsers || 0),
                suspendedUsers: Number(ov.suspendedUsers || 0),
                bannedUsers: Number(ov.bannedUsers || 0),
                verifiedUsers: Number(ov.verifiedUsers || 0),
                individuals: Number(ov.individuals || 0),
                businesses: Number(ov.businesses || 0),
                verifiedBusinesses: Number(ov.verifiedBusinesses || 0),
                blockedUsers: Number(ov.blockedUsers || 0),
            });

            return { success: true };
        } catch (err) {
            if (request !== latest.current) return;
            const msg = AdminApiError.resolveMessage(err, "Failed to load users");
            setError(msg);
            showAdminPopup({ type: "error", title: "Error", message: msg });
            return { success: false, error: msg };
        } finally {
            if (request === latest.current) setLoading(false);
        }
    }, []);

    const handleUserAction = async (type: UserActionType, user: ManagedUser, reason?: string) => {
        setIsMutating(true);
        try {
            if (["suspend", "ban", "activate"].includes(type)) {
                const newStatus = type === "activate" ? "active" : type === "suspend" ? "suspended" : "banned";
                await adminFetch(ADMIN_ROUTES.USER_STATUS(user.id), {
                    method: "PATCH",
                    body: { status: newStatus, reason },
                });
            } else if (type === "verify" || type === "unverify") {
                await adminFetch(ADMIN_ROUTES.USER_VERIFY(user.id), {
                    method: "PATCH",
                    body: { isVerified: type === "verify" },
                });
            } else {
                throw new Error(`Unsupported action type: ${type}`);
            }

            showAdminPopup({ type: "success", title: "Success", message: `User ${type} action completed` });
            return { success: true };
        } catch (err) {
            const msg = AdminApiError.resolveMessage(err, `Failed to ${type} user`);
            showAdminPopup({ type: "error", title: "Error", message: msg });
            return { success: false, error: msg };
        } finally {
            setIsMutating(false);
        }
    };

    return {
        users,
        loading,
        isMutating,
        error,
        pagination,
        overview,
        fetchUsers,
        handleUserAction
    };
}
