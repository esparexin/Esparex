import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { type AdminListPagination } from "@/hooks/useAdminCrudList";

type FilterValue = string | number | boolean | null | undefined;

export type AdminCollectionFilters = Record<string, FilterValue>;

export type AdminResponseLike = {
    success?: boolean;
    message?: string;
    payload?: {
        message?: unknown;
        error?: unknown;
        details?: Array<{ field?: unknown; message?: unknown }>;
    };
};

export type MutationOptions = {
    successMessage: string;
    errorMessage: string;
    onSuccess?: () => Promise<void> | void;
    onError?: (error: unknown) => void | Promise<void>;
};

export interface CatalogPageOptions<F extends AdminCollectionFilters> {
    initialFilters: F;
    fetchList: (query: Record<string, string | number | boolean>, options?: { signal?: AbortSignal }) => Promise<AdminResponseLike>;
    listErrorMessage: string;
    initialPagination?: Partial<AdminListPagination>;
}

export interface UseAdminCatalogCollectionOptions<
    F extends AdminCollectionFilters,
    CreatePayload,
    UpdatePayload = CreatePayload,
> extends CatalogPageOptions<F> {
    createItem: (data: CreatePayload) => Promise<AdminResponseLike>;
    createSuccessMessage: string;
    createErrorMessage: string;
    updateItem: (id: string, data: UpdatePayload) => Promise<AdminResponseLike>;
    updateSuccessMessage: string;
    updateErrorMessage: string;
    deleteItem: (id: string) => Promise<AdminResponseLike>;
    deleteSuccessMessage: string;
    deleteErrorMessage: string;
    deleteStrategy?: "filter" | "refresh";
}

function buildAdminListQuery<F extends AdminCollectionFilters>(
    filters: F,
    pagination: { page: number; limit: number }
) {
    const query: Record<string, string | number | boolean> = {
        page: pagination.page,
        limit: pagination.limit,
    };

    Object.entries(filters).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "" || value === "all") {
            return;
        }

        query[key] = value;
    });

    return query;
}

export async function fetchAdminCatalogPage<T, F extends AdminCollectionFilters>({
    filters,
    pagination,
    fetchList,
    errorMessage,
    signal,
}: {
    filters: F;
    pagination: { page: number; limit: number };
    fetchList: CatalogPageOptions<F>['fetchList'];
    errorMessage: string;
    signal?: AbortSignal;
}) {
    const response = await fetchList(buildAdminListQuery(filters, pagination), { signal });
    if (!response.success) {
        return {
            items: [] as T[],
            error: response.message || errorMessage,
        };
    }

    const parsed = parseAdminResponse<T>(response);
    const items = parsed.items;

    return {
        items,
        pagination: parsed.pagination || {
            page: pagination.page,
            limit: pagination.limit,
            total: items.length,
            totalPages: 1,
        },
    };
}
