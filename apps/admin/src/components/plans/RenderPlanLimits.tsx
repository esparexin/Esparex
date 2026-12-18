"use client";
import { FieldError } from "./PlanFormHelpers";
import { type PlanTypeLimitsSectionProps } from './planTypeLimitsSectionTypes';

export function renderPlanLimits(props: PlanTypeLimitsSectionProps) {
    const { register, errors, setValue, notificationChannels, inputCls, labelCls } = props;
    return (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Alert Slots</label>
            <input
              type="number"
              min={1}
              {...register("smartAlerts", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.smartAlerts)}
            />
            <FieldError message={errors.smartAlerts?.message} />
          </div>
          <div>
            <label className={labelCls}>Match Frequency</label>
            <select {...register("matchFrequency")} className={inputCls}>
              <option value="instant">Instant (Realtime)</option>
              <option value="hourly">Hourly</option>
              <option value="daily">Daily</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Radius Limit (km)</label>
            <input
              type="number"
              min={1}
              {...register("radiusLimitKm", { valueAsNumber: true })}
              className={inputCls}
              aria-invalid={Boolean(errors.radiusLimitKm)}
            />
            <FieldError message={errors.radiusLimitKm?.message} />
          </div>
          <div>
            <label className={labelCls}>Notification Channels</label>
            <div className="flex gap-3 pt-1">
              {["push", "email", "sms"].map((ch) => (
                <label
                  key={ch}
                  className="flex items-center gap-1.5 text-caption font-medium text-foreground-secondary cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={notificationChannels.includes(ch)}
                    onChange={(e) => {
                      const updated = e.target.checked
                        ? [...notificationChannels, ch]
                        : notificationChannels.filter((c) => c !== ch);
                      setValue("notificationChannels", updated, { shouldValidate: true });
                    }}
                    className="accent-primary"
                  />
                  {ch === "sms" ? "SMS" : ch.charAt(0).toUpperCase() + ch.slice(1)}
                </label>
              ))}
            </div>
            <FieldError message={errors.notificationChannels?.message} />
          </div>
        </div>
    );
}
