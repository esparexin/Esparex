"use client";
import { X, CreditCard, DialogDescription, DialogTitle } from "@esparex/ui";
import { usePlanEditor } from './usePlanEditor';

export function renderPlanSummary(planEditorState: NonNullable<ReturnType<typeof usePlanEditor>>) {
    const { onClose, editPlan, isEdit } = planEditorState;
    return (
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <CreditCard size={16} />
            </div>
            <div>
              <DialogTitle className="text-body font-semibold text-foreground">
                {isEdit ? "Edit Plan" : "Create New Plan"}
              </DialogTitle>
              <DialogDescription className="text-tiny text-foreground-tertiary">
                {isEdit ? `Editing: ${editPlan?.name}` : "Configure plan type, pricing, and limits"}
              </DialogDescription>
            </div>
          </div>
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
