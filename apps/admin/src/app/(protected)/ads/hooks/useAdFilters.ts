"use client";
import { useEffect } from "react";
import { DEFAULT_FILTERS, type ModerationFilters } from "@/components/moderation/moderationTypes";
import { adminListingModerationRoute } from "@/lib/adminUiRoutes";
import { useAdRouteFilters } from './useAdRouteFilters';

export type RouteOverrides = Partial<Omit<ModerationFilters, "listingType"> & { page: number; limit: number }>;

export function useAdFilters(...args: Parameters<typeof useAdRouteFilters>) {
    const adRouteFiltersState = useAdRouteFilters(...args);
    const { listingType, pathname, router, searchParams, currentUrl, routeState } = adRouteFiltersState;

    const filters = routeState.filters;
    const page = routeState.page;
    const pageSize = routeState.pageSize;

    useEffect(() => {
        if (routeState.canonicalUrl !== currentUrl) {
            void router.replace(routeState.canonicalUrl, { scroll: false });
        }
    }, [currentUrl, routeState.canonicalUrl, router]);

    const buildRoute = (overrides: RouteOverrides = {}) => {
        const nextFilters = { ...filters, ...overrides };
        const nextPage = overrides.page ?? page;
        const nextLimit = overrides.limit ?? pageSize;

        return adminListingModerationRoute(listingType ?? "ad", {
            status: nextFilters.status,
            q: nextFilters.search || undefined,
            sellerId: nextFilters.sellerId || undefined,
            locationId: nextFilters.locationId || undefined,
            sort: nextFilters.sort !== DEFAULT_FILTERS.sort ? nextFilters.sort : undefined,
            dateFrom: nextFilters.dateFrom || undefined,
            dateTo: nextFilters.dateTo || undefined,
            expiryWarningStatus: nextFilters.expiryWarningStatus !== 'all' ? nextFilters.expiryWarningStatus : undefined,
            expiringWithinDays: nextFilters.expiringWithinDays || undefined,
            spotlightWarningStatus: nextFilters.spotlightWarningStatus !== 'all' ? nextFilters.spotlightWarningStatus : undefined,
            spotlightExpiringWithinDays: nextFilters.spotlightExpiringWithinDays || undefined,
            page: nextPage > 1 ? nextPage : undefined,
            limit: nextLimit !== 20 ? nextLimit : undefined,
        });
    };

    const replaceRoute = (overrides: RouteOverrides = {}) => {
        const nextUrl = buildRoute(overrides);
        if (nextUrl !== currentUrl) {
            void router.replace(nextUrl, { scroll: false });
        }
    };

    const updateFilter = <K extends keyof ModerationFilters>(key: K, value: ModerationFilters[K]) => {
        replaceRoute({
            [key]: value,
            page: 1,
        } as RouteOverrides);
    };

    const clearFilters = () => {
        replaceRoute({
            status: "live",
            search: "",
            sellerId: "",
            locationId: "",
            sort: DEFAULT_FILTERS.sort,
            dateFrom: "",
            dateTo: "",
            expiryWarningStatus: "all",
            expiringWithinDays: "",
            spotlightWarningStatus: "all",
            spotlightExpiringWithinDays: "",
            page: 1,
            limit: 20,
        });
    };

    return {
        filters,
        page,
        pageSize,
        updateFilter,
        clearFilters,
        replaceRoute,
        buildRoute,
        searchParams,
        pathname,
        router
    };
}
