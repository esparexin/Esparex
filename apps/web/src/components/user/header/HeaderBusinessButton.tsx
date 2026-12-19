"use client";

import { Building2, LayoutDashboard } from "@esparex/ui";
import { Button } from "@esparex/ui";
import type { UserPage } from "@/lib/routeUtils";

interface HeaderBusinessButtonProps {
  isBusinessLive: boolean;
  shouldShowPendingReview: boolean;
  canRegister: boolean;
  businessStatus: string;
  onNavigate: (page: UserPage) => void;
}

export function HeaderBusinessButton({
  isBusinessLive,
  shouldShowPendingReview,
  canRegister,
  businessStatus,
  onNavigate,
}: HeaderBusinessButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={`hidden md:flex h-11 min-w-11 gap-2 ${
        isBusinessLive ? "text-primary font-semibold" : "text-foreground-secondary"
      } hover:text-primary cursor-pointer`}
      onClick={() => {
        if (isBusinessLive || shouldShowPendingReview || !canRegister) {
          onNavigate("business-entry");
        } else {
          onNavigate("business-register");
        }
      }}
    >
      {isBusinessLive ? (
        <>
          <LayoutDashboard className="h-4 w-4" />
          <span className="sr-only xl:not-sr-only">Business Hub</span>
        </>
      ) : shouldShowPendingReview ? (
        <>
          <Building2 className="h-4 w-4 text-warning-dark dark:text-warning" />
          <span className="sr-only xl:not-sr-only text-warning-dark dark:text-warning">Pending Review</span>
        </>
      ) : businessStatus === "rejected" ? (
        <>
          <Building2 className="h-4 w-4 text-destructive" />
          <span className="sr-only xl:not-sr-only text-destructive">Fix Application</span>
        </>
      ) : (
        <>
          <Building2 className="h-4 w-4" />
          <span className="sr-only xl:not-sr-only">Register Business</span>
        </>
      )}
    </Button>
  );
}
