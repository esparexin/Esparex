"use client";
import { TrendingUp } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useDashboardData } from './useDashboardData';
import { useDashboardGrowth } from './useDashboardGrowth';
import { renderDashboardMetrics } from './RenderDashboardMetrics';
import { renderDashboardActivity } from './RenderDashboardActivity';

export default function DashboardPage() {
    const dashboardDataState = useDashboardData();
    const dashboardGrowthState = useDashboardGrowth(dashboardDataState);
    const { admin } = dashboardDataState;
    const { growth } = dashboardGrowthState;

  return (
    <AdminPageShell
      title="System Overview"
      description={`Welcome back, ${admin?.firstName || "Admin"}. Live performance data is synced.`}
      tabs={<AdminModuleTabs tabs={[{ label: "Dashboard", href: ADMIN_UI_ROUTES.dashboard() }, { label: "Analytics", href: ADMIN_UI_ROUTES.finance() }, { label: "Ads", href: ADMIN_UI_ROUTES.ads({ status: "pending" }) }]} />}
      actions={
        growth !== null ? (
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-bold text-body ${growth.rate >= 0
              ? "bg-success/10 text-success-dark border-success/20"
              : "bg-destructive/10 text-destructive border-destructive/20"
            }`}>
            <TrendingUp size={16} className={growth.rate < 0 ? "rotate-180" : ""} />
            <span>{growth.rate >= 0 ? "+" : ""}{growth.rate.toFixed(1)}% {growth.label} {growth.rate >= 0 ? "growth" : "decline"}</span>
          </div>
        ) : null
      }
      className="h-full overflow-y-auto pb-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Main Column: Metrics, Queues & Charts */}
        {renderDashboardMetrics(dashboardDataState)}

        {/* Right Sidebar Column: Live Activity Audit Feed */}
        {renderDashboardActivity(dashboardDataState)}
      </div>
    </AdminPageShell>
  );
}
