"use client";
import { useSyncExternalStore, useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";

const CONSENT_KEY = "esparex_cookie_consent";

const listeners = new Set<() => void>();

function emitConsentChange() {
    listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
    listeners.add(callback);
    window.addEventListener("storage", callback);
    return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", callback);
    };
}

function getSnapshot(): string | null {
    try {
        return localStorage.getItem(CONSENT_KEY);
    } catch {
        return null;
    }
}

function getServerSnapshot(): string | null {
    return "server_hydrating";
}

export function useCookieConsentBannerModel() {

    const pathname = usePathname();
    const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const policy = getMobileChromePolicy(pathname);
    const hasAnyBottomNav = policy.hasAnyBottomNav;

    // Suppress the banner when a tall context action bar is present.
    // The bar (~6-7rem) would overlap the banner's fixed offset.
    // The banner will appear once the user navigates away from the detail page.
    const visible = consent === null && !policy.showContextActionBar;

    const setConsent = useCallback((value: string) => {
        try {
            localStorage.setItem(CONSENT_KEY, value);
            emitConsentChange();
        } catch {
            // ignore localStorage quota errors
        }
    }, []);

    const handleAccept = useCallback(() => {
        setConsent("accepted");
    }, [setConsent]);

    const handleDecline = useCallback(() => {
        setConsent("declined");
    }, [setConsent]);

    const handleDismiss = useCallback(() => {
        setConsent("dismissed");
    }, [setConsent]);

    // Keyboard navigation: Escape key to dismiss
    useEffect(() => {
        if (!visible) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                handleDismiss();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [visible, handleDismiss]);

    return { analyticsAccepted: consent === "accepted", hasAnyBottomNav, visible, handleAccept, handleDecline, handleDismiss };
}
