import { compatibleSuccessSchema } from '@esparex/contracts';
import { apiClient, type EsparexRequestConfig } from '@/lib/api/client';
import { toApiResult } from '@/lib/api/result';
import { API_ROUTES } from '@esparex/shared';
import type { Ad } from '@/schemas/ad.schema';
import logger from "@/lib/logger";
import { fetchUserApiJson } from './server';
import { shouldLogBusinessApiError, type BusinessRequestOptions } from './businessRequestOptions';
import { type Service, type Business, type ApiBusiness, normalizeBusiness } from './businessNormalization';

export type BusinessStats = {
    totalServices: number;
    approvedServices: number;
    pendingServices: number;
    views: number;
    [key: string]: unknown;
};

export const getBusinessStats = async (
    id: string,
    options?: EsparexRequestConfig
): Promise<BusinessStats> => {
    try {
        const { data: result, error } = await toApiResult<BusinessStats>(
            apiClient.get(API_ROUTES.USER.BUSINESS_STATS(id), options)
        );
        if (error) {
            throw error;
        }
        if (!result) {
            throw new Error('Failed to load business stats');
        }
        return result;
    } catch (e) {
        if (shouldLogBusinessApiError(options)) {
            logger.error('Failed to load business stats', e);
        }
        throw e;
    }
};

export const getMyBusinessStats = async (
    options?: EsparexRequestConfig
): Promise<BusinessStats> => {
    try {
        const { data: result, error } = await toApiResult<BusinessStats>(
            apiClient.get(API_ROUTES.USER.BUSINESS_ME_STATS, options)
        );
        if (error) {
            throw error;
        }
        return result || { totalServices: 0, approvedServices: 0, pendingServices: 0, views: 0 };
    } catch (e) {
        if (shouldLogBusinessApiError(options)) {
            logger.error('Failed to load my business stats', e);
        }
        throw e;
    }
};

const getBusinessListings = async (
    id: string,
    listingType?: string,
    options?: BusinessRequestOptions
): Promise<Ad[]> => {
    try {
        const query = listingType ? `?listingType=${listingType}` : '';
        const route = `${API_ROUTES.USER.BUSINESS_LISTINGS(id)}${query}`;
        const { data: result } =
            typeof window === 'undefined'
                ? await toApiResult<Ad[]>(
                    Promise.resolve(
                        fetchUserApiJson(
                            route,
                            {
                                ...(options?.fetchOptions ?? {}),
                                ...(options?.headers ? { headers: options.headers } : {}),
                            },
                            { returnNullOnHttpError: true }
                        )
                    )
                )
                : await toApiResult<Ad[]>(
                    apiClient.get(route)
                );
        return Array.isArray(result) ? result : [];
    } catch (e) {
        logger.error(`Failed to load business listings (${listingType})`, e);
        return [];
    }
};

export const getBusinessServices = (id: string, options?: BusinessRequestOptions): Promise<Service[]> => {
    const rawListings: unknown = getBusinessListings(id, 'service', options);
    return rawListings as Promise<Service[]>;
};

export const getBusinessAds = (id: string, options?: BusinessRequestOptions): Promise<Ad[]> =>
    getBusinessListings(id, 'ad', options);

export const getBusinessSpareParts = (id: string, options?: BusinessRequestOptions): Promise<Ad[]> =>
    getBusinessListings(id, 'spare_part', options);

// Lifecycle endpoints may return just a success message, without a data field.
const lifecycleSuccess = compatibleSuccessSchema.partial({ data: true });
const lifecycleOptions = { silent: true, maxRetries: 0 };

async function confirmBusinessChange(request: Promise<unknown>): Promise<boolean> {
    const result = lifecycleSuccess.safeParse(await request);
    if (!result.success || result.data.data === false) {
        throw new Error("Business change could not be confirmed.");
    }
    return true;
}

export const withdrawBusiness = () =>
    confirmBusinessChange(apiClient.delete(API_ROUTES.USER.BUSINESS_ME, lifecycleOptions));

export const deactivateBusiness = () =>
    confirmBusinessChange(apiClient.post(API_ROUTES.USER.BUSINESS_DEACTIVATE, undefined, lifecycleOptions));

export const reactivateBusiness = () =>
    confirmBusinessChange(apiClient.post(API_ROUTES.USER.BUSINESS_REACTIVATE, undefined, lifecycleOptions));

export const closeBusiness = () =>
    confirmBusinessChange(apiClient.post(API_ROUTES.USER.BUSINESS_CLOSE, undefined, lifecycleOptions));

export const renewBusiness = async (id: string): Promise<Business | null> => {
    try {
        const { data: apiData } = await toApiResult<ApiBusiness>(
            apiClient.post(API_ROUTES.USER.BUSINESS_RENEW(id))
        );
        if (!apiData) return null;
        return normalizeBusiness(apiData);
    } catch (e) {
        logger.error('Failed to renew business', e);
        throw e;
    }
};
