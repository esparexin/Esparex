"use client";
import Link from "next/link";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { ArrowLeft } from "@esparex/ui";
import { useUserDetails } from './useUserDetails';
import { renderUserProfile } from './RenderUserProfile';

export default function UserDetailsPage(...args: Parameters<typeof useUserDetails>) {
    const userDetailsState = useUserDetails(...args);
    const { loading, error, user } = userDetailsState;

    return (
        <AdminPageShell
            title={user?.name || "User Details"}
            description="Inspect user profile, account status, contact details, and activity records."
            actions={
                <Link
                    href={ADMIN_UI_ROUTES.users()}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-colors"
                >
                    <ArrowLeft size={14} /> Back to Users
                </Link>
            }
        >
            <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
                {loading && <p className="text-body text-foreground-tertiary">Loading user details...</p>}
                {error && !loading && <p className="text-body text-destructive">{error}</p>}

                {!loading && !error && user && (
                    renderUserProfile(userDetailsState)
                )}
            </section>
        </AdminPageShell>
    );
}
