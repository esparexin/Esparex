"use client";
import { Building2, MapPin, ShieldCheck, Star, Store } from "@esparex/ui";
import { SafeImage } from "@/components/common/SafeImage";
import { useBusinessHeader } from './useBusinessHeader';

export function renderBusinessIntro(businessHeaderState: NonNullable<ReturnType<typeof useBusinessHeader>>) {
    const { business, locationLabel, primaryBusinessType, rawLogo, hasValidLogo } = businessHeaderState;
    return (
        <div className="flex flex-row items-center sm:items-end gap-3 sm:gap-4 -mt-7 sm:-mt-11 mb-2.5">
          {/* Business Logo Avatar with Integrated Trust/Verified Icon */}
          <div className="relative size-16 sm:size-22 shrink-0 rounded-2xl bg-card p-1 shadow-md ring-2 sm:ring-3 ring-card border border-border/80 flex items-center justify-center">
            {hasValidLogo ? (
              <SafeImage
                src={rawLogo as string}
                alt={`${business.name} logo`}
                fill
                className="object-cover rounded-xl"
                sizes="88px"
              />
            ) : (
              <div className="size-full rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Building2 className="size-8 sm:size-10" />
              </div>
            )}

            {/* Trust & Verification Icon on Avatar */}
            <span
              className="absolute -bottom-1 -right-1 size-5 sm:size-6 rounded-full bg-card p-0.5 shadow-sm flex items-center justify-center ring-2 ring-card"
              title={business.status === "live" ? "Verified Partner" : "Registered Store"}
              aria-label={`Verification status: ${business.status === "live" ? "Verified Partner" : "Registered Store"}`}
            >
              <span className="size-full rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                <ShieldCheck className="size-3 sm:size-[theme(spacing[3.5])]" />
              </span>
            </span>
          </div>

          {/* Title & Metadata */}
          <div className="flex-1 min-w-0 text-left">
            <h1 className="text-body-lg sm:text-h3 font-bold text-foreground tracking-tight leading-snug truncate sm:whitespace-normal">
              {business.name}
            </h1>

            {business.tagline && (
              <p className="text-caption text-foreground-secondary mt-0.5 font-medium leading-relaxed truncate sm:whitespace-normal">
                {business.tagline}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-1.5 text-caption">
              <span className="inline-flex items-center gap-1 text-foreground-secondary font-medium bg-muted px-2 py-0.5 rounded-lg text-tiny shrink-0">
                <Store className="size-3 text-primary shrink-0" />
                <span>{primaryBusinessType}</span>
              </span>
              {locationLabel && (
                <span className="inline-flex items-center gap-1 text-foreground-secondary text-tiny font-medium truncate max-w-[150px] sm:max-w-none shrink min-w-0">
                  <MapPin className="size-3 text-foreground-subtle shrink-0" />
                  <span className="truncate">{locationLabel}</span>
                </span>
              )}
              {business.rating ? (
                <span className="inline-flex items-center gap-1 text-foreground font-bold text-tiny bg-warning/10 border border-warning/20 px-2 py-0.5 rounded-lg shrink-0">
                  <Star className="size-3 fill-warning text-warning shrink-0" />
                  <span>{business.rating.toFixed(1)}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
    );
}
