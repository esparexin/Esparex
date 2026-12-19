"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@esparex/ui";
import type { User } from "@esparex/contracts";

import { NotificationBellDropdown } from "@/components/user/NotificationBellDropdown";
import { HeaderAccountMenu } from "./HeaderAccountMenu";
import { HeaderBusinessButton } from "./HeaderBusinessButton";
import {
  getNavigationItems,
  getNavigationSections,
  type ResolvedNavigationItem,
} from "@/config/navigation";
import { usePostAdNavigation } from "@/hooks/usePostAdNavigation";
import { normalizeBusinessStatus } from "@/lib/status/statusNormalization";
import { canRegisterBusiness, isApprovedBusiness } from "@/guards/businessGuards";
import { toSafeImageSrc } from "@/lib/image/imageUrl";
import type { NotificationResponse } from "@/lib/api/user/notifications";
import type { UserPage } from "@/lib/routeUtils";

export interface HeaderActionsProps {
  isMounted: boolean;
  isAuthLoading: boolean;
  isLoggedIn: boolean;
  user?: User | null;
  onLogout?: () => void;
  onShowLogin?: () => void;
  navigateTo: (page: UserPage) => void;
  notificationsData?: NotificationResponse;
  unreadCount: number;
  onRefreshNotifications: () => Promise<unknown>;
}

/**
 * Header action cluster: business CTA, notification bell, account menu,
 * post-ad button (and login CTA when logged out).
 *
 * Rendered by the single responsive `Header` inside its desktop breakpoint
 * container — a sub-section of the one header instance, not a competing
 * viewport implementation.
 */
export function HeaderActions({
  isMounted,
  isAuthLoading,
  isLoggedIn,
  user = null,
  onLogout = () => {},
  onShowLogin,
  navigateTo,
  notificationsData,
  unreadCount,
  onRefreshNotifications,
}: HeaderActionsProps) {
  const router = useRouter();

  const businessStatus = normalizeBusinessStatus(user?.businessStatus, "none");
  const isBusinessLive = Boolean(user && isApprovedBusiness(user));
  const shouldShowPendingReview = businessStatus === "pending" && Boolean(user?.businessId);
  const canRegister = Boolean(user && canRegisterBusiness(user));
  const safeProfilePhoto = useMemo(
    () => toSafeImageSrc(user?.profilePhoto, ""),
    [user?.profilePhoto]
  );

  const { isBackendUp, handlePostAdClick } = usePostAdNavigation({
    isLoggedIn,
    onShowLogin,
    navigateTo: (path) => {
      navigateTo(path as UserPage);
    },
  });

  const { account: profileMenuItems } = getNavigationSections(
    getNavigationItems("profile-dropdown", { isLoggedIn, user: user ?? null })
  );

  const handleMenuItemClick = (item: ResolvedNavigationItem) => {
    if (item.href) {
      void router.push(item.href);
      return;
    }
    if (item.page) {
      navigateTo(item.page);
    }
  };

  return (
    <div className="ml-auto flex min-w-56 items-center justify-end gap-1 lg:min-w-60 lg:gap-3 xl:min-w-96">
      {!isMounted || isAuthLoading ? (
        <>
          <div className="hidden lg:flex h-9 w-16 rounded-xl bg-muted animate-pulse border border-border" aria-hidden="true" />
          <div className="h-9 w-9 rounded-full bg-muted animate-pulse border border-border" aria-hidden="true" />
        </>
      ) : isLoggedIn ? (
        <>
          <HeaderBusinessButton
            isBusinessLive={isBusinessLive}
            shouldShowPendingReview={shouldShowPendingReview}
            canRegister={canRegister}
            businessStatus={businessStatus}
            onNavigate={navigateTo}
          />
          <NotificationBellDropdown
            notificationsData={notificationsData}
            unreadCount={unreadCount}
            onRefresh={onRefreshNotifications}
            variant="desktop"
          />
          <HeaderAccountMenu
            user={user}
            safeProfilePhoto={safeProfilePhoto}
            profileMenuItems={profileMenuItems}
            onMenuItemClick={handleMenuItemClick}
            onLogout={onLogout}
          />
        </>
      ) : (
        <Button variant="ghost" size="sm" onClickCapture={focusSheetTrigger} onClick={onShowLogin} className="cursor-pointer">
          Login
        </Button>
      )}

      <Button
        size="sm"
        onClick={handlePostAdClick}
        disabled={!isBackendUp}
        className="h-11 rounded-full px-3 shadow-sm transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        title={!isBackendUp ? "Service temporarily unavailable" : "Post a new ad"}
      >
        Post Ad
      </Button>
    </div>
  );
}
