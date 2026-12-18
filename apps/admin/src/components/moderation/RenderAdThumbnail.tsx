"use client";
import { Image as ImageIcon, type ColumnDef } from "@esparex/ui";
import type { ModerationItem } from "./moderationTypes";

const THUMBNAIL_FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='12' fill='%2394a3b8'%3ENo Image%3C/text%3E%3C/svg%3E";

export function renderAdThumbnail(): ColumnDef<ModerationItem> {

    return (
        {
            header: "Image",
            id: "image",
        className: "w-14",
        cell: (item) => (
            <div className="h-10 w-10 overflow-hidden rounded-md border border-border bg-muted shrink-0">
                {item.images[0] ? (
                    <img
                        src={item.images[0]}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={(event) => {
                            event.currentTarget.src = THUMBNAIL_FALLBACK;
                        }}
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <ImageIcon size={16} className="text-foreground-subtle" />
                    </div>
                )}
            </div>
        )
        }
    );
}
