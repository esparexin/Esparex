"use client";
import { mapErrorToMessage } from '@/lib/mapErrorToMessage';
import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Transaction, FinanceStats } from "@/types/transaction";
import { fetchFinanceStats, fetchFinanceTransactions } from "@/lib/api/finance";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";

const DEFAULT_STATUS = "all";

const FINANCE_STATUSES = new Set(["all", "SUCCESS", "FAILED", "INITIATED"]);

export function useFinanceLedger() {

    const searchParams = useSearchParams();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stats, setStats] = useState<FinanceStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pagination, setPagination] = useState({
        total: 0,
        pages: 1,
        limit: 20,
    });

    const rawSearch = searchParams.get("q") ?? searchParams.get("search");
    const rawStatus = searchParams.get("status");
    const rawPage = searchParams.get("page");

    const search = normalizeSearchParamValue(rawSearch);
    const statusFilter =
        rawStatus === "All"
            ? DEFAULT_STATUS
            : rawStatus && FINANCE_STATUSES.has(rawStatus)
                ? rawStatus
                : DEFAULT_STATUS;
    const page = parsePositiveIntParam(rawPage, 1);

    const { replaceQueryState } = useAdminQuerySync({
        loading,
        initialPage: page,
        totalPages: pagination.pages,
    });

    const fetchFinanceData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [{ items, pagination: nextPagination }, statsData] = await Promise.all([
                fetchFinanceTransactions({
                    q: search,
                    status: statusFilter,
                    page,
                    limit: 20,
                }),
                fetchFinanceStats(),
            ]);
            setTransactions(items);
            setPagination({
                total: nextPagination.total,
                pages: nextPagination.pages,
                limit: nextPagination.limit,
            });
            setStats(statsData);
        } catch (err) {
            setError(mapErrorToMessage(err, "Failed to load finance data"));
        } finally {
            setLoading(false);
        }
    }, [page, search, statusFilter]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchFinanceData();
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchFinanceData]);

    return { transactions, stats, loading, error, pagination, search, statusFilter, page, replaceQueryState };
}
