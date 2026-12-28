"use client";

import { useEffect, useRef } from "react";
import { getUserInitials } from "@/lib/headerUtils";
import type { ProfileUser } from "../types";
import { ChevronRight } from "@esparex/ui";
import { PROFILE_TAB_ITEMS, type ProfileTabValue } from "@/config/navigation";
import { AccountNavItemList } from "../../AccountNavItemList";

interface MoreMenuTabProps {
  user: ProfileUser | null;
  onTabChange: (tab: ProfileTabValue) => void;
  onLogout: () => void | Promise<void>;
  renderTabBadge: (tab: ProfileTabValue) => React.ReactNode;
}

export function MoreMenuTab({
  user,
  onTabChange,
  onLogout,
  renderTabBadge,
}: MoreMenuTabProps) {
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    const target = window.history.state?.accountFocus;
    const items = menu.current?.querySelectorAll<HTMLButtonElement>("[data-account-tab]");
    const current = Array.from(items ?? []).find(item => item.dataset.accountTab === target);
    (current ?? items?.[0])?.focus();
  }, []);

  return (
    <nav ref={menu} aria-label="Account options" className="w-full px-4 pt-4 md:px-0">
      <button type="button" data-account-tab="personal" onClick={() => onTabChange("personal")}
        className="flex w-full scroll-my-28 items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-body-lg font-semibold text-primary-foreground ring-4 ring-background">
          {getUserInitials(user?.name ?? "")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-h3 font-semibold tracking-tight">{user?.name || "Account"}</span>
          <span className="text-body text-foreground-secondary">View and edit profile</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
      </button>
      <div className="mt-3 divide-y divide-border">
        <AccountNavItemList
          items={PROFILE_TAB_ITEMS.filter(item => item.value !== "personal")}
          activeTab="more"
          onTabChange={onTabChange}
          renderTabBadge={renderTabBadge}
          onLogout={onLogout}
          variant="menu"
        />
      </div>
    </nav>
  );
}
