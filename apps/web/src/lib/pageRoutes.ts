import { buildPublicBrowseRoute } from "@/lib/publicBrowseRoutes";

export type UserPage =
    | "home"
    | "browse"
    | "browse-service-listings"
    | "browse-spare-part-listings"
    | "category"
    | "post-ad"
    | "business-register"  // Business registration page
    | "ad-detail"
    | "login"
    | "my-ads"
    | "saved-ads"
    | "messages"
    | "public-profile"  // Canonical public profile route for sellers and businesses
    | "profile"
    | "profile-settings"
    | "profile-settings-business"
    | "smart-alerts"
    | "service-detail"
    | "my-business"
    | "my-services"  // My services page
    | "services"     // Alias for my-services
    | "spare-parts"  // My spare parts page
    | "purchases"
    | "edit-ad"  // Edit ad page
    | "edit-service"  // Edit service page
    | "edit-spare-part"  // Edit spare part listing page
    | "edit-business"  // Edit business profile page
    | "business-edit"  // Edit business profile page (alias)
    | "post-service"  // Service posting form
    | "faq"  // FAQ / Help Center page
    | "safety-tips"  // Safety Tips page
    | "business-entry" // Canonical business entry point
    | "post-spare-part-listing" // Canonical spare part creation
    | "spare-part-listing" // Canonical spare part gallery view

    | "notifications" // Notifications page

    // Static Pages
    | "about"
    | "contact"
    | "careers"
    | "press"
    | "partner"
    | "sitemap"
    | "how-it-works"
    | "report-problem"
    | "terms"
    | "privacy"
    | "cookie-policy"
    | "refund-policy"
    | "verification-policy"
    | "post-ad-rules"
    | "restricted-items"
    | "how-to-post-ad"
    | "how-to-create-service"
    | "how-to-sell-parts"
    | "ad-quality-checklist"
    | "pricing-guide"
    | "photo-guidelines"
    | "avoiding-scams"
    | "business-registration-guide"
    | "business-profile-setup"
    | "business-rules"
    | "payments-billing"
    | "payment-methods"
    | "gst-invoice"
    | "spotlight-pricing"
    | "ad-packs"
    | "general-faq"
    | "buyer-faq"
    | "seller-faq"
    | "business-faq"
    | "payments-faq"
    | "security-faq"
    | "account-faq"
    | "smart-alerts-guide"
    | "plans-payments"
    | "my-wallet"
    | "account";  // /account root — protects all /account/* paths

export const ROUTES = {
    HOME: "home",
    BROWSE: "browse",
    BROWSE_SERVICES: "browse-service-listings",
    BROWSE_SPARE_PARTS: "browse-spare-part-listings",
    CATEGORY: "category",
    POST_AD: "post-ad",
    LOGIN: "login",
    AD_DETAIL: "ad-detail",
    SAVED_ADS: "saved-ads",
    MESSAGES: "messages",
    PROFILE_SETTINGS: "profile-settings",
    PUBLIC_PROFILE: "public-profile",
    EDIT_AD: "edit-ad",
    EDIT_SERVICE: "edit-service",
    EDIT_SPARE_PART: "edit-spare-part",
    EDIT_BUSINESS: "business-edit",
} as const satisfies Record<string, UserPage>;


export const STATIC_PAGE_ROUTE_MAP: Partial<Record<UserPage, string>> = {
    home: "/",
    browse: buildPublicBrowseRoute({ type: "ad" }),
    "browse-service-listings": buildPublicBrowseRoute({ type: "service" }),
    "browse-spare-part-listings": buildPublicBrowseRoute({ type: "spare_part" }),
    "post-ad": "/post-ad",
    login: "/?login=true",
    // ── /account/* namespace (SSOT for all private account pages) ──
    account: "/account",
    "my-ads": "/account/ads",
    "my-services": "/account/services",
    services: "/account/services",
    "spare-parts": "/account/spare-parts",
    "saved-ads": "/account/saved",
    messages: "/account/messages",
    profile: "/account/profile",
    "profile-settings": "/account/settings",
    "profile-settings-business": "/business/edit",
    "business-edit": "/business/edit",
    "edit-business": "/business/edit",
    "business-entry": "/account/business",
    "my-business": "/account/business",
    "business-register": "/account/business/apply",
    purchases: "/account/purchases",
    // Historic alias key: no physical /notifications route exists (see sitemap FORBIDDEN
    // + robots Disallow). Canonical notifications surface is /account/alerts.
    notifications: "/account/alerts",
    "post-spare-part-listing": "/post-spare-part-listing",
    about: "/about",
    faq: "/faq",
    contact: "/contact",
    terms: "/terms",
    privacy: "/privacy",
    "safety-tips": "/safety-tips",
    "how-it-works": "/how-it-works",
    sitemap: "/site-map",
    "plans-payments": "/account/plans",
    "my-wallet": "/account/wallet",
    "smart-alerts": "/account/alerts",
    careers: "/faq",
    press: "/faq",
    partner: "/faq",
    "report-problem": "/contact",
    "cookie-policy": "/privacy",
    "refund-policy": "/terms",
    "verification-policy": "/faq",
    "post-ad-rules": "/faq",
    "restricted-items": "/faq",
    "how-to-post-ad": "/faq",
    "how-to-create-service": "/faq",
    "how-to-sell-parts": "/faq",
    "ad-quality-checklist": "/faq",
    "pricing-guide": "/faq",
    "photo-guidelines": "/faq",
    "avoiding-scams": "/safety-tips",
    "business-registration-guide": "/faq",
    "business-profile-setup": "/faq",
    "business-rules": "/faq",
    "payments-billing": "/account/plans",
    "payment-methods": "/account/plans",
    "gst-invoice": "/account/plans",
    "spotlight-pricing": "/account/plans",
    "ad-packs": "/account/plans",
    "general-faq": "/faq",
    "buyer-faq": "/faq",
    "seller-faq": "/faq",
    "business-faq": "/faq",
    "payments-faq": "/faq",
    "security-faq": "/faq",
    "account-faq": "/faq",
    "smart-alerts-guide": "/account/alerts",
};
