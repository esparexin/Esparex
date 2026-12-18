"use client";
import { mapErrorToMessage } from '@/lib/mapErrorToMessage';
import { useEffect, useState } from "react";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { adminFetch } from "@/lib/api/adminClient";
import { useAdminAuth } from "@/context/AdminAuthContext";
import type { TrendPoint } from "@/components/dashboard/TrendsChart";
import { parseAdminResponse } from "@/lib/api/parseAdminResponse";
import { fetchAuditLogs } from "@/lib/api/auditLogs";
import { fetchAdminModerationSummary } from "@/lib/api/moderation";
import type { FinanceStats } from "@/types/transaction";
import type { AdminLog } from "@/types/audit";
import type { AdminDashboardStatsDTO, CatalogHealthMetricsDTO } from "@esparex/contracts";

export function useDashboardData() {

  const { admin } = useAdminAuth();
  const [stats, setStats] = useState<{ totalUsers: number; suspendedUsers: number } | null>(null);
  const [financeStats, setFinanceStats] = useState<FinanceStats | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [moderationCounts, setModerationCounts] = useState({
    total: 0,
    pending: 0,
    live: 0,
    rejected: 0,
    expired: 0
  });
  const [pendingServices, setPendingServices] = useState(0);
  const [pendingSpareParts, setPendingSpareParts] = useState(0);
  const [reportCount, setReportCount] = useState(0);
  const [pendingBusinessCount, setPendingBusinessCount] = useState(0);
  const [catalogHealth, setCatalogHealth] = useState<CatalogHealthMetricsDTO | null>(null);
  const [liveLogs, setLiveLogs] = useState<AdminLog[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const safeSettle = async <T,>(
      fetch: () => Promise<T>,
      onSuccess: (data: T) => void,
      label: string
    ): Promise<void> => {
      if (controller.signal.aborted) return;
      try {
        const data = await fetch();
        if (!controller.signal.aborted) onSuccess(data);
      } catch (err) {
        if (!controller.signal.aborted) {
          const message = mapErrorToMessage(err, `Failed to load ${label}`);
          setError(message);
        }
      }
    };

    // Panel Group 1: Unified System Overview Stats, User Metrics & Catalog Health
    void safeSettle(
      () => Promise.all([
        adminFetch<AdminDashboardStatsDTO>(ADMIN_ROUTES.STATS),
        adminFetch<{ totalUsers?: number; suspendedUsers?: number }>(ADMIN_ROUTES.USER_OVERVIEW).catch(() => null),
        fetchAdminModerationSummary().catch(() => null),
      ]),
      ([statsPayload, userOverviewPayload, moderationSummary]) => {
        const statsData = parseAdminResponse<never, AdminDashboardStatsDTO>(statsPayload).data || ({} as AdminDashboardStatsDTO);
        const userOverviewData = userOverviewPayload
          ? parseAdminResponse<never, { totalUsers?: number; suspendedUsers?: number }>(userOverviewPayload).data || {}
          : {};
        setStats({
          totalUsers: Number(userOverviewData.totalUsers ?? statsData.totalUsers ?? 0),
          suspendedUsers: Number(userOverviewData.suspendedUsers ?? 0),
        });
        setModerationCounts({
          total: Number(moderationSummary?.total ?? statsData.totalAds ?? 0),
          pending: Number(moderationSummary?.pending ?? statsData.pendingAds ?? 0),
          live: Number(moderationSummary?.live ?? statsData.activeAds ?? 0),
          rejected: Number(moderationSummary?.rejected ?? 0),
          expired: Number(moderationSummary?.expired ?? 0),
        });
        setPendingServices(Number(statsData.pendingServices || 0));
        setPendingSpareParts(Number(statsData.pendingSpareParts || 0));
        if (statsData.notifications) {
          setReportCount(Number(statsData.notifications.reportedAds || 0));
          setPendingBusinessCount(Number(statsData.notifications.pendingBusinesses || 0));
        }
        if (statsData.catalogHealth) {
          setCatalogHealth(statsData.catalogHealth);
        }
      },
      "system overview stats"
    );

    // Panel Group 2: Finance & trends
    void safeSettle(
      () => Promise.all([
        adminFetch<FinanceStats>(ADMIN_ROUTES.FINANCE_STATS),
        adminFetch<TrendPoint[] | { items?: TrendPoint[] }>(ADMIN_ROUTES.ANALYTICS),
      ]),
      ([financePayload, trendsResult]) => {
        setFinanceStats(parseAdminResponse<never, FinanceStats>(financePayload).data || null);
        const parsedTrends = parseAdminResponse<TrendPoint, TrendPoint[]>(trendsResult);
        const trendItems = parsedTrends.items.length > 0
          ? parsedTrends.items
          : Array.isArray(parsedTrends.data) ? parsedTrends.data : [];
        setTrends(Array.isArray(trendItems) ? trendItems : []);
      },
      "finance data"
    );

    // Panel Group 3: Live audit logs
    void safeSettle(
      () => fetchAuditLogs({ q: "", action: "all", page: 1, limit: 5 }),
      (auditPayload) => setLiveLogs(auditPayload.items),
      "audit logs"
    );

    return () => { controller.abort(); };
  }, []);

    return {
        admin, stats, financeStats, trends, moderationCounts, pendingServices, pendingSpareParts,
        reportCount, pendingBusinessCount, catalogHealth, liveLogs, error,
    };
}
