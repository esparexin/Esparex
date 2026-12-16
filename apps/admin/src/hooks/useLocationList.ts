import { useCallback, useEffect, useMemo, useState } from "react";
import { getDistinctStates, getLocations } from "@/lib/api/locations";
import { Location, LocationFilters } from "@/types/location";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";

type UseAdminLocationsOptions = {
    filters: LocationFilters;
    page: number;
    limit?: number;
};

type PaginationState = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type MutableLocationPayload = Partial<Location> & {
    selectedStateId?: string;
    parentId?: string;
};

const DEFAULT_LIMIT = 20;

export function stripLocationFormHelpers(data: MutableLocationPayload): Partial<Location> {
    const { selectedStateId: _selectedStateId, parentId: _parentId, ...clean } = data;
    return clean;
}

export function useLocationList({
    filters,
    page,
    limit = DEFAULT_LIMIT,
}: UseAdminLocationsOptions) {

    const [locations, setLocations] = useState<Location[]>([]);
    const [states, setStates] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState<PaginationState>({
        page,
        limit,
        total: 0,
        totalPages: 1,
    });

    const requestKey = useMemo(
        () => JSON.stringify({ filters, page, limit }),
        [filters, page, limit]
    );

    const fetchLocations = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await getLocations({
                ...filters,
                page,
                limit,
            });

            if (!response.success) {
                setLocations([]);
                setError(response.message || "Failed to fetch locations");
                return;
            }

            const parsed = parseAdminResponse<Location>(response);
            const nextPagination = parsed.pagination;

            setLocations(parsed.items);
            setPagination({
                page: nextPagination?.page ?? page,
                limit: nextPagination?.limit ?? limit,
                total: nextPagination?.total ?? parsed.items.length,
                totalPages: nextPagination?.totalPages ?? nextPagination?.pages ?? 1,
            });
        } catch (err) {
            setLocations([]);
            setError(err instanceof Error ? err.message : "Failed to fetch locations");
        } finally {
            setLoading(false);
        }
    }, [filters, limit, page]);

    useEffect(() => {
        void (async () => { await fetchLocations(); })();
    }, [fetchLocations, requestKey]);

    useEffect(() => {
        let active = true;

        const loadStates = async () => {
            try {
                const nextStates = await getDistinctStates();
                if (active) {
                    setStates(nextStates);
                }
            } catch {
                if (active) {
                    setStates([]);
                }
            }
        };

        void loadStates();

        return () => {
            active = false;
        };
    }, []);

    const refresh = useCallback(async () => {
        await fetchLocations();
    }, [fetchLocations]);

    return { locations, states, loading, error, pagination, refresh };
}
