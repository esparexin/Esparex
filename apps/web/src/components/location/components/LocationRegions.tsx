import { useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, ChevronLeft, ChevronRight } from "@esparex/ui";
import { useLocationDispatch } from "@/context/LocationContext";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { locationRegions, type Location } from "@/lib/api/user/locations";
import { DEFAULT_APP_LOCATION } from "@/types/location";

type Step = { parent?: Location; page: number };

export function LocationRegions({ children, onSelect, onClose }: {
    children: ReactNode;
    onSelect: (location: Location) => void;
    onClose?: () => void;
}) {
    const { setManualLocation } = useLocationDispatch();
    const [trail, setTrail] = useState<Step[]>([{ page: 1 }]);
    const { parent, page } = trail[trail.length - 1] ?? { page: 1 };
    const heading = useRef<HTMLHeadingElement>(null);
    const regions = useQuery({
        queryKey: queryKeys.locations.regions(parent?.id, page),
        queryFn: ({ signal }) => locationRegions(parent?.id, page, signal),
        retry: false,
    });
    const navigate = (steps: Step[]) => {
        setTrail(steps);
        heading.current?.focus({ preventScroll: true });
        heading.current?.scrollIntoView({ block: "start" });
    };
    const changePage = (next: number) => navigate([...trail.slice(0, -1), { parent, page: next }]);
    const selectAll = () => {
        if (parent) return onSelect(parent);
        setManualLocation(null);
        onClose?.();
    };
    return (
        <>
            {!parent && children}
            <section aria-label="Choose region" className="divide-y divide-border">
                <h3 ref={heading} tabIndex={-1} className="flex min-h-11 items-center gap-2 px-2 text-caption font-semibold text-muted-foreground">
                    {parent && (
                        <Button type="button" variant="ghost" className="size-11" aria-label="Back to regions"
                            onClick={() => navigate(trail.slice(0, -1))}><ChevronLeft /></Button>
                    )}
                    {parent?.display || "Choose region"}
                </h3>
                <button type="button" onClick={selectAll} className="min-h-11 w-full px-2 py-2 text-left font-semibold text-primary">
                    {parent ? `All in ${parent.name}` : DEFAULT_APP_LOCATION.display}
                </button>
                {regions.isPending ? <p role="status" className="p-3 text-caption">Loading regions…</p>
                    : regions.isError ? (
                        <div role="alert" className="p-2 text-caption">
                            Could not load regions.
                            <Button type="button" variant="ghost" onClick={() => void regions.refetch()}>Try again</Button>
                        </div>
                    ) : regions.data.items.map(row => {
                        const leaf = row.level === "area" || row.level === "village";
                        return (
                            <button key={row.id} type="button"
                                className="flex min-h-12 w-full items-center justify-between gap-2 px-2 py-2 text-left text-body hover:bg-muted"
                                onClick={() => leaf ? onSelect(row) : navigate([...trail, { parent: row, page: 1 }])}>
                                <span className="min-w-0 break-words">{row.name}</span>
                                {parent && <span className="ml-auto text-caption capitalize text-muted-foreground">{row.level}</span>}
                                {!leaf && <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
                            </button>
                        );
                    })}
                {(page > 1 || regions.data?.hasMore) && (
                    <div className="flex justify-between py-2">
                        <Button variant="ghost" type="button" disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</Button>
                        <Button variant="ghost" type="button" disabled={!regions.data?.hasMore} onClick={() => changePage(page + 1)}>Next</Button>
                    </div>
                )}
            </section>
        </>
    );
}
