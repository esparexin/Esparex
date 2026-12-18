export type UnknownRecord = Record<string, unknown>;

export interface AdFilterCriteria {
    categoryId?: string;
    categoryIds?: string[];
    brandId?: string;
    modelId?: string;
    minPrice?: number;
    maxPrice?: number;
    priceMin?: number;
    priceMax?: number;
    onsiteService?: boolean;
    screenSize?: string;
    deviceCondition?: 'power_on' | 'power_off';

    keywords?: string;
    locationId?: string;
    location?: string;
    level?: 'country' | 'state' | 'district' | 'city' | 'area' | 'village';
    district?: string;
    state?: string;
    country?: string;
    lat?: number | string;
    lng?: number | string;
    sellerId?: string;
    isSpotlight?: boolean;
    createdAfter?: string;
    createdBefore?: string;
    status?: string | string[] | UnknownRecord;
}
