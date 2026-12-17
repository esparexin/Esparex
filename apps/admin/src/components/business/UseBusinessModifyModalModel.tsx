"use client";
import { useState } from "react";
import { mapErrorToMessage } from "@/lib/mapErrorToMessage";
import type { Business } from "@esparex/contracts";
import { type BusinessModifyFormState } from "./BusinessModifyLocationSection";

interface BusinessModifyModalProps {
  business: Business;
  onClose: () => void;
  onConfirm: (patch: Partial<Business>) => Promise<void>;
}

export function useBusinessModifyModalModel({ business, onClose, onConfirm }: BusinessModifyModalProps) {

  const [form, setForm] = useState<BusinessModifyFormState>({
    name: business.name ?? "",
    description: business.description ?? "",
    mobile: business.mobile ?? "",
    email: business.email ?? "",
    website: business.website ?? "",
    gstNumber: business.gstNumber ?? "",
    registrationNumber: business.registrationNumber ?? "",
    shopNo: business.location?.shopNo ?? "",
    street: business.location?.street ?? "",
    landmark: business.location?.landmark ?? "",
    address: business.location?.address ?? "",
    city: business.location?.city ?? "",
    state: business.location?.state ?? "",
    pincode: business.location?.pincode ?? "",
    locationId: business.location?.locationId ?? business.locationId ?? "",
    coordinates: business.location?.coordinates ?? null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  type FormTextKey = Exclude<keyof BusinessModifyFormState, "coordinates">;

  const renderField = (key: FormTextKey, label: string, opts?: { type?: string; rows?: number }) => (
    <div>
      <label className="block text-tiny font-bold text-foreground-tertiary uppercase tracking-wider mb-1">
        {label}
      </label>
      {opts?.rows ? (
        <textarea
          className="w-full px-3 py-2 rounded-lg border border-border bg-muted/40 text-body-lg md:text-body text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-all"
          rows={opts.rows}
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          disabled={loading}
        />
      ) : (
        <input
          type={opts?.type ?? "text"}
          className="w-full px-3 py-2 rounded-lg border border-border bg-muted/40 text-body-lg md:text-body text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          disabled={loading}
        />
      )}
    </div>
  );

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError("Business name is required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const patch: Record<string, unknown> = {
        name: form.name.trim(),
        description: form.description.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        website: form.website.trim(),
        gstNumber: form.gstNumber.trim(),
        registrationNumber: form.registrationNumber.trim(),
        location: {
          ...(form.locationId.trim() ? { locationId: form.locationId.trim() } : {}),
          shopNo: form.shopNo.trim(),
          street: form.street.trim(),
          landmark: form.landmark.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          ...(form.coordinates ? { coordinates: form.coordinates } : {}),
        },
      };
      await onConfirm(patch as Partial<Business>);
      onClose();
    } catch (err) {
      setError(mapErrorToMessage(err, "Failed to update business"));
    } finally {
      setLoading(false);
    }
  };

    return { business, onClose, form, setForm, loading, error, setError, renderField, handleSubmit };
}
