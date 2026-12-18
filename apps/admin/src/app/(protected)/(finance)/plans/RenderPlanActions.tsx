"use client";
import type { Plan } from "@esparex/contracts";
import { CheckCircle2, XCircle, Pencil, Archive, RotateCcw, ShieldCheck, type ColumnDef } from "@esparex/ui";
import { usePlans } from './usePlans';

export function renderPlanActions(plansState: ReturnType<typeof usePlans>): ColumnDef<Plan> {
    const { isMutating, handleRestore, onToggleClick, setShowModal, setEditPlan, setArchivingPlan } = plansState;
    return (
        {
            header: "Actions",
            cell: (plan) => {
                const status = plan.status ?? (plan.active ? "ACTIVE" : "INACTIVE");
                const isActive = status === "ACTIVE";
                const isArchived = status === "ARCHIVED";
                const isProtectedPlan = Boolean((plan.isDefault && isActive) || plan.isSystemPlan);
                return (
                    <div className="flex items-center gap-1 flex-wrap">
                        {/* Edit — always available unless archived */}
                        {!isArchived && (
                            <button
                                onClick={() => { setEditPlan(plan); setShowModal(true); }}
                                className="p-1.5 rounded text-foreground-tertiary hover:bg-muted transition-colors flex items-center gap-1 text-caption font-medium cursor-pointer"
                                aria-label={`Edit plan ${plan.name}`}
                            >
                                <Pencil size={13} aria-hidden="true" /> Edit
                            </button>
                        )}
                        {/* Toggle active/inactive — only for non-protected, non-archived plans */}
                        {!isArchived && !isProtectedPlan && (
                            <button
                                onClick={() => void onToggleClick(plan)}
                                disabled={isMutating}
                                aria-label={isActive ? `Disable plan ${plan.name}` : `Enable plan ${plan.name}`}
                                className={`p-1.5 rounded transition-colors flex items-center gap-1 text-caption font-medium ${
                                    isActive
                                        ? "text-destructive hover:bg-destructive/10"
                                        : "text-success hover:bg-success/10"
                                }`}
                            >
                                {isActive ? <><XCircle size={14} aria-hidden="true" /> Disable</> : <><CheckCircle2 size={14} aria-hidden="true" /> Enable</>}
                            </button>
                        )}
                        {/* Archive — only INACTIVE non-protected plans */}
                        {!isArchived && !isProtectedPlan && !isActive && (
                            <button
                                onClick={() => setArchivingPlan(plan)}
                                disabled={isMutating}
                                aria-label={`Archive plan ${plan.name}`}
                                className="p-1.5 rounded text-warning hover:bg-warning/10 transition-colors flex items-center gap-1 text-caption font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Archive size={13} aria-hidden="true" /> Archive
                            </button>
                        )}
                        {/* Restore — only ARCHIVED plans */}
                        {isArchived && (
                            <button
                                onClick={() => void handleRestore(plan.id)}
                                disabled={isMutating}
                                aria-label={`Restore plan ${plan.name}`}
                                className="p-1.5 rounded text-primary hover:bg-primary/10 transition-colors flex items-center gap-1 text-caption font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <RotateCcw size={13} aria-hidden="true" /> Restore
                            </button>
                        )}
                        {/* Protected Default Plan lock badge */}
                        {isProtectedPlan && !isArchived && (
                            <span
                                className="text-caption text-primary bg-primary-subtle border border-primary/20 font-semibold flex items-center gap-1 px-2 py-1 rounded-md"
                                title="Active Default Free Plan is mandatory and protected — cannot be disabled or archived."
                                aria-label="Active Default Free Plan protected"
                            >
                                <ShieldCheck size={13} className="text-primary" aria-hidden="true" /> Protected
                            </span>
                        )}
                    </div>
                );
            }
        }
    );
}
