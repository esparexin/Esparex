"use client";
import { Transaction } from "@/types/transaction";
import { type ColumnDef } from "@esparex/ui";
import { formatAppDate, formatAppTime, formatStableNumber } from "@esparex/shared";

export function useLedgerColumns() {

    const columns: ColumnDef<Transaction>[] = [
        {
            header: "Transaction ID",
            cell: (t) => {
                const displayId = t.gatewayPaymentId || (t.id.length > 14 ? `${t.id.slice(0, 8)}...${t.id.slice(-6)}` : t.id);
                return (
                    <div
                        className="font-mono text-tiny text-foreground-tertiary bg-muted/40 px-2 py-1 rounded border border-border uppercase inline-block"
                        title={t.gatewayPaymentId || t.id}
                    >
                        {displayId}
                    </div>
                );
            }
        },
        {
            header: "User",
            cell: (t) => {
                const user = (t.userId && typeof t.userId === 'object') ? t.userId : null;
                return (
                    <div>
                        <div className="font-bold text-foreground leading-none mb-1">
                            {user?.name || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Unknown'}
                        </div>
                        <div className="text-tiny text-foreground-subtle font-medium">
                            {user?.email || user?.mobile || 'No contact'}
                        </div>
                    </div>
                );
            }
        },
        {
            header: "Amount",
            cell: (t) => (
                <div className="font-bold text-foreground">
                    <span className="text-foreground-subtle font-medium mr-1">{t.currency}</span>
                    {formatStableNumber(t.amount ?? 0)}
                </div>
            )
        },
        {
            header: "Status",
            cell: (t) => (
                <span className={`px-2 py-1 rounded text-tiny font-bold uppercase tracking-wider ${t.status === 'SUCCESS' ? "bg-success/10 text-success-dark" :
                        t.status === 'FAILED' ? "bg-destructive/10 text-destructive" :
                            "bg-warning/10 text-warning-dark"
                    }`}>
                    {t.status}
                </span>
            )
        },
        {
            header: "Description",
            cell: (t) => (
                <div className="text-caption text-foreground-tertiary max-w-[200px] truncate italic">
                    {t.description || 'System transaction'}
                </div>
            )
        },
        {
            header: "Date",
            cell: (t) => (
                <div className="text-caption text-foreground-tertiary font-medium">
                    {formatAppDate(t.createdAt)}
                    <span className="text-tiny text-foreground-subtle ml-2">
                        {formatAppTime(t.createdAt, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>
            )
        }
    ];

    return { columns };
}
