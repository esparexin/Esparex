"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import type { AdCampaignItem } from "@esparex/contracts";

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

export function GoogleAdSenseSlot({
  ad,
  className,
  onImpression,
}: {
  ad: AdCampaignItem;
  className?: string;
  onImpression: (id: string) => void;
}) {
  const slotId = ad.providerConfig?.googleSlotId;
  const [adStatus, setAdStatus] = useState<"loading" | "filled" | "unfilled">(() =>
    slotId ? "loading" : "unfilled"
  );
  const insRef = useRef<HTMLModElement>(null);
  const publisherId =
    ad.providerConfig?.googlePublisherId ||
    process.env.NEXT_PUBLIC_GOOGLE_ADSENSE_CLIENT_ID ||
    "ca-pub-esparex-official-master";

  const handleStatusCheck = useCallback(() => {
    if (!insRef.current) return;
    const statusAttr = insRef.current.getAttribute("data-ad-status");
    if (statusAttr === "filled") {
      setAdStatus("filled");
      onImpression(ad.id);
    } else if (statusAttr === "unfilled") {
      setAdStatus("unfilled");
    } else if (insRef.current.querySelector("iframe")) {
      // iframe present → ad filled (no layout read needed)
      setAdStatus("filled");
      onImpression(ad.id);
    } else {
      // Defer the clientHeight read to the next frame to avoid forced
      // synchronous layout during the MutationObserver callback (was 58ms).
      requestAnimationFrame(() => {
        if (insRef.current && insRef.current.clientHeight > 0) {
          setAdStatus("filled");
          onImpression(ad.id);
        }
      });
    }
  }, [ad.id, onImpression]);

  useEffect(() => {
    if (!slotId) return;

    try {
      if (typeof window !== "undefined") {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch {
      const errorTimer = setTimeout(() => setAdStatus("unfilled"), 0);
      return () => clearTimeout(errorTimer);
    }

    const ins = insRef.current;
    if (!ins) return;

    const observer = new MutationObserver(() => {
      handleStatusCheck();
    });

    observer.observe(ins, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
      childList: true,
      subtree: true,
    });

    const timer = setTimeout(() => {
      handleStatusCheck();
      setAdStatus((prev) => (prev === "loading" ? "unfilled" : prev));
    }, 2500);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [slotId, handleStatusCheck]);

  if (adStatus === "unfilled") {
    if (ad.fallbackStrategy === "house_ad" || ad.fallbackStrategy === "internal_promo") {
      return (
        <aside
          role="region"
          aria-label="Esparex Announcement"
          className={`w-full rounded-2xl p-4 bg-primary/5 border border-primary/20 text-foreground flex flex-col gap-1.5 ${className || ""}`}
        >
          <span className="text-tiny font-bold uppercase tracking-wider text-primary block">
            Esparex Notice
          </span>
          <h4 className="text-caption font-bold text-foreground">Promote Your Business on Esparex</h4>
          <p className="text-tiny text-foreground-subtle">Reach thousands of active buyers and sellers daily.</p>
        </aside>
      );
    }
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Google Advertisement"
      className={`w-full rounded-2xl overflow-hidden border border-border bg-muted/30 p-2 text-center my-3 transition-opacity duration-300 ${
        adStatus === "filled" ? "opacity-100 block" : "opacity-0 h-0 p-0 m-0 border-0 overflow-hidden"
      } ${className || ""}`}
    >
      <span className="block text-tiny font-bold uppercase tracking-wider text-foreground-subtle mb-1">
        Advertisement
      </span>
      <ins
        ref={insRef}
        className="adsbygoogle block"
        data-ad-client={publisherId}
        data-ad-slot={slotId}
        data-ad-format={ad.providerConfig?.googleFormat || "auto"}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
