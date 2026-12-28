"use client";

import { Clock, Search, cn, zIndexStyle } from "@esparex/ui";

interface HeaderSearchDropdownProps {
  mobile?: boolean;
  isRecent: boolean;
  searchItems: readonly string[];
  onSelectSearch: (term: string) => void;
  onClearHistory: () => void;
}

export function HeaderSearchDropdown({
  mobile,
  isRecent,
  searchItems,
  onSelectSearch,
  onClearHistory,
}: HeaderSearchDropdownProps) {
  const Icon = isRecent ? Clock : Search;
  const title = isRecent ? "Recent Searches" : "Popular Searches";
  return (
    <div
      style={zIndexStyle("userHeaderDropdown")}
      role="group"
      aria-label={title}
      className={cn(
        "overflow-y-auto overscroll-contain",
        mobile ? "min-h-0 bg-background px-4 pb-4" :
          "absolute top-full left-0 right-0 mt-2 max-h-[min(320px,60vh)] bg-popover border rounded-xl shadow-lg animate-in fade-in zoom-in-95 duration-200 p-2"
      )}
    >
      <div className={cn("flex items-center justify-between mb-1", mobile ? "min-h-11" : "px-2")}>
        <span className={mobile ? "text-body-lg font-semibold tracking-tight" : "text-caption font-semibold text-foreground-secondary uppercase"}>
          {title}
        </span>
        {isRecent && (
          <button
            type="button"
            onMouseDown={event => event.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onClearHistory();
            }}
            className={mobile ? "min-h-11 min-w-11 text-body font-semibold text-primary" :
              "text-caption text-foreground-secondary hover:text-primary transition-colors font-medium cursor-pointer"}
          >
            Clear
          </button>
        )}
      </div>
      <div className={mobile ? "flex flex-wrap gap-2" : undefined}>
        {searchItems.map(term => (
          <button
            key={term}
            type="button"
            onClick={() => onSelectSearch(term)}
            className={cn(
              "flex items-center gap-2 text-left text-body hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
              mobile ? "min-h-11 max-w-full rounded-full border border-border bg-card px-3 active:bg-muted" :
                "w-full rounded px-2 py-2"
            )}
          >
            <Icon aria-hidden="true" className={cn("shrink-0", mobile ? "size-4 text-primary" : "size-3 text-muted-foreground")} />
            <span className="truncate">{term}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
