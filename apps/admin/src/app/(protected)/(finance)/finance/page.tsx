"use client";
import { DollarSign, CreditCard, TrendingUp, Calendar, DataTable, AlertCircle } from "@esparex/ui";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { financeTabs } from "@/components/layout/adminModuleTabSets";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { formatStableNumber } from "@esparex/shared";
import { useFinanceLedger } from './useFinanceLedger';
import { useLedgerColumns } from './UseLedgerColumns';

export default function FinancePage() {
    const financeLedgerState = useFinanceLedger();
    const ledgerColumnsState = useLedgerColumns();
    const { transactions, stats, loading, error, pagination, search, statusFilter, page, replaceQueryState } = financeLedgerState;
    const { columns } = ledgerColumnsState;

    return (
        <AdminPageShell
            title="Finance Management"
            description="Monitor revenue, sales, and transaction audits"
            tabs={<AdminModuleTabs tabs={financeTabs} />}
        >
            <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                    <DashboardCard
                        title="Total Revenue"
                        value={`₹${formatStableNumber(stats?.totalRevenue ?? 0)}`}
                        icon={DollarSign}
                        trend={{ value: 12.5, isUp: true }}
                        description="Success Transactions"
                    />
                    <DashboardCard
                        title="Today's Revenue"
                        value={`₹${formatStableNumber(stats?.todayRevenue ?? 0)}`}
                        icon={TrendingUp}
                        trend={{ value: 4.2, isUp: true }}
                        description="Last 24 hours"
                    />
                    <DashboardCard
                        title="Total Sales"
                        value={stats?.totalSales.toString() || '0'}
                        icon={CreditCard}
                        description="Plan Subscriptions"
                    />
                    <DashboardCard
                        title="This Month"
                        value={`₹${formatStableNumber(stats?.thisMonthRevenue ?? 0)}`}
                        icon={Calendar}
                        description="MTD Earnings"
                    />
                </div>

                <AdminFilterToolbar
                    search={search}
                    onSearchChange={(val) => replaceQueryState({ q: val, page: null })}
                    searchPlaceholder="Search by Payment ID, User, or description..."
                    status={statusFilter}
                    onStatusChange={(val) => replaceQueryState({ status: val, page: null })}
                    statusOptions={[
                        { value: "all", label: "All Status" },
                        { value: "SUCCESS", label: "Success" },
                        { value: "FAILED", label: "Failed" },
                        { value: "INITIATED", label: "Initiated" },
                    ]}
                />

                {error && (
                    <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-4 text-body font-medium flex items-center gap-2">
                        <AlertCircle size={18} /> {error}
                    </div>
                )}

                <div className="min-h-0 flex-1">
                    <DataTable
                        data={transactions}
                        columns={columns}
                        isLoading={loading}
                        emptyMessage="No transaction history found"
                        enableCsvExport
                        csvFileName="finance-transactions.csv"
                        enableColumnVisibility
                        pagination={{
                            currentPage: page,
                            totalPages: pagination.pages,
                            totalItems: pagination.total,
                            pageSize: pagination.limit,
                            onPageChange: (nextPage) => replaceQueryState({ page: nextPage > 1 ? nextPage : null }),
                        }}
                    />
                </div>
            </div>
        </AdminPageShell>
    );
}
