"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Wrench, CircuitBoard, Bell } from "@esparex/ui";
import { useAuth } from "@/context/AuthContext";
import { isApprovedBusiness } from "@/guards/businessGuards";
import { useSmartAlertModal } from "@/context/SmartAlertModalContext";
import { getMobileChromePolicy } from "@/lib/mobile/chromePolicy";

export function useBusinessShortcuts() {

    const { user, status } = useAuth();
    const { openSmartAlertModal } = useSmartAlertModal();
    const pathname = usePathname();
    const policy = getMobileChromePolicy(pathname);
    const [isOpen, setIsOpen] = useState(false);

    // Collapse on every navigation
    useEffect(() => {
        void (async () => { setIsOpen(false); })();
    }, [pathname]);

    // Only for authenticated users
    if (status !== "authenticated" || !user) return null;

    const isApproved = isApprovedBusiness(user);

    // Dynamic actions based on role and business verification status
    const actions = [
        ...(isApproved ? [
            {
                id: "spare-part",
                label: "Post Spare Part",
                href: "/post-spare-part-listing",
                icon: CircuitBoard,
                bg: "bg-primary text-primary-foreground hover:bg-primary/90",
            },
            {
                id: "service",
                label: "Post Service",
                href: "/post-service",
                icon: Wrench,
                bg: "bg-primary text-primary-foreground hover:bg-primary/90",
            },
        ] : []),
        {
            id: "smart-alert",
            label: "Create Smart Alert",
            icon: Bell,
            bg: "bg-primary text-primary-foreground hover:bg-primary/90",
            onClick: () => {
                openSmartAlertModal({ autoFocusCategory: true });
            },
        },
    ];

    // Hide while the user is actively on creation / editing pages or account / chat / admin dashboards
    if (
        pathname?.startsWith("/post-service") ||
        pathname?.startsWith("/post-spare-part-listing") ||
        pathname?.startsWith("/post-ad") ||
        pathname?.startsWith("/edit-service") ||
        pathname?.startsWith("/edit-spare-part") ||
        pathname?.startsWith("/edit-ad") ||
        pathname?.startsWith("/account") ||
        pathname?.startsWith("/chat") ||
        pathname?.startsWith("/admin")
    ) {
        return null;
    }

    // When a tall context action bar is present (e.g., listing-detail owner
    // actions ~6-7rem tall), hide the FAB entirely. Offsetting is fragile;
    // the bar occupies the bottom chrome and the FAB would overlap it.
    if (policy.showContextActionBar) {
        return null;
    }

    const mobileBottomOffset = policy.hasAnyBottomNav
        ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
        : "bottom-[calc(1.5rem+env(safe-area-inset-bottom))]";

    return { isOpen, setIsOpen, actions, mobileBottomOffset };
}
