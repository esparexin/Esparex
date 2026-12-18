"use client";
import type { Plan } from "@esparex/contracts";
import { CheckCircle2, XCircle, Activity, Pencil, ShieldCheck, Award, type ColumnDef } from "@esparex/ui";
import { useBusinessPlans } from './useBusinessPlans';

export function useBusinessPlanColumns(businessPlansState: ReturnType<typeof useBusinessPlans>) {
    const { plans, isMutating, onToggleClick, setShowModal, setEditPlan } = businessPlansState;

    const columns: ColumnDef<Plan>[] = [
        {
            header: "Plan Name & Code",
            cell: (plan: Plan) => (
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-primary/10 text-primary border border-primary/20">
                        <Award size={20} />
                    </div>
                    <div>
                        <div className="font-bold text-foreground flex items-center gap-2">
                            {plan.name}
                            {plan.isDefault && (
                                <span className="text-tiny bg-primary/10 text-primary font-semibold px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    Default Business Plan
                                </span>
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
            header: "Pricing & Duration",
            cell: (plan: Plan) => (
                <div className="flex flex-col">
                    <span className="font-bold text-body text-foreground-secondary">
                        {plan.price === 0 ? "Free / Included" : `${plan.currency} ${plan.price}`}
                    </span>
                    <span className="text-tiny text-foreground-subtle font-medium">
                        {plan.durationDays ? `${plan.durationDays} Days / Year` : "365 Days"}
                    </span>
                </div>
            )
        },
        {
            header: "Trust & Priority",
            cell: (plan: Plan) => (
                <div className="flex flex-col gap-1">
                    <span className="text-caption font-semibold text-foreground-secondary flex items-center gap-1">
                        <Activity size={12} className="text-info" /> Priority: {plan.features?.priorityWeight ?? 1}/10
                    </span>
                    <span className="text-tiny text-foreground-tertiary uppercase tracking-widest flex items-center gap-1">
                        <ShieldCheck size={10} className={plan.features?.businessBadge ? "text-success" : "text-foreground-subtle"} />
                        Badge: {plan.features?.businessBadge ? "Enabled" : "Disabled"}
                    </span>
                </div>
            )
        },
        {
            header: "Posting Quotas",
            cell: (plan: Plan) => (
                <div className="text-caption text-foreground-secondary flex flex-col gap-1">
                    <div>Ads: <span className="font-medium text-foreground">{plan.limits?.maxAds ?? "Configurable"}</span></div>
                    <div>Services: <span className="font-medium text-foreground">{plan.limits?.maxServices ?? "Configurable"}</span></div>
                    <div>Spare Parts: <span className="font-medium text-foreground">{plan.limits?.maxParts ?? "Configurable"}</span></div>
                </div>
            )
        },
        {
            header: "Status",
            cell: (plan: Plan) => (
                <button
                    type="button"
                    onClick={() => onToggleClick(plan)}
                    disabled={isMutating}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-caption font-medium transition-colors cursor-pointer ${
                        plan.active
                            ? "bg-success/10 text-success border border-success/20 hover:bg-success/20"
                            : "bg-muted text-foreground-secondary border border-border hover:bg-muted/80"
                    }`}
                >
                    {plan.active ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {plan.active ? "Active" : "Inactive"}
                </button>
            )
        },
        {
            header: "Actions",
            cell: (plan: Plan) => (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setEditPlan(plan);
                            setShowModal(true);
                        }}
                        className="p-1.5 text-foreground-subtle hover:text-primary rounded-lg hover:bg-primary/10 transition-colors"
                        title="Edit Plan"
                        aria-label={`Edit ${plan.name}`}
                    >
                        <Pencil size={15} />
                    </button>
                </div>
            )
        }
    ];

    const businessPlans = plans.filter((p) => p.userType === "business");

    return { columns, businessPlans };
}
