"use client";
import { memo, type ReactNode } from "react";
import Link from "next/link";
import { MapPin, Clock } from "@esparex/ui";
import { formatStableDate } from "@/lib/formatters";
import { sanitizeListingTitle } from "@/lib/listings/listingPresentation";
import { cn } from "@/lib/utils";
import { gridCardLayout } from "../AdCardSkeleton";
import { resolveCardMeta } from './cardMetaValues';
import { type AdCardMetaProps } from './adCardMetaTypes';

const TITLE_ACTION_CLASS =
  "cursor-pointer text-left after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring";

export const AdCardMeta = memo(function AdCardMeta({
  ad,
  href,
  onClick,
  className,
  variant = "default",
}: AdCardMetaProps) {
  const { dashboardViews, isDashboard, isList, locationLabel, typeLabel, conditionBadge, powerOff, priceDisplay, postedDate } = resolveCardMeta(ad, variant);
  const grid = variant === "default";
  const title = sanitizeListingTitle(ad.title, ad);
  let titleContent: ReactNode = title;
  if (onClick) {
    titleContent = <button type="button" className={TITLE_ACTION_CLASS} onClick={onClick}>{title}</button>;
  } else if (href) {
    titleContent = <Link href={href} className={TITLE_ACTION_CLASS}>{title}</Link>;
  }

  return (
    <div className={cn(grid ? gridCardLayout.stack : "flex flex-col justify-between gap-1.5", className)}>
      {/* Price + Condition Badge Row */}
      <div className={cn("flex items-center justify-between flex-wrap", grid ? "gap-1" : "min-h-[1.25rem] sm:min-h-[1.5rem] gap-1.5")}>
        <span
          className={cn(
            "font-bold tracking-tight text-success-dark dark:text-success break-words max-w-full tabular-nums",
            isDashboard ? "text-body sm:text-body-lg" : isList ? "text-body sm:text-h4" : gridCardLayout.price
          )}
          aria-label={`Price: ${priceDisplay}`}
        >
          {priceDisplay}
        </span>
        {typeLabel && <span className={powerOff ? "sr-only" : "text-tiny text-foreground-secondary"}>{typeLabel}</span>}
        {conditionBadge}
      </div>

      {/* Title — Stretched link covers full card surface when href provided */}
      <div className={grid ? "min-w-0" : "min-h-[2rem] sm:min-h-[2.25rem] flex items-start"}>
        <h3
          className={cn(
            "line-clamp-2 text-foreground transition-colors",
            isList ? "text-small font-normal tracking-tight" : "font-medium tracking-normal",
            grid ? gridCardLayout.title : "group-hover:text-primary",
            isDashboard && "text-body"
          )}
        >
          {titleContent}
        </h3>
      </div>

      {/* Location + Date Metadata Row */}
      <div
        className={cn(
          "min-w-0 text-foreground-tertiary",
          grid ? gridCardLayout.details : "flex items-center justify-between text-caption gap-1.5",
          isDashboard && "grid grid-cols-2 gap-2 justify-start"
        )}
      >
        {isDashboard ? (
          <>
            <div className="flex items-center gap-1 shrink-0">
              <Clock className="h-3 w-3 text-foreground-subtle shrink-0" aria-hidden="true" />
              <span className="truncate text-tiny">
                {"createdAt" in ad ? formatStableDate(ad.createdAt as string) : "Just now"}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-foreground-tertiary text-tiny">{dashboardViews} views</span>
            </div>
          </>
        ) : (
          <>
            {/* Location — clean display with flex-1 min-w-0 */}
            <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden">
              {locationLabel && (
                <>
                  <MapPin className="h-3 w-3 sm:h-[theme(spacing[3.5])] sm:w-[theme(spacing[3.5])] shrink-0 text-foreground-subtle" aria-hidden="true" />
                  <span className="truncate font-medium text-caption block shrink min-w-0 text-foreground-tertiary">
                    {locationLabel}
                  </span>
                </>
              )}
            </div>

            {/* Posted / Active Date — relative time differs across the SSR/hydration
                boundary by design; suppress the hydration warning instead of re-rendering. */}
            <span suppressHydrationWarning className="shrink-0 text-caption text-foreground-tertiary font-normal whitespace-nowrap">
              {postedDate}
            </span>
          </>
        )}
      </div>
    </div>
  );
});

AdCardMeta.displayName = "AdCardMeta";
