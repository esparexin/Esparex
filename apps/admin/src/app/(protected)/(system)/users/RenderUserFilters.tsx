"use client";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useUserDirectory } from './useUserDirectory';

export function renderUserFilters(userDirectoryState: ReturnType<typeof useUserDirectory>) {
    const { router, statusFilter, roleFilter, verifiedFilter, committedSearch } = userDirectoryState;
    return (
        <>
            <select
                className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-body-lg md:text-body font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={roleFilter}
                onChange={(event) => {
                    const nextRole = event.target.value;
                    void router.replace(
                        ADMIN_UI_ROUTES.users({
                            status: statusFilter !== "all" ? statusFilter : undefined,
                            role: nextRole !== "all" ? nextRole : undefined,
                            isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined,
                            q: committedSearch || undefined,
                        }),
                        { scroll: false }
                    );
                }}
            >
                <option value="all">All Roles</option>
                <option value="user">Individuals</option>
                <option value="business">Businesses</option>
            </select>
            <select
                className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-body-lg md:text-body font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={verifiedFilter}
                onChange={(event) => {
                    const nextVerified = event.target.value as "all" | "true" | "false";
                    void router.replace(
                        ADMIN_UI_ROUTES.users({
                            status: statusFilter !== "all" ? statusFilter : undefined,
                            role: roleFilter !== "all" ? roleFilter : undefined,
                            isVerified: nextVerified !== "all" ? nextVerified : undefined,
                            q: committedSearch || undefined,
                        }),
                        { scroll: false }
                    );
                }}
            >
                <option value="all">All Verification</option>
                <option value="true">Verified</option>
                <option value="false">Unverified</option>
            </select>
        </>
    );
}
