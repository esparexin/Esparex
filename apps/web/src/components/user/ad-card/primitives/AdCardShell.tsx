"use client";

import { memo } from "react";
import { Card } from "@esparex/ui";
import { cn } from "@/lib/utils";
import type { AdCardData } from "../shared";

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
      <Card className={cn("relative isolate overflow-hidden", className)}>
        {children}
      </Card>
    </article>
  );
});

AdCardShell.displayName = "AdCardShell";
