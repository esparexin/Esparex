"use client";
import { cn } from "@/lib/utils";
import { useListingTypeTabsModel, LISTING_TYPE_TABS } from './useListingTypeTabsModel';

export { type ListingTypeTabItem, LISTING_TYPE_TABS, type ListingTypeTabsProps } from './useListingTypeTabsModel';
export function ListingTypeTabs(...args: Parameters<typeof useListingTypeTabsModel>) {
    const listingTypeTabsModelState = useListingTypeTabsModel(...args);
    const { activeType, onTypeChange, counts, className, compact, showIcons, tabRefs, handleKeyDown } = listingTypeTabsModelState;

  return (
    <div
      role="tablist"
      aria-label="Listing type filter"
      className={cn(
        "flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-hide scroll-smooth py-1 touch-pan-x",
        className
      )}
    >
      {LISTING_TYPE_TABS.map((tab, index) => {
        const isActive = activeType === tab.id;
        const Icon = tab.icon;
        const count = counts?.[tab.id];

        return (
          <button
            key={tab.id}
            ref={(node) => {
              if (node) tabRefs.current.set(tab.id, node);
              else tabRefs.current.delete(tab.id);
            }}
            type="button"
            role="tab"
            id={`tab-listing-type-${tab.id}`}
            aria-selected={isActive}
            aria-label={tab.ariaLabel}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onTypeChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "inline-flex items-center justify-center rounded-full border transition-all duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              compact
                ? "h-[30px] px-2.5 text-tiny font-semibold"
                : "h-8 sm:h-[34px] px-3 sm:px-3.5 text-caption font-medium",
              isActive
                ? "border-primary bg-primary text-primary-foreground shadow-sm font-semibold"
                : "border-border/80 bg-card text-foreground hover:bg-muted hover:text-primary active:scale-95"
            )}
          >
            {showIcons && (
              <Icon
                className={cn(
                  "shrink-0 transition-transform mr-1.5",
                  compact ? "size-3" : "size-[theme(spacing[3.5])]",
                  isActive ? "text-primary-foreground" : "text-foreground-subtle"
                )}
                aria-hidden="true"
              />
            )}
            <span>{tab.label}</span>
            {typeof count === "number" && count > 0 && (
              <span
                className={cn(
                  "inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-tiny font-bold tabular-nums ml-1.5",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-foreground-secondary"
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
