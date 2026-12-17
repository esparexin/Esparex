"use client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Button } from "@esparex/ui";
import { useBusinessReasonModalModel } from './useBusinessReasonModalModel';

export function BusinessReasonModal(...args: Parameters<typeof useBusinessReasonModalModel>) {
    const businessReasonModalModelState = useBusinessReasonModalModel(...args);
    const {
        businessName, title, description, notice, label, placeholder, submitLabel, submittingLabel,
        Icon, rows, minLength, onClose, reason, setReason, loading, error, setError, inputId, errorId,
        styles, handleSubmit,
    } = businessReasonModalModelState;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
        <DialogHeader className={`p-6 border-b border-border ${styles.header}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${styles.iconWrap}`}>
              <Icon size={20} />
            </div>
            <div>
              <DialogTitle className="text-body-lg font-bold text-foreground">{title}</DialogTitle>
              <DialogDescription className="text-caption text-foreground-tertiary mt-0.5">
                {description}{" "}
                <span className="font-semibold text-foreground-secondary">{businessName}</span>.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-4">
          <div className={`flex items-start gap-2 p-3 rounded-lg border text-caption ${styles.notice}`}>
            <Icon size={14} className="shrink-0 mt-0.5" />
            {notice}
          </div>
          <div>
            <label
              htmlFor={inputId}
              className="block text-tiny font-bold text-foreground-secondary mb-1.5 uppercase tracking-wider"
            >
              {label} <span className="text-destructive">*</span>
            </label>
            <textarea
              id={inputId}
              className={`w-full px-3 py-2 rounded-lg border border-input bg-background text-body text-foreground placeholder:text-muted-foreground focus:outline-none resize-none transition-all ${styles.field}`}
              rows={rows}
              placeholder={placeholder}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setError("");
              }}
              disabled={loading}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              autoFocus
            />
            {error && (
              <p id={errorId} role="alert" className="text-caption text-destructive mt-1">
                {error}
              </p>
            )}
            {minLength ? (
              <p className="text-tiny text-foreground-subtle mt-1">
                {reason.trim().length} / min {minLength} characters
              </p>
            ) : null}
          </div>
        </div>

        <DialogFooter className="px-6 pb-6 pt-0 border-0 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={styles.action}
            onClick={handleSubmit}
            disabled={loading || !reason.trim()}
          >
            <Icon size={16} />
            {loading ? submittingLabel : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
