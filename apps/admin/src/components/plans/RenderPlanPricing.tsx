"use client";
import { FieldError } from "./PlanFormHelpers";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanPricing(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { isEdit, register, setValue, errors, inputCls, labelCls } = planEditorState;
    return (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Plan Code *</label>
            <input
              {...register("code", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  setValue("code", e.target.value.toUpperCase(), { shouldValidate: true });
                }
              })}
              className={inputCls}
              placeholder="e.g. SPOTLIGHT_3"
              disabled={isEdit}
            />
            {isEdit && <p className="mt-1 text-tiny text-foreground-subtle">Code cannot be changed after creation.</p>}
            <FieldError message={errors.code?.message} />
          </div>
          <div>
            <label className={labelCls}>Plan Name *</label>
            <input
              {...register("name")}
              className={inputCls}
              placeholder="e.g. Spotlight 3 Credits"
            />
            <FieldError message={errors.name?.message} />
          </div>
        </div>
    );
}
