import { apiClient, type EsparexRequestConfig } from '@/lib/api/client';
import { toApiResult } from '@/lib/api/result';
import { API_ROUTES } from '@esparex/shared';
import type { GeoJSONPoint } from '@/types/location';
import logger from "@/lib/logger";
import { fetchUserApiJson } from './server';
import { type Business, type ApiBusiness, normalizeBusiness } from './businessNormalization';
import { shouldLogBusinessApiError, type BusinessRequestOptions } from './businessRequestOptions';

export { type ApiBusiness, type Business, type Service, normalizeBusiness } from './businessNormalization';
export { type BusinessStats, getBusinessStats, getMyBusinessStats, getBusinessListings, getBusinessServices, getBusinessAds, getBusinessSpareParts, withdrawBusiness, deactivateBusiness, reactivateBusiness, closeBusiness, renewBusiness } from './businessOperations';
export interface CreateBusinessDTO {
    name: string;
    description: string;
    businessTypes?: string[];
    location: {
        locationId?: string;
        address: string;
        display?: string;
        city?: string;
        state?: string;
        country?: string;
        pincode?: string;
        coordinates?: GeoJSONPoint;
    };
    mobile: string;
    email?: string;
    images: string[];
    documents: {
        idProof: string[];
        businessProof: string[];
        certificates: string[];
        idProofType?: string;
    };
}

// --- API Functions ---
export const getBusinesses = async (
    filters: {
        limit?: number;
        latitude?: number;
        longitude?: number;
        radiusKm?: number;
        locationId?: string;
        listingCategoryId?: string;
        brandId?: string;
        excludeBusinessId?: string;
        serviceOnly?: boolean;
    } = {}
): Promise<Business[]> => {
    try {
        const queryParams = new URLSearchParams();
        if (filters.limit) queryParams.append('limit', String(filters.limit));
        if (typeof filters.latitude === 'number') queryParams.append('latitude', String(filters.latitude));
        if (typeof filters.longitude === 'number') queryParams.append('longitude', String(filters.longitude));
        if (typeof filters.radiusKm === 'number') queryParams.append('radiusKm', String(filters.radiusKm));
        if (filters.locationId) queryParams.append('locationId', filters.locationId);
        if (filters.listingCategoryId) queryParams.append('listingCategoryId', filters.listingCategoryId);
        if (filters.brandId) queryParams.append('brandId', filters.brandId);
        if (filters.excludeBusinessId) queryParams.append('excludeBusinessId', filters.excludeBusinessId);
        if (filters.serviceOnly) queryParams.append('serviceOnly', 'true');

        const { data: apiData } = await toApiResult<ApiBusiness[]>(
            apiClient.get(`${API_ROUTES.USER.BUSINESSES_PUBLIC}?${queryParams.toString()}`)
        );
        if (!Array.isArray(apiData)) return [];
        return apiData
            .map(normalizeBusiness)
            .filter((b): b is Business => b !== undefined);
    } catch (e) {
        logger.error('Failed to load businesses', e);
        return [];
    }
};

export const registerBusiness = async (
    data: CreateBusinessDTO,
    options?: { idempotencyKey?: string }
): Promise<Business | null> => {
    try {
        const headers: Record<string, string> = {};
        if (options?.idempotencyKey?.trim()) {
            headers['Idempotency-Key'] = options.idempotencyKey.trim();
        }

        const response = await apiClient.post<{ data?: ApiBusiness; success?: boolean }>(
            API_ROUTES.USER.BUSINESSES_PUBLIC,
            data,
            { silent: true, headers }
        );
        const apiData = response.data;
        if (!apiData) return null;
        return normalizeBusiness(apiData);
    } catch (e) {
        logger.error('Failed to register business', e);
        throw e;
    }
};

export const uploadBusinessImage = async (
    file: File | string,
    folder: 'businesses' | 'documents' = 'businesses'
): Promise<string> => {
    if (typeof file === 'string') return file;

    const formData = new FormData();
    formData.append('file', file);
    // Pre-registration: no businessId exists yet, so use per-user staging paths
    formData.append('folder', folder === 'documents' ? 'documents' : 'business-staging');

    const response = await apiClient.post<{ data?: { url: string } }>(
        API_ROUTES.USER.BUSINESSES_UPLOAD,
        formData,
        { silent: true }
    );
    const url = (response as { data?: { url: string } }).data?.url;
    if (!url) throw new Error('Upload failed: no URL returned');
    return url;
};

export const getMyBusiness = async (
    options?: EsparexRequestConfig
): Promise<Business | null> => {
    try {
        const { data: apiData, error } = await toApiResult<ApiBusiness>(
            apiClient.get(API_ROUTES.USER.BUSINESS_ME, options)
        );
        if (error) {
            throw error;
        }
        if (!apiData) {
            return null;
        }

        return normalizeBusiness(apiData);
    } catch (e) {
        if (shouldLogBusinessApiError(options)) {
            logger.error('Failed to load business', e);
        }
        throw e;
    }
};

export const getBusinessById = async (
    id: string,
    options?: BusinessRequestOptions
): Promise<Business | null> => {
    if (!id || id === 'undefined' || id === 'null') {
        return null;
    }

    try {
        const result =
            typeof window === 'undefined'
                ? await toApiResult<ApiBusiness>(
                    Promise.resolve(
                        fetchUserApiJson(
                            API_ROUTES.USER.BUSINESS_DETAIL(id),
                            {
                                ...(options?.fetchOptions ?? {}),
                                ...(options?.headers ? { headers: options.headers } : {}),
                            },
                            { returnNullOnHttpError: true }
                        )
                    )
                )
                : await toApiResult<ApiBusiness>(
                    apiClient.get(API_ROUTES.USER.BUSINESS_DETAIL(id), options?.requestConfig)
                );
        if (result.error) {
            throw result.error;
        }
        const apiData = result.data;
        if (!apiData) return null;
        return normalizeBusiness(apiData);
    } catch (e) {
        if (shouldLogBusinessApiError(options)) {
            logger.error('Failed to load business', e);
        }
        throw e;
    }
};

export const updateBusiness = async (
    id: string,
    updateData: Partial<ApiBusiness> | Partial<CreateBusinessDTO>
): Promise<Business | null> => {
    try {
        const { data: apiData } = await toApiResult<ApiBusiness>(
            apiClient.patch(API_ROUTES.USER.BUSINESS_DETAIL(id), updateData)
        );
        if (!apiData) return null;
        return normalizeBusiness(apiData);
    } catch (e) {
        logger.error('Failed to update business', e);
        throw e;
    }
};
