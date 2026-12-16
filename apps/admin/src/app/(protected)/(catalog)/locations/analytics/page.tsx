"use client";
import { useSearchParams } from "next/navigation";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { locationsTabs } from "@/components/layout/adminModuleTabSets";
import { normalizeSearchParamValue } from "@/lib/urlSearchParams";
import { useLocationAnalytics } from './useLocationAnalytics';
import { renderAnalyticsFilters } from './RenderAnalyticsFilters';
import { renderAnalyticsResults } from './RenderAnalyticsResults';

function LocationAnalyticsPageContent(...args: Parameters<typeof useLocationAnalytics>) {
    const locationAnalyticsState = useLocationAnalytics(...args);
    const { initialCity, initialDistrict, initialState, initialCountry, data, loading, error } = locationAnalyticsState;

    return (
        <AdminPageShell
            title="Geo Analytics"
            description="Hierarchy-scoped location activity, hot zones, and live listing distribution."
            tabs={<AdminModuleTabs tabs={locationsTabs} />}
            className="h-full overflow-y-auto pr-1"
        >
            <div className="space-y-6">
                {renderAnalyticsFilters(locationAnalyticsState)}

                {(initialCity || initialDistrict || initialState || initialCountry) && (
                    <div className="rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-body text-primary">
                        Analytics cards and charts are scoped to the selected hierarchy filters.
                    </div>
                )}

                {error && (
                    <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-lg text-body font-medium">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />
                        ))}
                    </div>
                ) : data ? (
                    renderAnalyticsResults(locationAnalyticsState)
                ) : null}
            </div>
        </AdminPageShell>
    );
}

export default function LocationAnalyticsPage() {
    const searchParams = useSearchParams();

    const initialCity = normalizeSearchParamValue(searchParams.get("city"));
    const initialDistrict = normalizeSearchParamValue(searchParams.get("district"));
    const initialState = normalizeSearchParamValue(searchParams.get("state"));
    const initialCountry = normalizeSearchParamValue(searchParams.get("country"));

    return (
        <LocationAnalyticsPageContent
            initialCity={initialCity}
            initialDistrict={initialDistrict}
            initialState={initialState}
            initialCountry={initialCountry}
        />
    );
}
