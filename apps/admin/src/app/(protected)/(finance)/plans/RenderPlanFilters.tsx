"use client";
import { Filter } from "@esparex/ui";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";
import { usePlans } from './usePlans';

export function renderPlanFilters(plansState: ReturnType<typeof usePlans>) {
    const { search, typeFilter, replaceQueryState } = plansState;
    return (
        <AdminFilterToolbar
            search={search}
            onSearchChange={(value) => replaceQueryState({ q: value })}
            searchPlaceholder="Search plans by name or code..."
            extraFilters={
                <div className="flex items-center gap-1.5">
                    <Filter className="shrink-0 text-foreground-subtle" size={14} aria-hidden="true" />
                    <select
                        aria-label="Filter by plan type"
                        className="rounded-lg border border-input bg-background py-1.5 pl-2.5 pr-7 text-body-lg md:text-body font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        value={typeFilter}
                        onChange={(e) => replaceQueryState({ type: e.target.value === "all" ? null : e.target.value })}
                    >
                        <option value="all">Every Type</option>
                        <option value="FREE_DEFAULT">Free Plan (Default)</option>
                        <option value="AD_PACK">Ad Packs</option>
                        <option value="BOOST_AD">Boost Ad</option>
                        <option value="SPOTLIGHT">Spotlight</option>
                        <option value="SMART_ALERT">Smart Alerts</option>
                    </select>
                </div>
            }
        />
    );
}
