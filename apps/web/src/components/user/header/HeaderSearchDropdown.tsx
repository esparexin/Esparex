"use client";

import { Clock } from "@esparex/ui";
import { zIndexStyle } from "@esparex/ui";

interface HeaderSearchDropdownProps {
  mobile?: boolean;
  isRecent: boolean;
  searchItems: readonly string[] | string[];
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
  return (
    <div
      style={zIndexStyle("userHeaderDropdown")}
      className={mobile ? "overflow-y-auto overscroll-contain bg-background p-3" : "absolute top-full left-0 right-0 mt-2 max-h-[min(320px,60vh)] overflow-y-auto overscroll-contain bg-popover border rounded-xl shadow-lg animate-in fade-in zoom-in-95 duration-200 p-2"}
    >
      <div className="flex items-center justify-between px-2 mb-1">
        <span className="text-caption font-semibold text-muted-foreground uppercase">
          {isRecent ? "Recent Searches" : "Popular Searches"}
        </span>
        {isRecent && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClearHistory();
            }}
            className="text-caption text-muted-foreground hover:text-primary transition-colors font-medium cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      {searchItems.map((s) => (
        <button
          key={s}
          onClick={() => onSelectSearch(s)}
          className="w-full text-left px-2 py-2 hover:bg-muted rounded flex items-center gap-2 text-body"
        >
          <Clock className="h-3 w-3 text-muted-foreground" />
          {s}
        </button>
      ))}
    </div>
  );
}
