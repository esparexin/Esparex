"use client";
import Link from "next/link";
import { Button } from "@esparex/ui";
import { X } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useCookieConsentBannerModel } from './useCookieConsentBannerModel';

export function CookieConsentBanner() {
    const cookieConsentBannerModelState = useCookieConsentBannerModel();
    const { hasAnyBottomNav, visible, handleAccept, handleDecline, handleDismiss } = cookieConsentBannerModelState;

    if (!visible) return null;

    return (
        <aside
            role="region"
            aria-label="Cookie consent preferences"
            className={cn(
                "pointer-events-none fixed z-40 px-3 sm:px-4",
                "left-0 right-0 md:left-1/2 md:right-auto md:-translate-x-1/2 md:max-w-4xl md:w-[calc(100%-3rem)]",
                hasAnyBottomNav
                    ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] pb-1"
                    : "bottom-0 md:bottom-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-0"
            )}
        >
            <div className="pointer-events-auto bg-card/90 backdrop-blur-xl border border-border/80 rounded-2xl shadow-xl shadow-black/8 p-3 md:py-2.5 md:px-4 animate-in fade-in slide-in-from-bottom-3 duration-200">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4">
                    {/* Content area: Cookie icon + Text + Learn more link */}
                    <div className="flex items-start md:items-center gap-2.5 min-w-0 flex-1">
                        <span className="text-body-lg select-none shrink-0 mt-0.5 md:mt-0" role="img" aria-label="Cookie">
                            🍪
                        </span>
                        <p className="text-caption sm:text-small text-foreground/90 leading-snug md:leading-normal">
                            We use essential cookies to personalize your experience.{" "}
                            <Link
                                href="/privacy"
                                prefetch={false}
                                className="text-foreground hover:text-primary font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors inline-block whitespace-nowrap"
                            >
                                Learn more
                            </Link>
                        </p>
                        {/* Mobile-only dismiss button */}
                        <button
                            type="button"
                            onClick={handleDismiss}
                            className="md:hidden ml-auto text-foreground-tertiary hover:text-foreground rounded-lg p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0 -mr-1 -mt-0.5"
                            aria-label="Dismiss cookie banner"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto">
                        <Button
                            variant="outline"
                            onClick={handleDecline}
                            className="flex-1 md:flex-none h-10 md:h-9 px-4 text-body font-medium rounded-xl border-border bg-card hover:bg-muted/60 text-foreground transition-all shadow-sm active:scale-[0.98]"
                        >
                            Essential
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAccept}
                            className="flex-1 md:flex-none h-10 md:h-9 px-5 text-body font-semibold rounded-xl transition-all shadow-sm active:scale-[0.98]"
                        >
                            Accept All
                        </Button>
                        {/* Desktop-only dismiss button */}
                        <button
                            type="button"
                            onClick={handleDismiss}
                            className="hidden md:inline-flex text-foreground-tertiary hover:text-foreground rounded-lg p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                            aria-label="Dismiss cookie banner"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
