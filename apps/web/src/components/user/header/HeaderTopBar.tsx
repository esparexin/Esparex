"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import { MapPin, ChevronDown, cn } from "@esparex/ui";
import { DEFAULT_APP_LOCATION } from "@/types/location";

export interface HeaderTopBarProps {
  isHome: boolean;
  children?: ReactNode;
  isMounted: boolean;
  resolvedHeaderLocation: string;
  showLocation?: boolean;
  onNavigateHome?: () => void;
  onOpenLocationSelector: () => void;
}

/**
 * Compact logo and location selector.
 *
 * Rendered by the single responsive `Header` inside its mobile breakpoint
 * container — a sub-section of the one header instance, not a competing
 * viewport implementation.
 */
export function HeaderTopBar({
  isHome, children, isMounted,
  resolvedHeaderLocation,
  showLocation = true,
  onNavigateHome,
  onOpenLocationSelector,
}: HeaderTopBarProps) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = row.current;
    if (!isHome || !bar) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (y === last) return;
      const collapse = y > last && bar.offsetHeight > 0 && y > bar.offsetHeight;
      if (bar.hasAttribute("data-collapsed") !== collapse) bar.toggleAttribute("data-collapsed", collapse);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      bar.removeAttribute("data-collapsed");
    };
  }, [isHome]);

  const displayLocation = isMounted
    ? resolvedHeaderLocation || DEFAULT_APP_LOCATION.display
    : DEFAULT_APP_LOCATION.display;

  return (
    <div ref={row} className="flex items-center px-3 h-12 shrink-0 data-[collapsed]:-mt-12 data-[collapsed]:focus-within:mt-0 bg-background text-caption text-foreground-secondary gap-2">
      {onNavigateHome && (
        <button
          type="button"
          data-focus-fallback="header-home"
          onClick={onNavigateHome}
          className="flex min-h-11 items-center shrink-0 hover:opacity-80 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
          aria-label="Go to Esparex Home"
        >
          <Image
            src="/icons/logo.png"
            alt="Esparex"
            width={495}
            height={112}
            loading="eager"
            unoptimized
            className="h-[24px] w-auto object-contain"
          />
        </button>
      )}

      {showLocation && (
        <button
          type="button"
          onClickCapture={focusSheetTrigger}
          data-focus-fallback="header-location-toggle"
          onClick={onOpenLocationSelector}
          className="first:ml-0 ml-auto flex items-center justify-end gap-1.5 flex-1 min-w-0 max-w-fit h-full text-right hover:text-primary transition-colors cursor-pointer group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Current location: ${displayLocation}. Tap to change location.`}
        >
          <MapPin className="h-4 w-4 text-success-dark dark:text-success shrink-0 group-hover:scale-105 transition-transform" />
          <span className={cn("truncate block min-w-0 flex-1 text-left font-semibold text-foreground", isHome ? "text-body" : "text-caption")}>
            {displayLocation}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 ml-0.5" />
        </button>
      )}
      <div className="ml-auto shrink-0 empty:hidden">{children}</div>
    </div>
  );
}
