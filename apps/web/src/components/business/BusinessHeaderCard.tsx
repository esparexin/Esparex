"use client";
import { Button, MessageCircle, Phone } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/common/SafeImage";
import { type BusinessHeaderCardProps, useBusinessHeader, buildWhatsappHref } from './useBusinessHeader';
import { renderBusinessIntro } from './RenderBusinessIntro';

export function BusinessHeaderCard(props: BusinessHeaderCardProps) {
  const businessHeaderState = useBusinessHeader(props);
  const { business, rawCover, hasValidCover, whatsappNumber } = businessHeaderState;

  return (
    <div className="space-y-3">
      {hasValidCover && rawCover && (
        <div className="relative h-24 overflow-hidden rounded-2xl bg-muted sm:h-32">
          <SafeImage src={rawCover} alt="" fill priority className="object-cover" sizes="100vw" />
        </div>
      )}
      {renderBusinessIntro(businessHeaderState)}
      {whatsappNumber ? (
        <div
          className={cn(
            "grid gap-2",
            business.mobile ? "grid-cols-2" : "grid-cols-1"
          )}
        >
          <Button
            asChild
            className="min-h-11 px-3 rounded-xl bg-success-dark hover:bg-success-dark dark:bg-success dark:hover:bg-success hover:brightness-95 text-success-foreground text-body font-semibold gap-1.5 shadow-sm cursor-pointer w-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2"
          >
            <a
              href={buildWhatsappHref(whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chat with ${business.name} on WhatsApp`}
            >
              <MessageCircle className="size-4 shrink-0" />
              <span>WhatsApp</span>
            </a>
          </Button>

          {business.mobile ? (
            <Button
              asChild
              variant="outline"
              className="min-h-11 w-full gap-1.5 rounded-xl px-3"
            >
              <a
                href={`tel:${business.mobile}`}
                aria-label={`Call ${business.name} store`}
              >
                <Phone className="size-4 shrink-0" />
                <span>Call Store</span>
              </a>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
