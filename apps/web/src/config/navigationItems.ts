import type { LucideIcon } from "@esparex/ui";
import { Bell, Building2, MessageSquare, User as UserIcon, Heart, Home, Package, Settings, CreditCard, ShoppingBag } from "@esparex/ui";
import { type UserPage } from "@/lib/routeUtils";

export type NavigationRole = "guest" | "user" | "business";

export type NavigationSurface = "profile-dropdown" | "mobile-bottom-nav" | "listing-shortcuts";

export interface WebNavigationItem {
  id: string;
  label: string;
  icon: LucideIcon;
  roles: NavigationRole[];
  showIn: NavigationSurface[];
  page: UserPage;
}

export const BASE_NAVIGATION: WebNavigationItem[] = [
  {
    id: "home",
    label: "Home",
    icon: Home,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-bottom-nav"],
    page: "home",
  },
  {
    id: "profile",
    label: "View and edit profile",
    icon: UserIcon,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "profile",
  },
  {
    id: "my-listings",
    label: "My Listings",
    icon: Package,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "my-ads",
  },
  {
    id: "messages",
    label: "Messages",
    icon: MessageSquare,
    roles: ["guest", "user", "business"],
    showIn: ["profile-dropdown", "mobile-bottom-nav"],
    page: "messages",
  },
  {
    id: "favorites",
    label: "Saved Ads",
    icon: Heart,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "saved-ads",
  },
  {
    id: "smart-alerts",
    label: "Smart Alerts",
    icon: Bell,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "smart-alerts",
  },
  {
    id: "wallet",
    label: "Wallet",
    icon: CreditCard,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "my-wallet",
  },
  {
    id: "plans",
    label: "Plans",
    icon: ShoppingBag,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "plans-payments",
  },
  {
    id: "business-hub",
    label: "Business",
    icon: Building2,
    roles: ["user", "business"],
    showIn: ["profile-dropdown", "listing-shortcuts"],
    page: "business-register",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    roles: ["user", "business"],
    showIn: ["profile-dropdown"],
    page: "profile-settings",
  },
  {
    id: "bottom-nav-profile",
    label: "Account",
    icon: UserIcon,
    roles: ["guest", "user", "business"],
    showIn: ["mobile-bottom-nav"],
    page: "profile",
  },
];
