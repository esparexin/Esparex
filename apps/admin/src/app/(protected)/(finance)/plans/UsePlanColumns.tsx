"use client";
import type { Plan } from "@esparex/contracts";
import { Package, Users, Activity, ShieldCheck, type ColumnDef } from "@esparex/ui";
import { usePlans } from './usePlans';
import { renderPlanActions } from './RenderPlanActions';

export function usePlanColumns(plansState: ReturnType<typeof usePlans>) {

    const columns: ColumnDef<Plan>[] = [
        {
            header: "Plan Name & Code",
            cell: (plan) => (
                <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${plan.type === "AD_PACK" ? "bg-primary/10 text-primary" :
                        plan.type === "SPOTLIGHT" ? "bg-warning/10 text-warning" :
                            "bg-muted text-foreground-secondary"
                        }`}>
                        <Package size={20} />
                    </div>
                    <div>
                        <div className="font-bold text-foreground flex items-center gap-2">
                            {plan.name}
                            {plan.isDefault && (
                                <span className="text-tiny bg-muted text-foreground-secondary px-1.5 py-0.5 rounded uppercase tracking-wider">Default</span>
                            )}
                        </div>
                        <div className="text-tiny font-mono text-foreground-tertiary bg-muted/40 px-1.5 py-0.5 rounded border border-border w-fit mt-1">
                            {plan.code}
                        </div>
                    </div>
                </div>
            )
        },
        {
            header: "Pricing",
            cell: (plan) => (
                <div className="flex flex-col">
                    <span className="font-bold text-body text-foreground-secondary">
                        {plan.price === 0 ? "Free" : `${plan.currency} ${plan.price}`}
                    </span>
                    <span className="text-tiny text-foreground-subtle font-medium">
                        {plan.durationDays ? `${plan.durationDays} Days` : "Lifetime"}
                    </span>
                </div>
            )
        },
        {
            header: "Type & Audience",
            cell: (plan) => (
                <div className="flex flex-col gap-1">
                    <span className="text-caption font-semibold text-foreground-secondary flex items-center gap-1">
                        <Activity size={12} className="text-foreground-subtle" /> {plan.type.replace("_", " ")}
                    </span>
                    <span className="text-tiny text-foreground-tertiary uppercase tracking-widest flex items-center gap-1">
                        <Users size={10} /> {plan.userType}
                    </span>
                </div>
            )
        },
        {
            header: "Key Limits",
            cell: (plan) => (
                <div className="text-caption text-foreground-secondary flex flex-col gap-1">
                    {plan.type === "FREE_DEFAULT" && (
                        <div>Free Slots: <strong className="font-semibold text-success-dark">{plan.limits?.maxAds ?? 2}/month</strong></div>
                    )}
                    {plan.type === "AD_PACK" && (
                        <div>Ad Slots: <strong className="font-semibold text-warning">{plan.limits?.maxAds ?? 1} Slots</strong></div>
                    )}
                    {plan.type === "BOOST_AD" && (
                        <div>Boost Priority: <strong className="font-semibold text-warning">{plan.features?.priorityWeight ?? 2}x Weight</strong></div>
                    )}
                    {plan.type === "SPOTLIGHT" && (
                        <div>Spotlight: <strong className="font-semibold text-info">{plan.limits?.spotlightCredits ?? 1} Credits</strong></div>
                    )}
                    {plan.type === "SMART_ALERT" && (
                        <div>Alert Slots: <strong className="font-semibold text-info">{plan.limits?.smartAlerts ?? 1} Slots</strong></div>
                    )}
                </div>
            )
        },
        {
            header: "Status",
            cell: (plan) => {
                const status = plan.status ?? (plan.active ? "ACTIVE" : "INACTIVE");
                type CfgEntry = { dot: string; label: string; text: string };
                const fallback: CfgEntry = { dot: "bg-foreground-tertiary", label: "Inactive", text: "text-foreground-secondary" };
                const statusConfig: Partial<Record<string, CfgEntry>> = {
                    ACTIVE: { dot: "bg-success", label: "Active", text: "text-success" },
                    INACTIVE: fallback,
                    DRAFT: { dot: "bg-info", label: "Draft", text: "text-info" },
                    ARCHIVED: { dot: "bg-warning", label: "Archived", text: "text-warning" },
                };
                const cfg: CfgEntry = statusConfig[status] ?? fallback;
                return (
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                        <span className={`capitalize text-caption font-medium ${cfg.text}`}>
                            {cfg.label}
                        </span>
                        {plan.isSystemPlan && (
                            <ShieldCheck size={12} className="text-info" aria-label="System protected plan" />
                        )}
                    </div>
                );
            }
        },
        renderPlanActions(plansState)
    ];

    return { columns };
}
