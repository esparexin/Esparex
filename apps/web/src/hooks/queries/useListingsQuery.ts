import { useCallback } from "react";
import { useMutation, useQueryClient, useQuery, keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { useAuthStatus } from '@/context/AuthContext';
import { 
    getListingById, 
    getMyListingsStats,
    getHomeAds,
    type HomeAdsPayload,
    type HomeAdsRequestParams
} from "@/lib/api/user/listings";
import { getSavedAds, saveAd, unsaveAd } from "@/lib/api/user/users";
import type { SavedAd } from "@/lib/api/user/users";

/**
 * Enterprise Unified Listing Detail Query
 * Supports Ads, Services, and Spare Parts via /api/v1/listings/:id
 */
export const useListingDetailQuery = (
    id: string | number,
    options?: { enabled?: boolean; initialData?: Awaited<ReturnType<typeof getListingById>> }
) => {
    return useQuery({
        queryKey: queryKeys.ads.detail(id), // Reusing ads.detail key for cache consistency
        queryFn: () => getListingById(id),
        enabled: !!id && (options?.enabled ?? true),
        staleTime: 10 * 60 * 1000, 
        initialData: options?.initialData,
    });
};

/**
 * Hook to fetch the current user's aggregated listing stats
 */
export const useMyListingsStatsQuery = (options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: queryKeys.ads.stats(),
        queryFn: () => getMyListingsStats(),
        staleTime: 5 * 60 * 1000,
        ...options
    });
};

/**
 * Hook to fetch home feed listings.
 */
export const useHomeAdsQuery = (
    params?: HomeAdsRequestParams,
    options?: { enabled?: boolean; initialData?: HomeAdsPayload }
) => {
    const effectiveParams = params ?? {};
    return useQuery({
        queryKey: queryKeys.ads.home(effectiveParams),
        queryFn: ({ signal }) => getHomeAds(effectiveParams, { signal }),
        staleTime: 1 * 60 * 1000, 
        enabled: options?.enabled ?? true,
        initialData: options?.initialData,
        placeholderData: keepPreviousData,
    });
};

/**
 * Hook to fetch listings saved (bookmarked) by current user
 */
export const useSavedAdsQuery = (options?: { enabled?: boolean; revalidateOnEntry?: boolean }) => {
    const { status } = useAuthStatus();
    return useQuery<SavedAd[]>({
        queryKey: queryKeys.ads.saved(),
        queryFn: getSavedAds,
        retry: false,
        retryOnMount: options?.revalidateOnEntry ?? false,
        ...(options?.revalidateOnEntry && {
            refetchOnMount: "always" as const,
            refetchOnWindowFocus: "always" as const,
        }),
        staleTime: 5 * 60 * 1000,
        enabled: (options?.enabled ?? true) && status === "authenticated",
    });
};

type FavoriteChange = { id: string | number; remove: boolean; listing?: SavedAd };

export function useSavedAdMutation() {
    const client = useQueryClient();
    const { mutateAsync, isPending, variables } = useMutation({
        mutationKey: queryKeys.ads.saved(),
        mutationFn: ({ id, remove }: FavoriteChange) => remove ? unsaveAd(id) : saveAd(id),
        onMutate: () => client.getQueryCache().find({ queryKey: queryKeys.ads.saved() }),
        onSuccess: async (_, { id, remove, listing }, prior) => {
            const queryKey = queryKeys.ads.saved();
            if (!prior || client.getQueryCache().find({ queryKey }) !== prior) return;
            await client.cancelQueries({ queryKey });
            if (client.getQueryCache().find({ queryKey }) !== prior) return;
            client.setQueryData<SavedAd[]>(queryKey, current => {
                const others = current?.filter(item => String(item.id) !== String(id));
                if (remove) return others;
                return listing ? [listing, ...(others ?? [])] : current;
            });
            await client.invalidateQueries({ queryKey });
        },
    });

    const changeSaved = useCallback(async (change: FavoriteChange) => {
        // The mutation cache is synchronous across cards, detail and saved-list controls.
        const pending = client.isMutating({
            mutationKey: queryKeys.ads.saved(),
            predicate: mutation => {
                const input = mutation.state.variables;
                return !!input && typeof input === 'object' && 'id' in input && String(input.id) === String(change.id);
            },
        });
        if (pending) return false;
        await mutateAsync(change);
        return true;
    }, [client, mutateAsync]);

    return { changeSaved, isPending, variables };
}
