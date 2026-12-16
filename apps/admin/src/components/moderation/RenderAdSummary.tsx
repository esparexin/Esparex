"use client";
import { type ColumnDef } from "@esparex/ui";
import type { ModerationItem } from "./moderationTypes";
import { getListingPriceSummary } from "./listingPresentation";
import { useAdTableActions } from './UseAdTableActions';

export function renderAdSummary(presentation: ReturnType<typeof useAdTableActions>["presentation"]): ColumnDef<ModerationItem> {
    return (
        {
            header: presentation.tableDetailsHeader,
            id: "details",
            cell: (item) => (
                <div className="space-y-0.5 min-w-[180px] max-w-[280px]">
                    <div className="font-semibold text-foreground text-body truncate">{item.title}</div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-caption font-semibold text-primary">
                            {getListingPriceSummary(item)}
                        </span>
                        {item.listingType && item.listingType !== "ad" && (
                            <span className={`text-tiny font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                                item.listingType === "service"
                                    ? "bg-primary/10 text-primary"
                                    : "bg-muted text-foreground-secondary"
                            }`}>
                                {item.listingType === "service" ? "SVC" : "PART"}
                            </span>
                        )}
                    </div>
                    <div className="text-tiny text-foreground-subtle truncate">
                        {item.categoryName || "-"} / {item.brandName || "-"} / {item.modelName || "-"}
                    </div>
                </div>
            )
        }
    );
}
