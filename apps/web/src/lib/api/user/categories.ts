import type { z } from "zod";
import { apiClient } from "@/lib/api/client";
import { API_ROUTES } from "../routes";
import { toApiResult } from "@/lib/api/result";
import { catalogResponseSchemas, catalogRows } from "@esparex/contracts";
import { fetchUserApiJson, type ServerFetchOptions } from "./server";

export type Category = z.output<typeof catalogResponseSchemas.Category>;

/**
 * Get all categories
 * Returns FINAL unwrapped data (Category[])
 */
export const getCategories = async (options?: { fetchOptions?: ServerFetchOptions }): Promise<Category[]> => {
    const { data: result, error } =
        typeof window === 'undefined'
            ? await toApiResult<unknown>(
                Promise.resolve(fetchUserApiJson(API_ROUTES.USER.CATEGORIES, options?.fetchOptions))
            )
            : await toApiResult<unknown>(
                apiClient.get(API_ROUTES.USER.CATEGORIES, { silent: true })
            );

    if (error) throw error;
    return catalogRows(catalogResponseSchemas.Category, result);
};

export const getCategorySchema = async (categoryId: string): Promise<Record<string, unknown> | null> => {
    if (!/^[0-9a-f]{24}$/i.test(categoryId)) {
        return null;
    }
    const { data } = await toApiResult<Record<string, unknown>>(
        apiClient.get(API_ROUTES.USER.CATEGORY_SCHEMA(categoryId), { silent: true })
    );
    return data;
};
