"use client";
import type { SellerProfilePayload } from "@/lib/api/user/users";
import { formatStableDate } from "@/lib/formatters";
import { LocationFacade } from "@esparex/shared";

interface SellerProfilePageProps {
    profile: SellerProfilePayload;
}

export function useSellerProfilePageModel({ profile }: SellerProfilePageProps) {

    const sellerName = profile.user.name || "Seller";
    const joinDate = profile.user.createdAt ? formatStableDate(profile.user.createdAt) : null;
    const initials = sellerName.trim().charAt(0).toUpperCase() || "S";
    const locationLabel = LocationFacade.format(profile.user.location);
    const ads = profile.ads || [];

    return { profile, sellerName, joinDate, initials, locationLabel, ads };
}
