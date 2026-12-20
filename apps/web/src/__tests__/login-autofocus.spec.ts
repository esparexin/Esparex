// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useLoginStepFocus } from "@/hooks/useLoginStepFocus";
import type { AuthStep } from "@/hooks/useOtpFlow";

function LoginFields({ step }: { step: AuthStep }) {
  const ref = useLoginStepFocus(step);
  return createElement("form", { ref }, ...["mobile", "name", "otp"].map(name =>
    createElement("input", { name, key: name })));
}

it("leaves opening focus to the sheet and changes focus once inside the current login form", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const render = (step: AuthStep) => act(() => root.render(createElement(LoginFields, { step })));
  const focus = vi.spyOn(HTMLInputElement.prototype, "focus");
  try {
    render("enterMobile");
    expect(focus).not.toHaveBeenCalled();
    for (const [step, field] of [["enterNameAndOtp", "name"], ["enterOtp", "otp"], ["enterMobile", "mobile"]] as const) {
      render(step);
      render(step);
      expect(document.activeElement).toBe(host.querySelector(`[name="${field}"]`));
      expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
      focus.mockClear();
    }
  } finally {
    focus.mockRestore();
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
