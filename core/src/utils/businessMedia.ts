import { sanitizePersistedImageUrls } from './s3';

export const asRecord = (value: unknown): Record<string, unknown> =>
    value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};

export const toSafeImageArray = (value: unknown): string[] =>
    sanitizePersistedImageUrls(
        Array.isArray(value) ? value.filter((image): image is string => typeof image === 'string') : [],
        { fallbackToPlaceholder: false, allowPlaceholder: false }
    );

export const sanitizeImageField = (candidate: unknown): string | undefined =>
    sanitizePersistedImageUrls(
        typeof candidate === 'string' ? [candidate] : [],
        { fallbackToPlaceholder: false, allowPlaceholder: false }
    )[0];

export const normalizeBusinessDocuments = (value: unknown) => {
    if (!Array.isArray(value)) {
        return value;
    }

    const documents = value.map((doc) => asRecord(doc));
    return Object.assign(documents, {
        idProof: documents.filter((doc) => doc.type === 'id_proof').map((doc) => doc.url).filter((url): url is string => typeof url === 'string'),
        idProofType: documents.find((doc) => doc.type === 'id_proof')?.idProofType,
        businessProof: documents.filter((doc) => doc.type === 'business_proof').map((doc) => doc.url).filter((url): url is string => typeof url === 'string'),
        certificates: documents.filter((doc) => doc.type === 'certificate').map((doc) => doc.url).filter((url): url is string => typeof url === 'string'),
    });
};
