// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, createElement, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Location } from "@esparex/contracts";
import { useLocationSearchState } from "@/components/location/useLocationSearchState";
import { nearbyLocations } from "@/lib/api/user/locations";
import { LOCATION_CACHE_EXPIRY_MS } from "@/lib/locationCache";
import { queryKeys } from "@/hooks/queries/queryKeys";

import { DEFAULT_APP_LOCATION } from "@/types/location";
import { parseStoredAppLocation } from "@/context/hooks/locationStorage.helpers";

describe("parseStoredAppLocation", () => {
    it("restores All India without trusting a previous ID or coordinates and expires the selection", () => {
        const now = Date.now();
        const raw = JSON.stringify({ ...DEFAULT_APP_LOCATION, detectedAt: now, locationId: city.id, coordinates: city.coordinates });
        expect(parseStoredAppLocation(raw, now)).toEqual(DEFAULT_APP_LOCATION);
        expect(parseStoredAppLocation(raw, now - 1)).toBeNull();
        expect(parseStoredAppLocation(raw, now + 31 * 86400000)).toBeNull();
    });

    it("returns the stored location when the payload is valid and fresh", () => {
        const now = Date.UTC(2026, 3, 21);
        const stored = JSON.stringify({
            formattedAddress: "Hyderabad, Telangana",
            city: "Hyderabad",
            state: "Telangana",
            country: "India",
            source: "manual",
            detectedAt: now - 1000,
        });

        expect(parseStoredAppLocation(stored, now)).toMatchObject({
            city: "Hyderabad",
            source: "manual",
        });
    });

    it("returns null for schema-invalid payloads instead of forcing the default location", () => {
        const invalid = JSON.stringify({
            source: "manual",
            city: "Hyderabad",
        });

        expect(parseStoredAppLocation(invalid)).toBeNull();
    });

    it("returns null when a stored auto-detected location is stale", () => {
        const now = Date.UTC(2026, 3, 21);
        const staleAuto = JSON.stringify({
            formattedAddress: "Hyderabad, Telangana",
            city: "Hyderabad",
            state: "Telangana",
            country: "India",
            source: "auto",
            detectedAt: now - 8 * 24 * 60 * 60 * 1000,
        });

        expect(parseStoredAppLocation(staleAuto, now)).toBeNull();
    });
});

vi.mock("@/lib/api/user/locations", () => ({ nearbyLocations: vi.fn() }));
vi.mock("@/context/LocationContext", () => ({
    useLocationData: () => ({ location: origin }),
    useLocationStatus: () => ({}),
    useLocationDispatch: () => ({}),
}));

const city: Location = {
    id: "507f1f77bcf86cd799439011", level: "city", name: "Hyderabad", city: "Hyderabad",
    display: "Hyderabad, Telangana", state: "Telangana", country: "India",
    coordinates: { type: "Point", coordinates: [78.4867, 17.385] }, isActive: true, isPopular: false,
};
const area = { ...city, id: "507f1f77bcf86cd799439012", display: "Abids, Hyderabad" };
const other = { ...city, id: "507f1f77bcf86cd799439013", display: "Nampally, Hyderabad" };
let origin = { ...city, source: "manual" };

describe("nearby location cache", () => {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });
    const request = vi.mocked(nearbyLocations);
    const key = queryKeys.locations.nearby(city.id, city.coordinates);
    let root: ReturnType<typeof createRoot> | undefined;
    let view: ReturnType<typeof useLocationSearchState>;

    function Picker({ isOpen }: { isOpen: boolean }) {
        const state = useLocationSearchState({ isOpen, marketplace: true, query: "", onApplySelection: vi.fn() });
        useEffect(() => { view = state; });
        return null;
    }

    async function show(isOpen = true) {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        root ??= createRoot(document.createElement("div"));
        await act(async () => root?.render(createElement(QueryClientProvider, { client }, createElement(Picker, { isOpen }))));
    }

    async function settle() {
        await act(async () => {
            await vi.waitFor(() => expect(client.isFetching()).toBe(0));
            await new Promise(resolve => setTimeout(resolve, 0));
        });
    }

    afterEach(() => {
        act(() => root?.unmount());
        root = undefined;
        client.clear();
        request.mockReset();
        vi.unstubAllGlobals();
        origin = { ...city, source: "manual" };
    });

    it("reuses fresh results, shares pending work and isolates late responses by identity", async () => {
        let finish!: (value: Location[]) => void;
        request.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValue([other]);
        await show();
        await show(false);
        await show();
        expect(request).toHaveBeenCalledTimes(1);
        origin = { ...area, source: "manual" };
        await show();
        await act(async () => finish([area]));
        await settle();
        expect(view.choices).toEqual([other]);
        origin = { ...city, source: "manual" };
        await show();
        expect(view.choices).toEqual([area]);
        expect(request).toHaveBeenCalledTimes(2);
        origin = { ...origin, coordinates: { type: "Point", coordinates: [78.5, 17.4] } };
        await show();
        expect(view.choices).not.toContainEqual(area);
        expect(request).toHaveBeenCalledTimes(3);
    });

    it("keeps stale rows during refresh and replaces them with a cacheable empty result", async () => {
        client.setQueryData(key, [area], { updatedAt: Date.now() - 120_000 });
        let finish!: (value: Location[]) => void;
        request.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await show();
        expect(view.choices).toEqual([area]);
        expect(view.suggestions?.loading).toBe(false);
        finish([]);
        await settle();
        expect(view.choices).toEqual([]);
        await show(false);
        await show();
        expect(request).toHaveBeenCalledTimes(1);
    });

    it("retains usable rows on refresh failure but rejects expired rows and invalid origins", async () => {
        request.mockRejectedValue(new Error("offline"));
        client.setQueryData(key, [area], { updatedAt: Date.now() - 120_000 });
        await show();
        await settle();
        expect(view.choices).toEqual([area]);
        expect(view.suggestions?.failed).toBe(false);
        await show(false);
        client.setQueryData(key, [area], { updatedAt: Date.now() - LOCATION_CACHE_EXPIRY_MS - 1 });
        await show();
        await settle();
        expect(view.choices).toEqual([]);
        expect(view.suggestions?.failed).toBe(true);
        origin = { ...origin, source: "default" };
        await show();
        expect(view.choices).toEqual([]);
        expect(request).toHaveBeenCalledTimes(2);
    });
});
