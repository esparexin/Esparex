"use client";

import type { ReactNode } from "react";

import { ErrorBoundary } from "@/errors";
import { PopupProvider } from "@/context/PopupProvider";
import { LocationProvider } from "@/context/LocationContext";
import { CookieConsentBanner } from "@/components/common/CookieConsentBanner";
import { ThemeProvider } from "./ThemeProvider";
import { useWebKeyboardViewport } from "@/hooks/useVisualViewport";

// Keep viewport event updates out of the provider tree.
function KeyboardViewport() {
    const inset = useWebKeyboardViewport();
    // Only overlay keyboards need extra scroll range after the last field.
    return inset ? <div aria-hidden="true" className="keyboard-document-inset" style={inset} /> : null;
}

export function RootClientShell({
    children,
    initialHasAuthCookie = false,
}: {
    children: ReactNode;
    initialHasAuthCookie?: boolean;
}) {
    return (
        <ErrorBoundary>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                <PopupProvider>
                    <LocationProvider initialHasAuthCookie={initialHasAuthCookie}>
                        {children}
                        <CookieConsentBanner />
                    </LocationProvider>
                </PopupProvider>
            </ThemeProvider>
            <KeyboardViewport />
        </ErrorBoundary>
    );
}
