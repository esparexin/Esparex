"use client";

import { useCallback, useRef, useState } from "react";
import type { CategoryFilter } from "@esparex/contracts";
import logger from "@/lib/logger";
import { getCategorySchema } from "@/lib/api/user/categories";
import type { CategorySchemaType } from "./catalogShared";

export function useCategorySchemaCatalog() {
    const [categorySchema, setCategorySchema] = useState<CategorySchemaType | null>(null);

    const latestRequest = useRef(0);
    const loadCategorySchema = useCallback(async (categoryId: string) => {
        const request = ++latestRequest.current;
        setCategorySchema(null);
        if (!categoryId || !/^[0-9a-f]{24}$/i.test(categoryId)) {
            return;
        }

        try {
            const schema = await getCategorySchema(categoryId);
            if (request !== latestRequest.current) return;
            if (schema && schema.categoryId === categoryId && schema.categoryName && Array.isArray(schema.filters)) {
                setCategorySchema({
                    categoryId: String(schema.categoryId),
                    categoryName: String(schema.categoryName),
                    filters: schema.filters as CategoryFilter[],
                });
            }
        } catch (error) {
            if (request !== latestRequest.current) return;
            logger.error(`[Catalog] Failed to load schema for ${categoryId}:`, error);
            setCategorySchema(null);
        }
    }, []);

    return {
        categorySchema,
        loadCategorySchema,
    };
}
