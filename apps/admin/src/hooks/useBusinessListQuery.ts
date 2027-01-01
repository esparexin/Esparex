import { useAdminSearchRequest } from "@/hooks/useAdminQuerySync";
import { useCallback, useState } from "react";
import { adminFetch } from "@/lib/api/adminClient";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { Business } from "@esparex/contracts";

type BusinessListPagination = {
    total: number;
    pages: number;
    limit: number;
};

interface UseAdminBusinessListOptions<TOverview extends Record<string, number>> {
    activeTab: string;
    search: string;
    page: number;
    initialOverview: TOverview;
    mapOverview: (data: Record<string, unknown>) => TOverview;
    extraQueryParams?: Record<string, string | undefined>;
    rejectValidationMessage?: (reason: string) => string | null;
}

const DEFAULT_PAGINATION: BusinessListPagination = {
    total: 0,
    pages: 1,
    limit: 20,
};

const asRecord = (value: unknown): Record<string, unknown> => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return {};
    }

    return value as Record<string, unknown>;
};

export const getErrorMessage = (error: unknown, fallback: string) => {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
};

export function useBusinessListQuery<TOverview extends Record<string, number>>({
    activeTab,
    search,
    page,
    initialOverview,
    mapOverview,
    extraQueryParams,
    rejectValidationMessage,
}: UseAdminBusinessListOptions<TOverview>) {

    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pagination, setPagination] = useState<BusinessListPagination>(DEFAULT_PAGINATION);
    const [overview, setOverview] = useState<TOverview>(initialOverview);

    const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
    const [rejectTarget, setRejectTarget] = useState<Business | null>(null);
    const [modifyTarget, setModifyTarget] = useState<Business | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Business | null>(null);

    const extraQueryKey = JSON.stringify(extraQueryParams ?? {});

    const fetchBusinesses = useCallback(async (signal?: AbortSignal) => {
        const resolvedExtraQueryParams = JSON.parse(extraQueryKey) as Record<string, string>;
        setLoading(true);
        setError("");

        try {
            const queryParams = new URLSearchParams({
                q: search,
                status: activeTab,
                page: String(page),
                limit: String(DEFAULT_PAGINATION.limit),
            });

            Object.entries(resolvedExtraQueryParams).forEach(([key, value]) => {
                const nextValue = value?.trim();
                if (nextValue) {
                    queryParams.set(key, nextValue);
                }
            });

            const [response, overviewResponse] = await Promise.all([
                adminFetch<unknown>(`${ADMIN_ROUTES.BUSINESS_ACCOUNTS}?${queryParams.toString()}`),
                adminFetch<unknown>(ADMIN_ROUTES.BUSINESS_OVERVIEW),
            ]);
            if (signal?.aborted) return;

            const parsed = parseAdminResponse<Business>(response);
            setBusinesses(parsed.items);

            if (parsed.pagination) {
                setPagination({
                    total: parsed.pagination.total ?? 0,
                    pages: parsed.pagination.pages ?? parsed.pagination.totalPages ?? 1,
                    limit: parsed.pagination.limit ?? DEFAULT_PAGINATION.limit,
                });
            } else {
                setPagination({
                    total: parsed.items.length,
                    pages: 1,
                    limit: DEFAULT_PAGINATION.limit,
                });
            }

            const overviewSource = asRecord((overviewResponse as { data?: unknown } | null)?.data ?? overviewResponse);
            setOverview(mapOverview(overviewSource));
        } catch (err) {
            if (!signal?.aborted) setError(getErrorMessage(err, "Failed to load businesses"));
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [activeTab, extraQueryKey, mapOverview, page, search]);

    useAdminSearchRequest(search, fetchBusinesses);

    return {
        search, page, rejectValidationMessage, businesses, loading, error, setError, pagination,
        overview, selectedBusiness, setSelectedBusiness, rejectTarget, setRejectTarget, modifyTarget,
        setModifyTarget, deleteTarget, setDeleteTarget, fetchBusinesses,
    };
}
