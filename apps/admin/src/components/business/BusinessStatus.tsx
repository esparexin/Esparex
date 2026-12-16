"use client";
import { type ColumnDef } from "@esparex/ui";
import { Business } from "@esparex/contracts";

const STATUS_STYLES: Record<
    string,
    {
        pill: string;
        dot: string;
    }
> = {
    live: {
        pill: "bg-success/10 text-success-dark border-success/20",
        dot: "bg-success",
    },
    pending: {
        pill: "bg-warning/10 text-warning-dark border-warning/20",
        dot: "bg-warning animate-pulse",
    },
    rejected: {
        pill: "bg-destructive/10 text-destructive border-destructive/20",
        dot: "bg-destructive",
    },
    suspended: {
        pill: "bg-destructive/10 text-destructive border-destructive/20",
        dot: "bg-destructive",
    },
    deleted: {
        pill: "bg-muted text-foreground-secondary border-border",
        dot: "bg-foreground-tertiary",
    },
    expired: {
        pill: "bg-warning/10 text-warning-dark border-warning/20",
        dot: "bg-warning",
    },
    deactivated: {
        pill: "bg-muted text-foreground-secondary border-border",
        dot: "bg-foreground-tertiary",
    },
};

function BusinessStatusBadge({
    status,
    glowForLive = false,
}: {
    status: string;
    glowForLive?: boolean;
}) {
    const styles = STATUS_STYLES[status] ?? {
        pill: "bg-muted text-foreground-secondary border-border",
        dot: "bg-foreground-tertiary",
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-tiny font-bold uppercase tracking-wider border ${styles.pill}`}
        >
            <span
                className={`size-[theme(spacing[1.5])] rounded-full ${styles.dot} ${
                    glowForLive && status === "live" ? "shadow-[0_0_6px_rgba(16,185,129,0.5)]" : ""
                }`}
            />
            {status}
        </span>
    );
}

export function createBusinessStatusColumn(glowForLive = false): ColumnDef<Business> {
    return {
        header: "Status",
        cell: (business) => <BusinessStatusBadge status={business.status} glowForLive={glowForLive} />,
    };
}
