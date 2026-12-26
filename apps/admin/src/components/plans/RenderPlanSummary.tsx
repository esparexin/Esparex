"use client";
import { X, DialogDescription, DialogTitle } from "@esparex/ui";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanSummary(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { onClose, editPlan, isEdit } = planEditorState;
    return (
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <DialogTitle className="text-body font-semibold text-foreground">
            {isEdit ? "Edit Plan" : "Create New Plan"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {isEdit ? `Editing: ${editPlan?.name}` : "Configure plan type, pricing, and limits"}
          </DialogDescription>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-foreground-subtle hover:bg-muted hover:text-foreground-secondary cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>
    );
}
