"use client";
import { Field, Input } from "@esparex/ui";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanPricing(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { isEdit, register, setValue, errors, inputCls, labelCls } = planEditorState;
    return (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Plan Code" labelClassName={labelCls} required error={errors.code?.message}>
            <Input
              {...register("code", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  setValue("code", e.target.value.toUpperCase(), { shouldValidate: true });
                }
              })}
              className={inputCls}
              placeholder="e.g. SPOTLIGHT_3"
              disabled={isEdit}
            />
          </Field>
          <Field label="Plan Name" labelClassName={labelCls} required error={errors.name?.message}>
            <Input
              {...register("name")}
              className={inputCls}
              placeholder="e.g. Spotlight 3 Credits"
            />
          </Field>
        </div>
    );
}
