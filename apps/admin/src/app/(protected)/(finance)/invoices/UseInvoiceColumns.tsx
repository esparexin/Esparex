"use client";
import { Download, FileText, type ColumnDef } from "@esparex/ui";
import { ADMIN_ROUTES } from "@/lib/api/routes";
import { formatAppDate } from "@esparex/shared";
import { type AdminInvoice, ADMIN_API_BASE } from './useInvoices';

export function useInvoiceColumns() {

  const columns: ColumnDef<AdminInvoice>[] = [
    {
      header: "Invoice",
      cell: (invoice) => (
        <div>
          <div className="font-semibold text-foreground">{invoice.invoiceNumber}</div>
          <div className="text-caption text-foreground-tertiary">
            {formatAppDate(invoice.issuedAt)}
          </div>
        </div>
      )
    },
    {
      header: "Customer",
      cell: (invoice) => (
        <div>
          <div className="font-medium">{invoice.userId?.name || "Customer"}</div>
          <div className="text-caption text-foreground-tertiary">{invoice.userId?.email || invoice.userId?.mobile || "-"}</div>
        </div>
      )
    },
    {
      header: "Amount",
      cell: (invoice) => (
        <span className="font-semibold">
          {invoice.currency} {(invoice.total ?? invoice.amount).toFixed(2)}
        </span>
      )
    },
    {
      header: "Status",
      cell: (invoice) => (
        <span className={`rounded px-2 py-1 text-caption font-semibold ${
          invoice.status === "SUCCESS"
            ? "bg-success/10 text-success-dark"
            : invoice.status === "PENDING"
              ? "bg-warning/10 text-warning-dark"
              : "bg-destructive/10 text-destructive"
        }`}>
          {invoice.status}
        </span>
      )
    },
    {
      header: "Actions",
      cell: (invoice) => (
        <div className="flex items-center gap-2">
          {invoice.pdfUrl ? (
            <a
              href={invoice.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-caption font-medium text-primary hover:text-primary-hover"
            >
              <Download size={14} />
              PDF
            </a>
          ) : (
            <a
              href={`${ADMIN_API_BASE}${ADMIN_ROUTES.INVOICE_PRINT(invoice.id)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-caption font-medium text-foreground-secondary hover:text-foreground-secondary"
            >
              <FileText size={14} />
              View
            </a>
          )}
        </div>
      )
    }
  ];

    return { columns };
}
