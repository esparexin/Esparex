import { getPreferredScrollBehavior } from "@/lib/utils";
import { useRef } from "react";
import type { Business } from "@/lib/api/user/businesses";

interface RelatedBusinessSidebarProps {
  businesses: Business[];
  isLoading: boolean;
  isError: boolean;
  title: string;
  description: string;
  emptyCopy: string;
  formatDistance: (distanceKm?: number) => string | null;
}

export function useRelatedBusinessSidebarModel({
  businesses,
  isLoading,
  isError,
  title,
  description,
  emptyCopy,
  formatDistance,
}: RelatedBusinessSidebarProps) {

  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollVertical = (direction: "up" | "down") => {
    if (!carouselRef.current) return;
    const scrollAmount = 180;
    carouselRef.current.scrollBy({
      top: direction === "up" ? -scrollAmount : scrollAmount,
      behavior: getPreferredScrollBehavior(),
    });
  };

    return {
        businesses, isLoading, isError, title, description, emptyCopy, formatDistance, carouselRef,
        scrollVertical,
    };
}
