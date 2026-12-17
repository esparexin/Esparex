"use client";
import Link from "next/link";
import { Edit2, Sparkles, Zap, Button } from "@esparex/ui";
import { renderListingCommands } from './RenderListingCommands';
import { type ListingItemActionsProps } from './listingItemActionsTypes';

export function ListingItemActions(props: ListingItemActionsProps) {
    const { editHref, showEdit, isSpotlight, isActive, onBoost } = props;

  return (
    <div className="shrink-0 min-w-[80px] self-center flex flex-col items-end gap-1.5">
      {/* ── Row A: Badge + ⋮ ── */}
      {renderListingCommands(props)}

      {/* ── Row B: Direct Action Shortcut (Spotlight / Boost + Edit) ── */}
      <div className="flex items-center gap-1.5 justify-end w-full">
        {isSpotlight && isActive ? (
          <span className="inline-flex items-center gap-1 bg-warning/10 text-warning-dark border border-warning/30 text-tiny font-bold px-2 py-1 rounded-md shadow-sm shrink-0">
            <Sparkles className="h-3 w-3 text-warning fill-warning" />
            Spotlight
          </span>
        ) : onBoost && isActive ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onBoost}
            aria-label="Promote listing"
            title="Promote / Boost Ad"
            className="size-8 md:size-7 flex items-center justify-center shrink-0 rounded-md border-warning/30 bg-warning/10 text-warning-dark hover:bg-warning/20 hover:border-warning transition-colors shadow-sm cursor-pointer p-0 focus-visible:ring-2 focus-visible:ring-warning focus-visible:ring-offset-1"
          >
            <Zap className="size-[theme(spacing[3.5])] text-warning fill-warning shrink-0" />
          </Button>
        ) : null}

        {showEdit ? (
          <Link
            href={editHref}
            aria-label="Edit listing"
            className="h-8 w-8 md:h-7 md:w-7 flex items-center justify-center shrink-0 rounded-md border border-border text-foreground-subtle hover:text-foreground hover:bg-muted hover:border-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 cursor-pointer"
          >
            <Edit2 className="size-[theme(spacing[3.5])]" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
