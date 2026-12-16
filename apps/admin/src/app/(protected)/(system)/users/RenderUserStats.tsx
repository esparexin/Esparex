"use client";
import Link from "next/link";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { formatStableNumber } from "@esparex/shared";
import { useUserDirectory } from './useUserDirectory';

export function renderUserStats(userDirectoryState: ReturnType<typeof useUserDirectory>) {
    const { overview } = userDirectoryState;
    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5 max-w-3xl">
            <Link href={ADMIN_UI_ROUTES.users()} className="rounded-lg border border-border bg-card px-2.5 py-1.5 shadow-sm transition hover:border-border/80">
                <p className="text-tiny font-semibold uppercase tracking-wider text-foreground-tertiary">Total Users</p>
                <p className="mt-0.5 text-body font-bold text-foreground">{formatStableNumber(overview.totalUsers)}</p>
            </Link>
            <Link href={ADMIN_UI_ROUTES.users({ role: "user" })} className="rounded-lg border border-success/20 bg-success-subtle/40 px-2.5 py-1.5 shadow-sm transition hover:border-success/40">
                <p className="text-tiny font-semibold uppercase tracking-wider text-success-dark">Individuals</p>
                <p className="mt-0.5 text-body font-bold text-success">{formatStableNumber(overview.individuals)}</p>
            </Link>
            <Link href={ADMIN_UI_ROUTES.users({ role: "business" })} className="rounded-lg border border-primary/20 bg-primary-subtle/40 px-2.5 py-1.5 shadow-sm transition hover:border-primary/40">
                <p className="text-tiny font-semibold uppercase tracking-wider text-primary">Businesses</p>
                <p className="mt-0.5 text-body font-bold text-info">{formatStableNumber(overview.businesses)}</p>
            </Link>
            <Link href={ADMIN_UI_ROUTES.users({ role: "business", isVerified: "true" })} className="rounded-lg border border-success/20 bg-success/10 px-2.5 py-1.5 shadow-sm transition hover:border-success/40">
                <p className="text-tiny font-semibold uppercase tracking-wider text-foreground">Verified Businesses</p>
                <p className="mt-0.5 text-body font-bold text-primary">{formatStableNumber(overview.verifiedBusinesses)}</p>
            </Link>
            <Link href={ADMIN_UI_ROUTES.users({ status: "suspended" })} className="rounded-lg border border-destructive/20 bg-destructive/10 px-2.5 py-1.5 shadow-sm transition hover:border-destructive/40">
                <p className="text-tiny font-semibold uppercase tracking-wider text-destructive">Blocked Users</p>
                <p className="mt-0.5 text-body font-bold text-destructive">{formatStableNumber(overview.blockedUsers)}</p>
            </Link>
        </div>
    );
}
