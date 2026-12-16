"use client";
import { useMemo } from "react";
import { Checkbox, MapPin, StatusChip, type ColumnDef } from "@esparex/ui";
import type { ModerationItem } from "./moderationTypes";
import { getListingAttribute } from "./listingPresentation";
import { formatAppDate } from "@esparex/shared";
import { useAdTableActions } from './UseAdTableActions';
import { renderAdThumbnail } from './RenderAdThumbnail';
import { renderAdSummary } from './RenderAdSummary';
import { renderAdRisk } from './RenderAdRisk';

// ── Geo-precision level ───────────────────────────────────────────────────────
const geoLevel = (item: ModerationItem): { label: string; color: string } => {
    if (item.locationCoordinates) return { label: "GPS", color: "text-success" };
    if (item.locationLabel)       return { label: "Text", color: "text-warning" };
    return                               { label: "None", color: "text-foreground-subtle" };
};

export function useModerationColumns(adTableActionsState: ReturnType<typeof useAdTableActions>) {
    const {
        listingType, onToggleSelect, onToggleSelectAll, showCheckboxes, selectedSet, headerCheckedState,
        presentation, renderAction,
    } = adTableActionsState;

    const columns: ColumnDef<ModerationItem>[] = useMemo(() => {
        const cols: ColumnDef<ModerationItem>[] = [];
        if (showCheckboxes) {
            cols.push({
                header: (
                    <Checkbox
                        checked={headerCheckedState}
                        onCheckedChange={(checked) => onToggleSelectAll(checked === true)}
                        aria-label={`Select all ${presentation.actionEntityLabelPlural}`}
                    />
                ),
                id: "select",
                className: "w-12",
                cell: (item) => (
                    <Checkbox
                        checked={selectedSet.has(item.id)}
                        onCheckedChange={(checked) => onToggleSelect(item.id, checked === true)}
                        aria-label={`Select ${presentation.actionEntityLabel} ${item.title}`}
                    />
                )
            });
        }

        cols.push(
            renderAdThumbnail(),
        renderAdSummary(presentation),
        {
            header: "Seller",
            id: "seller",
            cell: (item) => (
                <div className="space-y-0.5 text-caption text-foreground-secondary min-w-[130px]">
                    <div className="font-semibold text-foreground truncate">{item.sellerName || "Unknown"}</div>
                    <div>{item.sellerPhone || "—"}</div>
                    <div className="text-foreground-subtle text-tiny truncate max-w-[120px]">{item.sellerId || "-"}</div>
                </div>
            )
        },
        {
            header: "Location",
            id: "location",
            cell: (item) => {
                const geo = geoLevel(item);
                return (
                    <div className="flex flex-col gap-0.5 min-w-[140px]">
                        <div className="flex items-center gap-1.5 text-caption text-foreground-secondary">
                            <MapPin size={13} className="shrink-0 text-foreground-subtle" />
                            <span className="font-medium text-foreground truncate max-w-[130px]">{item.locationLabel || "Unknown"}</span>
                        </div>
                        <div className="pl-4">
                            <span className={`inline-flex rounded px-1.5 py-0.5 text-tiny font-bold uppercase tracking-wider ${geo.color} bg-muted/80`}>
                                {geo.label}
                            </span>
                        </div>
                    </div>
                );
            }
        },
        {
            header: presentation.attributeHeader,
            id: "attribute",
            cell: (item) => {
                const attribute = getListingAttribute(item, listingType);
                return (
                    <div className="text-caption font-semibold text-foreground-secondary">
                        {attribute.value}
                    </div>
                );
            }
        },
        renderAdRisk(),
        {
            header: "Status",
            id: "status",
            cell: (item) => <StatusChip status={item.status} />
        },
        {
            header: "Created",
            id: "created",
            className: "min-w-[140px] whitespace-nowrap",
            cell: (item) => {
                const dateOpts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
                return (
                    <div className="text-caption text-foreground-secondary">
                        {formatAppDate(item.createdAt, dateOpts)}
                    </div>
                );
            }
        },
        {
            header: "Actions",
            id: "actions",
            className: "text-right pr-6",
            cell: (item) => renderAction(item)
        }
        );
        return cols;
    }, [presentation,
        showCheckboxes,
        headerCheckedState,
        onToggleSelectAll,
        selectedSet,
        onToggleSelect,
        renderAction,
        listingType,
    ]);

    return { columns };
}
