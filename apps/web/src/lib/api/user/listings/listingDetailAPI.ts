import { listingResourceSchema } from "@esparex/contracts";
import { apiClient } from "@/lib/api/client";
import { API_ROUTES } from '../../routes';
import { toApiResult, unwrapApiPayload } from '@/lib/api/result';
import logger from "@/lib/logger";
import { fetchUserApiJson } from '../server';
import { normalizeListingIdentifier, isValidListingIdentifier } from './listingIdNormalizer';
import { normalizeListing, normalizeListingContactNumberResponse, type UserListing, type ListingAnalytics, type ListingContactNumberResponse } from './normalizer';

export interface GetListingByIdOptions {
    throwOnServerError?: boolean;
}

// --- Generic API Functions ---

export const getListingById = async (
    id: string | number,
    headers?: Record<string, string>,
    options?: GetListingByIdOptions
): Promise<UserListing | null> => {
    const normalizedIdentifier = normalizeListingIdentifier(id);
    if (!isValidListingIdentifier(normalizedIdentifier)) return null;
    try {
        const endpoint = API_ROUTES.USER.LISTING_DETAIL(normalizedIdentifier);
        if (typeof window === 'undefined') {
            const json = await fetchUserApiJson(endpoint, { cache: 'no-store', headers: { Accept: 'application/json', ...(headers || {}) } });
            const payload = unwrapApiPayload(json);
            return payload ? normalizeListing(listingResourceSchema.parse(payload)) : null;
        }
        const { data: result, statusCode } = await toApiResult<UserListing>(apiClient.get(endpoint, { headers, silent: true }));
        if (statusCode === 404 || !result) return null;
        return normalizeListing(listingResourceSchema.parse(result));
    } catch (e) {
        if (typeof window === 'undefined' && options?.throwOnServerError) {
            const status = typeof (e as { status?: unknown })?.status === 'number'
                ? Number((e as { status?: number }).status)
                : Number.parseInt(String((e as Error).message || '').split(':').pop() || '', 10);
            if (status === 404 || status === 403) {
                return null;
            }
            throw e;
        }
        logger.error('Failed to load listing', e);
        return null;
    }
};

export const getListingAnalytics = async (id: string | number): Promise<ListingAnalytics | null> => {
    try {
        const { data } = await toApiResult<ListingAnalytics>(apiClient.get(API_ROUTES.USER.LISTING_ANALYTICS(id)));
        return data;
    } catch (e) {
        logger.error('Failed to load listing analytics', e);
        return null;
    }
};

export const incrementListingView = async (id: string | number): Promise<unknown> => {
    try {
        const { data } = await toApiResult<unknown>(apiClient.get(API_ROUTES.USER.LISTING_VIEW(id), { silent: true }));
        return data;
    } catch (e) {
        logger.error('Failed to increment listing view', e);
        return null;
    }
};
/**
 * Reveals the seller's contact number for a listing.
 */
export const getListingPhone = async (id: string | number): Promise<ListingContactNumberResponse | null> => {
    try {
        const { data, error } = await toApiResult<unknown>(
            apiClient.get(API_ROUTES.USER.LISTING_PHONE(id), { silent: true })
        );
        if (error) throw error;
        return normalizeListingContactNumberResponse(data);
    } catch (e) {
        logger.error('Failed to get listing contact number', e);
        throw e;
    }
};
