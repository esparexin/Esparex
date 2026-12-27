// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";

import localFont from "next/font/local";
import { viewport } from "@/app/layout";

describe("Visual Viewport & Keyboard Metadata SSOT Standard", () => {
  beforeEach(() => {
    document.documentElement.style.removeProperty("--visual-viewport-height");
    document.documentElement.style.removeProperty("--visual-viewport-offset-top");
    document.documentElement.style.removeProperty("--keyboard-height");
    document.documentElement.removeAttribute("data-keyboard-open");
  });

  it("preloads the shared Plus Jakarta Sans variable face without a late swap", () => {
    expect(localFont).toHaveBeenCalledWith(expect.objectContaining({
      src: expect.stringMatching(/PlusJakartaSans\.woff2$/),
      weight: "400 700",
      variable: "--font-primary",
      display: "optional",
      preload: true,
    }));
  });

  it("enforces interactiveWidget='resizes-content' in Next.js viewport metadata", () => {
    expect(viewport.interactiveWidget).toBe("resizes-content");
    expect(viewport.width).toBe("device-width");
    expect(viewport.initialScale).toBe(1);
    expect(viewport.viewportFit).toBe("cover");
  });

  it("publishes actual viewport changes and never recenters a manual swipe on pan", async () => {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { useWebKeyboardViewport } = await import("@/hooks/useVisualViewport");
    const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
    vi.stubGlobal("visualViewport", viewport);
    vi.stubGlobal("innerHeight", 800);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    function Keyboard() {
      useWebKeyboardViewport();
      return <div data-keyboard-anchor="top"><div style={{ overflowY: "auto" }}><input /></div></div>;
    }
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    try {
      act(() => root.render(<Keyboard />));
      const field = host.querySelector("input")!;
      const panel = field.parentElement!;
      Object.defineProperties(panel, { clientHeight: { value: 200 }, scrollHeight: { value: 600 } });
      panel.scrollBy = vi.fn();
      vi.spyOn(field, "getBoundingClientRect").mockReturnValue({ ...field.getBoundingClientRect(), top: 230, bottom: 270 });
      vi.spyOn(panel, "getBoundingClientRect").mockReturnValue({ ...panel.getBoundingClientRect(), top: 0, bottom: 200 });
      const resize = async (height: number) => {
        viewport.height = height;
        viewport.dispatchEvent(new Event("resize"));
        await act(frame);
        await act(frame);
      };
      await resize(740);
      expect(document.documentElement.dataset.keyboardOpen).toBe("false");
      field.focus();
      viewport.scale = 2;
      await resize(400);
      expect(document.documentElement.dataset.keyboardOpen).toBe("false");
      viewport.scale = 1;
      await resize(480);
      expect(document.documentElement.style.getPropertyValue("--keyboard-height")).toBe("320px");
      expect(panel.scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 70, behavior: "instant" });
      panel.scrollTop = 280;
      viewport.offsetTop = 70;
      viewport.dispatchEvent(new Event("scroll"));
      await act(frame);
      await act(frame);
      expect(panel.scrollBy).toHaveBeenCalledTimes(1);
      viewport.offsetTop = 0;
      vi.stubGlobal("innerHeight", 500);
      await resize(500);
      expect(document.documentElement.dataset.keyboardOpen).toBe("true");
      expect(document.documentElement.style.getPropertyValue("--keyboard-height")).toBe("0px");
      expect(panel.scrollBy).toHaveBeenCalledTimes(1);
      vi.stubGlobal("innerHeight", 800);
      await resize(800);
      expect(document.documentElement.dataset.keyboardOpen).toBe("false");
    } finally {
      act(() => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});

describe("Listing gallery input and focus", () => {
  it("keeps swipes, zoom, Escape and the photo trigger independent", async () => {
    const { act } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const onBack = vi.fn();
    const { AdImageCarousel } = await import("@/components/user/listing-detail/AdImageCarousel");
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
      await act(async () => root.render(
        <AdImageCarousel onBack={onBack} images={["/ui-review/one.jpg", "/ui-review/two.jpg"]} title="Fixture"
          isFavorited={false} onFavorite={vi.fn()} onShare={vi.fn()} />
      ));
      const trigger = host.querySelector<HTMLButtonElement>('button[aria-label^="View fullscreen"]')!;
      act(() => host.querySelector<HTMLButtonElement>('button[aria-label="Go back"]')!.click());
      expect(onBack).toHaveBeenCalledOnce();
      expect(trigger.querySelector('button')).toBeNull();
      expect(trigger.querySelectorAll('img')).toHaveLength(1);
      trigger.focus();
      act(() => {
        trigger.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [{ clientX: 200, clientY: 20 } as Touch] }));
        trigger.dispatchEvent(new TouchEvent("touchend", { bubbles: true, changedTouches: [{ clientX: 40, clientY: 25 } as Touch] }));
        trigger.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      });
      expect(trigger.getAttribute("aria-label")).toContain("2 of 2");
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      await act(async () => trigger.click());
      const zoom = document.querySelector<HTMLButtonElement>('button[aria-label="Zoom photo"]')!;
      expect(zoom.getAttribute("aria-pressed")).toBe("false");
      act(() => zoom.click());
      expect(zoom.getAttribute("aria-pressed")).toBe("true");
      await act(async () => {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      });
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    } finally {
      act(() => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});

it("closes the authenticated shortcut menu with Escape and restores trigger focus", async () => {
  const { act, useState } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const onClick = vi.fn();
  vi.doMock("@/components/layout/useBusinessShortcuts", () => ({
    useBusinessShortcuts() {
      const [isOpen, setIsOpen] = useState(false);
      return { isOpen, setIsOpen, actions: [{ id: "alert", icon: () => null, label: "Create Smart Alert", onClick }] };
    },
  }));
  const { BusinessPostFAB } = await import("@/components/layout/BusinessPostFAB");
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<BusinessPostFAB />));
    const trigger = host.querySelector("button")!;
    trigger.focus();
    await act(async () => {
      trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelector('[role="menuitem"]')?.textContent).toBe("Create Smart Alert");
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(onClick).not.toHaveBeenCalled();
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.doUnmock("@/components/layout/useBusinessShortcuts");
    vi.unstubAllGlobals();
  }
});
