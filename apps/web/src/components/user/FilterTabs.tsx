"use client";
import { cn } from "@/lib/utils";
import { type FilterTab } from "./BrowseFiltersDrawerPanels";

export function renderFilterTabs(activeTab: FilterTab, setActiveTab: (tab: FilterTab) => void, showType: boolean) {
  return (
    <div role="group" aria-label="Filter sections" className="w-28 shrink-0 bg-muted/50 border-r border-border overflow-y-auto">
      {showType && (
        <button
          type="button"
          aria-pressed={activeTab === "type"}
          onClick={() => setActiveTab("type")}
          className={cn(
            "w-full text-left px-3 py-2.5 text-caption font-semibold border-l-4 transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            activeTab === "type"
              ? "bg-card text-foreground border-primary font-bold shadow-sm"
              : "text-foreground-secondary border-transparent hover:text-primary hover:bg-card/50"
          )}
        >
          Listing Type
        </button>
      )}

      <button
        type="button"
        aria-pressed={activeTab === "category"}
        onClick={() => setActiveTab("category")}
        className={cn(
          "w-full text-left px-3 py-2.5 text-caption font-semibold border-l-4 transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          activeTab === "category"
            ? "bg-card text-foreground border-primary font-bold shadow-sm"
            : "text-foreground-secondary border-transparent hover:text-primary hover:bg-card/50"
        )}
      >
        Category
      </button>

      <button
        type="button"
        aria-pressed={activeTab === "budget"}
        onClick={() => setActiveTab("budget")}
        className={cn(
          "w-full text-left px-3 py-2.5 text-caption font-semibold border-l-4 transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          activeTab === "budget"
            ? "bg-card text-foreground border-primary font-bold shadow-sm"
            : "text-foreground-secondary border-transparent hover:text-primary hover:bg-card/50"
        )}
      >
        Budget
      </button>

      <button
        type="button"
        aria-pressed={activeTab === "condition"}
        onClick={() => setActiveTab("condition")}
        className={cn(
          "w-full text-left px-3 py-2.5 text-caption font-semibold border-l-4 transition-colors min-h-11 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          activeTab === "condition"
            ? "bg-card text-foreground border-primary font-bold shadow-sm"
            : "text-foreground-secondary border-transparent hover:text-primary hover:bg-card/50"
        )}
      >
        Condition
      </button>
    </div>
  );
}
