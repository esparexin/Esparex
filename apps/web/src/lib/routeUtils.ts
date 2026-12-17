import { STATIC_PAGE_ROUTE_MAP, type UserPage } from './pageRoutes';
export { ROUTES, type UserPage } from './pageRoutes';
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";

export type SellerType = "business" | "individual";

export type AdDetailNavigateFn = (
    page: UserPage,
    adId?: string | number,
    category?: string,
    sellerIdOrBusinessId?: string,
    serviceId?: string,
    sellerId?: string,
    sellerType?: SellerType
) => void;

/**
 * Route Utilities for Web Application
 * Single Source of Truth for wizard route detection and navigation helpers.
 */
export function isWizardPathname(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith("/post-ad") ||
    pathname.startsWith("/post-service") ||
    pathname.startsWith("/post-spare-part-listing") ||
    pathname.startsWith("/edit-ad") ||
    pathname.startsWith("/edit-service") ||
    pathname.startsWith("/edit-spare-part") ||
    pathname.startsWith("/business/edit") ||
    pathname === "/account/business/apply"
  );
}

export const PROTECTED_USER_PAGE_KEYS = [
    "account",               // protects all /account/* paths via startsWith
    "post-ad",
    "profile",
    "profile-settings",
    "profile-settings-business",
    "business-edit",
    "edit-business",
    "my-ads",
    "my-services",
    "services",
    "saved-ads",
    "messages",
    "notifications",
    "purchases",
    "business-register",
    "business-entry",
    "my-business",
    "edit-ad",
    "edit-service",
    "edit-spare-part",
    "post-service",
] as const;

const PROTECTED_PAGE_ROUTE_OVERRIDES: Partial<Record<UserPage, string>> = {
    "edit-ad": "/edit-ad",
    "edit-service": "/edit-service",
    "edit-spare-part": "/edit-spare-part",
};

export const PROTECTED_ROUTE_PREFIXES = Object.freeze(
    Array.from(
        new Set(
            PROTECTED_USER_PAGE_KEYS
                .map((page) => PROTECTED_PAGE_ROUTE_OVERRIDES[page] || STATIC_PAGE_ROUTE_MAP[page] || "")
                .filter((route): route is string => route.length > 0)
                .map((route) => route.split("?")[0] || route)
        )
    )
);

const PROTECTED_USER_PAGE_KEY_SET = new Set<string>(PROTECTED_USER_PAGE_KEYS);
const normalizePathname = (pathname: string): string => pathname.split("?")[0] || pathname;

export const isProtectedPath = (pathname: string): boolean => {
    const normalized = normalizePathname(pathname);
    return PROTECTED_ROUTE_PREFIXES.some((route) => normalized.startsWith(route));
};

export const isProtectedUserPage = (page?: UserPage): boolean => {
    if (!page) return false;
    return PROTECTED_USER_PAGE_KEY_SET.has(page);
};

/**
 * 🗺️ CENTRAL ROUTE MAPPING
 * Maps abstract UserPage keys to physical Next.js routes.
 * Always use this instead of hardcoded strings in navigateTo functions.
 */
export const getPageRoute = (
    page: UserPage,
    params?: {
        adId?: string | number,
        serviceId?: string | number,
        partId?: string | number,
        businessId?: string | number,
        businessSlug?: string,
        sellerId?: string | number,
        sellerSlug?: string,
        sellerType?: SellerType,
        category?: string,
        slug?: string
    }
): string => {
    const staticRoute = STATIC_PAGE_ROUTE_MAP[page];
    if (staticRoute) {
        return staticRoute;
    }

    switch (page) {
        case "category": return params?.category ? `/category/${params.category}` : "/search";
        case "ad-detail":
            return buildPublicListingDetailRoute({
                listingType: "ad",
                id: params?.adId,
                slug: params?.slug,
            });
        case "public-profile":
            if (params?.sellerType === "individual" && params?.sellerId) {
                const sellerId = String(params.sellerId);
                const sellerSlug = (params.sellerSlug || "").trim();
                const sellerParam = sellerSlug
                    ? `${sellerSlug}-${sellerId}`
                    : sellerId;
                return `/seller/${encodeURIComponent(sellerParam)}`;
            }
            if (params?.businessSlug) {
                return `/business/${encodeURIComponent(String(params.businessSlug))}`;
            }
            return params?.businessId
                ? `/business/${encodeURIComponent(String(params.businessId))}`
                : "/account/business";
        case "edit-ad": return params?.adId ? `/edit-ad/${params.adId}` : "/account/ads";
        case "edit-service":
            return params?.serviceId
                ? `/edit-service/${params.serviceId}`
                : (params?.adId ? `/edit-service/${params.adId}` : "/account/services");
        case "edit-spare-part":
            return params?.partId
                ? `/edit-spare-part/${params.partId}`
                : (params?.adId ? `/edit-spare-part/${params.adId}` : "/account/spare-parts");

        case "post-service":
            return "/post-service";

        case "service-detail":
            return buildPublicListingDetailRoute({
                listingType: "service",
                id: params?.serviceId,
                slug: params?.slug,
            });

        case "spare-part-listing":
            return buildPublicListingDetailRoute({
                listingType: "spare_part",
                id: params?.partId ?? params?.adId,
                slug: params?.slug,
            });

        default:
            throw new Error(`[routeUtils] Unmapped UserPage route key: ${page}`);
    }
};

/** Keep the existing detail callback at the UI boundary. Both routers use the same page parameters. */
export function resolveDetailNavigation(args: Parameters<AdDetailNavigateFn>): string {
    const [page, adId, category, businessId, serviceId, sellerId, sellerType] = args;
    return getPageRoute(page, {
        adId, category, businessId, businessSlug: businessId, serviceId, sellerId, sellerType,
    });
}
