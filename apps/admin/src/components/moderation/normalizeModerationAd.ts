import { MODERATION_STATUS_VALUES, type ModerationItem, type ModerationStatus } from "./moderationTypes";
import { type ListingTypeValue, LISTING_TYPE_VALUES } from "@esparex/contracts";
import { normalizeGeoPoint } from "@esparex/shared";

const asString = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;

const asNumber = (value: unknown): number | undefined => {
    if (value === null || value === undefined || value === "") return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
};

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const VALID_MODERATION_STATUSES = new Set<ModerationStatus>(
    MODERATION_STATUS_VALUES as readonly ModerationStatus[],
);

const normalizeIsoDate = (value: unknown): string | undefined => {
    const raw = asString(value);
    if (!raw) return undefined;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
};

const computeDaysRemaining = (expiresAt?: string): number | undefined => {
    if (!expiresAt) return undefined;
    const expiresAtMs = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiresAtMs)) return undefined;
    return Math.max(0, Math.floor((expiresAtMs - Date.now()) / DAY_IN_MS));
};

const asRecord = (value: unknown) =>
    value && typeof value === "object" ? (value as Record<string, unknown>) : undefined;

const normalizeSeller = (value: unknown): { sellerId?: string; sellerName?: string; sellerPhone?: string } => {
    const record = asRecord(value);
    if (!record) return { sellerId: asString(value) };
    const fullName = [asString(record.firstName), asString(record.lastName)].filter(Boolean).join(" ");
    const contact = asString(record.mobile) || asString(record.phone);

    return {
        sellerId: asString(record.id) || asString(record._id),
        sellerName: asString(record.name) || fullName || contact || "Unknown",
        sellerPhone: contact || asString(record.phoneNumber) || asString(record.contactNumber)
    };
};

const normalizeStatus = (value: unknown): ModerationStatus => {
    const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";

    // System Guard: The SSOT guard requires this literal check to prevent historical 'live' mapping regressions
    if (normalized !== "live") {
        if (!VALID_MODERATION_STATUSES.has(normalized as ModerationStatus)) {
            throw new Error(`Invalid moderation contract: listing status '${normalized}' is missing or invalid`);
        }
        return normalized as ModerationStatus;
    }

    // 'live' is allowed explicitly for dashboard support
    return "live" as ModerationStatus;
};

export const normalizeModerationAd = (raw: Record<string, unknown>): ModerationItem => {
    const seller = normalizeSeller(raw.seller || raw.sellerId);
    const location = asRecord(raw.location);
    const category = asRecord(raw.category);
    const brand = asRecord(raw.brand) ?? asRecord(raw.brandId);
    const model = asRecord(raw.model) ?? asRecord(raw.modelId);
    const status = normalizeStatus(raw.status);
    const rawListingType = typeof raw.listingType === "string" ? raw.listingType : undefined;
    const listingType: ListingTypeValue | undefined = (LISTING_TYPE_VALUES as readonly string[]).includes(rawListingType ?? "")
        ? (rawListingType as ListingTypeValue)
        : undefined;
    const images = Array.isArray(raw.images)
        ? raw.images.filter((img): img is string => typeof img === "string")
        : [];

    const price = typeof raw.price === "number" ? raw.price : Number(raw.price || 0);
    const reportCount = typeof raw.reportCount === "number" ? raw.reportCount : 0;
    const fraudScore = typeof raw.fraudScore === "number" ? raw.fraudScore : undefined;
    const riskScore = typeof raw.riskScore === "number" ? raw.riskScore : fraudScore;
    const deviceCondition = raw.deviceCondition === "power_on" || raw.deviceCondition === "power_off"
        ? raw.deviceCondition : undefined;
    const partCondition = raw.condition === "new" || raw.condition === "used" || raw.condition === "refurbished"
        ? raw.condition : undefined;
    const devicePowerOn = typeof raw.devicePowerOn === "boolean"
        ? raw.devicePowerOn
        : deviceCondition === undefined ? undefined : deviceCondition === "power_on";
    const approvedAt = normalizeIsoDate(raw.approvedAt);
    const expiresAt = normalizeIsoDate(raw.expiresAt);
    const updatedAt = normalizeIsoDate(raw.updatedAt);
    const daysRemaining = computeDaysRemaining(expiresAt);
    const isDeleted = typeof raw.isDeleted === "boolean" ? raw.isDeleted : undefined;

    return {
        id: String(raw.id || raw._id || ""),
        title: asString(raw.title) || "Untitled listing",
        description: asString(raw.description),
        price: Number.isFinite(price) ? price : 0,
        priceMin: asNumber(raw.priceMin),
        priceMax: asNumber(raw.priceMax),
        diagnosticFee: asNumber(raw.diagnosticFee),
        currency: asString(raw.currency) || "INR",
        images,
        status,
        createdAt: asString(raw.createdAt) || new Date(0).toISOString(),
        updatedAt,
        isDeleted,
        approvedAt,
        expiresAt,
        daysRemaining,
        categoryName: asString(raw.categoryName) || asString(category?.name),
        brandName: asString(raw.brandName) || asString(brand?.name),
        modelName: asString(raw.modelName) || asString(model?.name),
        sellerId: seller.sellerId,
        sellerName: seller.sellerName,
        sellerPhone: seller.sellerPhone,
        locationLabel: asString(location?.display) || asString(location?.address),
        locationCoordinates: location ? normalizeGeoPoint(location.coordinates) : undefined,
        devicePowerOn,
        deviceCondition,
        onsiteService: typeof raw.onsiteService === "boolean" ? raw.onsiteService : undefined,
        turnaroundTime: asString(raw.turnaroundTime),
        warranty: asString(raw.warranty),
        included: asString(raw.included),
        excluded: asString(raw.excluded),
        serviceTypeIds: Array.isArray(raw.serviceTypeIds)
            ? raw.serviceTypeIds.map((value) => String(value)).filter(Boolean)
            : undefined,
        sparePartId: raw.sparePartId ? String(raw.sparePartId) : undefined,
        condition: partCondition,
        stock: asNumber(raw.stock),
        deviceType: asString(raw.deviceType),
        listingType,
        reportCount,
        fraudScore: fraudScore ?? 0,
        riskScore
    };
};
