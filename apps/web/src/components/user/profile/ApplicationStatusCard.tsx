import { Card, type LucideIcon } from "@esparex/ui";

interface StatusCardProps {
    badge: { label: string; className: string };
    Icon: LucideIcon;
    iconBgClass: string;
    subtitle: string;
    businessName: string;
    businessCategory?: string;
    children?: React.ReactNode;
    actions: React.ReactNode;
}

export const TIMELINE_STEPS = [
    { title: "Submitted", desc: "Docs received", state: "done" },
    { title: "Under Review", desc: "Verifying details", state: "active" },
    { title: "Activation", desc: "24–48h estimate", state: "upcoming" },
] as const;

export function StatusCard({
    badge,
    Icon,
    iconBgClass,
    subtitle,
    businessName,
    businessCategory,
    children,
    actions,
}: StatusCardProps) {
    return (
        <Card className="rounded-2xl border border-border shadow-sm bg-card p-3.5 sm:p-4">
            {/* Unified Compact Header: Identity + Badge + Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/70">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${iconBgClass}`}>
                        <Icon className="h-[18px] w-[18px]" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-body font-bold text-foreground truncate">{businessName}</span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-tiny font-semibold border shrink-0 ${badge.className}`}>
                                {badge.label}
                            </span>
                            {businessCategory && (
                                <span className="text-tiny text-foreground-secondary hidden sm:inline-block shrink-0 px-2 py-0.5 rounded-md bg-muted/60 border border-border/70">
                                    {businessCategory}
                                </span>
                            )}
                        </div>
                        <p className="text-tiny text-foreground-secondary mt-0.5 truncate">{subtitle}</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                    {actions}
                </div>
            </div>

            {/* Compact Body / Timeline */}
            {children && <div className="mt-2.5">{children}</div>}
        </Card>
    );
}
