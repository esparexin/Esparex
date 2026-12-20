"use client";
import { getPreferredScrollBehavior } from "@/lib/utils";
import { useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBusinesses } from "@/lib/api/user/businesses";
import type { UserPage } from "@/lib/routeUtils";
import { type RelatedBusinessesDiscoveryContext, normalizeRelatedBusinessesDiscoveryContext } from "@/lib/listings/listingDiscoveryContext";
import { queryKeys } from "@/hooks/queries/queryKeys";

export interface RelatedBusinessesSectionProps {
  context: RelatedBusinessesDiscoveryContext;
  variant?: "default" | "sidebar";
  navigateTo?: (
    page: UserPage,
    adId?: string | number,
    category?: string,
    sellerIdOrBusinessId?: string,
    serviceId?: string,
    sellerId?: string,
    sellerType?: "business" | "individual"
  ) => void;
}

const getSectionCopy = (listingType?: string) => {
  switch (listingType) {
    case "service":
      return {
        title: "Other Service Centers Nearby",
        empty: "No nearby service centers matched this service category yet.",
      };
    case "spare_part":
      return {
        title: "Repair Shops",
        empty: "No repair shops matched this spare-part category yet.",
      };
    case "ad":
    default:
      return {
        title: "Repair Shops",
        empty: "No repair shops matched this category yet.",
      };
  }
};

export const formatDistance = (distanceKm?: number) => {
  if (typeof distanceKm !== "number" || !Number.isFinite(distanceKm)) {
    return null;
  }
  if (distanceKm < 1) {
    return `${Math.max(100, Math.round(distanceKm * 1000))} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
};

export function useRelatedBusinesses({
  context,
  variant = "default",
  navigateTo: _navigateTo,
}: RelatedBusinessesSectionProps) {

  const carouselRef = useRef<HTMLDivElement>(null);
  const normalizedContext = useMemo(
    () => normalizeRelatedBusinessesDiscoveryContext(context),
    [context]
  );
  const sectionCopy = getSectionCopy(normalizedContext.listingType);

  const queryParams = normalizedContext.queryParams;

  const {
    data: businesses = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.businesses.nearby(queryParams),
    queryFn: () => getBusinesses(queryParams),
    enabled: normalizedContext.canSearch,
    staleTime: 5 * 60 * 1000,
  });

  const uniqueBusinesses = useMemo(() => {
    const seen = new Set<string>();
    return businesses.filter((b) => {
      const id = String(b.id || "").trim();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [businesses]);

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    const scrollAmount = 320;
    carouselRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: getPreferredScrollBehavior(),
    });
  };

    return {
        variant, carouselRef, normalizedContext, sectionCopy, isLoading, isError, refetch,
        uniqueBusinesses, scrollCarousel,
    };
}
