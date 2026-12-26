import { extractId } from "./listingIdNormalizer";
import { apiClient } from "@/lib/api/client";
import { API_ROUTES } from '../../routes';
import { assertDeletionConfirmed, toApiResult } from '@/lib/api/result';
import logger from "@/lib/logger";
import { LISTING_STATUS, LISTING_TYPE, ListingTypeValue } from "@esparex/contracts";
import { normalizeListing, stripEmptyObjectIdFields, type UserListing } from './normalizer';

function getDeleteListingEndpoint(id: string | number): string {
    return API_ROUTES.USER.LISTING_DETAIL(id);
}

function getRepostListingEndpoint(id: string | number): string {
    return API_ROUTES.USER.LISTING_REPOST(id);
}
/**
 * Helper to execute mutation requests with unified error handling.
 */
const executeListingMutationRequest = async (
    requestPromise: Promise<unknown>,
    errorMessage: string
): Promise<UserListing | null> => {
    try {
        const { data, error } = await toApiResult<UserListing>(requestPromise);
        if (error) throw error;
        if (!data) throw new Error(errorMessage);
        return data ? normalizeListing(data) : null;
    } catch (e) {
        logger.error(errorMessage, e);
        throw e;
    }
};

/**
 * Creates a new listing (Ad, Service, or Spare Part).
 */
export const createListing = async (
    listingData: Partial<UserListing>,
    options?: { endpoint?: string; idempotencyKey?: string; errorMessage?: string }
): Promise<UserListing | null> => {
    const sanitizedPayload = stripEmptyObjectIdFields(listingData as Record<string, unknown>);
    const endpoint = options?.endpoint || API_ROUTES.USER.LISTINGS;
    const headers = options?.idempotencyKey && options.idempotencyKey.trim().length > 0
        ? { 'Idempotency-Key': options.idempotencyKey.trim() }
        : undefined;

    return executeListingMutationRequest(
        apiClient.post<unknown>(endpoint, sanitizedPayload, {
            silent: true,
            ...(headers ? { headers } : {}),
        }),
        options?.errorMessage || "Failed to create listing"
    );
};

/**
 * Updates an existing listing.
 */
export const updateListing = async (
    id: string | number,
    listingData: Partial<UserListing>,
    options?: { endpoint?: string }
): Promise<UserListing | null> => {
    const sanitizedPayload = stripEmptyObjectIdFields(listingData as Record<string, unknown>);
    const endpoint = options?.endpoint || API_ROUTES.USER.LISTING_EDIT(id);

    return executeListingMutationRequest(
        apiClient.patch<unknown>(endpoint, sanitizedPayload, {
            silent: true,
        }),
        "Failed to update listing"
    );
};

/**
 * Deletes a listing (soft delete).
 */
export const deleteListing = async (
    id: string | number,
    _listingType: ListingTypeValue = LISTING_TYPE.AD
): Promise<boolean> => {
    const response = await apiClient.delete(getDeleteListingEndpoint(id), { silent: true, maxRetries: 0 });
    assertDeletionConfirmed(response);
    return true;
};

/**
 * Marks a listing as sold.
 */
export const markListingAsSold = async (
    id: string | number,
    soldReason?: 'sold_on_platform' | 'sold_outside' | 'no_longer_available',
    isExpired?: boolean
): Promise<UserListing | null> => {
    try {
        const endpoint = isExpired ? `listings/${id}/mark-sold` : API_ROUTES.USER.LISTING_SOLD(id);
        const { data: result, error } = await toApiResult<UserListing>(
            apiClient.patch(endpoint, soldReason ? { soldReason } : {}, { silent: true })
        );
        if (error) throw error;
        return result ? normalizeListing(result) : null;
    } catch (e) {
        logger.error('Failed to mark listing as sold', e);
        throw e;
    }
};

async function changeListingStatus(id: string | number, endpoint: string, expected: string): Promise<boolean> {
    const { data, error } = await toApiResult<unknown>(
        apiClient.patch(endpoint, undefined, { silent: true, maxRetries: 0 })
    );
    if (error) throw error;
    if (!data || typeof data !== "object" || !("status" in data) ||
        data.status !== expected || extractId(data) !== String(id)) {
        throw new Error("Listing change could not be confirmed.");
    }
    return true;
}

export const deactivateListing = (id: string | number) =>
    changeListingStatus(id, API_ROUTES.USER.LISTING_DEACTIVATE(id), LISTING_STATUS.DEACTIVATED);

export const activateListing = (id: string | number) =>
    changeListingStatus(id, API_ROUTES.USER.LISTING_ACTIVATE(id), LISTING_STATUS.LIVE);

/**
 * Reposts an expired listing.
 */
export const repostListing = async (
    id: string | number,
    _listingType: ListingTypeValue = LISTING_TYPE.AD
): Promise<boolean> => {
    try {
        const { data: result, error } = await toApiResult<unknown>(
            apiClient.post(getRepostListingEndpoint(id), undefined, { silent: true })
        );
        if (error) throw error;
        return !!result;
    } catch (e) {
        logger.error('Failed to repost listing', e);
        throw e;
    }
};