import { focusFieldError } from "@/lib/formHelpers";
import type { FieldPath, UseFormReturn } from "react-hook-form";
import { isAPIError } from "@/lib/api/APIError";
import { EsparexError } from "@/lib/errorHandler";

type BackendFieldError = { field: string; message: string };

function isFieldError(item: unknown): item is BackendFieldError {
  return (
    typeof item === "object" &&
    item !== null &&
    "field" in item && typeof item.field === "string" && item.field.length > 0 &&
    "message" in item && typeof item.message === "string"
  );
}

function extractDetailsPayload(error: unknown): unknown {
  if (isAPIError(error)) {
    return error.details ?? error.response?.data;
  }

  if (error instanceof EsparexError) {
    return error.context?.details;
  }

  if (!error || typeof error !== "object") return undefined;

  const record = error as {
    details?: unknown;
    context?: { details?: unknown };
    response?: { data?: unknown };
  };

  return record.details ?? record.context?.details ?? record.response?.data;
}

function extractFieldErrors(payload: unknown): BackendFieldError[] {
  if (Array.isArray(payload)) {
    return payload.filter(isFieldError);
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const record = payload as Record<string, unknown>;

  if (Array.isArray(record.details)) {
    return record.details.filter(isFieldError);
  }

  if (record.details && typeof record.details === "object" && !Array.isArray(record.details)) {
    return Object.entries(record.details as Record<string, unknown>)
      .flatMap(([field, message]) => typeof message === "string" ? [{ field, message }] : []);
  }

  // Do NOT fall through to treating top-level keys as field errors.
  // A 500 with body {code, message} would create phantom errors for
  // non-existent "code"/"message" fields, causing the caller to skip the
  // generic popup while nothing is displayed (silent swallow).
  // Only details-shaped payloads produce field errors.
  return [];
}

/**
 * Injects API field-level validation errors into react-hook-form state.
 *
 * Backend format: `error.details = [{ field: "email", message: "..." }, ...]`
 *
 * Returns true if at least one field error was injected (caller can skip
 * showing a generic popup since the field itself is highlighted).
 */
export function injectApiErrors<T extends Record<string, unknown>>(
  form: Pick<UseFormReturn<T>, "setError">,
  error: unknown,
  options?: { messages: Partial<Record<FieldPath<T>, string>>; deferFocus: boolean },
): boolean {
  const details = extractFieldErrors(extractDetailsPayload(error));
  if (details.length === 0) return false;

  let firstField: string | undefined;
  for (const item of details) {
    const field = item.field as FieldPath<T>;
    if (options && !Object.prototype.hasOwnProperty.call(options.messages, field)) continue;
    form.setError(field, {
      type: "server",
      message: options ? options.messages[field] : item.message,
    });
    firstField ??= field;
  }

  if (firstField && !options?.deferFocus) focusFieldError(firstField);

  return Boolean(firstField);
}
