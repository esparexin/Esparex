"use client";

const LOCATION_STATUS_VALUES = new Set(["all", "active", "inactive"]);

const LOCATION_LEVEL_VALUES = new Set(["all", "state", "city", "area"]);

export const normalizeStatusParam = (value: string | null) =>
    value && LOCATION_STATUS_VALUES.has(value) ? value : "all";

export const normalizeLevelParam = (value: string | null) =>
    value && LOCATION_LEVEL_VALUES.has(value) ? value : "all";

export type LocationsPageContentProps = {
    initialSearch: string;
    initialStatus: string;
    initialState: string;
    initialLevel: string;
    initialPage: number;
};
