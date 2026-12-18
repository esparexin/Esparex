"use client";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useReportQueue } from './useReportQueue';
import { REPORT_STATUS_OPTIONS, AD_STATUS_OPTIONS } from './reportFilterOptions';

export function renderReportFilters(reportQueueState: ReturnType<typeof useReportQueue>) {
    const { router, searchInput, setSearchInput, status, adStatus } = reportQueueState;
    return (
        <AdminFilterToolbar
            search={searchInput}
            onSearchChange={setSearchInput}
            searchPlaceholder="Search reports by listing title or report note..."
            status={status}
            onStatusChange={(val) => {
                const nextUrl = ADMIN_UI_ROUTES.reports({
                    status: val,
                    adStatus: adStatus !== "all" ? adStatus : undefined,
                    q: searchInput || undefined,
                });
                void router.replace(nextUrl, { scroll: false });
            }}
            statusOptions={REPORT_STATUS_OPTIONS}
            extraFilters={
                <div className="flex items-center gap-1.5">
                    <label htmlFor="ad-status-filter" className="text-caption font-medium text-foreground-subtle whitespace-nowrap">
                        Ad Status:
                    </label>
                    <select
                        id="ad-status-filter"
                        value={adStatus}
                        onChange={(e) => {
                            const nextUrl = ADMIN_UI_ROUTES.reports({
                                status,
                                adStatus: e.target.value !== "all" ? e.target.value : undefined,
                                q: searchInput || undefined,
                            });
                            void router.replace(nextUrl, { scroll: false });
                        }}
                        aria-label="Filter by ad status"
                        className="rounded-lg border border-input bg-background py-1.5 pl-2.5 pr-7 text-body font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                        {AD_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            }
        />
    );
}
