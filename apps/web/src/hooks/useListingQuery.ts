import { useQueryClient, useQuery } from "@tanstack/react-query";
import { type ListingOptions, type ListingQueryResult } from './listingManagementTypes';

export function useListingQuery<T extends { id: string; status: string }>({
    type,
    activeTab,
    user,
    statusFilter,
    page = 1,
    limit = 10,
    fetchApi,
    deleteApi,
    markSoldApi,
    deactivateApi,
    activateApi,
    repostApi,
    queryKey
}: ListingOptions<T>) {

    const queryClient = useQueryClient();
    const isEnabled = activeTab === type && !!user;
    const entityLabel = {
        "ads": "Device",
        "spare-parts": "Spare part listing",
        "services": "Service"
    }[type];

    const {
        data: queryResult,
        isLoading: loading,
        refetch,
        error,
    } = useQuery<ListingQueryResult<T>>({
        queryKey: [...queryKey, statusFilter, page, limit],
        queryFn: async () => {
            const res = await fetchApi();
            const rawItems: T[] = Array.isArray(res) ? res : (res?.data || []);
            const paginationRaw = Array.isArray(res) ? null : res?.pagination;

            const nowMs = Date.now();
            const filtered = rawItems.filter((l) => {
                const expiresAtVal = (l as Record<string, unknown>).expiresAt;
                const expiresAtMs = expiresAtVal ? new Date(String(expiresAtVal)).getTime() : null;
                const isPastExpiry = Boolean(expiresAtMs && expiresAtMs <= nowMs);

                if (statusFilter === "live") {
                    if (isPastExpiry) return false;
                    return ["active", "live", "deactivated"].includes(l.status);
                }
                if (statusFilter === "expired") {
                    return ["expired", "sold"].includes(l.status) || isPastExpiry;
                }
                return l.status === statusFilter;
            });

            const effectiveLimit = limit || paginationRaw?.limit || 10;
            const effectivePage = page || paginationRaw?.page || 1;
            const effectiveTotal =
                typeof paginationRaw?.total === "number" && paginationRaw.total > 0
                    ? paginationRaw.total
                    : (paginationRaw?.total === 0 && filtered.length === 0
                        ? 0
                        : filtered.length);
            const totalPages =
                paginationRaw?.totalPages && paginationRaw.totalPages > 0
                    ? paginationRaw.totalPages
                    : (Math.ceil(effectiveTotal / effectiveLimit) || 1);

            return {
                items: filtered,
                pagination: {
                    total: effectiveTotal,
                    page: effectivePage,
                    limit: effectiveLimit,
                    totalPages,
                    hasMore: Boolean(paginationRaw?.hasMore ?? effectivePage < totalPages),
                }
            };
        },
        enabled: isEnabled,
        staleTime: 30_000,
    });

    return {
        type, deleteApi, markSoldApi, deactivateApi, activateApi, repostApi, queryKey, queryClient,
        entityLabel, queryResult, loading, refetch, error,
    };
}
