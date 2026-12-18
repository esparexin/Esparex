"use client";
import { Button, Card, CardContent, Check, MessageCircle, Phone, Share2 } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { SafeImage } from "@/components/common/SafeImage";
import { type BusinessHeaderCardProps, useBusinessHeader, buildWhatsappHref } from './useBusinessHeader';
import { renderBusinessIntro } from './RenderBusinessIntro';

export function BusinessHeaderCard(props: BusinessHeaderCardProps) {
    const businessHeaderState = useBusinessHeader(props);
    const {
        business, copied, rawCover, hasValidCover, handleShare, hasContactActions,
        hasBothContactActions,
    } = businessHeaderState;

  return (
    <Card className="overflow-hidden rounded-2xl sm:rounded-3xl border border-border shadow-sm bg-card">
      {/* Cover Banner */}
      <div className="relative h-20 sm:h-32 md:h-40 w-full bg-gradient-to-r from-primary/15 via-success/10 to-success/20 dark:from-primary/20 dark:to-muted border-b border-border/60 overflow-hidden">
        {hasValidCover && (
          <SafeImage
            src={rawCover as string}
            alt={business.name}
            fill
            priority
            className="object-cover opacity-90"
            sizes="100vw"
          />
        )}

        {/* Share Button: Upper-Right Icon Only */}
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={handleShare}
          className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 size-[34px] sm:size-9 rounded-full bg-card/85 hover:bg-card text-foreground backdrop-blur-md shadow-sm border border-border/60 transition-all cursor-pointer z-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={copied ? "Link Copied!" : "Share Store"}
          title={copied ? "Link Copied!" : "Share Store"}
        >
          {copied ? (
            <Check className="size-[theme(spacing[3.5])] text-primary" />
          ) : (
            <Share2 className="size-[theme(spacing[3.5])]" />
          )}
        </Button>
      </div>

      {/* Profile Header Details */}
      <CardContent className="pt-0 px-3.5 sm:px-5 pb-3.5 sm:pb-4">
        {renderBusinessIntro(businessHeaderState)}

        {/* Quick Action Contact Buttons Row: WhatsApp & Call Store 50/50 Action Grid */}
        {hasContactActions ? (
          <div
            className={cn(
              "grid gap-2 pt-2.5 border-t border-border mt-1",
              hasBothContactActions ? "grid-cols-2" : "grid-cols-1"
            )}
          >
            {business.whatsappNumber || business.mobile ? (
              <Button
                asChild
                className="h-10 sm:h-[38px] px-3 rounded-xl bg-success hover:bg-success/90 text-success-foreground text-caption font-semibold gap-1.5 shadow-sm cursor-pointer w-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2"
              >
                <a
                  href={buildWhatsappHref(business.whatsappNumber || business.mobile!)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat with ${business.name} on WhatsApp`}
                >
                  <MessageCircle className="size-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </Button>
            ) : null}

            {business.mobile ? (
              <Button
                asChild
                className="h-10 sm:h-[38px] px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-caption font-semibold gap-1.5 shadow-sm cursor-pointer w-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
      </CardContent>
    </Card>
  );
}
