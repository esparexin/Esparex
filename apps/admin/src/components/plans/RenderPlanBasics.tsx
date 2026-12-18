"use client";
import { AlertCircle } from "@esparex/ui";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanBasics(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { validationErrorList, rootError, hasValidationErrors } = planEditorState;
    return (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-caption text-destructive shadow-sm animate-in fade-in slide-in-from-top-1"
        >
          <div className="flex items-center gap-2 font-semibold text-destructive">
            <AlertCircle size={16} className="text-destructive shrink-0" />
            <span>
              {rootError ? `Cannot Complete Action — ${rootError}` : "Validation Error — Please correct the highlighted fields:"}
            </span>
          </div>
          {hasValidationErrors && (
            <ul className="mt-2 space-y-1 pl-6 list-disc font-medium text-destructive">
              {validationErrorList.map(({ field, message }) => (
                <li key={field}>
                  <span className="font-semibold">{field}:</span> {message}
                </li>
              ))}
            </ul>
          )}
        </div>
    );
}
