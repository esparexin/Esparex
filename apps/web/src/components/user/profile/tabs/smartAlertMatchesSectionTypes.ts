"use client";
import type { SmartAlertListItem } from "../types";
import type { FetchSmartAlertMatchesResponse } from "@/lib/api/user/smartAlerts";

export interface SmartAlertMatchesSectionProps {
    smartAlerts: SmartAlertListItem[];
    selectedAlertFilter?: string;
    onClearFilter: () => void;
    isLoadingMatches: boolean;
    matchesData?: FetchSmartAlertMatchesResponse;
    onPageChange: (page: number) => void;
    onNavigateToAd: (url: string) => void;
}
