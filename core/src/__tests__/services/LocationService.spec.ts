import { countImportedRecords } from '../../db/mutations/bulkWrite';
import  {
    mockLocationModel,
    mockAdminBoundary,
    mockFindChain,
    lookupLocationByPincode,
    publicCanonicalFilter,
    normalizeLocation,
    mockFindOneResult,
    reverseGeocode
} from './LocationService.fixtures';
import { registerReverseGeocoding } from './LocationService.ReverseGeocoding';
import { registerHierarchy } from './LocationService.Hierarchy';

describe("locationService regression", () => {

    it('counts modified rows only once in bulk import totals', () => {
        const write = { insertedCount: 2, upsertedCount: 1, matchedCount: 3, modifiedCount: 2 };
        expect(countImportedRecords(write)).toBe(6);
    });

    beforeEach(() => {
        mockLocationModel.findOne.mockReset();
        mockLocationModel.find.mockReset();
        mockLocationModel.findById.mockReset();
        mockLocationModel.aggregate.mockReset();
        mockAdminBoundary.find.mockReset();
        mockLocationModel.find.mockReturnValue(mockFindChain([]));
    });

    registerReverseGeocoding();

    registerHierarchy();

    it("lookupLocationByPincode only searches verified canonical locations before fallback", async () => {
        mockLocationModel.find.mockReturnValueOnce(
            mockFindChain([
                {
                    _id: "65f0a1b2c3d4e5f607182930",
                    name: "Abids",
                    city: "Hyderabad",
                    state: "Telangana",
                    country: "India",
                    level: "area",
                    coordinates: { type: "Point", coordinates: [78.4767, 17.3913] },
                    isActive: true,
                    verificationStatus: "verified",
                },
            ])
        );

        await lookupLocationByPincode("500001");

        expect(mockLocationModel.find).toHaveBeenCalledWith(expect.objectContaining(publicCanonicalFilter));
    });

    it("normalizeLocation rejects non-verified canonical locationIds when verification is required", async () => {
        mockLocationModel.findOne.mockReturnValueOnce(
            {
                lean: jest.fn().mockResolvedValue({
                    _id: "65f0a1b2c3d4e5f607182930",
                    name: "Abids",
                    state: "Telangana",
                    country: "India",
                    level: "area",
                    coordinates: { type: "Point", coordinates: [78.4767, 17.3913] },
                    isActive: true,
                    verificationStatus: "pending",
                }),
            } as any);

        await expect(
            normalizeLocation(
                { locationId: "65f0a1b2c3d4e5f607182930" },
                { requireLocationId: true }
            )
        ).rejects.toMatchObject({
            message: "Valid verified location selection is required",
        });
    });

    it("reverseGeocode accepts legacy canonical rows without verificationStatus", async () => {
        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        });
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: "69464c1214759c4fa9b94596",
                name: "Surajpur",
                country: "India",
                level: "area",
                coordinates: { type: "Point", coordinates: [77.52078, 28.54011] },
                isActive: true,
            })
        );

        const result = await reverseGeocode(28.54011, 77.52078);

        expect(result?.name).toBe("Surajpur");
        expect(mockLocationModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter,
            level: { $in: ["area", "village", "city", "district"] },
            coordinates: expect.any(Object),
        }));
    });

    it("reverseGeocode prefers verified canonical locations for detected matches", async () => {
        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        });
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: "65f0a1b2c3d4e5f607182930",
                name: "Macherla",
                state: "Andhra Pradesh",
                country: "India",
                level: "city",
                coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                isActive: true,
                verificationStatus: "verified",
            })
        );

        await reverseGeocode(16.48, 79.44);

        expect(mockLocationModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter,
            level: { $in: ["area", "village", "city", "district"] },
            coordinates: expect.any(Object),
        }));
    });
});
