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
import { REGION_PAGE_SIZE } from '@esparex/contracts';
import { getRegionChildren } from '../../domains/location/application/LocationHierarchyService';
import { searchLocations } from '../../domains/location/application/LocationSearchService';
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

    it('bounds direct public children and excludes the page lookahead row', async () => {
        const parentId = '65f0a1b2c3d4e5f607182930';
        const rows = Array.from({ length: REGION_PAGE_SIZE + 1 }, (_, i) => ({
            _id: (i + 1).toString(16).padStart(24, '0'), name: `District ${i}`, level: 'district',
            isActive: true, verificationStatus: 'verified', parentId
        }));
        const chain = mockFindChain(rows);
        mockLocationModel.find.mockReturnValueOnce(chain);
        const page = await getRegionChildren(parentId, 2);
        expect(mockLocationModel.find).toHaveBeenCalledWith(expect.objectContaining({
            ...publicCanonicalFilter, parentId: expect.anything()
        }));
        const cursor = chain.select.mock.results[0].value;
        expect(cursor.skip).toHaveBeenCalledWith(REGION_PAGE_SIZE);
        expect(cursor.limit).toHaveBeenCalledWith(REGION_PAGE_SIZE + 1);
        expect(page.items).toHaveLength(REGION_PAGE_SIZE);
        expect(page.hasMore).toBe(true);
    });

    describe('ranked location suggestions', () => {
        const district = {
            _id: '65f0a1b2c3d4e5f607182930', name: 'Guntur', normalizedName: 'guntur',
            level: 'district', isPopular: true, matchRank: 0, isActive: true, verificationStatus: 'verified'
        };
        const city = { ...district, _id: '65f0a1b2c3d4e5f607182931', level: 'city', isPopular: false };
        const areas = ['Old Guntur', 'Anantavarappadu', 'Arundelpet', 'Bandarupalle', 'Brodipet']
            .map((name, i) => ({
                ...city, _id: '65f0a1b2c3d4e5f60718294' + i, name, level: 'area', parentId: district._id,
                normalizedName: name.toLowerCase().replace(' ', ''), matchRank: i === 0 ? 1 : 3
            }));

        it('keeps the second exact place visible after verified direct areas without duplicates', async () => {
            mockLocationModel.aggregate.mockResolvedValueOnce([district, city, areas[0]]).mockResolvedValueOnce(areas);
            const rows = await searchLocations(' GUNTUR ');
            expect(rows.map(row => row.id)).toEqual([district, ...areas.slice(0, 4), city].map(row => row._id));
            const [atlas, verified] = mockLocationModel.aggregate.mock.calls[0][0];
            expect(atlas.$search.compound.filter).toEqual([{ equals: { path: 'isActive', value: true } }]);
            expect(verified).toEqual({ $match: { isActive: true, verificationStatus: 'verified' } });
            expect(mockLocationModel.aggregate.mock.calls[0][0]).toContainEqual({
                $sort: expect.objectContaining({ matchRank: 1, isPopular: -1 })
            });
            expect(mockLocationModel.aggregate.mock.calls[1][0][0].$match).toMatchObject({
                parentId: district._id, level: 'area', verificationStatus: 'verified', isActive: true
            });
        });

        it('merges indexed whole words before partial matches without expanding a partial place', async () => {
            const partial = { ...city, name: 'Gunturpalli', normalizedName: 'gunturpalli', matchRank: 2 };
            mockLocationModel.aggregate.mockResolvedValueOnce([]).mockResolvedValueOnce([partial])
                .mockResolvedValueOnce([areas[0], partial]);
            expect((await searchLocations('guntur')).map(row => row.name)).toEqual(['Old Guntur', 'Gunturpalli']);
            expect(mockLocationModel.aggregate).toHaveBeenCalledTimes(3);
        });

        it('retains prefix results when Mongo has no text index', async () => {
            mockLocationModel.aggregate.mockResolvedValueOnce([]).mockResolvedValueOnce([{ ...city, matchRank: 2 }])
                .mockRejectedValueOnce(Object.assign(new Error('missing text index'), { code: 27 }));
            expect((await searchLocations('gunt')).map(row => row.name)).toEqual(['Guntur']);
        });
    });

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
