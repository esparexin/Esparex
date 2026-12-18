"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_USER_ACTION_STATE, normalizeUserManagementStatusFilter, type ManagedUser, type UserActionState, type UserActionType } from "@/components/system/users/userManagement";
import { ADMIN_UI_ROUTES, readPositiveIntParam, readStringParam } from "@/lib/adminUiRoutes";
import { useClientUsers } from "@/hooks/useClientUsers";

export const USER_STATUS_OPTIONS = [
    { value: "all", label: "All Status" },
    { value: "live", label: "Active" },
    { value: "suspended", label: "Suspended" },
    { value: "banned", label: "Banned" },
];

export function useUserDirectory() {

    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const {
        users,
        loading,
        isMutating,
        error,
        pagination,
        overview,
        fetchUsers,
        handleUserAction
    } = useClientUsers();

    const [searchInput, setSearchInput] = useState("");
    const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
    const [actionModal, setActionModal] = useState<UserActionState>(DEFAULT_USER_ACTION_STATE);

    const statusFilter = normalizeUserManagementStatusFilter(searchParams.get("status"));
    const roleFilter = searchParams.get("role") || "all";
    const verifiedFilter =
        searchParams.get("isVerified") === "true" || searchParams.get("isVerified") === "false"
            ? (searchParams.get("isVerified") as "true" | "false")
            : "all";
    const committedSearch = readStringParam(searchParams.get("q") ?? searchParams.get("search"));
    const page = readPositiveIntParam(searchParams.get("page"), 1);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchUsers({
                page,
                q: committedSearch,
                status: statusFilter,
                role: roleFilter !== "all" ? roleFilter : undefined,
                isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchUsers, committedSearch, page, statusFilter, roleFilter, verifiedFilter]);

    useEffect(() => {
        void (async () => {
            setSearchInput((prev) => (prev === committedSearch ? prev : (committedSearch || "")));
        })();
    }, [committedSearch]);

    useEffect(() => {
        const nextUrl = ADMIN_UI_ROUTES.users({
            status: statusFilter !== "all" ? statusFilter : undefined,
            role: roleFilter !== "all" ? roleFilter : undefined,
            isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined,
            q: committedSearch || undefined,
            page: page > 1 ? page : undefined,
        });
        const currentUrl = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;
        if (nextUrl !== currentUrl) {
            void router.replace(nextUrl, { scroll: false });
        }
    }, [committedSearch, page, pathname, router, searchParams, statusFilter, roleFilter, verifiedFilter]);

    useEffect(() => {
        const normalizedSearchInput = readStringParam(searchInput);
        if (normalizedSearchInput === committedSearch) {
            return;
        }

        const timer = setTimeout(() => {
            const nextUrl = ADMIN_UI_ROUTES.users({
                status: statusFilter !== "all" ? statusFilter : undefined,
                role: roleFilter !== "all" ? roleFilter : undefined,
                isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined,
                q: normalizedSearchInput || undefined,
            });
            const currentUrl = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;
            if (nextUrl !== currentUrl) {
                void router.replace(nextUrl, { scroll: false });
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [committedSearch, pathname, router, searchInput, searchParams, statusFilter, roleFilter, verifiedFilter]);

    const openActionModal = (type: UserActionType, user: ManagedUser) => {
        setActionModal({ isOpen: true, type, user });
    };

    const closeActionModal = () => {
        setActionModal(DEFAULT_USER_ACTION_STATE);
    };

    const executeAction = async (reason: string) => {
        const { type, user } = actionModal;
        if (!user) return;

        const result = await handleUserAction(type, user, reason);
        if (result.success) {
            closeActionModal();
            setSelectedUser(null);
            void fetchUsers({ page, q: committedSearch, status: statusFilter, role: roleFilter !== "all" ? roleFilter : undefined, isVerified: verifiedFilter });
        }
    };

    return {
        router, users, loading, isMutating, error, pagination, overview, searchInput, setSearchInput,
        selectedUser, setSelectedUser, actionModal, statusFilter, roleFilter, verifiedFilter,
        committedSearch, page, openActionModal, closeActionModal, executeAction,
    };
}
