"use client";
import { Field, SaveButton, SettingsSection, Toggle } from "./shared";
import { useGenericSettingsSectionModel } from './useGenericSettingsSectionModel';

export { type SettingsFieldSchema } from './useGenericSettingsSectionModel';
export function GenericSettingsSection(...args: Parameters<typeof useGenericSettingsSectionModel>) {
    const genericSettingsSectionModelState = useGenericSettingsSectionModel(...args);
    const { saving, title, description, fields, columns, formData, handleSave, updateField } = genericSettingsSectionModelState;

  return (
    <SettingsSection
      title={title}
      description={description}
      actions={<SaveButton saving={saving} onClick={handleSave} />}
    >
      <div className={`grid gap-4 ${
        columns === 3 ? "md:grid-cols-3" :
        columns === 2 ? "md:grid-cols-2" :
        "grid-cols-1"
      }`}>
        {fields.map((field) => (
          <div
            key={field.path}
            className={field.type === "toggle" ? "col-span-full" : ""}
          >
            {field.type === "toggle" ? (
              <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-foreground">{field.label}</p>
                  {field.description && (
                    <p className="text-caption text-foreground-tertiary">{field.description}</p>
                  )}
                </div>
                <div className="self-start sm:self-center">
                  <Toggle
                    checked={Boolean(formData[field.path])}
                    onChange={(val) => updateField(field.path, val)}
                    aria-label={field.label}
                  />
                </div>
              </div>
            ) : (
              <Field label={field.label} hint={field.description}>
                {field.type === "select" ? (
                  <select
                    value={(formData[field.path] ?? "") as string | number | undefined}
                    onChange={(e) => updateField(field.path, e.target.value)}
                    className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-body-lg md:text-body shadow-sm transition-all focus:border-primary focus:ring-2 focus:ring-primary/10"
                  >
                    {field.placeholder && <option value="">{field.placeholder}</option>}
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    value={(formData[field.path] ?? "") as string | number | undefined}
                    onChange={(e) => updateField(field.path, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-body-lg md:text-body shadow-sm transition-all focus:border-primary focus:ring-2 focus:ring-primary/10"
                    rows={3}
                  />
                ) : (
                  <input
                    type={field.type}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={(formData[field.path] ?? "") as string | number | undefined}
                    onChange={(e) =>
                      updateField(
                        field.path,
                        field.type === "number" ? Number(e.target.value) : e.target.value
                      )
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-body-lg md:text-body shadow-sm transition-all focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                )}
              </Field>
            )}
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}
