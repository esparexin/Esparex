"use client";
import { AlertCircle, DataTable } from "@esparex/ui";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useReportQueue } from './useReportQueue';
import { useReportActions } from './useReportActions';
import { useReportColumns } from './UseReportColumns';
import { renderReportFilters } from './RenderReportFilters';
import { renderReportDialog } from './RenderReportDialog';

export default function ReportsPage() {
    const reportQueueState = useReportQueue();
    const reportActionsState = useReportActions(reportQueueState);
    const reportColumnsState = useReportColumns(reportQueueState, reportActionsState);
    const { router, items, loading, error, pagination, status, adStatus, page, search } = reportQueueState;
    const { columns } = reportColumnsState;

    return (
        <AdminPageShell
            title="Reports Queue"
            description="Review reported listings, moderate outcomes, and resolve open abuse signals."
            headerVariant="compact"
        >
            <div className="space-y-6">
                <AdminModuleTabs
                    tabs={[
                        { label: "Open", href: ADMIN_UI_ROUTES.reports({ status: "open", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                        { label: "Pending", href: ADMIN_UI_ROUTES.reports({ status: "pending", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                        { label: "Reviewed", href: ADMIN_UI_ROUTES.reports({ status: "reviewed", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                        { label: "Resolved", href: ADMIN_UI_ROUTES.reports({ status: "resolved", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                        { label: "Dismissed", href: ADMIN_UI_ROUTES.reports({ status: "dismissed", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                        { label: "All", href: ADMIN_UI_ROUTES.reports({ status: "all", adStatus: adStatus !== "all" ? adStatus : undefined }) },
                    ]}
                />

                {renderReportFilters(reportQueueState)}

                {error ? (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-caption text-destructive">
                        <AlertCircle size={16} />
                        <span>{error}</span>
                    </div>
                ) : null}

                <DataTable
                    data={items}
                    columns={columns}
                    isLoading={loading}
                    emptyMessage="No reports matched the current queue filters"
                    pagination={{
                        currentPage: page,
                        totalPages: pagination.pages,
                        totalItems: pagination.total,
                        pageSize: pagination.limit,
                        onPageChange: (newPage) => {
                            const nextUrl = ADMIN_UI_ROUTES.reports({
                                status,
                                adStatus: adStatus !== "all" ? adStatus : undefined,
                                q: search,
                                page: newPage,
                            });
                            void router.replace(nextUrl, { scroll: false });
                        },
                    }}
                />

                {renderReportDialog(reportQueueState, reportActionsState)}
            </div>
        </AdminPageShell>
    );
}
