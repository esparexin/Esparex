import { useCallback } from "react";
import { useBusinessQuery } from './useBusinessQuery';

export function useBusiness(...args: Parameters<typeof useBusinessQuery>) {
    const businessQueryState = useBusinessQuery(...args);
    const { businessData, setBusinessData, businessStats, isLoading, isFetched, error, retry } = businessQueryState;

    const deactivate = useCallback(async () => {
        const { deactivateBusiness } = await import("@/lib/api/user/businesses");
        await deactivateBusiness();
        retry();
    }, [retry]);

    const reactivate = useCallback(async () => {
        const { reactivateBusiness } = await import("@/lib/api/user/businesses");
        await reactivateBusiness();
        retry();
    }, [retry]);

    const close = useCallback(async () => {
        const { closeBusiness } = await import("@/lib/api/user/businesses");
        await closeBusiness();
        retry();
    }, [retry]);

    const renew = useCallback(async (id: string) => {
        const { renewBusiness } = await import("@/lib/api/user/businesses");
        const updated = await renewBusiness(id);
        if (updated) {
            setBusinessData(updated);
        }
        return updated;
    }, [setBusinessData]);

    return {
        businessData,
        setBusinessData,
        businessStats,
        isLoading,
        isFetched,
        error,
        retry,
        deactivate,
        reactivate,
        close,
        renew,
    };
}
