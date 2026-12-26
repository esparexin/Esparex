"use client";

import { BusinessPostFAB } from "./BusinessPostFAB";
import { useRouter } from "next/navigation";
import { useChatUnreadCount, chatBadge } from "@/hooks/useChatUnreadCount";
import { isProtectedPath } from "@/config/protectedRoutes";
import Link from "next/link";
import { useBackgroundPathname } from "@/context/PostAdModalContext";
import { getPageRoute } from "@/lib/routeUtils";
import { Building2, BottomNavigation, PlusCircle } from "@esparex/ui";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";
import { usePostAdNavigation } from "@/hooks/usePostAdNavigation";
import { useAuth } from "@/context/AuthContext";
import { useAuthModal } from "@/context/AuthModalContext";
import { useBottomBar } from "@/context/BottomBarContext";
import { getNavigationItems } from "@/config/navigation";
import { cn } from "@/lib/utils";

/**
 * Mobile bottom navigation chrome, composed on the canonical
 * `BottomNavigation` from `@esparex/ui`:
 * - items from the centralized `navigation.ts` config (`mobile-bottom-nav` surface)
 * - center "Post Ad" action with backend-availability gating
 * - hidden while the auth modal is open or a contextual action bar is visible
 *
 * Rendered by `Header`; a chrome sub-section, not a competing
 * viewport implementation.
 */
export function BottomNavChrome({ isMobile }: { isMobile: boolean }) {
    const router = useRouter();
    const pathname = useBackgroundPathname();
    const { showLogin, isAuthModalOpen } = useAuthModal();
    const { status, user } = useAuth();
    const isLoggedIn = status === "authenticated" && Boolean(user);
    const { isBackendUp, handlePostAdClick } = usePostAdNavigation({
        isLoggedIn,
        onShowLogin: showLogin,
    });
    const { actions, isVisible: isBottomActionsVisible } = useBottomBar();
    const policy = getMobileChromePolicy(pathname);

    const canPost = isBackendUp && status !== "loading";
    const navItems = getNavigationItems("mobile-bottom-nav", { isLoggedIn, user });
    const hasContextActionBar = isBottomActionsVisible && actions.length > 0;
    const shouldRender = policy.showMobileBottomNav && !hasContextActionBar;
    const unread = useChatUnreadCount(user?.id, isMobile && shouldRender && isLoggedIn);

    if (!shouldRender) {
        return null;
    }

    return (
        <div
            data-mobile-footer
            onClickCapture={isLoggedIn ? undefined : (event) => {
                // WebKit taps need a focused login opener. Authenticated posting handles its own focus.
                if (event.target instanceof Element) event.target.closest("button")?.focus({ preventScroll: true });
            }}
            className={cn(
                "fixed inset-x-0 bottom-0 z-50 flex items-center border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:contents",
                isAuthModalOpen && "invisible"
            )}
        >
            <BottomNavigation
                navigation={{
                    primary: navItems.map((item) => ({
                        id: item.id,
                        label: item.label,
                        disabled: status === "loading",
                        href: getPageRoute(item.page),
                        badge: item.page === "messages" ? chatBadge(unread) : undefined,
                        icon: item.icon,
                    })),
                }}
                LinkComponent={Link}
                onSelectItem={isLoggedIn ? undefined : (item) => {
                    if (status === "loading") return;
                    if (isProtectedPath(item.href)) showLogin(item.href);
                    else router.push(item.href);
                }}
                currentPath={pathname ?? undefined}
                className="grid w-4/5 grid-cols-4 justify-items-center border-0 pb-0 md:hidden"
                ariaLabel="Mobile footer navigation"
                centerAction={
                    <button
                        onClick={handlePostAdClick}
                        disabled={!canPost}
                        aria-label="Create a new listing"
                        className={cn(
                            "flex h-16 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-95",
                            !canPost && "cursor-not-allowed opacity-50"
                        )}
                    >
                        <div
                            className={cn(
                                "-mt-3 flex size-11 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
                                canPost
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground"
                            )}
                        >
                            <PlusCircle className="size-6" aria-hidden="true" />
                        </div>
                        <span
                            className={cn(
                                "text-tiny font-semibold leading-none",
                                canPost ? "text-link" : "text-muted-foreground"
                            )}
                        >
                            Post Ad
                        </span>
                    </button>
                }
            />
            {!isLoggedIn ? (
                <button
                    type="button"
                    className="flex h-12 w-1/5 flex-col items-center justify-center gap-1 rounded-xl text-foreground-secondary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:hidden"
                    disabled={status === "loading"}
                    aria-label="Business registration — sign in"
                    onClick={() => showLogin(getPageRoute("business-entry"))}
                >
                    <Building2 className="size-5" aria-hidden="true" />
                    <span className="text-tiny font-medium leading-none">Business</span>
                </button>
            ) : <BusinessPostFAB />}
        </div>
    );
}
