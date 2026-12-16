import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ListingStatsResponse } from "@/lib/api/user/listings";
import type { User } from "@esparex/contracts";
import type { ListingStatus } from "@/hooks/useUserListingManagement";
import { buildAccountListingRoute, normalizeAccountListingStatus, type AccountListingSection } from "@/lib/accountListingRoutes";
import type { BusinessStatusValue } from "@esparex/contracts";
import { canPublishBusiness } from "@/guards/businessGuards";
import { SUB_TABS, type ListingSubTab } from "./MyListingsConfig";

export interface MyListingsTabProps {
  adCounts: ListingStatsResponse;
  user: User | null;
  navigateTo: (page: string, adId?: string | number, category?: string, businessId?: string, serviceId?: string) => void;
  formatDate: (date: string | Date) => string;
  businessStatus: BusinessStatusValue | "none";
  onRegisterBusiness?: () => void;
  initialSubTab?: ListingSubTab;
}

export const LISTINGS_PER_PAGE = 4;

export function useListingTabs({
  adCounts,
  user,
  navigateTo,
  businessStatus,
  onRegisterBusiness: _onRegisterBusiness,
  initialSubTab = "ads",
}: MyListingsTabProps) {

  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab visibility: Services and Spare Parts are only accessible to approved (live/active) businesses.
  const isVerifiedBusiness = canPublishBusiness(businessStatus as BusinessStatusValue | undefined);
  const visibleSubTabs = isVerifiedBusiness ? SUB_TABS : SUB_TABS.filter(t => t.value === "ads");
  const showPendingBanner = businessStatus === "pending";

  const subTab: ListingSubTab = visibleSubTabs.some(t => t.value === initialSubTab)
    ? initialSubTab
    : "ads";

  const currentPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10));

  const selectedStatus = normalizeAccountListingStatus(
    subTab as AccountListingSection,
    searchParams.get("status")
  ) as ListingStatus;
  const adsStatus: ListingStatus = subTab === "ads" ? selectedStatus : "live";
  const servicesStatus: ListingStatus = subTab === "services" ? selectedStatus : "live";
  const spareStatus: ListingStatus = subTab === "spare-parts" ? selectedStatus : "live";

  useEffect(() => {
    const currentParam = searchParams.get("status");
    if (currentParam !== selectedStatus) {
      void router.push(buildAccountListingRoute(subTab as AccountListingSection, selectedStatus, currentPage > 1 ? currentPage : undefined), { scroll: false });
    }
  }, [selectedStatus, searchParams, subTab, router, currentPage]);

  const handleStatusChange = (status: ListingStatus) => {
    void router.push(buildAccountListingRoute(subTab as AccountListingSection, status), { scroll: false });
  };

  const handleSubTabChange = (value: ListingSubTab) => {
    const nextStatus = normalizeAccountListingStatus(value as AccountListingSection, selectedStatus);
    void router.push(buildAccountListingRoute(value as AccountListingSection, nextStatus), { scroll: false });
  };

  const handlePageChange = (newPage: number) => {
    void router.push(buildAccountListingRoute(subTab as AccountListingSection, selectedStatus, newPage), { scroll: false });
  };

    return {
        adCounts, user, navigateTo, visibleSubTabs, showPendingBanner, subTab, currentPage, adsStatus,
        servicesStatus, spareStatus, handleStatusChange, handleSubTabChange, handlePageChange,
    };
}
