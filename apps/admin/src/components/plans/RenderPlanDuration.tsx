"use client";
import { FieldError } from "./PlanFormHelpers";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanDuration(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { register, errors, formType, isDefault, inputCls, labelCls } = planEditorState;
    return (
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Price (₹)</label>
            <input
              type="number"
              min={0}
              {...register("price", { valueAsNumber: true })}
              className={inputCls + (formType === "FREE_DEFAULT" ? " cursor-not-allowed opacity-60" : "")}
              disabled={formType === "FREE_DEFAULT"}
            />
            <FieldError message={errors.price?.message} />
          </div>
          <div>
            <label className={labelCls}>Validity (Days)</label>
            <input
              type="number"
              min={1}
              {...register("durationDays", { valueAsNumber: true })}
              className={inputCls}
              disabled={isDefault}
            />
            <FieldError message={errors.durationDays?.message} />
          </div>
          <div>
            <label className={labelCls}>For Users</label>
            <select {...register("userType")} className={inputCls + " cursor-pointer"}>
              <option value="both">Both</option>
              <option value="normal">Normal</option>
              <option value="business">Business</option>
            </select>
          </div>
        </div>
    );
}
