"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";

import Image from "next/image";
import { MapPin, ChevronDown } from "@esparex/ui";
import { DEFAULT_APP_LOCATION } from "@/types/location";

export interface HeaderTopBarProps {
  isMounted: boolean;
  resolvedHeaderLocation: string;
  showLocation?: boolean;
  onNavigateHome: () => void;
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
  isMounted,
  resolvedHeaderLocation,
  showLocation = true,
  onNavigateHome,
  onOpenLocationSelector,
}: HeaderTopBarProps) {
  const displayLocation = isMounted
    ? resolvedHeaderLocation || DEFAULT_APP_LOCATION.display
    : DEFAULT_APP_LOCATION.display;

  return (
    <div className="flex items-center px-3.5 h-12 bg-muted/40 border-b border-border/50 text-caption text-foreground-secondary gap-2">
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

      {showLocation && (
        <button
          type="button"
          onClickCapture={focusSheetTrigger}
          data-focus-fallback="header-location-toggle"
          onClick={onOpenLocationSelector}
          className="ml-auto flex items-center justify-end gap-1.5 flex-1 min-w-0 max-w-[220px] sm:max-w-[260px] h-full text-right hover:text-primary transition-colors cursor-pointer group rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Current location: ${displayLocation}. Tap to change location.`}
        >
          <MapPin className="h-4 w-4 text-primary shrink-0 group-hover:scale-105 transition-transform" />
          <span className="truncate block min-w-0 flex-1 text-left text-caption font-medium text-foreground">
            {displayLocation}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 ml-0.5" />
        </button>
      )}
    </div>
  );
}
