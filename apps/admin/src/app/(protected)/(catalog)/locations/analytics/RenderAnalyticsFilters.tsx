"use client";
import { Search } from "@esparex/ui";
import { useLocationAnalytics } from './useLocationAnalytics';

export function renderAnalyticsFilters(locationAnalyticsState: ReturnType<typeof useLocationAnalytics>) {
    const {
        initialState, initialCountry, states, cityInput, setCityInput, districtInput, setDistrictInput,
        replaceQueryState,
    } = locationAnalyticsState;
    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" size={16} />
                <input
                    type="text"
                    placeholder="Filter by city..."
                    className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-lg text-body-lg md:text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                />
            </div>
            <input
                type="text"
                placeholder="Filter by district..."
                className="w-full px-4 py-2 bg-background border border-input rounded-lg text-body-lg md:text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={districtInput}
                onChange={(e) => setDistrictInput(e.target.value)}
            />
            <select
                className="bg-background border border-input text-body-lg md:text-body text-foreground rounded-lg py-2 px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={initialState}
                onChange={(e) => replaceQueryState({ state: e.target.value || null })}
            >
                <option value="">All States</option>
                {states.map((state) => (
                    <option key={state} value={state}>
                        {state}
                    </option>
                ))}
            </select>
            <select
                className="bg-background border border-input text-body-lg md:text-body text-foreground rounded-lg py-2 px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={initialCountry}
                onChange={(e) => replaceQueryState({ country: e.target.value || null })}
            >
                <option value="">All Countries</option>
                <option value="India">India</option>
            </select>
        </div>
    );
}
