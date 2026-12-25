import  {
    mongoose,
    mockAdminBoundary,
    mockLocationModel,
    mockFindOneResult,
    reverseGeocode,
    getDefaultCenterLocation,
    mockFindChain,
    getStateLocations,
    publicCanonicalFilter,
    getCitiesByStateId,
    getAreasByCityId
} from './LocationService.fixtures';
import { getNearbyLocations } from "../../domains/location/application/LocationHierarchyService";

export function registerHierarchy() {
    it("uses public canonical rows in nearest order within the supplied radius", async () => {
        await getNearbyLocations(17.385, 78.4867, 10);
        expect(mockLocationModel.find).toHaveBeenCalledWith({
            ...publicCanonicalFilter,
            coordinates: { $near: {
                $geometry: { type: "Point", coordinates: [78.4867, 17.385] },
                $maxDistance: 10000,
            } },
        });
    });

    it("rejects an invalid nearby origin before querying locations", async () => {
        await expect(getNearbyLocations(0, 0, 10)).rejects.toThrow("Null-island");
        expect(mockLocationModel.find).not.toHaveBeenCalled();
    });

    it("reverseGeocode includes hierarchy descendants when resolving a matched boundary", async () => {
        const stateId = new mongoose.Types.ObjectId("65f0a1b2c3d4e5f607182940");

        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([
                    { locationId: stateId, level: "state" },
                ]),
            }),
        });
        mockLocationModel.findOne
            .mockReturnValueOnce(
                mockFindOneResult({
                    _id: stateId,
                    name: "Andhra Pradesh",
                    country: "India",
                    level: "state",
                    coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                    isActive: true,
                    verificationStatus: "verified",
                })
            )
            .mockReturnValueOnce(
                mockFindOneResult({
                    _id: "65f0a1b2c3d4e5f607182941",
                    name: "Old Town",
                    city: "Macherla",
                    state: "Andhra Pradesh",
                    country: "India",
                    level: "area",
                    coordinates: { type: "Point", coordinates: [79.4402, 16.4801] },
                    isActive: true,
                    verificationStatus: "verified",
                    parentId: new mongoose.Types.ObjectId("65f0a1b2c3d4e5f607182942"),
                    path: [stateId, new mongoose.Types.ObjectId("65f0a1b2c3d4e5f607182942")],
                })
            );

        const result = await reverseGeocode(16.48, 79.44);

        expect(result?.name).toBe("Old Town");
        expect(mockLocationModel.findOne).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                isActive: true,
                verificationStatus: { $in: ["verified", "pending", null] },
                level: { $in: ["area", "village", "city", "district"] },
                coordinates: expect.objectContaining({
                    $near: expect.objectContaining({
                        $maxDistance: 100000,
                    }),
                }),
            })
        );
    });

    it("getDefaultCenterLocation falls back to configured center payload when nearest is unavailable", async () => {
        mockLocationModel.findOne.mockReturnValueOnce(mockFindOneResult(null));

        const result = await getDefaultCenterLocation({
            lat: 16.48,
            lng: 79.44,
        });

        expect(result).toBeTruthy();
        expect(result?.source).toBe("default");
        expect(result?.coordinates).toEqual({ type: "Point", coordinates: [79.44, 16.48] });
        expect(result?.city).toBe("Default Center");
    });

    it("getStateLocations returns grouped state records", async () => {
        // Sprint 3: queries for level:'state' anchors directly
        mockLocationModel.find.mockReturnValueOnce(
            mockFindChain([
                {
                    _id: "65f0a1b2c3d4e5f607182930",
                    name: "Andhra Pradesh",
                    country: "India",
                    level: "state",
                    coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                    isPopular: true,
                    isActive: true,
                },
            ])
        );

        const states = await getStateLocations();
        expect(states).toHaveLength(1);
        expect(states[0]?.name).toBe("Andhra Pradesh");
        expect(states[0]?.level).toBe("state");
        expect(mockLocationModel.find).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter,
            level: "state",
        }));
    });

    it("getCitiesByStateId resolves cities for a state anchor", async () => {
        // First call: findOne for state anchor resolution
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: new mongoose.Types.ObjectId("65f0a1b2c3d4e5f607182930"),
                name: "Andhra Pradesh",
                level: "state",
                country: "India"
            })
        );

        // Second call: find for cities under that state anchor
        mockLocationModel.find.mockReturnValueOnce(
            mockFindChain([
                {
                    _id: "65f0a1b2c3d4e5f607182931",
                    name: "Macherla",
                    city: "Macherla",
                    state: "Andhra Pradesh",
                    country: "India",
                    level: "city",
                    coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                },
            ])
        );

        const cities = await getCitiesByStateId("65f0a1b2c3d4e5f607182930");
        expect(cities).toHaveLength(1);
        expect(cities[0]?.city).toBe("Macherla");
        expect(cities[0]?.level).toBe("city");
        expect(mockLocationModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
            _id: expect.anything(),
            ...publicCanonicalFilter,
        }));
        expect(mockLocationModel.find).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter,
            level: "city",
        }));
    });

    it("getAreasByCityId returns area-level rows for a city anchor", async () => {
        // First call: findOne for city anchor resolution
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: new mongoose.Types.ObjectId("65f0a1b2c3d4e5f607182931"),
                name: "Macherla",
                level: "city",
                country: "India"
            })
        );

        // Second call: find for areas under that city anchor
        mockLocationModel.find.mockReturnValueOnce(
            mockFindChain([
                {
                    _id: "65f0a1b2c3d4e5f607182932",
                    name: "Old Town",
                    city: "Macherla",
                    state: "Andhra Pradesh",
                    country: "India",
                    level: "area",
                    coordinates: { type: "Point", coordinates: [79.43, 16.49] },
                    isActive: true,
                    isPopular: false,
                    verificationStatus: "verified",
                },
            ])
        );

        const areas = await getAreasByCityId("65f0a1b2c3d4e5f607182931");
        expect(areas).toHaveLength(1);
        expect(areas[0]?.name).toBe("Old Town");
        expect(areas[0]?.level).toBe("area");
        expect(mockLocationModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
            _id: expect.anything(),
            ...publicCanonicalFilter,
        }));
        expect(mockLocationModel.find).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter,
            level: "area",
        }));
    });

}
