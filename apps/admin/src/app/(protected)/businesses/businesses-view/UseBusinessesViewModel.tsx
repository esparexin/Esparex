"use client";
import { useCallback, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, PowerOff, History, CalendarClock } from "@esparex/ui";
import { useAdminBusinessList } from "@/hooks/useAdminBusinessList";
import { Business } from "@esparex/contracts";
import { buildUrlWithSearchParams, normalizeSearchParamValue, parsePositiveIntParam, updateSearchParams } from "@/lib/urlSearchParams";
import { buildColumns } from "./columns";
import { COLOR_VARIANTS } from './businessOverviewStyles';

const DEFAULT_STATUS = "all";

const BUSINESS_MASTER_STATUSES = new Set(["all", "live", "suspended", "pending", "expired", "deactivated", "deleted"]);

const normalizeStatus = (status: string | null): string => {
    if (!status || status === "all") return DEFAULT_STATUS;
    if (status === "approved" || status === "active") return "live";
    if (BUSINESS_MASTER_STATUSES.has(status)) return status;
    return DEFAULT_STATUS;
};

const mapOverview = (data: Record<string, unknown>) => ({ total: Number(data.total || 0), pending: Number(data.pending || 0), live: Number(data.live || data.approved || 0), suspended: Number(data.suspended || 0), expired: Number(data.expired || 0), deactivated: Number(data.deactivated || 0), deleted: Number(data.deleted || 0) });

export function useBusinessesViewModel() {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [suspendTarget, setSuspendTarget] = useState<Business | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [bulkRejectReason, setBulkRejectReason] = useState(false);
    const rawStatus = searchParams.get("status");
    const rawSearch = searchParams.get("q") ?? searchParams.get("search");
    const rawLocationId = searchParams.get("locationId");
    const rawExpiringIn3Days = searchParams.get("expiringIn3Days");
    const rawWarningSent = searchParams.get("warningSent");
    const rawWarningNotSent = searchParams.get("warningNotSent");
    const rawPage = searchParams.get("page");
    const activeTab = normalizeStatus(rawStatus);
    const search = normalizeSearchParamValue(rawSearch);
    const locationIdFilter = normalizeSearchParamValue(rawLocationId);
    const page = parsePositiveIntParam(rawPage, 1);

    const replaceQueryState = useCallback((updates: Record<string, string | number | null | undefined>) => {
        const nextUrl = buildUrlWithSearchParams(pathname, updateSearchParams(searchParams, updates));
        if (nextUrl !== buildUrlWithSearchParams(pathname, new URLSearchParams(searchParams.toString()))) router.replace(nextUrl, { scroll: false });
    }, [pathname, router, searchParams]);

    const businessList = useAdminBusinessList({
        activeTab, search, page, initialOverview: { total: 0, pending: 0, live: 0, suspended: 0, expired: 0, deactivated: 0, deleted: 0 },
        mapOverview,
        extraQueryParams: { locationId: locationIdFilter, expiringIn3Days: rawExpiringIn3Days || undefined, warningSent: rawWarningSent || undefined, warningNotSent: rawWarningNotSent || undefined, includeDeleted: activeTab === "deleted" || activeTab === "all" ? "true" : undefined },
    });

    const { businesses, loading, error, pagination, overview, handleSuspend, handleActivate, handleBulkApprove, handleBulkReject, handleBulkDeactivate, handleBulkExpire, handleBulkRenew, handleBulkResendWarnings } = businessList;
    const toggleSelectAll = () => { setSelectedIds(selectedIds.size === businesses.length ? new Set() : new Set(businesses.map((b) => b.id))); };
    const toggleSelect = (id: string) => { const n = new Set(selectedIds); if (n.has(id)) n.delete(id); else n.add(id); setSelectedIds(n); };

    const columns = buildColumns({ onView: businessList.setSelectedBusiness, onEdit: businessList.setModifyTarget, onDelete: businessList.setDeleteTarget, toggleSelect, toggleSelectAll, selectedIds, allCount: businesses.length, setSuspendTarget, handleActivate });

    const statusParam = activeTab;

    const handleStatusCardClick = (status: string) => {
        replaceQueryState({
            status: status === "all" ? null : status,
            page: null,
            expiringIn3Days: null,
            warningSent: null,
            warningNotSent: null,
        });
    };

    const handleCardClick = (cardKey: string) => {
        if (cardKey === "expiringIn3Days") {
            replaceQueryState({
                expiringIn3Days: rawExpiringIn3Days === "true" ? null : "true",
                page: null,
                warningSent: null,
                warningNotSent: null,
            });
            return;
        }

        handleStatusCardClick(cardKey);
    };

    const hasActiveFilters = Boolean(
        search ||
        locationIdFilter ||
        rawExpiringIn3Days ||
        rawWarningSent ||
        rawWarningNotSent ||
        (rawStatus && rawStatus !== "all")
    );

    const handleClearAllFilters = () => {
        replaceQueryState({
            status: null,
            q: null,
            search: null,
            locationId: null,
            expiringIn3Days: null,
            warningSent: null,
            warningNotSent: null,
            page: null,
        });
    };

    const isStatActive = (key: string) => !rawExpiringIn3Days && statusParam === key;
    const overviewCards = [
        { key: "all", label: "All", value: overview.total, isActive: isStatActive("all"), color: "text-foreground-secondary" },
        { key: "live", label: "Live", value: overview.live, isActive: isStatActive("live"), color: "text-primary" },
        { key: "pending", label: "Pending", value: overview.pending, isActive: isStatActive("pending"), color: "text-warning" },
        { key: "expiringIn3Days", label: "Expiring (3d)", value: (overview as { expiringIn3Days?: number }).expiringIn3Days ?? 0, isActive: rawExpiringIn3Days === "true", color: "text-destructive" },
        { key: "suspended", label: "Suspended", value: overview.suspended, isActive: isStatActive("suspended"), color: "text-destructive" },
        { key: "expired", label: "Expired", value: (overview as Record<string, number>).expired ?? 0, isActive: isStatActive("expired"), color: "text-warning" },
        { key: "deactivated", label: "Deactivated", value: (overview as Record<string, number>).deactivated ?? 0, isActive: isStatActive("deactivated"), color: "text-foreground-secondary" },
    ];

    const bulkActions = (
        <div className="flex items-center gap-2">
            {[{ label: "Approve", color: "emerald", icon: CheckCircle2, handler: () => { void handleBulkApprove(Array.from(selectedIds)); setSelectedIds(new Set()); } },
              { label: "Reject", color: "red", icon: XCircle, handler: () => setBulkRejectReason(true) },
              { label: "Deactivate", color: "slate", icon: PowerOff, handler: () => { void handleBulkDeactivate(Array.from(selectedIds)); setSelectedIds(new Set()); } },
              { label: "Expire", color: "amber", icon: History, handler: () => { void handleBulkExpire(Array.from(selectedIds)); setSelectedIds(new Set()); } },
              { label: "Renew", color: "blue", icon: CalendarClock, handler: () => { void handleBulkRenew(Array.from(selectedIds)); setSelectedIds(new Set()); } },
              { label: "Resend Warnings", color: "indigo", icon: History, handler: () => { void handleBulkResendWarnings(Array.from(selectedIds)); setSelectedIds(new Set()); } },
            ].map(({ label, color, icon: Icon, handler }) => (
                <button key={label} onClick={handler} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-bold transition-colors border ${COLOR_VARIANTS[color] || "bg-muted text-foreground-secondary border-border"} cursor-pointer`}>
                    <Icon size={14} /> {label}
                </button>
            ))}
        </div>
    );

    return {
        suspendTarget, setSuspendTarget, selectedIds, setSelectedIds, bulkRejectReason,
        setBulkRejectReason, rawExpiringIn3Days, rawWarningSent, rawWarningNotSent, search,
        locationIdFilter, page, replaceQueryState, businessList, businesses, loading, error, pagination,
        handleSuspend, handleActivate, handleBulkReject, columns, handleCardClick, hasActiveFilters,
        handleClearAllFilters, overviewCards, bulkActions,
    };
}
