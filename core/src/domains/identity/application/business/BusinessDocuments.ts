import logger from '../../../../utils/logger';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import { processImages } from '../../../../utils/imageProcessor';
import { deleteFromS3Url, sanitizeStoredImageUrls } from '../../../../utils/s3';
import { IBusinessDocument } from '../../../../models/Business';
import { type IdProofTypeValue } from '@esparex/contracts';

type BusinessDocumentInput = {
    type: 'id_proof' | 'business_proof' | 'certificate';
    url: string;
    expiryDate?: string | Date;
    version?: number;
    idProofType?: IdProofTypeValue;
};

export type BusinessDocuments = BusinessDocumentInput[] | {
    idProof?: string[];
    idProofType?: string;
    businessProof?: string[];
    certificates?: string[];
};

export const toStringArray = (value: unknown): string[] =>
    Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
        : [];

export const toImageUrls = (value: Array<{ url: string; hash: string }>): string[] =>
    sanitizeStoredImageUrls(value.map((item) => item.url));

export const cleanupRemovedS3Objects = async (previous: unknown, next: unknown) => {
    const previousUrls = Array.isArray(previous)
        ? previous
            .map(p => typeof p === 'string' ? p : (p as { url?: string }).url)
            .filter((url): url is string => typeof url === 'string' && url.length > 0)
        : [];
    const nextUrls = new Set(
        Array.isArray(next)
            ? next
                .map(n => typeof n === 'string' ? n : (n as { url?: string }).url)
                .filter((url): url is string => typeof url === 'string' && url.length > 0)
            : []
    );
    const removed = previousUrls.filter((url) => !nextUrls.has(url));

    if (removed.length === 0) return;

    await Promise.all(
        removed.map(async (url) => {
            try {
                await deleteFromS3Url(url);
            } catch (cleanupError) {
                logger.warn('[Business Media Cleanup] Failed to delete old object', {
                    url,
                    error: cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
                });
            }
        })
    );
};

export const normalizeDocuments = async (
    input: BusinessDocuments | undefined,
    businessId: string,
    existingDocs: IBusinessDocument[] = []
): Promise<IBusinessDocument[]> => {
    if (!input) return existingDocs;

    if (Array.isArray(input)) {
        return input.map(doc => ({
            ...doc,
            uploadedAt: new Date(),
            expiryDate: doc.expiryDate ? new Date(doc.expiryDate) : undefined,
            version: doc.version || 1
        }));
    }

    const idProofType =
        typeof input.idProofType === 'string' && input.idProofType.trim().length > 0
            ? (input.idProofType.trim() as IdProofTypeValue)
            : undefined;

    const newDocs: IBusinessDocument[] = existingDocs.map((doc) => ({
        ...doc,
        ...(doc.type === 'id_proof' && idProofType ? { idProofType } : {})
    }));

    const upload = async (urls: string[] | undefined, type: IBusinessDocument['type']) => {
        if (!urls || urls.length === 0) return;
        const processed = toImageUrls(await processImages(toStringArray(urls), `businesses/${businessId}`));
        if (processed.length === 0) {
            throw new AppError(`Failed to upload ${type.replace(/_/g, ' ')}. Please retry.`, 502);
        }
        processed.forEach(url => {
            newDocs.push({
                type,
                url,
                uploadedAt: new Date(),
                version: 1,
                ...(type === 'id_proof' && idProofType ? { idProofType } : {})
            });
        });
    };

    await upload(input.idProof, 'id_proof');
    await upload(input.businessProof, 'business_proof');
    await upload(input.certificates, 'certificate');

    return newDocs;
};
