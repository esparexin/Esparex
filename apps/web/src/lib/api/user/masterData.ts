import type { z } from "zod";
import { apiClient } from "@/lib/api/client";
import { API_ROUTES } from "../routes";
import logger from "@/lib/logger";
import { unwrapApiPayload } from "@/lib/api/result";
import { catalogRows, catalogResponseSchemas, ListingTypeValue } from "@esparex/contracts";
import type { Brand as ContractBrand, ScreenSize as ContractScreenSize, DeviceModel as ContractDeviceModel } from "@esparex/contracts";
// P7: single ObjectId pattern owner (was local duplicate).
import { OBJECT_ID_PATTERN } from "./listings/listingIdNormalizer";

export type Brand = Pick<ContractBrand, 'id' | 'name'> & { _id?: string; categoryIds?: string[] };
export type DeviceModel = Pick<ContractDeviceModel, 'id' | 'name'> & { _id?: string; brandId?: string; categoryId?: string; status?: string };
export type ScreenSize = Pick<ContractScreenSize, 'id' | 'size' | 'name'> & { _id?: string; categoryId?: string };

/**
 * Category Data API
 *
 * Centralized access layer for catalog / category data.
 * Backend base path: /api/v1/catalog/*
 *
 * RULES:
 * - No UI logic here
 * - Propagate API failures to callers (no silent fallback)
 * - Normalize backend responses safely
 */

/* -------------------------------------------------------------------------- */
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

export interface SparePart {
    id?: string;
    _id?: string;
    name: string;
    slug?: string;
    categories?: string[];
}

export interface ServiceType {
    id?: string;
    _id?: string;
    name: string;
    categoryId?: string;
    isActive?: boolean;
}

/* -------------------------------------------------------------------------- */
/* INTERNAL HELPER                                                            */
/* -------------------------------------------------------------------------- */

const referenceId = (ref: string | { id: string }) => typeof ref === "string" ? ref : ref.id;

function readCatalog<T extends z.ZodType<{
    id: string;
    categoryId?: string | { id: string };
    brandId?: string | { id: string };
    categoryIds?: (string | { id: string })[];
}>>(response: unknown, schema: T) {
    const items = catalogRows(schema, unwrapApiPayload(response));
    return items.map(item => ({
        ...item,
        categoryId: item.categoryId && referenceId(item.categoryId),
        brandId: item.brandId && referenceId(item.brandId),
        categoryIds: item.categoryIds?.map(referenceId),
    }));
}

export async function getBrands(categoryId: string): Promise<Brand[]> {
    try {
        const response = await apiClient.get(API_ROUTES.USER.BRANDS_BASE, {
            params: { categoryId },
        });
        return readCatalog(response, catalogResponseSchemas.Brand);
    } catch (error) {
        logger.error("[MasterData] getBrands failed:", error);
        throw (error instanceof Error ? error : new Error("Failed to load brands"));
    }
}

export async function getModels(brandId: string, categoryId?: string, search?: string): Promise<DeviceModel[]> {
    try {
        const response = await apiClient.get(API_ROUTES.USER.MODELS_BASE, {
            params: { 
                brandId, 
                ...(categoryId && { categoryId }),
                ...(search && { search })
            },
        });
        return readCatalog(response, catalogResponseSchemas.Model);
    } catch (error) {
        logger.error("[MasterData] getModels failed:", error);
        throw (error instanceof Error ? error : new Error("Failed to load models"));
    }
}

export async function getScreenSizes(categoryId?: string): Promise<ScreenSize[]> {
    try {
        const response = await apiClient.get(API_ROUTES.USER.SCREEN_SIZES, {
            params: categoryId ? { categoryId } : undefined,
        });
        return readCatalog(response, catalogResponseSchemas.ScreenSize);
    } catch (error) {
        logger.error("[MasterData] getScreenSizes failed:", error);
        throw (error instanceof Error ? error : new Error("Failed to load screen sizes"));
    }
}

export async function getServiceTypes(categoryId?: string): Promise<ServiceType[]> {
    try {
        const response = await apiClient.get(API_ROUTES.USER.SERVICE_TYPES, {
            params: categoryId ? { categoryId } : undefined,
        });
        return readCatalog(response, catalogResponseSchemas.ServiceType);
    } catch (error) {
        logger.error("[MasterData] getServiceTypes failed:", error);
        throw (error instanceof Error ? error : new Error("Failed to load service types"));
    }
}

export async function getSpareParts(
    categoryId?: string,
    listingType?: ListingTypeValue
): Promise<SparePart[]> {
    try {
        const response = await apiClient.get(API_ROUTES.USER.SPARE_PARTS_BASE, {
            params: {
                ...(categoryId && { categoryId }),
                ...(listingType && { listingType })
            },
        });
        return readCatalog(response, catalogResponseSchemas.SparePart);
    } catch (error) {
        logger.error("[MasterData] getSpareParts failed:", error);
        throw (error instanceof Error ? error : new Error("Failed to load spare parts"));
    }
}

export type CatalogBrandPayload = {
    id?: string;
    _id?: string;
    name?: string;
    slug?: string;
};

export type CatalogModelPayload = {
    id?: string;
    _id?: string;
    name?: string;
    brandId?:
        | string
        | {
            id?: string;
            _id?: string;
            name?: string;
        };
};

export async function fetchCatalogRecordServer(
    entity: "brand" | "model",
    identifier: string,
    fetchById: boolean
): Promise<CatalogBrandPayload | CatalogModelPayload | null> {
    const endpoint = fetchById && OBJECT_ID_PATTERN.test(identifier)
        ? `${entity === "brand" ? API_ROUTES.USER.BRANDS_BASE : API_ROUTES.USER.MODELS_BASE}/${encodeURIComponent(identifier)}`
        : entity === "brand"
            ? API_ROUTES.USER.BRAND_BY_SLUG(identifier)
            : API_ROUTES.USER.MODEL_BY_SLUG(identifier);

    const { fetchUserApiJson } = await import("@/lib/api/user/server");
    const response = await fetchUserApiJson(
        endpoint,
        {
            next: { revalidate: 3600 },
        },
        { returnNullOnHttpError: true }
    );

    if (response == null) return null;
    const schema = entity === "brand" ? catalogResponseSchemas.Brand : catalogResponseSchemas.Model;
    return schema.parse(unwrapApiPayload(response));
}
