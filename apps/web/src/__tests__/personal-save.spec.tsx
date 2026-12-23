// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { MOBILE_VISIBILITY } from "@esparex/contracts";
import { getDevUser } from "@/context/auth/authHelpers";
import { apiClient } from "@/lib/api/client";
import { PersonalTab } from "@/components/user/profile/tabs/PersonalTab";

vi.mock("@/lib/api/client", () => ({ apiClient: { patch: vi.fn() } }));
vi.mock("@/lib/api/auth", () => ({ authApi: {} }));

const user = { ...getDevUser(), email: "profile@example.test", mobileVisibility: MOBILE_VISIBILITY.ON_REQUEST };

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ["empty success", { success: true, data: null }],
  ["malformed user", { success: true, data: { id: user.id } }],
  ["photo not applied", { success: true, data: user }],
  ["other account", { success: true, data: { ...user, id: "another" } }],
  ["failure envelope", { success: false, data: user }],
])("keeps a pending photo on %s and commits only the retry", async (_, response) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const revoke = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static override createObjectURL = () => "blob:preview";
    static override revokeObjectURL = revoke;
  });
  const host = document.createElement("div");
  const root = createRoot(host);
  const update = vi.fn();
  const dirty = vi.fn();
  const patch = vi.mocked(apiClient.patch);
  patch.mockResolvedValueOnce(response).mockResolvedValueOnce({
    success: true, data: { ...user, profilePhoto: "/avatar.png" },
  });
  try {
    await act(async () => root.render(<PersonalTab user={user} onUpdateUser={update} onDirtyChange={dirty} />));
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["image"], "avatar.png", { type: "image/png" });
    Object.defineProperty(input, "files", { value: [file] });
    await act(async () => { input.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(host.textContent).toContain("Photo selected");
    const submit = () => act(async () => {
      host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    await submit();
    expect(update).not.toHaveBeenCalled();
    expect(dirty).toHaveBeenLastCalledWith(true);
    expect(host.textContent).toContain("Try saving again");
    expect(host.textContent).toContain("Photo selected");
    expect(revoke).not.toHaveBeenCalled();
    await submit();
    expect(patch).toHaveBeenCalledTimes(2);
    for (const [, body, options] of patch.mock.calls) {
      if (!(body instanceof FormData)) throw new Error("Expected a multipart profile");
      expect(body.get("profilePhoto")).toBe(file);
      expect(body.get("mobileVisibility")).toBe(MOBILE_VISIBILITY.ON_REQUEST);
      expect(options).toMatchObject({ silent: true });
    }
    expect(update).toHaveBeenCalledTimes(1);
    expect(dirty).toHaveBeenLastCalledWith(false);
    expect(host.textContent).toContain("Profile saved");
    expect(host.textContent).not.toContain("Photo selected");
    expect(revoke).toHaveBeenCalledWith("blob:preview");
  } finally {
    act(() => root.unmount());
  }
});
