export interface MobileChromePolicy {
  accountHeader?: boolean;
  showFooter: boolean;
  showMobileBottomNav: boolean;
  showBottomActionsBar: boolean;
  showContextActionBar: boolean;
  showStickySearch: boolean;
  showMobileSearch: boolean;
  showMobileLocation: boolean;
  hasAnyBottomNav: boolean;
}

const DEFAULT_POLICY: MobileChromePolicy = {
  showFooter: true,
  showMobileBottomNav: true,
  showBottomActionsBar: true,
  showContextActionBar: false,
  showStickySearch: false,
  showMobileSearch: true,
  showMobileLocation: true,
  hasAnyBottomNav: true,
};

const STICKY_SEARCH_PREFIXES = ["/search", "/category"];
const LISTING_DETAIL_PREFIXES = ["/ads/", "/services/", "/spare-part-listings/", "/listings/"];

function isChatRoute(pathname?: string | null): boolean {
  return (
    pathname === "/chat" ||
    Boolean(pathname?.startsWith("/chat/"))
  );
}

export function getMobileChromePolicy(pathname?: string | null): MobileChromePolicy {
  if (!pathname) return DEFAULT_POLICY;

  const account = pathname === "/account" || pathname.startsWith("/account/");
  const accountHeader = account && !pathname.startsWith("/account/messages/") && pathname !== "/account/business/apply";
  if (account || pathname.startsWith("/admin") || isChatRoute(pathname)) {
    return {
      accountHeader,
      showFooter: false,
      showMobileBottomNav: accountHeader,
      showBottomActionsBar: false,
      showContextActionBar: false,
      showStickySearch: false,
      showMobileSearch: false,
      showMobileLocation: false,
      hasAnyBottomNav: accountHeader,
    };
  }

  if (LISTING_DETAIL_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return {
      showFooter: true,
      showMobileBottomNav: false,
      showBottomActionsBar: true,
      showContextActionBar: true,
      showStickySearch: false,
      showMobileSearch: false,
      showMobileLocation: true,
      hasAnyBottomNav: true,
    };
  }

  if (
    pathname === "/post-ad" ||
    pathname.startsWith("/edit-ad") ||
    pathname === "/post-service" ||
    pathname.startsWith("/edit-service") ||
    pathname === "/post-spare-part-listing" ||
    pathname.startsWith("/edit-spare-part")
  ) {
    return {
      showFooter: false,
      showMobileBottomNav: false,
      showBottomActionsBar: false,
      showContextActionBar: false,
      showStickySearch: false,
      showMobileSearch: false,
      showMobileLocation: false,
      hasAnyBottomNav: false,
    };
  }

  if (STICKY_SEARCH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return {
      showFooter: true,
      showMobileBottomNav: true,
      showBottomActionsBar: true,
      showContextActionBar: false,
      showStickySearch: true,
      showMobileSearch: true,
      showMobileLocation: true,
      hasAnyBottomNav: true,
    };
  }

  return DEFAULT_POLICY;
}
