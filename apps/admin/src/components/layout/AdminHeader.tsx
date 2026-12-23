"use client";

import { useMemo } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { Bell, LogOut, ShieldCheck, Menu, SheetTrigger } from "@esparex/ui";
import { formatAppDate } from "@esparex/shared";

import { visibleAdminModules } from "./adminNavigation";
import Link from "next/link";
import Image from "next/image";

export function AdminHeader() {
    const { admin, logout } = useAdminAuth();

    const notifications = visibleAdminModules(admin).find(item => item.key === "notifications");
    const todayLabel = useMemo(
        () =>
            formatAppDate(new Date(), {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
            }),
        []
    );

    return (
        <header className="sticky top-0 z-30 shrink-0 border-b border-border/80 bg-background/90 backdrop-blur">
            <div className="flex items-center justify-between gap-1 px-2 py-2.5 sm:gap-4 sm:px-4 lg:px-8">
                <div className="flex items-center gap-1 min-w-0 sm:gap-3">
                    <SheetTrigger
                        type="button"
                        className="flex size-11 shrink-0 items-center justify-center lg:hidden text-foreground-secondary hover:text-foreground transition-colors"
                        aria-label="Open navigation menu"
                    >
                        <Menu size={20} />
                    </SheetTrigger>
                    <Image
                        src="/icons/logo.png"
                        alt="Esparex Logo"
                        width={100}
                        height={26}
                        className="h-6 w-auto object-contain lg:hidden"
                    />
                    <div className="hidden lg:inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-tiny font-semibold uppercase tracking-navigation text-primary">
                        <ShieldCheck size={13} />
                        <span>Admin Console</span>
                    </div>
                    <span className="hidden sm:inline-block text-caption font-medium text-foreground-subtle border-l border-border pl-3">
                        {todayLabel}
                    </span>
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                    {notifications && (
                        <Link
                            href={notifications.href}
                            className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground-tertiary hover:bg-accent hover:text-foreground"
                            aria-label="Manage notifications"
                        >
                            <Bell size={18} />
                        </Link>
                    )}

                    <div className="flex items-center gap-3 rounded-xl border border-border bg-card sm:px-3 sm:py-1.5 shadow-sm">
                        <div className="text-right hidden sm:block">
                            <p className="text-caption font-semibold leading-tight text-foreground">
                                {admin?.firstName} {admin?.lastName}
                            </p>
                            <span className="mt-0.5 inline-flex rounded-full bg-muted px-2 py-0.5 text-tiny font-bold uppercase tracking-toolbar text-foreground-secondary">
                                {admin?.role}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => void logout()}
                            className="flex size-11 items-center justify-center rounded-lg bg-muted text-foreground-secondary transition-all hover:bg-destructive/10 hover:text-destructive"
                            title="Logout"
                            aria-label="Logout"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
}

