import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { CheckCircle, Clock, AlertCircle, type ColumnDef } from "@esparex/ui";

export function renderRequestStatus(): ColumnDef<CatalogRequestItem> {

    return (
        {
          header: "Status",
          cell: (req) => (
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-tiny font-bold uppercase tracking-wider ${
                req.status === "approved" || req.status === "resolved"
                  ? "bg-success/10 text-success-dark"
                  : req.status === "rejected"
                  ? "bg-destructive/10 text-destructive"
                  : req.status === "duplicate" || req.status === "merged"
                  ? "bg-primary/10 text-primary"
                  : "bg-warning/10 text-warning-dark"
              }`}
            >
              {req.status === "pending" ? (
                <Clock size={10} />
              ) : req.status === "approved" || req.status === "resolved" ? (
                <CheckCircle size={10} />
              ) : req.status === "duplicate" || req.status === "merged" ? (
                <CheckCircle size={10} />
              ) : (
                <AlertCircle size={10} />
              )}
              {req.status}
            </span>
          ),
        }
    );
}
