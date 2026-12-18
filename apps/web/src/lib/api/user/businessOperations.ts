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

export const getBusinessListings = async (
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

/**
 * Withdraw/cancel a pending business application.
 * Only works when business status is 'pending'.
 */
export const withdrawBusiness = async (): Promise<boolean> => {
    try {
        await toApiResult<{ message: string }>(
            apiClient.delete(API_ROUTES.USER.BUSINESS_ME)
        );
        return true;
    } catch (e) {
        logger.error('Failed to withdraw business application', e);
        throw e;
    }
};

export const deactivateBusiness = async (): Promise<boolean> => {
    try {
        await toApiResult<{ message: string }>(
            apiClient.post(API_ROUTES.USER.BUSINESS_DEACTIVATE)
        );
        return true;
    } catch (e) {
        logger.error('Failed to deactivate business', e);
        throw e;
    }
};

export const reactivateBusiness = async (): Promise<boolean> => {
    try {
        await toApiResult<{ message: string }>(
            apiClient.post(API_ROUTES.USER.BUSINESS_REACTIVATE)
        );
        return true;
    } catch (e) {
        logger.error('Failed to reactivate business', e);
        throw e;
    }
};

export const closeBusiness = async (): Promise<boolean> => {
    try {
        await toApiResult<{ message: string }>(
            apiClient.post(API_ROUTES.USER.BUSINESS_CLOSE)
        );
        return true;
    } catch (e) {
        logger.error('Failed to close business', e);
        throw e;
    }
};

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
