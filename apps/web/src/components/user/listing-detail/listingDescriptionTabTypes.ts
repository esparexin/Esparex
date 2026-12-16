"use client";
import { type Ad } from "@/schemas/ad.schema";
import type { UserListing } from "@/lib/api/user/listings";

export interface ListingDescriptionTabProps {
    ad: Ad | UserListing;
    description: string;
    id?: string;
    ariaLabelledBy?: string;
}
