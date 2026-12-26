import {
    adminLocationListQuerySchema,
    logLocationEventSchema,
} from "@esparex/core";

import { RegionQuerySchema, NearbyLocationSchema, LocationResultSchema } from "@esparex/contracts";

describe("location.validator", () => {
    it("requires a canonical region ID and a positive page without client limit overrides", () => {
        const parentId = "65f0a1b2c3d4e5f607182930";
        expect(RegionQuerySchema.parse({ parentId, page: "2" })).toEqual({ parentId, page: 2 });
        for (const query of [{}, { parentId: "wrong" }, { parentId, page: 0 }, { parentId, limit: 1000 }]) {
            expect(RegionQuerySchema.safeParse(query).success).toBe(false);
        }
    });

    it("accepts only a bounded GeoJSON origin and rejects radius overrides or invalid results", () => {
        const point = { type: "Point", coordinates: [78.4867, 17.385] };
        expect(NearbyLocationSchema.safeParse(point).success).toBe(true);
        for (const coordinates of [[0, 0], [181, 22], [78, -91], [78], ["78", "17"]]) {
            expect(NearbyLocationSchema.safeParse({ ...point, coordinates }).success).toBe(false);
        }
        expect(NearbyLocationSchema.safeParse({ ...point, radiusKm: 500 }).success).toBe(false);
        expect(LocationResultSchema.safeParse({ coordinates: point }).success).toBe(false);
    });

    it("accepts shared location event payloads with canonical objectId location references", () => {
        const result = logLocationEventSchema.safeParse({
            source: "manual",
            city: "Hyderabad",
            state: "Telangana",
            reason: "manual_override",
            eventType: "location_search",
            locationId: "507f1f77bcf86cd799439011",
        });

        expect(result.success).toBe(true);
    });

    it("keeps backend-specific objectId validation for locationId", () => {
        const result = logLocationEventSchema.safeParse({
            source: "manual",
            city: "Hyderabad",
            state: "Telangana",
            reason: "manual_override",
            locationId: "not-an-object-id",
        });

        expect(result.success).toBe(false);
    });

    it("accepts canonical admin location list filters", () => {
        const parsed = adminLocationListQuerySchema.parse({
            q: "hyderabad",
            status: "active",
            state: "Telangana",
            page: "2",
            limit: "10",
        });

        expect(parsed.q).toBe("hyderabad");
        expect(parsed.status).toBe("active");
        expect(parsed.page).toBe(2);
        expect(parsed.limit).toBe(10);
    });

    it("rejects the legacy search alias in admin location filters", () => {
        expect(() => adminLocationListQuerySchema.parse({
            search: "hyderabad",
        })).toThrow(/search|q/i);
    });
});
