"use client";
import { type ReactNode } from "react";
import { MapPin, TrendingUp, BarChart2, Users, Flame } from "@esparex/ui";
import { formatStableNumber } from "@esparex/shared";
import { useLocationAnalytics } from './useLocationAnalytics';

function StatCard({ icon, label, value, color }: {
    icon: ReactNode;
    label: string;
    value: number;
    color: "blue" | "emerald" | "violet";
}) {
    const colorMap = {
        blue: "bg-primary/10 text-primary",
        emerald: "bg-success/10 text-success",
        violet: "bg-muted text-foreground-secondary",
    };
    return (
        <div className="bg-card rounded-xl border border-border shadow-sm p-3.5 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${colorMap[color]}`}>
                {icon}
            </div>
            <div>
                <div className="text-body-lg font-bold text-foreground leading-tight">{value != null ? formatStableNumber(value) : "—"}</div>
                <div className="text-tiny font-medium text-foreground-tertiary uppercase tracking-wider">{label}</div>
            </div>
        </div>
    );
}

export function renderAnalyticsResults(locationAnalyticsState: ReturnType<typeof useLocationAnalytics>) {
    const { data, adsByStateRows, maxStateAdsCount } = locationAnalyticsState;
    if (!data) return null;
    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <StatCard icon={<MapPin size={20} />} label="Total Locations" value={data.totalLocations} color="blue" />
                <StatCard icon={<BarChart2 size={20} />} label="Total Ads" value={data.totalAds} color="emerald" />
                <StatCard icon={<Users size={20} />} label="Total Users" value={data.totalUsers} color="violet" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                    <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
                        <TrendingUp size={18} className="text-primary" />
                        <h3 className="font-bold text-foreground">Top Cities by Ads</h3>
                    </div>
                    <div className="divide-y divide-border/60">
                        {data.topCities?.length ? data.topCities.map((city, i) => (
                            <div key={`${city.city}-${city.state}-${i}`} className="flex items-center justify-between px-5 py-3">
                                <div className="flex items-center gap-3">
                                    <span className="w-6 h-6 rounded-full bg-muted text-foreground-tertiary text-caption font-bold flex items-center justify-center">
                                        {i + 1}
                                    </span>
                                    <div>
                                        <div className="font-semibold text-foreground text-body">{city.city}</div>
                                        <div className="text-caption text-foreground-subtle">{city.state}</div>
                                    </div>
                                </div>
                                <span className="font-bold text-foreground-secondary text-body">{city.adsCount ?? 0} ads</span>
                            </div>
                        )) : (
                            <p className="px-5 py-4 text-body text-foreground-subtle">No city data available.</p>
                        )}
                    </div>
                </div>

                <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                    <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
                        <BarChart2 size={18} className="text-primary" />
                        <h3 className="font-bold text-foreground">Ads by State</h3>
                    </div>
                    <div className="divide-y divide-border/60">
                        {adsByStateRows.length ? adsByStateRows.map((row) => (
                            <div key={row.key} className="flex items-center justify-between px-5 py-3">
                                <span className="text-body font-medium text-foreground-secondary">{row.label}</span>
                                <div className="flex items-center gap-3">
                                    <progress
                                        aria-hidden="true"
                                        max={100}
                                        value={Math.min(100, Math.round((row.count / maxStateAdsCount) * 100))}
                                        className="w-32 h-2 appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary"
                                    />
                                    <span className="font-bold text-foreground-secondary text-body w-12 text-right">{row.count}</span>
                                </div>
                            </div>
                        )) : (
                            <p className="px-5 py-4 text-body text-foreground-subtle">No state data available.</p>
                        )}
                    </div>
                </div>
            </div>

            {data.hotZones?.length ? (
                <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                    <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
                        <Flame size={18} className="text-warning" />
                        <h3 className="font-bold text-foreground">Hot Zones</h3>
                        <span className="ml-auto text-caption text-foreground-subtle font-medium">High search & ad activity</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-border/60">
                        {data.hotZones.map((zone, idx) => (
                            <div key={`${zone._id}-${idx}`} className="flex items-center justify-between px-5 py-3">
                                <div>
                                    <div className="font-semibold text-foreground text-body flex items-center gap-1.5">
                                        {zone.isHotZone && <Flame size={13} className="text-warning" />}
                                        {zone.city}
                                    </div>
                                    <div className="text-caption text-foreground-subtle">{zone.state}</div>
                                </div>
                                <span className="text-caption font-bold text-foreground-tertiary bg-muted px-2 py-1 rounded">
                                    score {Math.round(zone.popularityScore)}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}
        </>
    );
}
