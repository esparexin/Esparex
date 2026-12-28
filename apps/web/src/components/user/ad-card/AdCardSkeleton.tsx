import { Skeleton } from "@esparex/ui";
import { cn } from "@/lib/utils";

// Shared by the placeholder and the live grid, including single-line titles.
export const gridCardLayout = {
  grid: "grid grid-cols-listings gap-2.5 sm:grid-cols-3 sm:gap-3 md:gap-3.5 lg:grid-cols-4",
  homeCard: "max-sm:border-0 max-sm:bg-background max-sm:shadow-none max-sm:[&>:first-child]:rounded-xl max-sm:[&>[data-slot=card-content]]:px-1",
  cover: "aspect-square w-full sm:aspect-[4/3]",
  content: "flex flex-1 flex-col px-2.5 py-3 sm:px-3.5 sm:pb-3.5",
  stack: "flex min-w-0 flex-1 flex-col gap-1",
  price: "text-h4",
  title: "min-h-[2lh] break-words text-body font-semibold leading-snug",
  details: "mt-auto pt-2 flex items-center justify-between gap-1 text-caption",
} as const;

interface AdCardSkeletonProps {
  className?: string;
}

export function AdCardSkeleton({ className }: AdCardSkeletonProps) {
  return (
    <div className={cn("flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm", className)}>
      <Skeleton className={cn(gridCardLayout.cover, "rounded-none")} />
      <div data-slot="card-content" className={cn(gridCardLayout.content, gridCardLayout.stack)}>
        <Skeleton className={cn(gridCardLayout.price, "h-[1lh] w-1/2")} />
        <Skeleton className={cn(gridCardLayout.title, "w-5/6")} />
        <div className={gridCardLayout.details}>
          <Skeleton className="h-[1lh] w-1/3" />
          <Skeleton className="h-[1lh] w-1/4" />
        </div>
      </div>
    </div>
  );
}
