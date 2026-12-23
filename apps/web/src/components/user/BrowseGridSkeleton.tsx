import { Skeleton } from "@esparex/ui";
import { AdCardSkeleton } from "./ad-card";
import type { BrowseViewMode } from "./browseViewPreference";

export const browseResultsLayout = {
  grid: "grid grid-cols-listings lg:grid-cols-3 gap-2.5 sm:gap-3.5 lg:gap-5",
  list: "flex flex-col gap-2.5 sm:gap-3",
} satisfies Record<BrowseViewMode, string>;

export function BrowseGridSkeleton({ count = 6, view = "grid", className }: { count?: number; view?: BrowseViewMode; className?: string }) {
  return (
    <div role="status" aria-label="Loading listings" className={className ?? browseResultsLayout[view]}>
      {Array.from({ length: count }, (_, index) => view === "grid"
        ? <AdCardSkeleton key={index} />
        : <Skeleton key={index} className="h-36 rounded-xl" />
      )}
    </div>
  );
}
