import { isValidObjectId, requireObjectId } from '../../../../utils/idUtils';
import type { default as mongoose, ClientSession } from 'mongoose';
import DuplicateEvent from '../../../../models/DuplicateEvent';
import logger from '../../../../utils/logger';

type DuplicateTelemetryEvent = {
    level: 'debug' | 'info' | 'warn' | 'error';
    event: 'fingerprint_generated' | 'duplicate_detected' | 'self_duplicate_skipped' | 'repository_inconsistency' | 'unexpected_exception';
    context: Record<string, unknown>;
    message?: string;
};

export const logDuplicateDetection = (telemetry: DuplicateTelemetryEvent) => {
    const msg = `AdDuplicateService: ${telemetry.event} ${telemetry.message ? '- ' + telemetry.message : ''}`;
    logger[telemetry.level](msg, telemetry.context);
};

export const logDuplicateEvent = async (
    event: {
        sellerId?: string;
        adId?: mongoose.Types.ObjectId | string;
        matchedAdId?: mongoose.Types.ObjectId | string;
        action: 'flagged' | 'blocked';
        reason?: string;
        score?: number;
        duplicateFingerprint?: string;
        details?: Record<string, unknown>;
    },
    session?: ClientSession
) => {
    try {
        if (!event.sellerId || !isValidObjectId(event.sellerId)) return;
        const duplicateEvent = new DuplicateEvent({
            sellerId: requireObjectId(event.sellerId),
            adId: event.adId ? requireObjectId(String(event.adId)) : undefined,
            matchedAdId: event.matchedAdId ? requireObjectId(String(event.matchedAdId)) : undefined,
            action: event.action,
            reason: event.reason || 'Duplicate detected',
            score: event.score,
            duplicateFingerprint: event.duplicateFingerprint,
            details: event.details,
        });
        const sessionClient = (session as { client?: unknown })?.client;
        await duplicateEvent.save(session && sessionClient === DuplicateEvent.db.getClient() ? { session } : undefined);
    } catch (err) {
        logger.error('Failed to log duplicate event', { error: String(err), event });
    }
};
