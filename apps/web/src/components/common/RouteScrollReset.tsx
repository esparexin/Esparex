"use client";
import { useBackgroundPathname } from "@/context/PostAdModalContext";

import { useEffect } from "react";

export function RouteScrollReset() {
  const pathname = useBackgroundPathname();
  // Query-only navigation respects the caller’s scroll option.

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
