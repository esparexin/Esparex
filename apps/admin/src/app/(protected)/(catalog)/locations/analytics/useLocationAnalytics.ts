"use client";
import { scheduleSearch } from "@esparex/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getDistinctStates, getLocationAnalytics, LocationAnalyticsData, LocationAnalyticsFilters } from "@/lib/api/locations";
import { buildUrlWithSearchParams, normalizeSearchParamValue, updateSearchParams } from "@/lib/urlSearchParams";

export function useLocationAnalytics({
    initialCity,
    initialDistrict,
    initialState,
    initialCountry,
}: {
    initialCity: string;
    initialDistrict: string;
    initialState: string;
    initialCountry: string;
}) {

    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [data, setData] = useState<LocationAnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [states, setStates] = useState<string[]>([]);
    const [cityInput, setCityInput] = useState(initialCity);
    const [districtInput, setDistrictInput] = useState(initialDistrict);

    const filters: LocationAnalyticsFilters = useMemo(() => ({
        city: initialCity || undefined,
        district: initialDistrict || undefined,
        state: initialState || undefined,
        country: initialCountry || undefined,
    }), [initialCity, initialDistrict, initialState, initialCountry]);

    useEffect(() => {
        void (async () => { setCityInput(initialCity); })();
    }, [initialCity]);

    useEffect(() => {
        void (async () => { setDistrictInput(initialDistrict); })();
    }, [initialDistrict]);

    const replaceQueryState = useCallback((updates: Record<string, string | number | null | undefined>) => {
        const nextUrl = buildUrlWithSearchParams(pathname, updateSearchParams(searchParams, updates));
        const currentUrl = buildUrlWithSearchParams(pathname, new URLSearchParams(searchParams.toString()));
        if (nextUrl !== currentUrl) {
            router.replace(nextUrl, { scroll: false });
        }
    }, [pathname, router, searchParams]);

    useEffect(() => {
        getDistinctStates()
            .then(setStates)
            .catch(() => {
                setStates([]);
            });
    }, []);

    useEffect(() => {
        const city = normalizeSearchParamValue(cityInput);
        const district = normalizeSearchParamValue(districtInput);
        if (city === initialCity && district === initialDistrict) return;
        return scheduleSearch(() => replaceQueryState({ city: city || null, district: district || null }));
    }, [cityInput, initialCity, districtInput, initialDistrict, replaceQueryState]);

    useEffect(() => {
        let active = true;
        void (async () => {
            setLoading(true);
            setError(null);
            try {
                const result = await getLocationAnalytics(filters);
                if (active) setData(result);
            } catch (error) {
                if (active) setError(error instanceof Error ? error.message : "Failed to load analytics");
            } finally {
                if (active) setLoading(false);
            }
        })();
        return () => { active = false; };
    }, [filters]);

    const adsByStateRows = (() => {
        const merged = new Map<string, { key: string; label: string; count: number }>();
        for (const row of data?.adsByState ?? []) {
            const rawLabel = typeof row?._id === "string" ? row._id : String(row?._id ?? "");
            const label = rawLabel.trim().replace(/\s+/g, " ") || "Unknown";
            const key = label.toLowerCase();
            const parsedCount = Number(row?.count ?? 0);
            const count = Number.isFinite(parsedCount) ? parsedCount : 0;
            const existing = merged.get(key);
            if (existing) {
                existing.count += count;
                continue;
            }
            merged.set(key, { key, label, count });
        }
        return Array.from(merged.values()).sort((a, b) => b.count - a.count);
    })();
    const maxStateAdsCount = adsByStateRows.length
        ? Math.max(...adsByStateRows.map((row) => row.count), 1)
        : 1;

    return {
        initialCity, initialDistrict, initialState, initialCountry, data, loading, error, states,
        cityInput, setCityInput, districtInput, setDistrictInput, replaceQueryState, adsByStateRows,
        maxStateAdsCount,
    };
}
