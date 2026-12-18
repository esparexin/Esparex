import  {
    mockAdminBoundary,
    mockLocationModel,
    mockFindOneResult,
    reverseGeocode
} from './LocationService.fixtures';
export function registerReverseGeocoding() {
    it("reverseGeocode resolves nearest location in normalized format", async () => {
        // AdminBoundary returns no boundary match → falls through to nearest settlement lookup
        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        });
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: "65f0a1b2c3d4e5f607182930",
                name: "Macherla",
                city: "Macherla",
                district: "Palnadu",
                state: "Andhra Pradesh",
                country: "India",
                level: "city",
                coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                isActive: true,
                verificationStatus: "verified",
            })
        );

        const result = await reverseGeocode(16.48, 79.44);

        expect(result).toBeTruthy();
        expect(result?.city).toBe("Macherla");
        expect(result?.state).toBe("Andhra Pradesh");
        expect(result?.locationId).toBe("65f0a1b2c3d4e5f607182930");
        expect(result?.name).toBe("Macherla");
        expect(result?.coordinates?.coordinates).toEqual([79.44, 16.48]);
    });

    it("reverseGeocode uses the nearest settlement-level canonical match without tiered area gating", async () => {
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

        const result = await reverseGeocode(16.48, 79.44);

        expect(result?.name).toBe("Macherla");
        expect(mockLocationModel.findOne).toHaveBeenCalledTimes(1);
        expect(mockLocationModel.findOne).toHaveBeenCalledWith(
            expect.objectContaining({
                isActive: true,
                verificationStatus: { $in: ["verified", "pending", null] },
                level: { $in: ["area", "village", "city", "district"] },
                coordinates: expect.objectContaining({
                    $near: expect.objectContaining({
                        $maxDistance: 50000,
                    }),
                }),
            })
        );
    });

    it("reverseGeocode keeps the nearest settlement match instead of promoting a broader level", async () => {
        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        });
        mockLocationModel.findOne.mockReturnValueOnce(
            mockFindOneResult({
                _id: "65f0a1b2c3d4e5f607182932",
                name: "Old Town",
                city: "Macherla",
                state: "Andhra Pradesh",
                country: "India",
                level: "area",
                coordinates: { type: "Point", coordinates: [79.4402, 16.4801] },
                isActive: true,
                verificationStatus: "verified",
            })
        );

        const result = await reverseGeocode(16.48, 79.44);

        expect(result?.name).toBe("Old Town");
        expect(result?.level).toBe("area");
        expect(mockLocationModel.findOne).toHaveBeenCalledTimes(1);
    });

    it("reverseGeocode falls back to regional canonical matches only when no nearby settlement exists", async () => {
        mockAdminBoundary.find.mockReturnValueOnce({
            select: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue([]),
            }),
        });
        mockLocationModel.findOne
            .mockReturnValueOnce(mockFindOneResult(null))
            .mockReturnValueOnce(
                mockFindOneResult({
                    _id: "65f0a1b2c3d4e5f607182931",
                    name: "Andhra Pradesh",
                    country: "India",
                    level: "state",
                    coordinates: { type: "Point", coordinates: [79.44, 16.48] },
                    isActive: true,
                    verificationStatus: "verified",
                })
            );

        const result = await reverseGeocode(16.48, 79.44);

        expect(result?.name).toBe("Andhra Pradesh");
        expect(mockLocationModel.findOne).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
                isActive: true,
                verificationStatus: { $in: ["verified", "pending", null] },
                level: { $in: ["area", "village", "city", "district"] },
                coordinates: expect.objectContaining({
                    $near: expect.objectContaining({
                        $maxDistance: 50000,
                    }),
                }),
            })
        );
        expect(mockLocationModel.findOne).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                isActive: true,
                verificationStatus: { $in: ["verified", "pending", null] },
                level: { $in: ["state", "country"] },
                coordinates: expect.objectContaining({
                    $near: expect.objectContaining({
                        $maxDistance: 250000,
                    }),
                }),
            })
        );
    });

}
