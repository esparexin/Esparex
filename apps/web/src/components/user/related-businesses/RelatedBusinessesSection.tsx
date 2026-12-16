"use client";
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCcw } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { RelatedBusinessCard } from "./RelatedBusinessCard";
import { RelatedBusinessSidebar } from "./RelatedBusinessSidebar";
import { type RelatedBusinessesSectionProps, useRelatedBusinesses, formatDistance } from './useRelatedBusinesses';

export function RelatedBusinessesSection(props: RelatedBusinessesSectionProps) {
    const relatedBusinessesState = useRelatedBusinesses(props);
    const {
        variant, carouselRef, normalizedContext, sectionCopy, isLoading, isError, refetch,
        uniqueBusinesses, scrollCarousel,
    } = relatedBusinessesState;

  if (variant === "sidebar") {
    return (
      <RelatedBusinessSidebar
        businesses={uniqueBusinesses}
        isLoading={isLoading}
        isError={isError}
        title={sectionCopy.title}
        description=""
        emptyCopy={sectionCopy.empty}
        formatDistance={formatDistance}
      />
    );
  }

  return (
    <section id="nearby-repair-services" className="mt-2 md:mt-4">
      <div className="mb-3 md:mb-4 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-body-lg font-bold md:text-h4 text-foreground">{sectionCopy.title}</h3>
        </div>
        {!isLoading && uniqueBusinesses.length > 0 ? (
          <div className="flex items-center gap-1.5 md:gap-2">
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg sm:rounded-xl border-border hover:bg-muted cursor-pointer"
              onClick={() => scrollCarousel("left")}
              aria-label="Previous repair shops"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg sm:rounded-xl border-border hover:bg-muted cursor-pointer"
              onClick={() => scrollCarousel("right")}
              aria-label="Next repair shops"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-[280px] w-64 flex-shrink-0 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div className="rounded-2xl border border-warning/20 bg-warning/10 px-5 py-4 text-body text-warning">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 text-warning" />
            Unable to load repair shops
          </div>
          <p className="mt-1 text-caption text-warning">
            Try again to check repair shops with matching live services.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 rounded-xl border-warning/30 bg-transparent text-warning hover:bg-warning/10"
            onClick={() => void refetch()}
          >
            <RefreshCcw className="mr-2 size-[theme(spacing[3.5])]" />
            Retry
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && !normalizedContext.canSearch ? (
        <div className="rounded-2xl border border-border bg-muted/40 px-5 py-4 text-body text-foreground-subtle">
          Repair shop suggestions are unavailable because this listing is missing location details.
        </div>
      ) : null}

      {!isLoading && !isError && normalizedContext.canSearch && uniqueBusinesses.length === 0 ? (
        <div className="rounded-2xl border border-border bg-muted/40 px-5 py-4 text-body text-foreground-subtle">
          {sectionCopy.empty}
        </div>
      ) : null}

      {!isLoading && !isError && uniqueBusinesses.length > 0 ? (
        <div
          ref={carouselRef}
          className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide scroll-smooth"
        >
          {uniqueBusinesses.map((business) => (
            <RelatedBusinessCard
              key={business.id}
              business={business}
              distanceLabel={formatDistance(business.distanceKm)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
