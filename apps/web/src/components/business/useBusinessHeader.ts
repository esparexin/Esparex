"use client";
import { useState } from "react";
import type { Business } from "@/lib/api/user/businesses";

export interface BusinessHeaderCardProps {
  business: Business;
  locationLabel?: string;
  shareUrl?: string;
}

const isRenderableUserPhoto = (src: unknown): boolean => {
  if (typeof src !== "string" || !src.trim()) return false;
  const lower = src.toLowerCase();
  return !lower.includes("placehold.co") && !lower.includes("placeholder") && !lower.includes("no+image");
};

export const buildWhatsappHref = (mobile: string): string =>
  `https://wa.me/${mobile.replace(/\D/g, "")}`;

export function useBusinessHeader({
  business,
  locationLabel,
  shareUrl,
}: BusinessHeaderCardProps) {

  const [copied, setCopied] = useState(false);
  const primaryBusinessType = business.businessTypes?.[0] || "Verified Business";

  const rawCover = business.coverImage || null;
  const rawLogo = business.logo || business.images?.[0] || null;
  const hasValidCover = isRenderableUserPhoto(rawCover);
  const hasValidLogo = isRenderableUserPhoto(rawLogo);

  const handleShare = async () => {
    const url = shareUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (!url) return;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: business.name,
          text: business.tagline || business.description || business.name,
          url,
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setCopied(false);
    }
  };

  const hasContactActions = Boolean(business.whatsappNumber || business.mobile);
  const hasBothContactActions = Boolean((business.whatsappNumber || business.mobile) && business.mobile);

    return {
        business, locationLabel, copied, primaryBusinessType, rawCover, rawLogo, hasValidCover,
        hasValidLogo, handleShare, hasContactActions, hasBothContactActions,
    };
}
