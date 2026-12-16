"use client";
import { useState } from "react";
import type { SellerProfilePayload } from "@/lib/api/user/users";
import { formatStableDate } from "@/lib/formatters";
import { LocationFacade } from "@esparex/shared";

interface SellerProfilePageProps {
    profile: SellerProfilePayload;
}

export function useSellerProfilePageModel({ profile }: SellerProfilePageProps) {

    const [copied, setCopied] = useState(false);

    const sellerName = profile.user.name || "Seller";
    const joinDate = profile.user.createdAt ? formatStableDate(profile.user.createdAt) : "N/A";
    const initials = sellerName.trim().charAt(0).toUpperCase() || "S";
    const locationLabel = LocationFacade.format(profile.user.location);
    const ads = profile.ads || [];

    const handleShare = async () => {
        const url = typeof window !== "undefined" ? window.location.href : "";
        if (!url) return;
        try {
            if (navigator.share) {
                await navigator.share({ title: `${sellerName} on Esparex`, url });
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            }
        } catch {
            setCopied(false);
        }
    };

    return { profile, copied, sellerName, joinDate, initials, locationLabel, ads, handleShare };
}
