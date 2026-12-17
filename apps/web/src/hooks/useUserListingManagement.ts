import { useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { notify } from "@/lib/feedback";
import logger from "@/lib/logger";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { type ListingStatus } from "@esparex/contracts";
import { useListingQuery } from './useListingQuery';
import { type ListingSoldReason } from './listingManagementTypes';

export { type ListingType, type ListingSoldReason, type ListingActionApis } from './listingManagementTypes';
export type { ListingStatus };

export function useUserListingManagement<T extends { id: string; status: string }>(...args: Parameters<typeof useListingQuery<T>>) {
    const listingQueryState = useListingQuery<T>(...args);
    const {
        type, deleteApi, markSoldApi, deactivateApi, activateApi, repostApi, queryKey, queryClient,
        entityLabel, queryResult, loading, refetch, error,
    } = listingQueryState;

    const invalidateAll = useCallback(() => {
        queryClient.invalidateQueries({ queryKey });
        queryClient.invalidateQueries({ queryKey: queryKeys.ads.stats() });
    }, [queryClient, queryKey]);

    const { mutateAsync: handleDelete } = useMutation({
        mutationFn: deleteApi,
        onSuccess: () => {
            invalidateAll();
            notify.success(`${entityLabel} deleted successfully`);
        },
        onError: (error) => {
            logger.error(`Delete ${type} error:`, error);
            notify.error(`Failed to delete ${entityLabel.toLowerCase()}`);
        },
    });

    const { mutateAsync: handleMarkSold } = useMutation({
        mutationFn: async ({ id, soldReason }: { id: string; soldReason?: ListingSoldReason }) => {
            return markSoldApi(id, soldReason);
        },
        onSuccess: () => {
            invalidateAll();
            notify.success(`${entityLabel} marked as sold`);
        },
        onError: (error) => {
            logger.error(`Mark ${type} sold error:`, error);
            notify.error(`Failed to mark ${entityLabel.toLowerCase()} as sold`);
        },
    });

    const { mutateAsync: handleDeactivate } = useMutation({
        mutationFn: deactivateApi,
        onSuccess: () => {
            invalidateAll();
            notify.success(`${entityLabel} deactivated`);
        },
        onError: (error) => {
            logger.error(`Deactivate ${type} error:`, error);
            notify.error(`Failed to deactivate ${entityLabel.toLowerCase()}`);
        },
    });

    const { mutateAsync: handleActivate } = useMutation({
        mutationFn: (id: string) => activateApi ? activateApi(id) : Promise.reject(new Error('Activate not supported')),
        onSuccess: () => {
            invalidateAll();
            notify.success(`${entityLabel} reactivated — under review`);
        },
        onError: (error) => {
            logger.error(`Activate ${type} error:`, error);
            notify.error(`Failed to reactivate ${entityLabel.toLowerCase()}`);
        },
    });

    const { mutateAsync: handleRepost } = useMutation({
        mutationFn: repostApi,
        onSuccess: () => {
            invalidateAll();
            notify.success(`${entityLabel} reposted — under review`);
        },
        onError: (error) => {
            logger.error(`Repost ${type} error:`, error);
            notify.error(`Failed to repost ${entityLabel.toLowerCase()}`);
        },
    });

    return {
        listings: queryResult?.items ?? [],
        pagination: queryResult?.pagination,
        loading,
        error,
        refetch,
        handleDelete: (id: string) => handleDelete(id),
        handleMarkSold: (id: string, soldReason?: ListingSoldReason) => handleMarkSold({ id, soldReason }),
        handleDeactivate: (id: string) => handleDeactivate(id),
        handleActivate: (id: string) => handleActivate(id),
        handleRepost: (id: string) => handleRepost(id),
    };
}
