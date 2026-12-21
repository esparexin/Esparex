"use client";
import { useEffect } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminSidebarCounts } from "@/hooks/useAdminSidebarCounts";
import { visibleAdminModules } from "./adminNavigation";
import { breakpoints } from "@esparex/design-tokens";

type AdminSidebarProps = {
    isMobileOpen: boolean;
    setIsMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
    isMinified: boolean;
    setIsMinified: React.Dispatch<React.SetStateAction<boolean>>;
};

export function useAdminSidebarModel({ isMobileOpen, setIsMobileOpen, isMinified, setIsMinified }: AdminSidebarProps) {

    const { admin } = useAdminAuth();
    const counts = useAdminSidebarCounts();

    useEffect(() => {
        // responsive-exception: resize-driven drawer/inert state (dynamic behavior + a11y focus containment).
        const handleResize = () => {
            if (window.matchMedia(`(min-width: ${breakpoints.lg})`).matches) {
                setIsMobileOpen(false);
            }
            if (window.matchMedia(`(min-width: ${breakpoints.lg}) and (width < ${breakpoints.xl})`).matches) {
                setIsMinified(true);
            }
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [setIsMobileOpen, setIsMinified]);

    return {
        isMobileOpen, setIsMobileOpen, isMinified: !isMobileOpen && isMinified, setIsMinified, admin, counts,
        visibleModules: visibleAdminModules(admin),
    };
}
