"use client";
import { FieldError } from "./PlanFormHelpers";
import { renderPlanLimits } from './RenderPlanLimits';
import { type PlanTypeLimitsSectionProps } from './planTypeLimitsSectionTypes';

export function PlanTypeLimitsSection(props: PlanTypeLimitsSectionProps) {
    const { formType, register, errors, inputCls, labelCls } = props;

  return (
    <div className="rounded-xl border border-border bg-muted/40 p-4">
      <p className="mb-3 text-caption font-semibold uppercase tracking-widest text-foreground-subtle">
        Limits & Credits
      </p>
      {formType === "FREE_DEFAULT" && (
        <div className="grid grid-cols-1 gap-4">
          {([
            ["maxAds", "Monthly free ads"],
            ["maxServices", "Active services"],
            ["maxParts", "Active spare parts"],
            ["smartAlerts", "Monthly free Smart Alerts"],
          ] as const).map(([field, label]) => (
            <div key={field}>
              <label className={labelCls} htmlFor={field}>{label}</label>
              <input
                id={field}
                type="number"
                min={field === "maxAds" ? 1 : 0}
                {...register(field, { valueAsNumber: true })}
                className={inputCls}
                aria-invalid={Boolean(errors[field])}
                aria-describedby={errors[field] ? `${field}-error` : undefined}
              />
              <FieldError id={`${field}-error`} message={errors[field]?.message} />
            </div>
          ))}
        </div>
      )}
      {formType === "AD_PACK" && (
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className={labelCls}>Ad Posting Credits (Slots)</label>
            <input
              type="number"
              min={1}
              {...register("maxAds", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.maxAds)}
            />
            <FieldError message={errors.maxAds?.message} />
            <p className="mt-1 text-tiny text-foreground-subtle">
              Number of ad posting slots granted to the user upon purchasing this pack.
            </p>
          </div>
        </div>
      )}
      {formType === "BOOST_AD" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Search Priority Weight (1..10)</label>
            <input
              type="number"
              min={1}
              max={10}
              {...register("priorityWeight", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.priorityWeight)}
            />
            <FieldError message={errors.priorityWeight?.message} />
            <p className="mt-1 text-tiny text-foreground-subtle">
              Boost multiplier used by SearchRankingService.
            </p>
          </div>
        </div>
      )}
      {formType === "SPOTLIGHT" && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Spotlight Credits</label>
            <input
              type="number"
              min={1}
              {...register("spotlightCredits", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.spotlightCredits)}
            />
            <FieldError message={errors.spotlightCredits?.message} />
            <p className="mt-1 text-tiny text-foreground-subtle">
              1 credit = 1 ad featured for the duration
            </p>
          </div>
          <div>
            <label className={labelCls}>Priority Weight</label>
            <input
              type="number"
              min={1}
              max={10}
              {...register("priorityWeight", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.priorityWeight)}
            />
            <FieldError message={errors.priorityWeight?.message} />
          </div>
        </div>
      )}
      {formType === "SMART_ALERT" && (
        renderPlanLimits(props)
      )}
    </div>
  );
}
