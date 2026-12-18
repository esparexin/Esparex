"use client";
import { DataTable, AlertCircle } from "@esparex/ui";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { financeTabs } from "@/components/layout/adminModuleTabSets";
import { useInvoices } from './useInvoices';
import { useInvoiceColumns } from './UseInvoiceColumns';

export default function InvoicesPage() {
    const invoicesState = useInvoices();
    const invoiceColumnsState = useInvoiceColumns();
    const { items, loading, error, pagination, search, status, page, replaceQueryState } = invoicesState;
    const { columns } = invoiceColumnsState;

  return (
    <AdminPageShell
      title="Invoices"
      description="Review generated invoices, GST billing records, and downloadable PDFs."
      tabs={<AdminModuleTabs tabs={financeTabs} />}
    >
      <div className="flex flex-col gap-6">
        <AdminFilterToolbar
          search={search}
          onSearchChange={(val) => replaceQueryState({ q: val, page: null })}
          searchPlaceholder="Search invoice number or customer..."
          status={status}
          onStatusChange={(val) => replaceQueryState({ status: val === "all" ? null : val, page: null })}
          statusOptions={[
            { value: "all", label: "All Status" },
            { value: "PENDING", label: "Pending" },
            { value: "SUCCESS", label: "Success" },
            { value: "FAILED", label: "Failed" },
            { value: "CANCELLED", label: "Cancelled" },
          ]}
        />

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-4 text-body font-medium flex items-center gap-2">
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <div className="min-h-0 flex-1">
          <DataTable
            data={items}
            columns={columns}
            isLoading={loading}
            emptyMessage="No invoices found"
            pagination={{
              currentPage: page,
              totalPages: pagination.pages,
              totalItems: pagination.total,
              pageSize: pagination.limit,
              onPageChange: (nextPage: number) => replaceQueryState({ page: nextPage > 1 ? nextPage : null }),
            }}
            enableCsvExport
            csvFileName="invoices.csv"
            enableColumnVisibility
          />
        </div>
      </div>
    </AdminPageShell>
  );
}
