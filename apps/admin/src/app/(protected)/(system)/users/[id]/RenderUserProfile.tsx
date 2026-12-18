"use client";
import Link from "next/link";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { formatAppDateTime } from "@esparex/shared";
import { Mail, Phone, Shield, User as UserIcon, StatusChip } from "@esparex/ui";
import { useUserDetails } from './useUserDetails';

export function renderUserProfile(userDetailsState: ReturnType<typeof useUserDetails>) {
    const { user, statusPresentation } = userDetailsState;
    if (!user) return null;
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground-tertiary">
                    <UserIcon size={20} />
                </div>
                <div>
                    <h1 className="text-h3 font-semibold text-foreground">{user.name}</h1>
                    <p className="text-caption text-foreground-tertiary">User ID: {user.id}</p>
                    {statusPresentation ? (
                        <StatusChip
                            status={statusPresentation.status}
                            label={statusPresentation.label}
                            className="mt-2"
                        />
                    ) : null}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-foreground-tertiary">Contact</p>
                    <p className="mt-2 flex items-center gap-2 text-body text-foreground-secondary"><Mail size={14} /> {user.email}</p>
                    <p className="mt-1 flex items-center gap-2 text-body text-foreground-secondary"><Phone size={14} /> {user.mobile || "N/A"}</p>
                </div>

                <div className="rounded-lg border border-border bg-muted/20 p-4">
                    <p className="text-tiny font-semibold uppercase tracking-wide text-foreground-tertiary">Account</p>
                    <p className="mt-2 flex items-center gap-2 text-body text-foreground-secondary"><Shield size={14} /> Role: {user.role}</p>
                    <p className="mt-1 text-body text-foreground-secondary">Status: {statusPresentation?.label || "Active"}</p>
                    <p className="mt-1 text-body text-foreground-secondary">Verified: {user.isVerified ? "Yes" : "No"}</p>
                    <p className="mt-1 text-body text-foreground-secondary">Created: {formatAppDateTime(user.createdAt as string)}</p>
                </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/20 p-4">
                <p className="text-tiny font-semibold uppercase tracking-wide text-foreground-tertiary">Quick Access</p>
                <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
                    <Link href={ADMIN_UI_ROUTES.ads({ status: "all", sellerId: user.id })} className="rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-colors text-center">
                        View User Ads
                    </Link>
                    <Link href={ADMIN_UI_ROUTES.reports({ status: "open" })} className="rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-colors text-center">
                        View Reports Queue
                    </Link>
                    <Link href={ADMIN_UI_ROUTES.finance({ q: user.id })} className="rounded-lg border border-border bg-card px-3 py-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 transition-colors text-center">
                        View User Payments
                    </Link>
                </div>
            </div>
        </div>
    );
}
