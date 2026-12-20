import type { AdminImportResult } from '@esparex/contracts';
import type { MongooseBulkWriteResult } from 'mongoose';

export const createImportResult = (): AdminImportResult => ({ success: 0, failed: 0, errors: [] });

// Modified documents are already included in matchedCount.
export const countImportedRecords = (
    result: Pick<MongooseBulkWriteResult, 'insertedCount' | 'matchedCount' | 'upsertedCount'>,
): number => result.insertedCount + result.matchedCount + result.upsertedCount;
