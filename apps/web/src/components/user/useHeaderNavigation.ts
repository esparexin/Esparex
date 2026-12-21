"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { User } from "@esparex/contracts";
import { useMobileNavDrawer } from "@/components/mobile/MobileNavDrawerProvider";
import { useMounted } from "@esparex/shared";
import type { UserPage } from "@/lib/routeUtils";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";
import { useSharedHeaderLogic } from "@/components/user/hooks/useSharedHeaderLogic";
import { parsePublicBrowseParams } from "@/lib/publicBrowseRoutes";

export interface HeaderProps {
  currentPage?: string;
  navigateTo: (page: UserPage, adId?: number, category?: string, sellerIdOrBusinessId?: string, serviceId?: string, sellerId?: string, sellerType?: "business" | "individual") => void;
  isLoggedIn: boolean;
  isAuthLoading?: boolean;
  onLogout?: () => void;
  user?: User | null;
  onSearch?: (query: string) => void;
  onShowLogin?: () => void;
}

export function useHeaderNavigation({
  navigateTo, isLoggedIn, isAuthLoading = false, onLogout = () => {}, user = null, onSearch, onShowLogin,
}: HeaderProps) {

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMounted = useMounted();
  const { setIsOpen: setIsMobileDrawerOpen } = useMobileNavDrawer();

  const chromePolicy = getMobileChromePolicy(pathname);
  const browseParams = useMemo(() => parsePublicBrowseParams(searchParams), [searchParams]);

  const stickySearchLabel = useMemo(() => {
    const trimmedQuery = browseParams.q?.trim();
    if (trimmedQuery) return trimmedQuery;
    return browseParams.type === "service"
      ? "Browse services"
      : browseParams.type === "spare_part"
        ? "Browse spare parts"
        : "Browse ads";
  }, [browseParams.q, browseParams.type]);

  const shouldFetchHeaderNotifications =
    isLoggedIn &&
    !isAuthLoading &&
    !pathname.startsWith("/account/business/apply") &&
    !pathname.startsWith("/business/edit");

  const {
    notificationsData,
    notifUnreadCount,
    refetchNotifications,
    showLocationSelector,
    setShowLocationSelector,
    locationDropdownRef,
    resolvedHeaderLocation,
    searchQuery,
    setSearchQuery,
    showSearchDropdown,
    setShowSearchDropdown,
    searchRef,
    handleSearch,
    handleSearchSubmit,
    handleSearchFocus,
    searchItems,
    isRecent,
    clearSearchHistory,
  } = useSharedHeaderLogic({
    isLoggedIn,
    onSearch,
    initialQuery: browseParams.q,
    disableNotificationsFetch: !shouldFetchHeaderNotifications,
  });

  const [isMobileSearchEditing, setIsMobileSearchEditing] = useState(false);
  const [headerLocationQuery, setHeaderLocationQuery] = useState("");

  useEffect(() => {
    setShowLocationSelector(false);
    setShowSearchDropdown(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: resets transient UI state on route change
    setIsMobileSearchEditing(false);
  }, [pathname, setShowLocationSelector, setShowSearchDropdown]);

  const openMobileLocationSelector = useCallback(() => setShowLocationSelector(true), [setShowLocationSelector]);
  const handleCloseLocationOverlay = useCallback(() => {
    setShowLocationSelector(false);
    setHeaderLocationQuery("");
  }, [setShowLocationSelector]);

    return {
        navigateTo, isLoggedIn, isAuthLoading, onLogout, user, onShowLogin, isMounted,
        setIsMobileDrawerOpen, chromePolicy, browseParams, stickySearchLabel, notificationsData,
        notifUnreadCount, refetchNotifications, showLocationSelector, setShowLocationSelector,
        locationDropdownRef, resolvedHeaderLocation, searchQuery, setSearchQuery, showSearchDropdown,
        setShowSearchDropdown, searchRef, handleSearch, handleSearchSubmit, handleSearchFocus,
        searchItems, isRecent, clearSearchHistory, isMobileSearchEditing, setIsMobileSearchEditing,
        headerLocationQuery, setHeaderLocationQuery, openMobileLocationSelector,
        handleCloseLocationOverlay,
    };
}
