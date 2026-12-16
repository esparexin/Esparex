"use client";
import { useDashboardData } from './useDashboardData';

export function useDashboardGrowth(dashboardDataState: ReturnType<typeof useDashboardData>) {
    const { trends } = dashboardDataState;

  const calculateGrowth = (): { rate: number; label: string } | null => {
    if (trends.length < 2) return null;
    const hasRevenueData = trends.some((t) => (t.amt ?? 0) > 0);
    const metricKey: "amt" | "ads" = hasRevenueData ? "amt" : "ads";
    const metricLabel = hasRevenueData ? "Revenue" : "Activity";

    const latest = Number(trends[trends.length - 1]?.[metricKey] ?? 0);
    const previous = Number(trends[trends.length - 2]?.[metricKey] ?? 0);

    if (previous === 0 && latest === 0) return null;
    if (previous === 0) return { rate: 100, label: metricLabel };

    const rate = ((latest - previous) / previous) * 100;
    return Number.isFinite(rate) ? { rate, label: metricLabel } : null;
  };

  const growth = calculateGrowth();

    return { growth };
}
