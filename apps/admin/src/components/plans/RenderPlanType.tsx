"use client";
import { Controller } from "react-hook-form";
import { type PlanType } from "./PlanFormHelpers";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanType(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { isEdit, setValue, control, isDefault, inputCls, labelCls } = planEditorState;
    return (
        <div>
          <label className={labelCls}>Plan Type</label>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <select
                {...field}
                disabled={isEdit}
                className={inputCls + " font-medium" + (isEdit ? " cursor-not-allowed opacity-60" : " cursor-pointer")}
                onChange={(e) => {
                  const newType = e.target.value as PlanType;
                  field.onChange(newType);
                  if (newType === "FREE_DEFAULT") {
                    setValue("isDefault", true);
                    setValue("price", 0);
                    setValue("durationDays", 30);
                  } else if (isDefault) {
                    setValue("isDefault", false);
                  }
                }}
              >
                <option value="FREE_DEFAULT">🆓 Free Plan (Default)</option>
                <option value="AD_PACK">📦 Ad Pack</option>
                <option value="BOOST_AD">⚡ Boost Ad</option>
                <option value="SPOTLIGHT">Spotlight</option>
                <option value="SMART_ALERT">🔔 Smart Alert</option>
              </select>
            )}
          />
          {isEdit && <p className="mt-1 text-tiny text-foreground-subtle">Plan Type cannot be changed after creation.</p>}
        </div>
    );
}
