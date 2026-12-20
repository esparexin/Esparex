// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { readComponentSource } from './typographySources';
import { describe, expect, it, vi } from "vitest";
import path from "node:path";
import { OTP_LENGTH, isOtpComplete } from "@/lib/otpHelpers";
import { OtpInput } from "@esparex/ui";

describe("OtpInput UX & Mobile WebKit Autofill Contract Verification", () => {
  it("exports OtpInput component from @esparex/ui", () => {
    expect(typeof OtpInput).toBe("object"); // React.forwardRef returns an object with render fn
  });

  it("matches the contract length and accepts leading zeros", () => {
    const code = "0".repeat(OTP_LENGTH);
    expect(isOtpComplete(code)).toBe(true);
    expect(isOtpComplete(code.slice(1))).toBe(false);
    expect(isOtpComplete(code + "0")).toBe(false);
    expect(isOtpComplete("x".repeat(OTP_LENGTH))).toBe(false);
  });

  it("accepts a complete code in one native input, including paste and leading zeros", () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const complete = vi.fn();
    const code = "0".padEnd(OTP_LENGTH, "1");
    try {
      act(() => root.render(createElement(OtpInput, { name: "otp", onComplete: complete })));
      const inputs = host.querySelectorAll("input");
      expect(inputs).toHaveLength(1);
      const input = inputs[0]!;
      expect(input.autocomplete).toBe("one-time-code");
      expect(input.maxLength).toBe(OTP_LENGTH);
      expect(input.inputMode).toBe("numeric");
      expect(input.getAttribute("aria-label")).toContain("verification code");
      const boxes = host.querySelectorAll('[aria-hidden="true"] > span');
      expect(boxes).toHaveLength(OTP_LENGTH);
      const paste = new Event("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: { getData: () => code.split("").join(" ") } });
      act(() => { input.dispatchEvent(paste); });
      expect(input.value).toBe(code);
      expect(Array.from(boxes, box => box.textContent)).toEqual(code.split(""));
      expect(boxes[OTP_LENGTH - 1]?.classList.contains("group-focus-within:border-primary")).toBe(true);
      expect(complete).toHaveBeenCalledExactlyOnceWith(code);
    } finally {
      act(() => root.unmount());
      vi.unstubAllGlobals();
    }
  });

  it("enforces aria-live='polite' and role='status' on cooldown timer in LoginOtpStep", () => {
    const loginOtpStepPath = path.resolve(__dirname, "../components/user/auth/LoginOtpStep.tsx");
    const content = readComponentSource(loginOtpStepPath);

    expect(content).toContain('role="status"');
    expect(content).toContain('aria-live="polite"');
    expect(content).toContain('aria-atomic="true"');
    expect(content).toContain('before:inset-[-9px]');
  });
});
