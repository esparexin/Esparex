"use client";
import { useAdminSearchRequest } from "@/hooks/useAdminQuerySync";
import { mapErrorToMessage } from '@/lib/mapErrorToMessage';
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { adminFetch, getAdminApiBase } from "@/lib/api/adminClient";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { buildUrlWithSearchParams, normalizeSearchParamValue, parsePositiveIntParam, updateSearchParams } from "@/lib/urlSearchParams";

export type AdminInvoice = {
  id: string;
  invoiceNumber: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED";
  amount: number;
  total?: number;
  currency: string;
  pdfUrl?: string;
  issuedAt: string;
  userId?: {
    name?: string;
    email?: string;
    mobile?: string;
  };
};

export const ADMIN_API_BASE = getAdminApiBase();

const INVOICE_STATUSES = new Set(["all", "PENDING", "SUCCESS", "FAILED", "CANCELLED"]);

export function useInvoices() {

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [items, setItems] = useState<AdminInvoice[]>([]);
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
  const status = rawStatus && INVOICE_STATUSES.has(rawStatus) ? rawStatus : "all";
  const page = parsePositiveIntParam(rawPage, 1);

  const replaceQueryState = useCallback((updates: Record<string, string | number | null | undefined>) => {
    const nextUrl = buildUrlWithSearchParams(pathname, updateSearchParams(searchParams, { search: null, ...updates }));
    const currentUrl = buildUrlWithSearchParams(pathname, new URLSearchParams(searchParams.toString()));
    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [pathname, router, searchParams]);

  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (search) {
        query.set("q", search);
      }
      if (status !== "all") {
        query.set("status", status);
      }

      const response = await adminFetch<unknown>(`${ADMIN_ROUTES.INVOICES}?${query.toString()}`, { signal });
      if (signal.aborted) return;
      const parsed = parseAdminResponse<AdminInvoice>(response);
      setItems(parsed.items);
      setPagination({
        total: parsed.pagination?.total ?? parsed.items.length,
        pages: parsed.pagination?.pages ?? parsed.pagination?.totalPages ?? 1,
        limit: parsed.pagination?.limit ?? 20,
      });
      setError("");
    } catch (err) {
      if (!signal.aborted) setError(mapErrorToMessage(err, "Failed to load invoices"));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [page, search, status]);
  useAdminSearchRequest(search, load, 250);

  useEffect(() => {
    const nextUrl = buildUrlWithSearchParams(
      pathname,
        updateSearchParams(searchParams, {
        search: null,
        q: search,
        status: status === "all" ? null : status,
        page: page > 1 ? page : null,
      })
    );
    const currentUrl = buildUrlWithSearchParams(pathname, new URLSearchParams(searchParams.toString()));
    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [page, pathname, router, search, searchParams, status]);

  useEffect(() => {
    if (!loading && page > pagination.pages) {
      replaceQueryState({ page: pagination.pages > 1 ? pagination.pages : null });
    }
  }, [loading, page, pagination.pages, replaceQueryState]);

    return { items, loading, error, pagination, search, status, page, replaceQueryState };
}
