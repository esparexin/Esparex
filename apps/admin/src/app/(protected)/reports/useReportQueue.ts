"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ModerationItem } from "@/components/moderation/moderationTypes";
import { ADMIN_UI_ROUTES, readPositiveIntParam, readStringParam } from "@/lib/adminUiRoutes";
import { useModerationReports, type ReportQueueItem } from "@/hooks/useModerationReports";
import { REPORT_STATUS_OPTIONS, AD_STATUS_OPTIONS } from './reportFilterOptions';

export function useReportQueue() {

    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const {
        items,
        loading,
        isMutating,
        error,
        pagination,
        fetchReports,
        updateReportStatus,
        resolveReportAction,
    } = useModerationReports();

    const [searchInput, setSearchInput] = useState("");
    const [viewItem, setViewItem] = useState<ReportQueueItem | null>(null);
    const [viewAd, setViewAd] = useState<ModerationItem | null>(null);
    const [viewLoading, setViewLoading] = useState(false);
    const [viewError, setViewError] = useState("");
    const [isViewOpen, setIsViewOpen] = useState(false);

    const requestedStatus = searchParams.get("status");
    const requestedAdStatus = searchParams.get("adStatus");
    const requestedSearch = readStringParam(searchParams.get("q") ?? searchParams.get("search"));
    const requestedPage = readPositiveIntParam(searchParams.get("page"), 1);

    const status = REPORT_STATUS_OPTIONS.some((option) => option.value === requestedStatus)
        ? (requestedStatus as string)
        : "open";
    const adStatus = AD_STATUS_OPTIONS.some((option) => option.value === requestedAdStatus)
        ? (requestedAdStatus as string)
        : "all";
    const page = requestedPage;
    const search = requestedSearch;

    useEffect(() => {
        void (async () => { await Promise.resolve(); setSearchInput(search || ""); })();
    }, [search]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchReports({
                status,
                adStatus: adStatus !== "all" ? adStatus : undefined,
                q: search,
                page,
                limit: 20,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [fetchReports, status, adStatus, search, page]);

    useEffect(() => {
        const nextUrl = ADMIN_UI_ROUTES.reports({
            status: status !== "open" ? status : "open",
            adStatus: adStatus !== "all" ? adStatus : undefined,
            q: search || undefined,
            page: page > 1 ? page : undefined,
        });
        const currentUrl = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;
        if (nextUrl !== currentUrl) {
            void router.replace(nextUrl, { scroll: false });
        }
    }, [adStatus, page, pathname, router, search, searchParams, status]);

    // Cleanup: search sync from input
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchInput === (search || "")) return;
            const nextUrl = ADMIN_UI_ROUTES.reports({
                status,
                adStatus: adStatus !== "all" ? adStatus : undefined,
                q: searchInput || undefined,
            });
            void router.replace(nextUrl, { scroll: false });
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput, search, status, adStatus, router]);

    return {
        router, items, loading, isMutating, error, pagination, updateReportStatus, resolveReportAction,
        searchInput, setSearchInput, viewItem, setViewItem, viewAd, setViewAd, viewLoading,
        setViewLoading, viewError, setViewError, isViewOpen, setIsViewOpen, status, adStatus, page,
        search,
    };
}
