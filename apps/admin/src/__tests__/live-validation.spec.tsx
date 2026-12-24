// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Check, X } from "@esparex/ui";
import { usePlanEditor } from "@/components/plans/usePlanEditor";
import { DEFAULT_CREATE_FORM } from "@/components/system/adminUsers/adminUsers";
import { useAdminUserFormCardModel } from "@/components/system/adminUsers/useAdminUserFormCardModel";

function EditorFields() {
  const plan = usePlanEditor({ open: true, onClose: vi.fn(), onSaved: vi.fn() });
  const admin = useAdminUserFormCardModel({
    mode: "create", values: DEFAULT_CREATE_FORM, onSubmit: vi.fn(), onSecondary: vi.fn(),
    submitLabel: "Create", secondaryLabel: "Cancel", submitIcon: Check, secondaryIcon: X, isSubmitting: false,
  });
  return <>
    <input {...plan.register("name")} aria-invalid={!!plan.errors.name} />
    <input {...admin.register("email")} aria-invalid={!!admin.errors.email} />
  </>;
}

it.each([["name", "Seller Plus"], ["email", "seller@example.test"]])("validates %s on blur and during repair", async (name, valid) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(<EditorFields />));
    const input = host.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
    const change = (value: string) => act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await change("");
    expect(input.getAttribute("aria-invalid")).toBe("false");
    await act(async () => { input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    await change(valid);
    expect(input.getAttribute("aria-invalid")).toBe("false");
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
