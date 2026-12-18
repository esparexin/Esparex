"use client";
import { type ModerationFilters } from "@/components/moderation/moderationTypes";

export const ALLOWED_STATUSES = new Set<ModerationFilters["status"]>([
    "pending",
    "live",
    "rejected",
    "deactivated",
    "sold",
    "expired",
    "all",
]);

export const SORT_OPTIONS: Array<{ label: string; value: ModerationFilters["sort"] }> = [
    { label: "Newest", value: "newest" },
    { label: "Oldest", value: "oldest" },
    { label: "Price High", value: "price_high" },
    { label: "Price Low", value: "price_low" }
];
