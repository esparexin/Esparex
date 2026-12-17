"use client";
import { useEffect, useRef, useCallback } from "react";
import type { InContentPlacementId } from "@esparex/contracts";
import { useAdPlacement } from "@/hooks/useAdPlacement";
import { SafeImage } from "@/components/common/SafeImage";
import { GoogleAdSenseSlot } from './GoogleAdSenseSlot';

interface AdPlacementSlotProps {
  placement: InContentPlacementId;
  category?: string;
  className?: string;
}

export function AdPlacementSlot({
  placement,
  category,
  className = "",
}: AdPlacementSlotProps) {
  const { ad, fallbackAd, isLoading, recordImpression, recordClick } = useAdPlacement(placement, category);
  const impressionRecorded = useRef<string | null>(null);

  const activeAd = ad || fallbackAd;

  const handleImpression = useCallback(
    (id: string) => {
      if (impressionRecorded.current !== id) {
        impressionRecorded.current = id;
        recordImpression(id);
      }
    },
    [recordImpression]
  );

  useEffect(() => {
    if (activeAd && activeAd.providerType !== "google_adsense") {
      handleImpression(activeAd.id);
    }
  }, [activeAd, handleImpression]);

  // Clean Zero-Whitespace Rule: If no active ad, render NOTHING
  if (isLoading || !activeAd) {
    return null;
  }

  // 1. Custom Sponsor Banner
  if (activeAd.providerType === "custom_banner" && activeAd.providerConfig?.bannerImageUrl) {
    return (
      <aside
        role="region"
        aria-label="Sponsored Advertisement"
        className={`w-full rounded-2xl overflow-hidden border border-border bg-card shadow-sm group transition-all my-3 ${className}`}
      >
        <div className="flex items-center justify-between px-3 py-1.5 bg-muted/40 border-b border-border">
          <span className="text-tiny font-bold uppercase tracking-wider text-foreground-subtle">
            Sponsored
          </span>
        </div>
        <a
          href={activeAd.providerConfig.bannerTargetUrl || "#"}
          target={activeAd.providerConfig.openInNewTab ? "_blank" : "_self"}
          rel="noopener noreferrer"
          onClick={() => recordClick(activeAd.id)}
          className="block relative w-full aspect-[16/9] sm:aspect-[4/1] overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <SafeImage
            src={activeAd.providerConfig.bannerImageUrl}
            alt={activeAd.providerConfig.bannerAltText || activeAd.name}
            fill
            className="object-cover group-hover:scale-[1.01] transition-transform duration-300"
          />
        </a>
      </aside>
    );
  }

  // 2. Google AdSense / Ad Manager
  if (
    (activeAd.providerType === "google_adsense" || activeAd.providerType === "google_ad_manager") &&
    activeAd.providerConfig?.googleSlotId
  ) {
    return <GoogleAdSenseSlot ad={activeAd} className={className} onImpression={handleImpression} />;
  }

  // 3. Internal House Ad
  if (activeAd.providerType === "house_ad") {
    return (
      <aside
        role="region"
        aria-label="Esparex Announcement"
        className={`w-full rounded-2xl p-4 bg-primary/5 border border-primary/20 text-foreground flex flex-col gap-1.5 my-3 ${className}`}
      >
        <span className="text-tiny font-bold uppercase tracking-wider text-primary block">
          Esparex Notice
        </span>
        <h4 className="text-caption font-bold text-foreground">{activeAd.name}</h4>
        {activeAd.providerConfig?.bannerTargetUrl && (
          <a
            href={activeAd.providerConfig.bannerTargetUrl}
            onClick={() => recordClick(activeAd.id)}
            className="text-caption font-bold text-primary hover:underline block pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Learn more →
          </a>
        )}
      </aside>
    );
  }

  return null;
}
