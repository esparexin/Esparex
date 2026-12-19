"use client";
import type { ReactNode } from "react";
import { Button, ChevronLeft, cn } from "@esparex/ui";
import { PROFILE_TAB_ITEMS, type ProfileTabValue } from "@/config/navigation";
import { ACCOUNT_COPY } from "@/config/copy/account";

interface AccountHeaderProps {
  activeTab?: ProfileTabValue;
  onBackToMenu?: () => void;
  rightElement?: ReactNode;
  className?: string;
}

export function AccountHeader({ activeTab, onBackToMenu, rightElement, className }: AccountHeaderProps) {
  const item = PROFILE_TAB_ITEMS.find(tab => tab.value === activeTab);
  const title = activeTab && activeTab !== "more" ? item?.label ?? ACCOUNT_COPY.title : ACCOUNT_COPY.title;
  return (
    <header
      className={cn("sticky top-[calc(3rem+env(safe-area-inset-top,0px))] z-20 flex min-h-14 w-full items-center justify-between gap-3 border-b border-border bg-background px-3 py-1 text-foreground md:static md:mx-auto md:max-w-7xl md:border-0 md:px-6 md:pt-5 md:pb-2 lg:px-8", className)}
      aria-label="Account section header"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {onBackToMenu && (
          <Button type="button" variant="ghost" size="icon" onClick={onBackToMenu} aria-label="Back" className="h-11 w-11 shrink-0 rounded-lg md:hidden">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
        )}
        <h1 className="truncate text-body-lg font-semibold md:text-h3">{title}</h1>
      </div>
      {rightElement && <div className="shrink-0">{rightElement}</div>}
    </header>
  );
}
