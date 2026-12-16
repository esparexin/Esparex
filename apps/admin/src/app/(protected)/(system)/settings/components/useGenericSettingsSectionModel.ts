"use client";
import { useEffect, useState } from "react";
import type { AdminSettingsSectionProps } from "./types";
import type { SystemConfigPatch } from "@/types/systemConfig";

type SettingsPrimitive = string | number | boolean | null | undefined;

type SettingsValue =
  | SettingsPrimitive
  | SettingsPrimitive[]
  | { [key: string]: SettingsValue };

type SettingsObject = Record<string, SettingsValue>;

export type SettingsFieldSchema = {
  type: "toggle" | "number" | "text" | "password" | "datetime-local" | "select" | "textarea";
  label: string;
  description?: string;
  path: string; // nested path within the section config
  default?: SettingsValue;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  placeholder?: string;
  /** Custom transform from config value to local state (e.g. join array) */
  transform?: (val: unknown) => SettingsValue;
  /** Custom serialize from local state to config value (e.g. split string) */
  serialize?: (val: SettingsValue) => SettingsValue;
  /** Preserve existing secret when the UI only receives a masked placeholder from the API. */
  preserveMasked?: boolean;
};

interface GenericSettingsSectionProps extends AdminSettingsSectionProps {
  title: string;
  description: string;
  configPath: string; // The top-level key in config (e.g. 'location', 'security')
  successMessage: string;
  fields: SettingsFieldSchema[];
  columns?: 1 | 2 | 3;
}

export function useGenericSettingsSectionModel({
  config,
  saving,
  onSave,
  title,
  description,
  configPath,
  successMessage,
  fields,
  columns = 2,
}: GenericSettingsSectionProps) {

  const [formData, setFormData] = useState<Record<string, SettingsValue>>({});

  // Sync from config when it changes
  useEffect(() => {
    void (async () => {
      const rootConfig = config as Record<string, unknown> | null;
      const sectionConfig = (rootConfig?.[configPath] ?? {}) as SettingsObject;
      const initialData: Record<string, SettingsValue> = {};

      fields.forEach((field) => {
        // Handle nested paths if needed
        const parts = field.path.split(".");
        let val: unknown = parts.reduce(
          (acc, part) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[part] : undefined),
          sectionConfig as unknown
        );

        if (val === undefined) val = field.default;

        if (field.transform) {
          val = field.transform(val);
        }
        if (field.preserveMasked && typeof val === "string" && val.includes("*")) {
          val = "";
        }
        initialData[field.path] = val as SettingsValue;
      });

      setFormData(initialData);
    })();
  }, [config, configPath, fields]);

  const handleSave = () => {
    const payload: SettingsObject = {};
    fields.forEach((field) => {
      let val = formData[field.path];
      if (field.preserveMasked && (val === "" || val === undefined || val === null)) {
        return;
      }
      if (field.serialize) {
        val = field.serialize(val);
      }

      // Reconstruct nested object structure
      const parts = field.path.split(".");
      const last = parts.pop()!;
      let current: SettingsObject = payload;
      parts.forEach((part) => {
        const existing = current[part];
        if (!existing || typeof existing !== "object" || Array.isArray(existing)) {
          current[part] = {};
        }
        current = current[part] as SettingsObject;
      });
      current[last] = val;
    });

    void onSave({ [configPath]: payload } as SystemConfigPatch, successMessage);
  };

  const updateField = (path: string, value: SettingsValue) => {
    setFormData((prev) => ({ ...prev, [path]: value }));
  };

    return { saving, title, description, fields, columns, formData, handleSave, updateField };
}
