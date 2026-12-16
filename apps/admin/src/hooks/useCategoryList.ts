import { useCallback, useState } from "react";
import { getCategories } from "@/lib/api/categories";
import type { Category } from "@esparex/contracts";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { useAdminCrudList, AdminListPagination } from "@/hooks/useAdminCrudList";

interface UseAdminCategoriesOptions {
    initialPagination?: Partial<AdminListPagination>;
    initialFilters?: {
        search: string;
        status: string;
    };
}

export function useCategoryList(options: UseAdminCategoriesOptions = {}) {

    const fetchCategoriesPage = useCallback(
        async ({
            filters,
            pagination,
        }: {
            filters: { search: string; status: string };
            pagination: { page: number; limit: number };
        }) => {
            const query: Record<string, string | number | boolean> = {
                page: pagination.page,
                limit: pagination.limit
            };
            if (filters.search) query.search = filters.search;
            if (filters.status !== 'all') query.isActive = (filters.status === 'active' || filters.status === 'live');

            const response = await getCategories(query);
            if (response.success) {
                const parsed = parseAdminResponse<Category>(response);
                const items = parsed.items;

                return {
                    items,
                    pagination: parsed.pagination || { page: 1, total: items.length, totalPages: 1 },
                };
            }
            return {
                items: [],
                error: response.message || "Failed to fetch categories",
            };
        },
        []
    );

    const {
        items: categories,
        setItems: setCategories,
        loading,
        error,
        pagination,
        filters,
        setFilters,
        setPage,
        refresh: fetchCategories,
    } = useAdminCrudList<Category, { search: string; status: string }>({
        initialFilters: options.initialFilters ?? {
            search: "",
            status: "all",
        },
        fetchPage: fetchCategoriesPage,
        initialPagination: options.initialPagination
    });

    const [isTogglingId, setIsTogglingId] = useState<string | null>(null);

    return {
        categories, setCategories, loading, error, pagination, filters, setFilters, setPage,
        fetchCategories, isTogglingId, setIsTogglingId,
    };
}
