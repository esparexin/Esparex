"use client";
import dynamic from "next/dynamic";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { Users, CheckCircle, Clock, TrendingUp, AlertCircle, Building2, DollarSign, Wrench, Package } from "@esparex/ui";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { formatStableNumber } from "@esparex/shared";
import { useDashboardData } from './useDashboardData';

const TrendsChart = dynamic(() => import("@/components/dashboard/TrendsChart").then((m) => m.TrendsChart), {
  ssr: false,
  loading: () => (
    <div className="bg-card p-6 rounded-xl border border-border shadow-sm h-[400px] flex items-center justify-center">
      <span className="text-caption font-semibold text-foreground-subtle uppercase tracking-widest animate-pulse">Loading Chart...</span>
    </div>
  ),
});

export function renderDashboardMetrics(dashboardDataState: ReturnType<typeof useDashboardData>) {
    const {
        stats, financeStats, trends, moderationCounts, pendingServices, pendingSpareParts, reportCount,
        pendingBusinessCount, catalogHealth,
    } = dashboardDataState;
    return (
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* Section 1: Operational Queues */}
          <section className="flex flex-col gap-2">
            <div>
              <h2 className="text-body font-bold text-foreground">Operational Queues</h2>
              <p className="text-tiny text-foreground-tertiary">Action required across moderation & approval queues</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <DashboardCard
                title="Pending Ads"
                value={moderationCounts.pending}
                icon={Clock}
                variant="warning"
                href={ADMIN_UI_ROUTES.ads({ status: "pending" })}
              />
              <DashboardCard
                title="Reported Ads"
                value={reportCount}
                icon={AlertCircle}
                variant="danger"
                href={ADMIN_UI_ROUTES.reports({ status: "open" })}
              />
              <DashboardCard
                title="Pending Businesses"
                value={pendingBusinessCount}
                icon={Building2}
                variant="warning"
                href={ADMIN_UI_ROUTES.businesses({ status: "pending" })}
              />
              <DashboardCard
                title="Pending Services"
                value={pendingServices}
                icon={Wrench}
                variant="warning"
                href={ADMIN_UI_ROUTES.services({ status: "pending" })}
              />
              <DashboardCard
                title="Pending Spare Parts"
                value={pendingSpareParts}
                icon={Package}
                variant="warning"
                href={ADMIN_UI_ROUTES.spareParts({ status: "pending" })}
              />
              <DashboardCard
                title="Catalog Requests"
                value={catalogHealth?.pendingRequests ?? 0}
                icon={Clock}
                variant="info"
                description="Awaiting review"
                href={ADMIN_UI_ROUTES.catalogRequests({ status: 'pending' })}
              />
            </div>
          </section>

          {/* Section 2: Directory & Platform Overview */}
          <section className="flex flex-col gap-2">
            <div>
              <h2 className="text-body font-bold text-foreground">Directory & Users</h2>
              <p className="text-tiny text-foreground-tertiary">Platform account status and active inventory</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <DashboardCard
                title="Live Ads"
                value={moderationCounts.live}
                icon={CheckCircle}
                variant="success"
                href={ADMIN_UI_ROUTES.ads({ status: "live" })}
              />
              <DashboardCard
                title="Total Users"
                value={stats?.totalUsers || 0}
                icon={Users}
                variant="info"
                href={ADMIN_UI_ROUTES.users()}
              />
              <DashboardCard
                title="Suspended Users"
                value={stats?.suspendedUsers || 0}
                icon={AlertCircle}
                variant="warning"
                href={ADMIN_UI_ROUTES.users({ status: "suspended" })}
              />
              <DashboardCard
                title="Avg Turnaround"
                value={`${catalogHealth?.averageResolutionHours ?? 0} hrs`}
                icon={TrendingUp}
                variant="info"
                description="Resolution speed"
              />
            </div>
          </section>

          {/* Section 3: Financials & Trends */}
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="text-body font-bold text-foreground">Financials & Activity</h2>
              <p className="text-tiny text-foreground-tertiary">Revenue growth signals and analytics</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DashboardCard
                title="Total Revenue"
                value={`₹${formatStableNumber(financeStats?.totalRevenue || 0)}`}
                icon={DollarSign}
                variant="success"
                href={ADMIN_UI_ROUTES.finance()}
              />
              <DashboardCard
                title="Merged Requests"
                value={catalogHealth?.mergedRequests ?? 0}
                icon={CheckCircle}
                variant="success"
                description="Successfully merged"
                href={ADMIN_UI_ROUTES.catalogRequests({ status: 'merged' })}
              />
            </div>
            <TrendsChart data={trends} title="Growth Trends" />
          </section>
        </div>
    );
}
