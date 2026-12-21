"use client";

import { canManageNotifications, isSuperAdminRole } from "@esparex/shared";
import type { AdminUser } from "@/types/admin";
import type { LucideIcon } from "@esparex/ui";
import {
    BarChart3, Bell, LayoutDashboard, Layers, MapPin, MessageSquare, Settings,
    ShieldCheck, ShieldAlert, Users, Tag, List, Cpu, Mail,
} from "@esparex/ui";

export type AdminModuleKey =
    | "dashboard"
    | "users"
    | "ads"
    | "services"
    | "parts"
    | "businessMaster"
    | "reports"
    | "notifications"
    | "emailTemplates"
    | "chatModeration"
    | "analytics"
    | "administration"
    | "settings"
    | "masterData"
    | "partsCatalog"
    | "locations"
    | "catalogRequests"
    | "googleAds"
    | "aiConfig";

export type AdminModuleItem = {
    key: AdminModuleKey;
    label: string;
    icon: LucideIcon;
    href: string;
    roles: string[];
    section?: string;
    counterKey?: "ads" | "reports" | "businesses" | "services";
    aliases?: string[];
};

export const ADMIN_NAV_MODULES: AdminModuleItem[] = [
    {
        key: "dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/dashboard",
        roles: ["all"],
        aliases: [],
    },
    {
        key: "ads",
        label: "Listings",
        icon: Tag,
        href: "/ads?status=pending",
        roles: ["admin", "superAdmin", "moderator"],
        section: "Inventory",
        counterKey: "ads",
        aliases: ["/ads", "/services", "/spare-parts"],
    },
    {
        key: "businessMaster",
        label: "Business Master",
        icon: ShieldAlert,
        href: "/businesses",
        roles: ["admin", "superAdmin", "moderator"],
        section: "Directory",
        counterKey: "businesses",
        aliases: ["/businesses", "/business-requests"],
    },
    {
        key: "reports",
        label: "Reports",
        icon: List,
        href: "/reports?status=open",
        roles: ["admin", "superAdmin", "moderator"],
        section: "Inventory",
        counterKey: "reports",
        aliases: ["/reports"],
    },
    {
        key: "masterData",
        label: "Device Catalog",
        icon: Layers,
        href: "/categories",
        roles: ["admin", "superAdmin"],
        section: "Master Data",
        aliases: [
            "/categories",
            "/brands",
            "/models",
            "/screen-sizes",
            "/service-types",
            "/catalog-requests",
            "/spare-parts-catalog",
        ],
    },
    {
        key: "locations",
        label: "Locations",
        icon: MapPin,
        href: "/locations",
        roles: ["admin", "superAdmin"],
        section: "Master Data",
        aliases: ["/locations", "/locations/analytics", "/locations/geofences"],
    },
    {
        key: "users",
        label: "User Management",
        icon: Users,
        href: "/users",
        roles: ["admin", "superAdmin", "moderator"],
        section: "Management",
        aliases: ["/users"],
    },
    {
        key: "notifications",
        label: "Notifications",
        icon: Bell,
        href: "/notifications",
        roles: ["admin", "superAdmin"],
        section: "Management",
        aliases: ["/notifications", "/smart-alerts"],
    },
    {
        key: "emailTemplates",
        label: "Email Templates",
        icon: Mail,
        href: "/email-templates",
        roles: ["admin", "superAdmin"],
        section: "Management",
        aliases: ["/email-templates"],
    },
    {
        key: "chatModeration",
        label: "Chat Moderation",
        icon: MessageSquare,
        href: "/chat",
        roles: ["admin", "superAdmin"],
        section: "Management",
        aliases: ["/chat"],
    },
    {
        key: "analytics",
        label: "Plans & Invoices",
        icon: BarChart3,
        section: "Management",
        href: "/plans",
        roles: ["admin", "superAdmin"],
        aliases: ["/finance", "/plans", "/business-plans", "/invoices", "/revenue"],

    },
    {
        key: "googleAds",
        label: "Google Ads",
        icon: Tag,
        href: "/google-ads",
        roles: ["admin", "superAdmin"],
        section: "Management",
        aliases: ["/google-ads"],
    },
    {
        key: "administration",
        label: "Admin User Management",
        icon: ShieldCheck,
        href: "/admin-users",
        roles: ["superAdmin"],
        section: "System",
        aliases: ["/admin-users", "/admin-sessions", "/security/audit", "/api-keys"],
    },
    {
        key: "settings",
        label: "Settings",
        icon: Settings,
        href: "/settings",
        roles: ["superAdmin"],
        section: "System",
        aliases: ["/settings"],
    },
    {
        key: "aiConfig",
        label: "AI Configuration",
        icon: Cpu,
        href: "/ai-config",
        roles: ["superAdmin", "admin"],
        section: "System",
        aliases: ["/ai-config"],
    },
];

export function getAdminModuleByPath(pathname: string): AdminModuleItem | undefined {
    return ADMIN_NAV_MODULES.find((item) =>
        [item.href.split("?")[0], ...(item.aliases || [])].some((candidate) =>
            pathname === candidate || pathname.startsWith(`${candidate}/`)
        )
    );
}

export function visibleAdminModules(admin: AdminUser | null) {
    if (!admin) return [];
    return ADMIN_NAV_MODULES.filter(({ key, roles }) => {
        if (key === "notifications") return canManageNotifications(admin);
        return roles.includes("all") || isSuperAdminRole(admin.role) || roles.includes(admin.role);
    });
}
