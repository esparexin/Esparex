"use client";
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_FILTERS, type ModerationFilters } from "@/components/moderation/moderationTypes";
import { adminListingModerationRoute, readPositiveIntParam, readStringParam } from "@/lib/adminUiRoutes";
import { ALLOWED_STATUSES, SORT_OPTIONS } from './adFilterOptions';

export function useAdRouteFilters(listingType: ModerationFilters["listingType"]) {

    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const currentUrl = useMemo(() => {
        const queryString = searchParams.toString();
        return queryString ? `${pathname}?${queryString}` : pathname;
    }, [pathname, searchParams]);

    const routeState = useMemo(() => {
        const requestedListingType = searchParams.get("listingType") as ModerationFilters["listingType"] | null;
        if (
            requestedListingType &&
            requestedListingType !== listingType &&
            ["ad", "service", "spare_part"].includes(requestedListingType)
        ) {
            const legacyParams = new URLSearchParams(searchParams.toString());
            legacyParams.delete("listingType");
            return {
                filters: {
                    ...DEFAULT_FILTERS,
                    status: "live" as ModerationFilters["status"],
                    listingType,
                },
                page: 1,
                pageSize: 20,
                canonicalUrl: adminListingModerationRoute(
                    requestedListingType as "ad" | "service" | "spare_part",
                    Object.fromEntries(legacyParams.entries())
                ),
            };
        }

        const statusFromQuery = searchParams.get("status");
        const sellerIdFromQuery = searchParams.get("sellerId");
        const searchFromQuery = searchParams.get("q") ?? searchParams.get("search");
        const locationIdFromQuery = searchParams.get("locationId");
        const sortFromQuery = searchParams.get("sort");
        const dateFromQuery = searchParams.get("dateFrom");
        const dateToQuery = searchParams.get("dateTo");

        const normalizedStatus =
            statusFromQuery && ALLOWED_STATUSES.has(statusFromQuery as ModerationFilters["status"])
                ? statusFromQuery as ModerationFilters["status"]
                : "live";

        const normalizedSellerId = readStringParam(sellerIdFromQuery);
        const normalizedSearch = readStringParam(searchFromQuery);
        const normalizedLocationId = readStringParam(locationIdFromQuery);
        const normalizedSort =
            sortFromQuery && SORT_OPTIONS.some((option) => option.value === sortFromQuery)
                ? (sortFromQuery as ModerationFilters["sort"])
                : DEFAULT_FILTERS.sort;

        const normalizedDateFrom = readStringParam(dateFromQuery);
        const normalizedDateTo = readStringParam(dateToQuery);

        const expiryWarningStatusFromQuery = searchParams.get("expiryWarningStatus");
        const expiringWithinDaysFromQuery = searchParams.get("expiringWithinDays");
        const spotlightWarningStatusFromQuery = searchParams.get("spotlightWarningStatus");
        const spotlightExpiringWithinDaysFromQuery = searchParams.get("spotlightExpiringWithinDays");

        const normalizedExpiryWarningStatus: ModerationFilters['expiryWarningStatus'] = (expiryWarningStatusFromQuery === 'sent' || expiryWarningStatusFromQuery === 'not_sent')
            ? (expiryWarningStatusFromQuery as 'sent' | 'not_sent')
            : 'all';
        const normalizedExpiringWithinDays = readStringParam(expiringWithinDaysFromQuery) || "";
        const normalizedSpotlightWarningStatus: ModerationFilters['spotlightWarningStatus'] = (spotlightWarningStatusFromQuery === 'sent' || spotlightWarningStatusFromQuery === 'not_sent')
            ? (spotlightWarningStatusFromQuery as 'sent' | 'not_sent')
            : 'all';
        const normalizedSpotlightExpiringWithinDays = readStringParam(spotlightExpiringWithinDaysFromQuery) || "";

        const normalizedPage = readPositiveIntParam(searchParams.get("page"), 1);
        const normalizedLimit = readPositiveIntParam(searchParams.get("limit"), 20);

        return {
            filters: {
                ...DEFAULT_FILTERS,
                status: normalizedStatus,
                sellerId: normalizedSellerId,
                search: normalizedSearch,
                locationId: normalizedLocationId,
                sort: normalizedSort,
                dateFrom: normalizedDateFrom,
                dateTo: normalizedDateTo,
                listingType,
                expiryWarningStatus: normalizedExpiryWarningStatus,
                expiringWithinDays: normalizedExpiringWithinDays,
                spotlightWarningStatus: normalizedSpotlightWarningStatus,
                spotlightExpiringWithinDays: normalizedSpotlightExpiringWithinDays,
            },
            page: normalizedPage,
            pageSize: normalizedLimit,
            canonicalUrl: adminListingModerationRoute(listingType ?? "ad", {
                status: normalizedStatus,
                q: normalizedSearch || undefined,
                sellerId: normalizedSellerId || undefined,
                locationId: normalizedLocationId || undefined,
                sort: normalizedSort !== DEFAULT_FILTERS.sort ? normalizedSort : undefined,
                dateFrom: normalizedDateFrom || undefined,
                dateTo: normalizedDateTo || undefined,
                expiryWarningStatus: normalizedExpiryWarningStatus !== 'all' ? normalizedExpiryWarningStatus : undefined,
                expiringWithinDays: normalizedExpiringWithinDays || undefined,
                spotlightWarningStatus: normalizedSpotlightWarningStatus !== 'all' ? normalizedSpotlightWarningStatus : undefined,
                spotlightExpiringWithinDays: normalizedSpotlightExpiringWithinDays || undefined,
                page: normalizedPage > 1 ? normalizedPage : undefined,
                limit: normalizedLimit !== 20 ? normalizedLimit : undefined,
            }),
        };
    }, [listingType, searchParams]);

    return { listingType, pathname, router, searchParams, currentUrl, routeState };
}
