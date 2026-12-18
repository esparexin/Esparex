import crypto from 'crypto';
import mongoose from 'mongoose';

export type GenericDoc = Record<string, unknown>;

const ID_FIELDS = new Set(['_id', 'id', 'categoryId', 'categoryIds', 'brandId', 'modelId']);

const castObjectId = (value: unknown): unknown => {
    if (value instanceof mongoose.Types.ObjectId) return value;
    if (typeof value === 'string' && mongoose.Types.ObjectId.isValid(value)) {
        return new mongoose.Types.ObjectId(value);
    }
    return value;
};

export const castCatalogQueryIds = (value: unknown, fieldName?: string): unknown => {
    if (Array.isArray(value)) return value.map((entry) => castCatalogQueryIds(entry, fieldName));
    if (!value || typeof value !== 'object' || value instanceof Date || value instanceof mongoose.Types.ObjectId) {
        return ID_FIELDS.has(fieldName || '') ? castObjectId(value) : value;
    }

    const record = value as Record<string, unknown>;
    if ('$in' in record && ID_FIELDS.has(fieldName || '')) {
        return { ...record, $in: Array.isArray(record.$in) ? record.$in.map(castObjectId) : record.$in };
    }

    return Object.fromEntries(
        Object.entries(record).map(([key, entry]) => [key, castCatalogQueryIds(entry, key.startsWith('$') ? fieldName : key)])
    );
};

export const safeString = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    return String(value).trim().toLowerCase();
};

const toIdList = (value: unknown): string[] => {
    if (Array.isArray(value)) {
        return value.map((entry) => safeString(entry)).filter(Boolean).sort();
    }
    const normalized = safeString(value);
    return normalized ? [normalized] : [];
};

const toSignatureItem = (doc: GenericDoc): GenericDoc => ({
    id: safeString(doc._id ?? doc.id),
    canonicalName: safeString(doc.canonicalName ?? doc.name ?? doc.displayName),
    slug: safeString(doc.slug),
    status: safeString(doc.status),
    approvalStatus: safeString(doc.approvalStatus),
    isActive: Boolean(doc.isActive),
    isDeleted: Boolean(doc.isDeleted),
    categoryIds: toIdList(doc.categoryIds ?? doc.categoryId),
    brandId: safeString(doc.brandId),
    modelId: safeString(doc.modelId),
});

const stableSerialize = (value: unknown): string => {
    if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
    if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        return `{${Object.keys(record).sort().map((k) => `${JSON.stringify(k)}:${stableSerialize(record[k])}`).join(',')}}`;
    }
    return JSON.stringify(value);
};

const hashPayload = (value: unknown): string =>
    crypto.createHash('sha256').update(stableSerialize(value)).digest('hex');

export const toCatalogStatus = (value: unknown): string => {
    const normalized = safeString(value);
    if (!normalized) return '';
    if (normalized === 'approved') return 'live';
    if (normalized === 'pending') return 'inactive';
    if (normalized === 'rejected') return 'inactive';
    return normalized;
};

export const summarizeCatalogReadDiff = (userRows: GenericDoc[], adminRows: GenericDoc[]) => {
    const byStableIdentity = (a: GenericDoc, b: GenericDoc): number => {
        const aKey = `${safeString(a.id)}|${safeString(a.canonicalName)}|${safeString(a.slug)}|${safeString(a.brandId)}|${safeString(a.modelId)}|${safeString(a.status)}`;
        const bKey = `${safeString(b.id)}|${safeString(b.canonicalName)}|${safeString(b.slug)}|${safeString(b.brandId)}|${safeString(b.modelId)}|${safeString(b.status)}`;
        return aKey.localeCompare(bKey);
    };
    const userSignatures = userRows.map(toSignatureItem).sort(byStableIdentity);
    const adminSignatures = adminRows.map(toSignatureItem).sort(byStableIdentity);
    const userHash = hashPayload(userSignatures);
    const adminHash = hashPayload(adminSignatures);
    const mismatch = userHash !== adminHash;
    return {
        mismatch,
        userHash,
        adminHash,
        userCount: userSignatures.length,
        adminCount: adminSignatures.length,
        summary: mismatch
            ? `hash-mismatch:user=${userSignatures.length}:admin=${adminSignatures.length}`
            : 'match',
    };
};
