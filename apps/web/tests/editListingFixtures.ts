export const envelope = <T>(data: T) => ({ success: true, data });

export const mockListingId  = "60b9b0b9b0b9b0b9b0b9b0b9";

const mockUserId     = "aabbccddee1122334455aabb";

export const mockCategoryId = "category-123";

const mockBrandId    = "brand-123";

const mockModelId    = "model-123";

// -------------------------------------------------------------------------
// Mock Data — all required Ad schema fields are populated
// -------------------------------------------------------------------------
export const mockListing = {
    _id:          mockListingId,
    id:           mockListingId,
    sellerId:     mockUserId,
    categoryId:   mockCategoryId,
    categoryName: "Smartphones",
    brandName:    "Apple",
    brandId:      mockBrandId,
    modelName:    "iPhone 14",
    modelId:      mockModelId,
    title:        "Pristine iPhone 14",
    description:  "Barely used iPhone 14, 128GB.",
    price:        70000,
    status:       "live",
    createdAt:    "2024-01-01T00:00:00.000Z",
    updatedAt:    "2024-01-01T00:00:00.000Z",
    location: {
        city:    "Bangalore",
        state:   "Karnataka",
        display: "Bangalore, Karnataka",
    },
    images: [
        "https://esparex.s3.amazonaws.com/test-image-1.jpg",
        "https://esparex.s3.amazonaws.com/test-image-2.jpg",
    ],
    attributes: {
        ram:     "8GB",
        storage: "128GB",
    },
    deviceCondition: "power_on",
    views: 0,
};

export const mockUser = {
    id:              mockUserId,
    mobile:          "9030787819",
    role:            "user",
    name:            "Test User",
    isPhoneVerified: true,
};

export const mockCatalogData = {
    categories: [{ id: mockCategoryId, name: "Smartphones" }],
    brands:     [{ id: mockBrandId,    name: "Apple" }],
    models:     [{ id: mockModelId,    name: "iPhone 14" }],
    categorySchema: {
        categoryId:   mockCategoryId,
        categoryName: "Smartphones",
        filters: [
            { id: "ram",     name: "RAM",     type: "text", isRequired: false },
            { id: "storage", name: "Storage", type: "text", isRequired: false },
        ],
    },
};
