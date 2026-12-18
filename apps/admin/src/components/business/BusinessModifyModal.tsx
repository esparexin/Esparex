"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Loader2, Pencil } from "@esparex/ui";
import { BusinessModifyLocationSection } from "./BusinessModifyLocationSection";
import { useBusinessModifyModalModel } from './UseBusinessModifyModalModel';

export function BusinessModifyModal(...args: Parameters<typeof useBusinessModifyModalModel>) {
    const businessModifyModalModelState = useBusinessModifyModalModel(...args);
    const { business, onClose, form, setForm, loading, error, setError, renderField, handleSubmit } = businessModifyModalModelState;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden rounded-2xl p-0 flex flex-col">
        <DialogHeader className="p-6 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Pencil size={18} />
            </div>
            <div>
              <DialogTitle className="text-body-lg font-bold text-foreground">Modify Business</DialogTitle>
              <DialogDescription className="text-caption text-foreground-tertiary mt-0.5">
                Editing <span className="font-semibold text-foreground-secondary">{business.name}</span> — status will remain unchanged.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Core Info */}
          <section className="space-y-3">
            <p className="text-tiny font-bold text-foreground-subtle uppercase tracking-widest">Business Info</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderField("name", "Business Name *")}
              {renderField("mobile", "Mobile Number")}
              {renderField("email", "Email Address", { type: "email" })}
              {renderField("website", "Website")}
              {renderField("gstNumber", "GST Number")}
              {renderField("registrationNumber", "Registration Number")}
            </div>
            {renderField("description", "Description", { rows: 3 })}
          </section>

          {/* Location Section */}
          <BusinessModifyLocationSection
            form={form}
            setForm={setForm}
            loading={loading}
            setError={setError}
            renderField={renderField}
            initialDisplay={business.location?.display}
          />

          {error && (
            <p className="text-caption text-destructive bg-destructive/5 border border-destructive/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="p-6 border-t border-border bg-muted/30 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-5 py-2 rounded-xl border border-border text-foreground-secondary font-semibold hover:bg-card transition-all text-body cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all text-body flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Pencil size={16} />}
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
