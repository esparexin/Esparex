"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ListingModalLoading } from "@/components/user/shared/ListingModalLayout";
import { getPageRoute, type UserPage } from "@/lib/routeUtils";
import { buildAccountListingRoute } from "@/lib/accountListingRoutes";

const PostAdWizard = React.lazy(async () => {
    const { PostAdWizard } = await import("@/components/user/post-ad/PostAdWizard");
    return { default: PostAdWizard };
});

interface PostAdModalContextType {
    isPostAdOpen: boolean;
    openPostAd: () => void;
    closePostAd: () => void;
}

const PostAdModalContext = createContext<PostAdModalContextType | undefined>(undefined);

// A pushed modal URL must not unmount the background layout or reset its scroll.
export function useBackgroundPathname() {
    const pathname = usePathname();
    if (typeof window !== "undefined" && pathname === getPageRoute("post-ad")) {
        const background = window.history.state?.postAdModal;
        // During popstate the browser has already moved while Next may still report the modal URL.
        return typeof background === "string" ? background : window.location.pathname;
    }
    return pathname;
}

export function PostAdModalProvider({ children }: { children: React.ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const router = useRouter();

    const opener = useRef<HTMLElement | null>(null);
    const openPostAd = useCallback(() => {
        if (window.history.state?.postAdModal) return;
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        window.history.pushState({ postAdModal: window.location.pathname }, "", getPageRoute("post-ad"));
        setIsOpen(true);
    }, []);

    const closePostAd = useCallback(() => {
        if (window.history.state?.postAdModal) window.history.back();
        else setIsOpen(false);
    }, []);

    useEffect(() => {
        const syncModal = () => setIsOpen(Boolean(window.history.state?.postAdModal));
        window.addEventListener("popstate", syncModal);
        return () => window.removeEventListener("popstate", syncModal);
    }, []);

    useEffect(() => {
        const target = opener.current;
        if (isOpen || !target) return;
        const frame = requestAnimationFrame(() => {
            if (target.isConnected && document.activeElement === document.body) target.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [isOpen]);

    const navigateTo = useCallback((page: UserPage, adId?: string | number) => {
        opener.current = null;
        setIsOpen(false);
        if (page === "my-ads") {
            void router.replace(buildAccountListingRoute("ads", "pending"));
            return;
        }
        const route = getPageRoute(page, { adId });
        void router.replace(route);
    }, [router]);

    const value = useMemo(
        () => ({ isPostAdOpen: isOpen, openPostAd, closePostAd }),
        [isOpen, openPostAd, closePostAd]
    );

    return (
        <PostAdModalContext.Provider value={value}>
            {children}
            {isOpen && (
                <React.Suspense fallback={<ListingModalLoading onClose={closePostAd} />}>
                    <PostAdWizard navigateTo={navigateTo} onDismiss={closePostAd} />
                </React.Suspense>
            )}
        </PostAdModalContext.Provider>
    );
}

export function usePostAdModal() {
    const context = useContext(PostAdModalContext);
    if (context === undefined) {
        throw new Error("usePostAdModal must be used within a PostAdModalProvider");
    }
    return context;
}
