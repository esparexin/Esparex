"use client";

import { fontSizePx } from "@esparex/design-tokens";
import { useMounted } from "@esparex/shared";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

export interface TrendPoint {
    name: string;
    ads: number;
    users: number;
    amt?: number;
}

interface TrendsChartProps {
    data: TrendPoint[];
    title: string;
}

export function TrendsChart({ data, title }: TrendsChartProps) {
    const mounted = useMounted();

    if (!mounted) {
        return (
            <div className="bg-card p-4 rounded-lg border border-border shadow-sm h-[320px] flex items-center justify-center">
                <span className="text-tiny font-semibold text-foreground-subtle uppercase tracking-widest animate-pulse">Loading Chart...</span>
            </div>
        );
    }

    return (
        <div className="bg-card p-4 rounded-lg border border-border shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-body-lg font-bold text-foreground leading-none">{title}</h3>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                        <div className="size-[theme(spacing[2.5])] bg-primary rounded-full" />
                        <span className="text-tiny uppercase font-bold text-foreground-subtle tracking-wider">Ads</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="size-[theme(spacing[2.5])] bg-success rounded-full" />
                        <span className="text-tiny uppercase font-bold text-foreground-subtle tracking-wider">Users</span>
                    </div>
                </div>
            </div>

            <div className="h-[250px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorAds" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        {/* ui-guard-ignore: hardcoded-hex-color [Recharts SVG grid stroke] */}
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--color-slate-400, #94a3b8)", fontSize: fontSizePx("caption") }}
                            dy={10}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "var(--color-slate-400, #94a3b8)", fontSize: fontSizePx("caption") }}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "var(--color-surface, #ffffff)",
                                borderRadius: "8px",
                                border: "1px solid var(--color-border, #e2e8f0)",
                                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)"
                            }}
                        />
                        <Area
                            type="monotone"
                            dataKey="ads"
                            stroke="#3b82f6" /* ui-guard-ignore: hardcoded-hex-color [Recharts area chart stroke] */
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorAds)"
                        />
                        <Area
                            type="monotone"
                            dataKey="users"
                            stroke="#10b981" /* ui-guard-ignore: hardcoded-hex-color [Recharts area chart stroke] */
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorUsers)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
