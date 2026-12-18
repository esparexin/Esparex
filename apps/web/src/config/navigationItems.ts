import type { LucideIcon } from "@esparex/ui";
import { Bell, Building2, MessageSquare, User as UserIcon, Heart, Home, Package, Search, Settings, CreditCard, ShoppingBag } from "@esparex/ui";
import { type UserPage } from "@/lib/routeUtils";

export type NavigationRole = "guest" | "user" | "business";

export type NavigationSurface = "profile-dropdown" | "mobile-drawer" | "mobile-bottom-nav";

type NavigationSection = "main" | "account";

export interface WebNavigationItem {
  id: string;
  label: string;
  slug: string;
  icon: LucideIcon;
  roles: NavigationRole[];
  showIn: NavigationSurface[];
  section: NavigationSection;
  page?: UserPage;
  href?: string;
}

export const BASE_NAVIGATION: WebNavigationItem[] = [
  {
    id: "home",
    label: "Home",
    slug: "home",
    icon: Home,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-drawer", "mobile-bottom-nav"],
    section: "main",
    page: "home",
    href: "/",
  },
  {
    id: "browse",
    label: "Browse Ads",
    slug: "browse-ads",
    icon: Search,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-drawer"],
    section: "main",
    page: "browse",
  },
  {
    id: "search",
    label: "Search",
    slug: "search",
    icon: Search,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-bottom-nav"],
    section: "main",
    href: "/search",
  },
  {
    id: "profile",
    label: "Account",
    slug: "profile",
    icon: UserIcon,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    section: "account",
    page: "profile",
  },
  {
    id: "my-listings",
    label: "My Listings",
    slug: "my-ads",
    icon: Package,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    page: "my-ads",
  },
  {
    id: "messages",
    label: "Messages",
    slug: "messages",
    icon: MessageSquare,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    page: "messages",
  },
  {
    id: "favorites",
    label: "Saved Ads",
    slug: "saved-ads",
    icon: Heart,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    page: "saved-ads",
  },
  {
    id: "smart-alerts",
    label: "Smart Alerts",
    slug: "smart-alerts",
    icon: Bell,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    href: "/account/alerts",
  },
  {
    id: "wallet",
    label: "Wallet",
    slug: "my-wallet",
    icon: CreditCard,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    href: "/account/wallet",
  },
  {
    id: "plans",
    label: "Plans",
    slug: "plans-payments",
    icon: ShoppingBag,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    href: "/account/plans",
  },
  {
    id: "business-hub",
    label: "Business",
    slug: "business",
    icon: Building2,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    page: "business-register",
  },
  {
    id: "settings",
    label: "Settings",
    slug: "profile-settings",
    icon: Settings,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "mobile-drawer"],
    section: "account",
    page: "profile-settings",
  },
  {
    id: "bottom-nav-profile",
    label: "Account",
    slug: "account-profile",
    icon: Settings,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-bottom-nav"],
    section: "account",
    href: "/account/profile",
  },
];
