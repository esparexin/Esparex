"use client";
import { PLAN_ACTIVE_FIELD } from "./PlanFormHelpers";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanBenefits(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { editPlan, register, setValue, formType } = planEditorState;
    return (
        <div className="flex flex-wrap items-center gap-6">
          {formType === "FREE_DEFAULT" && (
            <label className="flex cursor-pointer items-center gap-2 text-body font-medium text-foreground-secondary">
              <input
                type="checkbox"
                {...register("isDefault", {
                  onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                    if (e.target.checked) setValue("price", 0, { shouldValidate: true });
                  }
                })}
                disabled={Boolean(editPlan?.isDefault)}
                className="accent-primary disabled:opacity-60 disabled:cursor-not-allowed"
              />
              Free / Default Plan
            </label>
          )}
          <label className={`flex items-center gap-2 text-body font-medium ${editPlan?.isDefault && (editPlan?.status === 'ACTIVE' || editPlan?.active) ? 'text-foreground-tertiary cursor-not-allowed' : 'text-foreground-secondary cursor-pointer'}`}>
            <input
              type="checkbox"
              {...register(PLAN_ACTIVE_FIELD)}
              disabled={Boolean(editPlan?.isDefault && (editPlan?.status === 'ACTIVE' || editPlan?.active))}
              className="accent-primary disabled:opacity-60 disabled:cursor-not-allowed"
            />
            Active (visible to users)
          </label>
        </div>
    );
}
