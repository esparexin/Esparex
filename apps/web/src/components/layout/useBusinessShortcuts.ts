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
            },
            {
                id: "service",
                label: "Post Service",
                href: "/post-service",
                icon: Wrench,
            },
        ] : []),
        {
            id: "smart-alert",
            label: "Create Smart Alert",
            icon: Bell,
            onClick: () => {
                openSmartAlertModal({ autoFocusCategory: true });
            },
        },
    ];

    if (!policy.showMobileBottomNav) return null;

    return { isOpen, setIsOpen, actions };
}
