"use client";

import { memo, type ReactNode } from "react";
import Link from "next/link";
import { MapPin, Clock } from "@esparex/ui";
import { formatPrice, formatStableDate, formatShortRelativeTime } from "@/lib/formatters";
import { resolveListingLocationLabel, sanitizeListingTitle } from "@/lib/listings/listingPresentation";
import { cn } from "@/lib/utils";
import {
  type AdCardData,
  getConditionBadge,
} from "../shared";

/* -------------------------------------------------------------------------- */
/* Component                                                                   */
/* -------------------------------------------------------------------------- */

interface AdCardMetaProps {
  ad: AdCardData;
  href?: string;
  onClick?: () => void;
  className?: string;
  variant?: "default" | "dashboard" | "list";
}

const TITLE_ACTION_CLASS =
  "cursor-pointer text-left after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring";

export const AdCardMeta = memo(function AdCardMeta({
  ad,
  href,
  onClick,
  className,
  variant = "default",
}: AdCardMetaProps) {
  const adRecord = ad as Record<string, unknown>;

  const rawViews = adRecord.views;
  const dashboardViews =
    typeof rawViews === "number"
      ? rawViews
      : rawViews && typeof rawViews === "object" && "total" in rawViews && typeof (rawViews as { total?: unknown }).total === "number"
        ? (rawViews as { total: number }).total
        : 0;

  const isDashboard = variant === "dashboard";
  const isList = variant === "list";
  const locationLabel = resolveListingLocationLabel(ad.location, "brief");

  /* ── Price display & Type guards ───────────────────────────────── */
  const isService = typeof adRecord.listingType === "string" && adRecord.listingType === "service";
  const isDevice = adRecord.listingType === "ad";
  const conditionBadge = isDevice ? getConditionBadge(ad) : null;

  const priceDisplay = (() => {
    if (isService && (adRecord.priceMin || adRecord.priceMax)) {
      if (adRecord.priceMin && adRecord.priceMax)
        return `${formatPrice(adRecord.priceMin as number)} – ${formatPrice(adRecord.priceMax as number)}`;
      if (adRecord.priceMin) return `From ${formatPrice(adRecord.priceMin as number)}`;
      return formatPrice(adRecord.priceMax as number);
    }
    return ad.price === 0 || ad.price === undefined ? "Free" : formatPrice(ad.price);
  })();

  const postedDate =
    "publishedAt" in ad && typeof ad.publishedAt === "string" && ad.publishedAt
      ? formatShortRelativeTime(ad.publishedAt)
      : "createdAt" in ad && ad.createdAt
        ? formatShortRelativeTime(ad.createdAt as string)
        : "Just now";

  const title = sanitizeListingTitle(ad.title, ad);
  let titleContent: ReactNode = title;
  if (onClick) {
    titleContent = <button type="button" className={TITLE_ACTION_CLASS} onClick={onClick}>{title}</button>;
  } else if (href) {
    titleContent = <Link href={href} className={TITLE_ACTION_CLASS}>{title}</Link>;
  }

  return (
    <div className={cn("flex flex-col justify-between gap-1.5", className)}>
      {/* Price + Condition Badge Row */}
      <div className="flex items-center justify-between min-h-[1.25rem] sm:min-h-[1.5rem] gap-1.5">
        <span
          className={cn(
            "font-bold tracking-tight text-emerald-700 dark:text-emerald-400 truncate tabular-nums",
            isDashboard ? "text-body sm:text-body-lg" : "text-body sm:text-h4"
          )}
          aria-label={`Price: ${priceDisplay}`}
        >
          {priceDisplay}
        </span>
        {!isDashboard && !isList && conditionBadge && (
          <div className="shrink-0 flex items-center">{conditionBadge}</div>
        )}
      </div>

      {/* Title — Stretched link covers full card surface when href provided */}
      <div className="min-h-[2rem] sm:min-h-[2.25rem] flex items-start">
        <h3
          className={cn(
            "font-normal line-clamp-2 leading-snug text-foreground tracking-tight group-hover:text-primary transition-colors",
            isList ? "text-small" : "text-body"
          )}
        >
          {titleContent}
        </h3>
      </div>

      {/* Location + Date Metadata Row */}
      <div
        className={cn(
          "flex items-center justify-between text-tiny sm:text-caption text-foreground-tertiary gap-1.5 min-w-0 pt-1.5 mt-0.5 border-t border-border/40",
          isDashboard && "grid grid-cols-2 gap-2 justify-start border-none pt-0 mt-0",
          isList && "border-none pt-0 mt-0"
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
                  <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
                  <span className="truncate font-medium text-tiny sm:text-caption block shrink min-w-0 text-foreground-tertiary">
                    {locationLabel}
                  </span>
                </>
              )}
            </div>

            {/* Posted / Active Date — relative time differs across the SSR/hydration
                boundary by design; suppress the hydration warning instead of re-rendering. */}
            <span suppressHydrationWarning className="shrink-0 text-tiny sm:text-caption text-foreground-tertiary font-normal whitespace-nowrap">
              {postedDate}
            </span>
          </>
        )}
      </div>
    </div>
  );
});

AdCardMeta.displayName = "AdCardMeta";
