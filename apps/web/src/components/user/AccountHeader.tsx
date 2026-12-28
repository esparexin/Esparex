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
  const title = activeTab === "purchases" ? "Purchase history" : item?.label ?? ACCOUNT_COPY.title;
  return (
    <header
      className={cn("fixed inset-x-0 top-0 z-20 flex min-h-[calc(3rem+env(safe-area-inset-top,0px))] w-full items-center justify-between gap-3 border-b border-border bg-background px-3 pt-[env(safe-area-inset-top)] text-foreground md:static md:mx-auto md:max-w-7xl md:border-0 md:px-6 md:pt-5 md:pb-2 lg:px-8", className)}
      aria-label="Account section header"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {onBackToMenu && (
          <Button type="button" variant="ghost" size="icon" onClick={onBackToMenu} aria-label="Back" className="h-11 w-11 shrink-0 rounded-lg md:hidden">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
        )}
        <h1 className="break-words text-h4 font-semibold md:text-h3">{title}</h1>
      </div>
      {rightElement && <div className="shrink-0">{rightElement}</div>}
    </header>
  );
}
