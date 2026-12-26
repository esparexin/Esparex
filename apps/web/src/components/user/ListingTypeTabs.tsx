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
        "flex items-center justify-between overflow-x-auto scrollbar-hide border-b border-border motion-safe:scroll-smooth md:justify-start md:gap-2 md:border-0 md:py-1",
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
              "inline-flex items-center justify-center min-w-11 border-b-2 md:rounded-full md:border transition-colors duration-150 shrink-0 select-none whitespace-nowrap cursor-pointer",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              compact
                ? "h-11 md:h-[30px] px-1 md:px-2.5 text-tiny font-semibold"
                : "h-11 md:h-[34px] px-1 md:px-3.5 text-caption font-semibold sm:text-body md:text-caption",
              isActive
                ? "border-primary text-link md:bg-primary md:text-primary-foreground md:shadow-sm"
                : "border-transparent text-foreground-secondary hover:bg-muted hover:text-link md:border-border/80 md:bg-card md:text-foreground"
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
            {tab.shortLabel && <span className="md:hidden">{tab.shortLabel}</span>}
            <span className={tab.shortLabel ? "hidden md:inline" : undefined}>{tab.label}</span>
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
