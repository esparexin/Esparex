"use client";
import * as React from "react";

// Governance: JS viewport detection is permitted ONLY for dynamic behavior
// (sheet-vs-dropdown, camera/gallery capability) — never static layout (use CSS).
// Consumers must carry a responsive-exception comment (Phase 6 verified: 4 call sites).

const MOBILE_BREAKPOINT = 768;

export function useIsMobile(overlayOpen = false) {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(
    undefined,
  );

  React.useEffect(() => {
    // Preserve the open focus scope and its local query across rotation.
    if (overlayOpen) return;
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    onChange();
    return () => mql.removeEventListener("change", onChange);
  }, [overlayOpen]);

  return !!isMobile;
}

export function useIsMobileDevice() {
  const [isMobileDevice, setIsMobileDevice] = React.useState<boolean>(false);

  React.useEffect(() => {
    const checkMobile = () => {
      if (typeof window === "undefined") return;
      const isTouch = window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(hover: none)").matches;
      const isSmallScreen = window.innerWidth < MOBILE_BREAKPOINT;
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      setIsMobileDevice(isTouch || isSmallScreen || isMobileUA);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobileDevice;
}
