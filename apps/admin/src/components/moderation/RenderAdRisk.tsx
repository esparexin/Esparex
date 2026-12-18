"use client";
import { ShieldAlert, type ColumnDef } from "@esparex/ui";
import type { ModerationItem } from "./moderationTypes";

// ── Risk badge helpers ────────────────────────────────────────────────────────
const riskColor = (score: number) => {
    if (score >= 70) return "bg-destructive/10 text-destructive";
    if (score >= 40) return "bg-warning/10 text-warning";
    return "bg-success/10 text-success";
};

export function renderAdRisk(): ColumnDef<ModerationItem> {

    return (
        {
            header: "Risk",
            id: "risk",
            cell: (item) => (
                <div className="flex flex-col gap-1 min-w-[85px]">
                    <div className="flex items-center gap-1">
                        <span className={`inline-flex items-center gap-0.5 text-tiny font-bold px-1.5 py-0.5 rounded ${riskColor(item.fraudScore)}`}>
                            <ShieldAlert size={10} className="shrink-0" />
                            F:{item.fraudScore}
                        </span>
                        {item.riskScore != null && (
                            <span className={`inline-flex items-center text-tiny font-bold px-1.5 py-0.5 rounded ${riskColor(item.riskScore)}`}>
                                R:{item.riskScore}
                            </span>
                        )}
                    </div>
                    {item.reportCount > 0 && (
                        <span className="text-tiny text-destructive font-semibold">
                            {item.reportCount} report{item.reportCount !== 1 ? "s" : ""}
                        </span>
                    )}
                </div>
            )
        }
    );
}
