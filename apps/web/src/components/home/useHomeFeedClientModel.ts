"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { type UserListing as Ad, type HomeAdsPayload } from "@/lib/api/user/listings";
import { useLocationData } from "@/context/LocationContext";
import { useHomeAdsQuery } from "@/hooks/queries/useListingsQuery";
import { shouldUseGeoRadiusLocation, isUserSelectedLocation } from "@/lib/location/queryMode";
import { buildFeedLocationIdentity } from "@/lib/location/feedIdentity";
import { getLatitude, getLongitude, sanitizeMongoObjectId } from "@esparex/shared";
import { appendUniqueFeedPage, replaceFeedPage } from "./homeFeed.helpers";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";

export const HOME_FEED_PAGE_SIZE = 12;

interface HomeFeedProps {
    initialData?: HomeAdsPayload;
}

export function useHomeFeedClientModel({ initialData }: HomeFeedProps) {

    const [cursor, setCursor] = useState<{ createdAt: string; id?: string } | undefined>(undefined);
    const [nextCursor, setNextCursor] = useState<{ createdAt: string; id: string } | null>(initialData?.nextCursor ?? null);
    const [feedAds, setFeedAds] = useState<Ad[]>(initialData?.ads ?? []);
    const [hasMore, setHasMore] = useState<boolean>(initialData?.hasMore === true);
    const [selectedType, setSelectedType] = useState<PublicBrowseType>("all");

    const { location, isLoaded } = useLocationData();
    const latitude = getLatitude(location);
    const longitude = getLongitude(location);

    const hasUserLocation = isUserSelectedLocation(location);
    const shouldUseGeoSearch = hasUserLocation && shouldUseGeoRadiusLocation(location);

    const locationIdentity = useMemo(() => {
        if (!hasUserLocation) return "default";
        return buildFeedLocationIdentity({ locationId: location.locationId, id: location.id, city: location.city, level: location.level, latitude, longitude }, true);
    }, [hasUserLocation, latitude, location.city, location.id, location.level, location.locationId, longitude]);

    // Reset pagination cursor when location changes; preserve displayed ads until new page arrives
    const prevLocationIdentityRef = useRef(locationIdentity);
    useEffect(() => {
        if (prevLocationIdentityRef.current !== locationIdentity) {
            prevLocationIdentityRef.current = locationIdentity;
            setCursor(undefined);
            setNextCursor(null);
        }
    }, [locationIdentity]);

    // Reset pagination cursor when active listing tab changes; preserve ads until new page arrives
    const prevSelectedTypeRef = useRef(selectedType);
    useEffect(() => {
        if (prevSelectedTypeRef.current !== selectedType) {
            prevSelectedTypeRef.current = selectedType;
            setCursor(undefined);
            setNextCursor(null);
        }
    }, [selectedType]);

    const requestParams = useMemo(() => {
        const rawLocationId = hasUserLocation ? (location.locationId || location.id) : undefined;
        const validLocationId = sanitizeMongoObjectId(rawLocationId) || undefined;

        return {
            cursor,
            limit: HOME_FEED_PAGE_SIZE,
            locationId: validLocationId,
            level: hasUserLocation ? location.level : undefined,
            lat: shouldUseGeoSearch && typeof latitude === "number" ? latitude : undefined,
            lng: shouldUseGeoSearch && typeof longitude === "number" ? longitude : undefined,
            radiusKm: shouldUseGeoSearch ? 50 : undefined,
            listingType: selectedType !== "all" ? selectedType : undefined,
        };
    }, [cursor, hasUserLocation, latitude, location.id, location.level, location.locationId, longitude, selectedType, shouldUseGeoSearch]);

    // Reuse SSR payload on initial default page; background query refetches for client location.
    const shouldUseInitialData = !cursor && selectedType === "all" && !hasUserLocation;

    const { data, isLoading, isFetching, isError, refetch } = useHomeAdsQuery(
        requestParams,
        {
            enabled: shouldUseInitialData ? true : isLoaded,
            initialData: shouldUseInitialData ? initialData : undefined,
        }
    );

    // Sync feed accumulation and pagination metadata in a single pass.
    // Aborted (superseded) pages resolve to an `aborted` sentinel and are skipped.
    /* eslint-disable react-hooks/set-state-in-effect -- sync query data with accumulated feed state */
    useEffect(() => {
        if (!data || data.aborted) return;
        const pageAds = Array.isArray(data.ads) ? data.ads : [];
        if (!cursor) {
            setFeedAds((previous) =>
                pageAds.length > 0 || data.isFallback || previous.length === 0
                    ? replaceFeedPage(previous, pageAds)
                    : previous
            );
        } else if (pageAds.length > 0) {
            setFeedAds((previous) => appendUniqueFeedPage(previous, pageAds));
        }
        setNextCursor(data.nextCursor ?? null);
        setHasMore(data.hasMore === true);
    }, [cursor, data]);
    /* eslint-enable react-hooks/set-state-in-effect */

    const displayedAds = feedAds;
    const canLoadMore = hasMore && Boolean(nextCursor?.createdAt);

    return {
        setCursor, nextCursor, selectedType, setSelectedType, isLoading, isFetching, isError, refetch,
        displayedAds, canLoadMore,
    };
}
