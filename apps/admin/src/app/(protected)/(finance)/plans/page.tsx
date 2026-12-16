"use client";
import { CreditCard, DataTable, AlertCircle, Button } from "@esparex/ui";
import { PlanFormModal } from "@/components/plans/PlanFormModal";
import { ArchivePlanModal } from "@/components/plans/ArchivePlanModal";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { financeTabs } from "@/components/layout/adminModuleTabSets";
import { ConfirmDeactivateDialog } from "@/components/finance/ConfirmDeactivateDialog";
import { usePlans } from './usePlans';
import { usePlanColumns } from './UsePlanColumns';
import { renderPlanFilters } from './RenderPlanFilters';

export default function PlansPage() {
    const plansState = usePlans();
    const planColumnsState = usePlanColumns(plansState);
    const {
        plans, loading, error, isMutating, fetchPlans, handleArchive, togglingPlanId,
        confirmToggleStatus, cancelToggleStatus, showModal, setShowModal, editPlan, setEditPlan,
        archivingPlan, setArchivingPlan, search, typeFilter,
    } = plansState;
    const { columns } = planColumnsState;

    return (
        <>
            <AdminPageShell
                title="Plans & Packages"
                description="Manage subscription plans, ad packs, and spotlight credits."
                tabs={<AdminModuleTabs tabs={financeTabs} />}
                actions={
                    <Button
                        variant="primary"
                        onClick={() => { setEditPlan(null); setShowModal(true); }}
                    >
                        <CreditCard size={18} /> New Plan
                    </Button>
                }
            >
                <div className="flex flex-col gap-6">
                    {renderPlanFilters(plansState)}

                    {error && (
                        <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-4 text-body font-medium flex items-center gap-2">
                            <AlertCircle size={18} /> {error}
                        </div>
                    )}

                    <div className="min-h-0 flex-1">
                        <DataTable
                            data={plans}
                            columns={columns}
                            isLoading={loading}
                            emptyMessage="No plans found matching your criteria"
                            enableCsvExport
                            csvFileName="plans.csv"
                            enableColumnVisibility
                        />
                    </div>

                    <PlanFormModal
                        open={showModal}
                        onClose={() => { setShowModal(false); setEditPlan(null); }}
                        onSaved={() => { void fetchPlans({ q: search, type: typeFilter }); }}
                        editPlan={editPlan}
                    />
                </div>
            </AdminPageShell>

            <ConfirmDeactivateDialog
                isOpen={!!togglingPlanId}
                onClose={cancelToggleStatus}
                onConfirm={confirmToggleStatus}
                isMutating={isMutating}
                title="Deactivate Plan"
                description="Disabling this plan will prevent new users from purchasing or subscribing to it."
            />

            <ArchivePlanModal
                plan={archivingPlan}
                isOpen={!!archivingPlan}
                onClose={() => setArchivingPlan(null)}
                onConfirm={handleArchive}
                isMutating={isMutating}
            />
        </>
    );
}
