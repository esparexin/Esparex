"use client";
import { Clock3, History as HistoryIcon, DataTable } from "@esparex/ui";
import { useNotificationHistoryModel } from './UseNotificationHistoryModel';

export function NotificationHistory(...args: Parameters<typeof useNotificationHistoryModel>) {
    const notificationHistoryModelState = useNotificationHistoryModel(...args);
    const { history, loading, page, pagination, onPageChange, toolbar, columns } = notificationHistoryModelState;

    return (
        <div className="space-y-4 lg:col-span-2">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <h2 className="mb-4 flex items-center gap-2 text-body-lg font-bold text-foreground">
                    <HistoryIcon size={20} className="text-foreground-subtle" />
                    Delivery History
                </h2>
                <DataTable
                    data={history}
                    columns={columns}
                    isLoading={loading}
                    emptyMessage="No notifications have been sent or scheduled yet"
                    pagination={{
                        currentPage: page,
                        totalPages: pagination.totalPages,
                        totalItems: pagination.total,
                        pageSize: pagination.limit,
                        onPageChange: onPageChange,
                    }}
                    toolbar={toolbar}
                />
            </div>

            <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-body text-foreground-secondary">
                <div className="flex items-center gap-2 font-semibold text-foreground-secondary">
                    <Clock3 size={16} />
                    What this screen is for
                </div>
                <p className="mt-1">
                    This is the outbound broadcast console. Use it for platform announcements, scheduled reminders,
                    and targeted outreach to specific users or device-platform audiences.
                </p>
                <p className="mt-2 text-caption text-foreground-tertiary">
                    Device platform targeting means users with registered web, Android, or iOS push tokens. It is not a content,
                    city, or seller segment builder.
                </p>
            </div>
        </div>
    );
}
