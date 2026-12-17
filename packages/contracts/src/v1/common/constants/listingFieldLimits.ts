// AD_LIMITS is exported from adLimits.ts — import from there directly

// ============================================================================
// SERVICE LIMITS
// ============================================================================
export const SERVICE_LIMITS = {
    IMAGES: {
        MIN: 1,
        MAX: 10,
        ERROR_MIN: 'At least 1 image is required',
        ERROR_MAX: 'Maximum 10 images allowed',
    },

    SERVICE_TYPES: {
        MIN: 1,
        MAX: 20,
        ERROR_MIN: 'At least one service type is required',
        ERROR_MAX: 'Maximum 20 service types allowed',
    },
} as const;

// ============================================================================
// PRICE LIMITS (listing / service / spare-part prices, INR)
// ============================================================================
export const PRICE_LIMITS = {
    MIN: 0,
    MAX: 10_000_000,
    ERROR_MIN: 'Price must be at least 0',
    ERROR_MAX: 'Price cannot exceed ₹1 crore',
} as const;

// ============================================================================
// SPARE PART LIMITS
// ============================================================================
export const SPARE_PART_LIMITS = {
    TITLE: {
        MIN: 5,
        MAX: 120,
    },
    IMAGES: {
        MIN: 1,
        MAX: 10,
        ERROR_MIN: 'At least one image is required',
        ERROR_MAX: 'Maximum 10 images allowed',
    },
} as const;
