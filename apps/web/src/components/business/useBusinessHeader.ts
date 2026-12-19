"use client";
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

  const primaryBusinessType = business.businessTypes?.[0];

  const rawCover = business.coverImage || null;
  const rawLogo = business.logo || business.images?.[0] || null;
  const hasValidCover = isRenderableUserPhoto(rawCover);
  const hasValidLogo = isRenderableUserPhoto(rawLogo);

  const whatsappNumber = business.whatsappNumber || business.mobile;
  return {
    business, locationLabel, shareUrl, primaryBusinessType, rawCover, rawLogo,
    hasValidCover, hasValidLogo, whatsappNumber,
  };
}
