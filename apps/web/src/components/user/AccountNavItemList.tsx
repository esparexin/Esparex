import type { ProfileTabItem, ProfileTabValue } from "@/config/navigation";
import { ChevronRight, LogOut, Separator } from "@esparex/ui";

interface AccountNavItemListProps {
  /** Items to render — caller controls the set (filtered or full list) */
  items: ProfileTabItem[];
  activeTab: ProfileTabValue;
  onTabChange: (tab: ProfileTabValue) => void;
  /** Render an optional badge node next to the label */
  renderTabBadge?: (tab: ProfileTabValue) => React.ReactNode;
  /** Visual variant: sidebar for desktop sidebar, menu for mobile full menu */
  variant?: "sidebar" | "menu";
  /** Optional consolidated logout action */
  onLogout?: () => void | Promise<void>;
}

export function AccountNavItemList({
  items,
  activeTab,
  onTabChange,
  renderTabBadge,
  variant = "sidebar",
  onLogout,
}: AccountNavItemListProps) {
  const isSidebar = variant === "sidebar";

  return (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.value;

        return (
          <button
            key={item.value}
            type="button"
            data-account-tab={item.value}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onTabChange(item.value)}
            className={`flex min-h-11 w-full scroll-my-28 items-center gap-3 text-left text-body font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary
              ${isSidebar ? "rounded-lg px-3 py-2" : "py-3.5"}
              ${isActive ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted/60 active:bg-muted"}`}
          >
            <Icon aria-hidden="true" className={isSidebar ? "size-4 shrink-0" : "size-5 shrink-0 text-primary"} />
            <span className="min-w-0 flex-1">
              <span className={isSidebar ? "text-body" : "text-body-lg font-semibold tracking-tight"}>{item.label}</span>
              {!isSidebar && item.description && (
                <span className="mt-0.5 block text-small font-normal text-foreground-secondary">{item.description}</span>
              )}
            </span>
            {renderTabBadge?.(item.value)}
            {!isSidebar && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-foreground-secondary" />}
          </button>
        );
      })}
      {onLogout && (
        <>
          {isSidebar && <Separator className="my-2" />}
          <button type="button" onClick={() => { void onLogout(); }}
            className={`flex min-h-11 w-full items-center gap-3 text-body font-medium text-destructive hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${isSidebar ? "rounded-lg px-3" : "py-4"}`}>
            <LogOut aria-hidden="true" className="size-5" />
            Log out
          </button>
        </>
      )}
    </>
  );
}
