"use client";

import { useEffect, useState } from "react";

/**
 * useVisualViewport: Synchronizes mobile visual viewport dimensions and offsetTop
 * into canonical CSS properties --visual-viewport-height and --visual-viewport-offset-top.
 */
export interface VisualViewportState {
  viewportHeight: number | null;
  viewportOffsetTop: number;
  keyboardHeight: number;
  isKeyboardOpen: boolean;
}

export function useVisualViewport({ resetOnWidthChange = false, trackEditing = false } = {}): VisualViewportState {
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [viewportOffsetTop, setViewportOffsetTop] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let rafId: number | null = null;
    let baseline = window.innerHeight;

    let keyboardActive = false;
    let layoutWidth = window.innerWidth;
    const updateViewport = () => {
      if (rafId) cancelAnimationFrame(rafId);

      rafId = requestAnimationFrame(() => {
        const vv = window.visualViewport;
        const currentHeight = vv ? vv.height : window.innerHeight;
        const layoutHeight = window.innerHeight;

        // A portrait height cannot serve as the keyboard baseline after rotation.
        if (resetOnWidthChange && layoutWidth !== window.innerWidth) {
          layoutWidth = window.innerWidth;
          baseline = layoutHeight;
          keyboardActive = false;
        }

        // Use the pre-edit layout for Android and the visual viewport for iOS.
        // Keep the baseline during a keyboard handoff between focused controls.
        if (trackEditing) {
          const editing = document.activeElement?.matches(
            'textarea:enabled:not([readonly]), input:enabled:not([readonly]):is([type="text"], [type="tel"], [type="search"], [type="number"], [type="email"], [type="url"], [type="password"], :not([type])), [contenteditable="true"]'
          );
          if (!editing && !keyboardActive) baseline = layoutHeight;
          // Toolbar expansion during a pan must not raise the closed baseline.
          const visible = Math.round(currentHeight);
          keyboardActive = Boolean(editing || keyboardActive) && (vv?.scale ?? 1) === 1 &&
            (visible < layoutHeight || visible < baseline);
        } else {
          // Preserve the existing policy for non-web consumers.
          baseline = Math.max(baseline, layoutHeight);
          keyboardActive = currentHeight < baseline * 0.82;
        }

        // On Android (where window.innerHeight shrank), the layout already sits above the keyboard,
        // so computedKeyboardHeight for CSS elevation must remain 0px to prevent double-elevation.
        // On iOS Safari (where layoutHeight did not shrink), computedKeyboardHeight elevates by the delta.
        const computedKeyboardHeight = keyboardActive
          ? Math.max(0, Math.round(layoutHeight - currentHeight))
          : 0;

        // On iOS Safari, focusing an input pans visualViewport downwards relative to layout coordinates.
        // Capturing offsetTop allows fixed dialogs and sheets to coordinate with WebKit's pan.
        const currentOffsetTop = keyboardActive && vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;

        setViewportHeight(currentHeight);
        setViewportOffsetTop(currentOffsetTop);
        setKeyboardHeight(computedKeyboardHeight);
        setIsKeyboardOpen(keyboardActive);

        const root = document.documentElement;
        root.style.setProperty("--visual-viewport-height", `${Math.round(currentHeight)}px`);
        root.style.setProperty("--visual-viewport-offset-top", `${currentOffsetTop}px`);
        root.style.setProperty("--keyboard-height", `${computedKeyboardHeight}px`);
        root.setAttribute("data-keyboard-open", keyboardActive ? "true" : "false");
      });
    };

    updateViewport();

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", updateViewport);
      vv.addEventListener("scroll", updateViewport);
    }
    window.addEventListener("resize", updateViewport);
    window.addEventListener("orientationchange", updateViewport);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (vv) {
        vv.removeEventListener("resize", updateViewport);
        vv.removeEventListener("scroll", updateViewport);
      }
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("orientationchange", updateViewport);
    };
  }, [resetOnWidthChange, trackEditing]);

  return { viewportHeight, viewportOffsetTop, keyboardHeight, isKeyboardOpen };
}