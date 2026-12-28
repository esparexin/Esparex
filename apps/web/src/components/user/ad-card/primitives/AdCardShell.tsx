"use client";

import { memo } from "react";
import { Card } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { isSpotlightAd, type AdCardData } from "../shared";

export interface AdCardShellProps {
  ad: AdCardData;
  className?: string;
  children: React.ReactNode;
}

export const AdCardShell = memo(function AdCardShell({
  ad,
  className,
  children,
}: AdCardShellProps) {
  return (
    <article aria-label={ad.title} className="group min-w-0">
      <Card className={cn(
        "relative isolate overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-sm",
        "transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring",
        isSpotlightAd(ad) && "border-warning ring-1 ring-warning",
        className,
      )}>
        {children}
      </Card>
    </article>
  );
});

AdCardShell.displayName = "AdCardShell";
