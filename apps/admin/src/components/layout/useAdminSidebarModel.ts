"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminSidebarCounts } from "@/hooks/useAdminSidebarCounts";
import { ADMIN_NAV_MODULES } from "./adminNavigation";
import { isSuperAdminRole } from "@esparex/shared";

type AdminSidebarProps = {
    isMobileOpen: boolean;
    setIsMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
    isMinified: boolean;
    setIsMinified: React.Dispatch<React.SetStateAction<boolean>>;
};

export function useAdminSidebarModel({ isMobileOpen, setIsMobileOpen, isMinified, setIsMinified }: AdminSidebarProps) {

    const { admin } = useAdminAuth();
    const counts = useAdminSidebarCounts();

    const hasAccess = useCallback((roles: string[]) => {
        if (!admin) return false;
        if (roles.includes("all")) return true;
        if (isSuperAdminRole(admin.role) || admin.role === "superAdmin") return true;
        if (admin.role === "admin" && roles.includes("admin")) return true;
        if (admin.role === "moderator" && roles.includes("moderator")) return true;
        return false;
    }, [admin]);

    useEffect(() => {
        // responsive-exception: resize-driven drawer/inert state (dynamic behavior + a11y focus containment).
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setIsMobileOpen(false);
            }
            if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
                setIsMinified(true);
            }
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [setIsMobileOpen, setIsMinified]);

    const sidebarRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const el = sidebarRef.current;
        if (!el) return;
        if (isMobileOpen) {
            el.removeAttribute("inert");
        } else {
            // Apply inert on mobile view when closed
            // responsive-exception: viewport-gated inert for keyboard containment (a11y requirement).
            if (window.innerWidth < 1024) {
                el.setAttribute("inert", "");
            } else {
                el.removeAttribute("inert");
            }
        }
    }, [isMobileOpen]);

    const visibleModules = useMemo(
        () => ADMIN_NAV_MODULES.filter((item) => hasAccess(item.roles)),
        [hasAccess]
    );

    return {
        isMobileOpen, setIsMobileOpen, isMinified, setIsMinified, admin, counts, sidebarRef,
        visibleModules,
    };
}
