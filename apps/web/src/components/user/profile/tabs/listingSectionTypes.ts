import React from "react";
import type { UserListing, ListingStatsResponse } from "@/lib/api/user/listings";
import type { ListingStatus } from "@/hooks/useUserListingManagement";
import { type ListingSubTab, type ListingActionHandlers } from "./MyListingsConfig";

export interface MyListingsSectionConfig {
  title: string;
  icon: React.ReactNode;
  statusTabs: readonly ListingStatus[];
  selectedStatus: ListingStatus;
  onStatusChange: (status: ListingStatus) => void;
  getStatusCount: (status: ListingStatus) => number;
  items: UserListing[];
  loading: boolean;
  error: unknown;
  onRetry?: () => void | Promise<unknown>;
  onPost?: () => void;
  postLabel: string;
  emptyTitle: string;
  emptyDesc: string;
  render: (item: UserListing) => React.ReactNode;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}

export interface BuildMyListingsSectionConfigParams {
  subTab: ListingSubTab;
  adsStatus: ListingStatus;
  servicesStatus: ListingStatus;
  spareStatus: ListingStatus;
  handleStatusChange: (status: ListingStatus) => void;
  adCounts: ListingStatsResponse;
  myAds: UserListing[];
  loadingAds: boolean;
  adsError: unknown;
  fetchMyAds: () => void | Promise<unknown>;
  myServices: UserListing[];
  loadingServices: boolean;
  servicesError: unknown;
  fetchMyServices: () => void | Promise<unknown>;
  mySpare: UserListing[];
  loadingSpare: boolean;
  spareError: unknown;
  fetchMySpare: () => void | Promise<unknown>;
  navigateTo: (page: string) => void;
  actionHandlers: ListingActionHandlers;
  adsPagination?: { page: number; limit: number; total: number };
  servicesPagination?: { page: number; limit: number; total: number };
  sparePagination?: { page: number; limit: number; total: number };
  currentPage: number;
  handlePageChange: (newPage: number) => void;
  listingsPerPage: number;
}
