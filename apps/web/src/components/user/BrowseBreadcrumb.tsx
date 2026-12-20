"use client";

import { Breadcrumbs } from "./Breadcrumbs";
import { cn } from "@/lib/utils";

interface BrowseBreadcrumbProps {
  categoryName?: string | null;
  locationLabel?: string | null;
  total?: number;
  className?: string;
  query?: string | null;
}

export function BrowseBreadcrumb({
  categoryName,
  locationLabel,
  total,
  className,
  query,
}: BrowseBreadcrumbProps) {
  const trimmedQuery = query?.trim();
  const displayTitle = trimmedQuery
    ? categoryName
      ? `"${trimmedQuery}" in ${categoryName}`
      : `"${trimmedQuery}"`
    : categoryName
    ? categoryName
    : "All Categories";

  return (
    <div className={cn("space-y-1 py-1 md:py-2", className)}>
      <Breadcrumbs
        className="hidden md:block"
        items={[
          { label: "Home", href: "/" },
          { label: "Browse", href: "/search" },
          ...(categoryName ? [{ label: categoryName }] : []),
          ...(trimmedQuery ? [{ label: `“${trimmedQuery}”` }] : []),
        ]}
      />

      {/* Main Page Title + Location Context Banner */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <h1 className="break-words text-body-lg sm:text-h4 font-semibold text-foreground tracking-tight">
            {displayTitle}
            {locationLabel && locationLabel !== "Location unavailable" && (
              <span className="text-foreground-secondary font-normal text-caption md:text-small ml-1.5">
                in <span className="font-medium text-foreground">{locationLabel}</span>
              </span>
            )}
          </h1>
        </div>
        {total !== undefined && total > 0 && (
          <span role="status" className="shrink-0 text-small tabular-nums text-foreground-secondary">
            {total} {total === 1 ? "listing" : "listings"}
          </span>
        )}
      </div>
    </div>
  );
}
