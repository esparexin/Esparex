/**
 * Skeleton loader for location search results
 * Provides visual feedback while searching
 */

export default function LocationSkeleton({ count = 3 }: { count?: number }) {
    return (
        <div className="py-1">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex min-h-11 items-center gap-2 px-2">
                    <div className="size-4 bg-muted motion-safe:animate-pulse rounded-full" />
                    <div className="h-4 bg-muted motion-safe:animate-pulse rounded w-3/4" />
                </div>
            ))}
        </div>
    );
}
