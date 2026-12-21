"use client";
import { useBackgroundPathname } from "@/context/PostAdModalContext";


import { Header } from '@/components/user/Header';
import { useRouter, useSearchParams, useSelectedLayoutSegments } from 'next/navigation';
import { useMemo, useCallback } from 'react';
import { useAuthModal } from "@/context/AuthModalContext";
import { useAuth } from "@/context/AuthContext";
import { useNavigation } from '@/context/NavigationContext';
import {
    buildAuthCallbackUrl,
    markLogoutRedirectBypass,
    shouldUseLogoutRedirectBypass,
} from "@/lib/authHelpers";
import { buildPublicBrowseRouteFromPathname } from "@/lib/publicBrowseRoutes";
import { isWizardPathname } from "@/lib/routeUtils";

import { MobileNavDrawerProvider } from "@/components/mobile/MobileNavDrawerProvider";
import { MobileNavDrawer } from "@/components/mobile/MobileNavDrawer";
import { useAppNavigation } from "@/hooks/useAppNavigation";
import logger from "@/lib/logger";

export function HeaderWrapper() {
    const router = useRouter();
    const segments = useSelectedLayoutSegments();
    const pathname = useBackgroundPathname();
    const searchParams = useSearchParams();
    const { user, status, logout } = useAuth();
    const { confirmNavigation } = useNavigation();

    // Derived state
    const isLoggedIn = status === "authenticated";
    const isAuthLoading = status === "loading";
    const isAdminRoute = segments[0] === 'admin';
    const isWizardRoute = isWizardPathname(pathname);

    const loginCallbackUrl = useMemo(() => {
        return buildAuthCallbackUrl(pathname || "/", searchParams);
    }, [pathname, searchParams]);

    const { showLogin } = useAuthModal();

    const handleShowLogin = useCallback(() => {
        showLogin(loginCallbackUrl);
    }, [loginCallbackUrl, showLogin]);

    const handleLogout = useCallback(() => {
        confirmNavigation(async () => {
            try {
                if (shouldUseLogoutRedirectBypass(pathname)) {
                    markLogoutRedirectBypass();
                }
                void router.replace('/');
                await logout();
            } catch (e) {
                logger.error("Logout failed", e);
            }
        });
    }, [confirmNavigation, logout, pathname, router]);

    // Navigation must be side-effect free. Auth handled by guards only.
    const { navigateTo } = useAppNavigation();

    const handleSearch = useCallback((query: string) => {
        if (!query.trim()) return;
        void router.push(buildPublicBrowseRouteFromPathname(pathname || "/", { q: query.trim() }));
    }, [pathname, router]);

    if (isAdminRoute || isWizardRoute) return null;

    return (
        <MobileNavDrawerProvider>
            <Header
                currentPage={pathname}
                navigateTo={navigateTo}
                isLoggedIn={isLoggedIn}
                isAuthLoading={isAuthLoading}
                onLogout={handleLogout}
                user={user}
                onShowLogin={handleShowLogin}
                onSearch={handleSearch}
            />

            <MobileNavDrawer
                isLoggedIn={isLoggedIn}
                isAuthLoading={isAuthLoading}
                user={user}
                onShowLogin={handleShowLogin}
                onLogout={handleLogout}
                navigateTo={navigateTo}
            />
        </MobileNavDrawerProvider>
    );
}
