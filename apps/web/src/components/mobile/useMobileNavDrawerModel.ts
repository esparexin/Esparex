"use client";
import { useState, useMemo } from "react";
import { useMobileNavDrawer } from "./MobileNavDrawerProvider";
import { toSafeImageSrc, DEFAULT_IMAGE_PLACEHOLDER } from "@/lib/image/imageUrl";
import { useRouter } from "next/navigation";
import { getNavigationItems, getNavigationSections, type ResolvedNavigationItem } from "@/config/navigation";
import type { User } from "@esparex/contracts";
import type { UserPage } from "@/lib/routeUtils";

interface MobileNavDrawerProps {
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  user: User | null;
  onShowLogin: () => void;
  onLogout: () => void;
  navigateTo: (page: UserPage) => void;
}

export function useMobileNavDrawerModel({
  isLoggedIn,
  isAuthLoading,
  user,
  onShowLogin,
  onLogout,
  navigateTo,
}: MobileNavDrawerProps) {

  const router = useRouter();
  const { isOpen, setIsOpen, close } = useMobileNavDrawer();

  const [imgErrPhoto, setImgErrPhoto] = useState<string | null>(null);
  const safeProfilePhoto = useMemo(
    () => toSafeImageSrc(user?.profilePhoto, ""),
    [user?.profilePhoto]
  );
  const hasValidPhoto = Boolean(safeProfilePhoto && imgErrPhoto !== safeProfilePhoto);
  const avatarSrc = hasValidPhoto ? safeProfilePhoto : DEFAULT_IMAGE_PLACEHOLDER;

  const handleNav = (page: UserPage) => {
    navigateTo(page);
    close();
  };

  const drawerItems = getNavigationItems("mobile-drawer", { isLoggedIn, user });
  const { main: mainNavItems, account: accountNavItems } = getNavigationSections(drawerItems);
  const visibleDrawerItems = isLoggedIn ? accountNavItems : mainNavItems;

  const handleNavigationItemClick = (item: ResolvedNavigationItem) => {
    if (item.href) {
      void router.push(item.href);
      close();
      return;
    }
    if (item.page) {
      handleNav(item.page);
    }
  };

    return {
        isLoggedIn, isAuthLoading, user, onShowLogin, onLogout, router, isOpen, setIsOpen, close,
        setImgErrPhoto, safeProfilePhoto, hasValidPhoto, avatarSrc, visibleDrawerItems,
        handleNavigationItemClick,
    };
}
