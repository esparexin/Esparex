"use client";
import { CreditCard, DataTable, AlertCircle } from "@esparex/ui";
import { PlanFormModal } from "@/components/plans/PlanFormModal";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { financeTabs } from "@/components/layout/adminModuleTabSets";
import { ConfirmDeactivateDialog } from "@/components/finance/ConfirmDeactivateDialog";
import { Button } from "@esparex/ui";
import { useBusinessPlans } from './useBusinessPlans';
import { useBusinessPlanColumns } from './UseBusinessPlanColumns';

export default function BusinessPlansPage() {
    const businessPlansState = useBusinessPlans();
    const businessPlanColumnsState = useBusinessPlanColumns(businessPlansState);
    const {
        loading, error, isMutating, fetchPlans, togglingPlanId, confirmToggleStatus, cancelToggleStatus,
        showModal, setShowModal, editPlan, setEditPlan, search, replaceQueryState,
    } = businessPlansState;
    const { columns, businessPlans } = businessPlanColumnsState;

    return (
        <>
            <AdminPageShell
                title="Business Plans"
                description="Manage Business Base and Business Pro membership subscription plans."
                tabs={<AdminModuleTabs tabs={financeTabs} />}
                actions={
                    <Button
                        variant="primary"
                        onClick={() => { setEditPlan(null); setShowModal(true); }}
                    >
                        <CreditCard size={18} /> New Business Plan
                    </Button>
                }
            >
                <div className="flex flex-col gap-6">
                    <AdminFilterToolbar
                        search={search}
                        onSearchChange={(val) => replaceQueryState({ q: val })}
                        searchPlaceholder="Search business plans by name or code..."
                    />

                    {error && (
                        <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-4 text-body font-medium flex items-center gap-2">
                            <AlertCircle size={18} /> {error}
                        </div>
                    )}

                    <div className="min-h-0 flex-1">
                        <DataTable
                            data={businessPlans}
                            columns={columns}
                            isLoading={loading}
                            emptyMessage="No business plans found matching your criteria"
                            enableCsvExport
                            csvFileName="business-plans.csv"
                            enableColumnVisibility
                        />
                    </div>

                    <PlanFormModal
                        open={showModal}
                        onClose={() => { setShowModal(false); setEditPlan(null); }}
                        onSaved={() => { void fetchPlans({ q: search, userType: "business" }); }}
                        editPlan={editPlan}
                    />
                </div>
            </AdminPageShell>

            <ConfirmDeactivateDialog
                isOpen={!!togglingPlanId}
                onClose={cancelToggleStatus}
                onConfirm={confirmToggleStatus}
                isMutating={isMutating}
                title="Deactivate Business Plan"
                description="Disabling this plan will prevent new businesses from subscribing to it."
            />
        </>
    );
}
