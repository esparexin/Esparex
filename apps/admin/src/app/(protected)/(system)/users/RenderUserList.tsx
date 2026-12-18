"use client";
import { DataTable } from "@esparex/ui";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { useUserDirectory } from './useUserDirectory';
import { useUserColumns } from './UseUserColumns';

export function renderUserList(userDirectoryState: ReturnType<typeof useUserDirectory>, userColumnsState: ReturnType<typeof useUserColumns>) {
    const {
        router, users, loading, pagination, statusFilter, roleFilter, verifiedFilter, committedSearch,
        page,
    } = userDirectoryState;
    const { columns } = userColumnsState;
    return (
        <div className="min-h-0 flex-1">
            <DataTable
                data={users}
                columns={columns}
                isLoading={loading}
                emptyMessage="No users matching your criteria"
                pagination={{
                    currentPage: page,
                    totalPages: pagination.pages || 1,
                    totalItems: pagination.total,
                    pageSize: pagination.limit,
                    onPageChange: (nextPage) => {
                        void router.replace(
                            ADMIN_UI_ROUTES.users({
                                status: statusFilter !== "all" ? statusFilter : undefined,
                                role: roleFilter !== "all" ? roleFilter : undefined,
                                isVerified: verifiedFilter !== "all" ? verifiedFilter : undefined,
                                q: committedSearch || undefined,
                                page: nextPage > 1 ? nextPage : undefined,
                            }),
                            { scroll: false }
                        );
                    }
                }}
            />
        </div>
    );
}
