"use client";
import { CreditCard, Dialog, DialogContent } from "@esparex/ui";
import { FieldError } from "./PlanFormHelpers";
import { PlanTypeLimitsSection } from "./PlanTypeLimitsSection";
import { type PlanFormModalProps, usePlanEditor } from './usePlanEditor';
import { renderPlanSummary } from './RenderPlanSummary';
import { renderPlanBasics } from './RenderPlanBasics';
import { renderPlanType } from './RenderPlanType';
import { renderPlanPricing } from './RenderPlanPricing';
import { renderPlanDuration } from './RenderPlanDuration';
import { renderPlanBenefits } from './RenderPlanBenefits';

export function PlanFormModal(props: PlanFormModalProps) {
    const planEditorState = usePlanEditor(props);
    const {
        open, onClose, editPlan, isEdit, register, handleSubmit, setValue, errors, isSubmitting,
        formType, isDefault, notificationChannels, onValidSubmit, onInvalidSubmit, inputCls, labelCls,
        hasSummaryErrors,
    } = planEditorState;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="w-full max-w-lg max-h-[85dvh] overflow-hidden rounded-2xl bg-card shadow-2xl p-0 flex flex-col">
        {/* Header */}
        {renderPlanSummary(planEditorState)}

        {/* Body */}
        <form
          onSubmit={(e) => { void handleSubmit(onValidSubmit, onInvalidSubmit)(e); }}
          className="flex-1 overflow-y-auto"
        >
          <div className="space-y-4 px-5 py-4">
            {/* Error Summary */}
            {hasSummaryErrors && (
              renderPlanBasics(planEditorState)
            )}

            {/* Plan Type */}
            {renderPlanType(planEditorState)}

            {/* Basic Info */}
            {renderPlanPricing(planEditorState)}

            <div>
              <label className={labelCls}>Description</label>
              <textarea
                {...register("description")}
                className={inputCls + " resize-none"}
                rows={2}
                placeholder="Short description shown to users"
              />
              <FieldError message={errors.description?.message} />
            </div>

            {/* Pricing + Validity */}
            {renderPlanDuration(planEditorState)}

            {/* Limits & Credits conditional sub-form */}
            <PlanTypeLimitsSection
              formType={formType}
              register={register}
              errors={errors}
              setValue={setValue}
              notificationChannels={notificationChannels}
              inputCls={inputCls}
              labelCls={labelCls}
            />

            {/* Flags */}
            {renderPlanBenefits(planEditorState)}

            {/* Default Plan Status Note */}
            {formType === "FREE_DEFAULT" && editPlan?.isDefault && (
              <p className="text-caption text-primary bg-primary/5 border border-primary/20 p-2.5 rounded-lg">
                ℹ️ This is the active platform Default Free Plan. To change the default plan, designate a different Free Plan as default.
              </p>
            )}
            {formType === "FREE_DEFAULT" && isDefault && !editPlan?.isDefault && (
              <p className="text-caption text-warning bg-warning/10 border border-warning/20 p-2.5 rounded-lg">
                ⚠️ Designating this plan as Default will automatically demote the current Default Free Plan.
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-card px-4 py-2 text-body font-medium text-foreground-secondary hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-body font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
            >
              <CreditCard size={15} />
              {isSubmitting ? "Saving…" : isEdit ? "Update Plan" : "Create Plan"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
