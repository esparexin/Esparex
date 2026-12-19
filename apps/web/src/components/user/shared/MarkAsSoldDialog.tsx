"use client";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, FormError, RadioGroup, RadioGroupItem, CheckCircle, Store, ExternalLink, MoreHorizontal } from "@esparex/ui";
import { type SoldReason, useMarkAsSoldDialogModel } from './useMarkAsSoldDialogModel';

export { type SoldReason, type MarkAsSoldDialogProps } from './useMarkAsSoldDialogModel';
export const SOLD_REASON_OPTIONS: Array<{
  value: SoldReason;
  label: string;
  description: string;
  icon: typeof Store;
}> = [
  {
    value: "sold_on_platform",
    label: "Sold on Esparex",
    description: "Buyer contacted me through this platform",
    icon: Store,
  },
  {
    value: "sold_outside",
    label: "Sold on Another Platform",
    description: "Sold through a different website or app",
    icon: ExternalLink,
  },
  {
    value: "no_longer_available",
    label: "Others (Offline / Direct)",
    description: "Sold directly to someone I know or offline",
    icon: MoreHorizontal,
  },
];

export function MarkAsSoldDialog(...args: Parameters<typeof useMarkAsSoldDialogModel>) {
    const markAsSoldDialogModelState = useMarkAsSoldDialogModel(...args);
    const {
        open, onOpenChange, adTitle, description, error, activeReason, isSubmitting, handleReasonChange,
        handleSubmit,
    } = markAsSoldDialogModelState;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] p-5 sm:p-6 rounded-2xl bg-card border border-border shadow-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="flex items-center gap-2 text-body-lg font-bold text-foreground">
            <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <CheckCircle className="h-4 w-4 text-primary" />
            </div>
            Mark as Sold
          </DialogTitle>
          <DialogDescription className="text-caption text-foreground-subtle leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-3">
          {adTitle && (
            <div className="bg-muted/50 p-3 rounded-xl border border-border">
              <p className="text-tiny font-medium text-foreground-subtle mb-0.5">Listing</p>
              <p className="text-caption font-semibold text-foreground line-clamp-2">{adTitle}</p>
            </div>
          )}

          <div className="space-y-2">
            <p id="sold-reason-label" className="text-caption font-semibold text-foreground">Where was it sold?</p>
            <RadioGroup
              aria-labelledby="sold-reason-label"
              value={activeReason || ""}
              onValueChange={handleReasonChange}
              className="gap-2"
            >
              {SOLD_REASON_OPTIONS.map((opt) => {
                const isSelected = activeReason === opt.value;
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.value}
                    htmlFor={`sold-opt-${opt.value}`}
                    className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                        : "border-border bg-card hover:bg-muted/40"
                    }`}
                  >
                    <RadioGroupItem value={opt.value} id={`sold-opt-${opt.value}`} className="mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-semibold text-caption text-foreground">
                        <Icon className="size-[theme(spacing[3.5])] text-primary shrink-0" />
                        {opt.label}
                      </div>
                      <p className="text-tiny text-foreground-subtle mt-0.5">{opt.description}</p>
                    </div>
                  </label>
                );
              })}
            </RadioGroup>
            <FormError message={error} />
          </div>

          <div className="bg-warning/10 border border-warning/30 rounded-xl p-2.5">
            <p className="text-tiny text-warning-dark dark:text-warning">
              <strong>Note:</strong> Once marked as sold, this listing will be marked inactive and removed from public search feeds.
            </p>
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-1 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="w-full sm:w-auto h-11 rounded-xl text-caption font-semibold cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!activeReason || isSubmitting}
            className="w-full sm:w-auto h-11 bg-primary hover:bg-primary/90 text-primary-foreground text-caption font-bold rounded-xl shadow-sm cursor-pointer"
          >
            {isSubmitting ? "Updating..." : "Confirm Sold"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
