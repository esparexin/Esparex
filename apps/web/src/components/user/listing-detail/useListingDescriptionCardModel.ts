"use client";
import { useState, useRef } from "react";
import { type Ad } from "@/schemas/ad.schema";
import { cleanupListingDescription } from "@/lib/listings/descriptionCleanup";
import { extractSparePartItems } from "./ListingWorkingSparePartsTab";
import type { UserPage } from "@/lib/routeUtils";
import { resolveListingSparePartsCount } from "@/lib/listings/listingPresentation";

interface ListingDescriptionCardProps {
    ad: Ad;
    /** Listing domain type — drives which tabs are shown. Defaults to "ad". */
    listingType?: "ad" | "service" | "spare_part";
    navigateTo?: (
        page: UserPage,
        adId?: string | number,
        category?: string,
        sellerIdOrBusinessId?: string,
        serviceId?: string,
        sellerId?: string,
        sellerType?: "business" | "individual"
    ) => void;
}

// ── Tab definitions per listing domain ─────────────────────────────────────

/** Canonical tab set for General Ad listings */
export const TAB_KEYS = ["description", "repair-shops", "spare-parts"] as const;

export const SERVICE_TAB_KEYS = ["about-service", "service-centers"] as const;

export const SPARE_PART_TAB_KEYS = ["part-details", "repair-shops"] as const;

type TabKey =
    | typeof TAB_KEYS[number]
    | typeof SERVICE_TAB_KEYS[number]
    | typeof SPARE_PART_TAB_KEYS[number]
    | "description";

// ── Tab label map ────────────────────────────────────────────────────────────
export const TAB_LABELS: Record<TabKey, string> = {
    "repair-shops": "Repair Shops",
    "description": "Description",
    "spare-parts": "Working Spare Parts",
    "about-service": "About This Service",
    "service-centers": "Other Service Centers",
    "part-details": "Part Details",
};

export function useListingDescriptionCardModel({ ad, navigateTo, listingType = "ad" }: ListingDescriptionCardProps) {

    const isService = listingType === "service";
    const isSparePart = listingType === "spare_part";

    // Compute the correct tab set and default active tab for this listing domain.
    // Ad listings show Description → Repair Shops → Working Spare Parts.
    // Service listings show About This Service → Other Service Centers.
    // Spare Part listings show Part Details → Repair Shops.
    const tabKeys: readonly TabKey[] = isService
        ? SERVICE_TAB_KEYS
        : isSparePart
        ? SPARE_PART_TAB_KEYS
        : TAB_KEYS;

    const defaultTab = tabKeys[0] as TabKey;

    const [activeTab, setActiveTab] = useState<TabKey>(defaultTab);
    const sectionRef = useRef<HTMLElement>(null);
    const description = cleanupListingDescription(String(ad.description || ""));
    const sparePartItems = extractSparePartItems(ad);
    const sparePartsCount = resolveListingSparePartsCount(ad);

    const handleTabSelect = (tabKey: TabKey) => {
        setActiveTab(tabKey);
    };

    const handleTabKeyDown = (e: React.KeyboardEvent, currentTab: TabKey) => {
        const currentIndex = tabKeys.indexOf(currentTab);
        let nextIndex = currentIndex;

        if (e.key === "ArrowRight") {
            nextIndex = (currentIndex + 1) % tabKeys.length;
        } else if (e.key === "ArrowLeft") {
            nextIndex = (currentIndex - 1 + tabKeys.length) % tabKeys.length;
        } else if (e.key === "Home") {
            nextIndex = 0;
        } else if (e.key === "End") {
            nextIndex = tabKeys.length - 1;
        } else {
            return;
        }

        e.preventDefault();
        const nextTab = tabKeys[nextIndex] as TabKey;
        if (nextTab) {
            setActiveTab(nextTab);
            document.getElementById(`tab-${nextTab}`)?.focus();
        }
    };

    return {
        ad, navigateTo, tabKeys, activeTab, sectionRef, description, sparePartItems, sparePartsCount,
        handleTabSelect, handleTabKeyDown,
    };
}
