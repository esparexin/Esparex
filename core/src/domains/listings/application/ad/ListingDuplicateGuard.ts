import type { ClientSession } from 'mongoose';
import logger from '../../../../utils/logger';
import { AdDuplicateService, logDuplicateEvent, buildDuplicateFingerprint } from './AdDuplicateService';
import { AdCreationService } from './AdCreationService';
import { type AdOrchestrationContext } from './adOrchestratorTypes';

export async function assertUniqueListing(input: {
    payload: Awaited<ReturnType<typeof AdCreationService.preparePayload>>;
    context: AdOrchestrationContext;
    adId: string;
    clientSession: ClientSession;
}) {
    const { payload, context, adId, clientSession } = input;
    // 3. Duplicate Detection
    const duplicateCheck = await AdDuplicateService.checkDuplicate(
        payload,
        context.sellerId,
        payload.imageHashes,
        clientSession
    );

    if (duplicateCheck.isDuplicate) {
        const fingerprint = buildDuplicateFingerprint(payload, context.sellerId);
        logger.warn('AdOrchestrator.createAd: duplicate blocked', {
            sellerId: context.sellerId,
            adId,
            reason: duplicateCheck.reason,
            riskScore: duplicateCheck.riskScore,
            matchedAdId: duplicateCheck.matchedAdId,
            fingerprint,
            payloadSnapshot: {
                categoryId: payload.categoryId,
                brandId: payload.brandId,
                modelId: payload.modelId,
                price: payload.price,
                deviceCondition: payload.deviceCondition,
                screenSize: payload.screenSize,
                isFree: payload.isFree,
                attributes: payload.attributes,
            },
        });

        await logDuplicateEvent({
            sellerId: context.sellerId,
            matchedAdId: duplicateCheck.matchedAdId,
            action: 'blocked',
            reason: duplicateCheck.reason,
            duplicateFingerprint: fingerprint,
            details: { checkResult: duplicateCheck }
        }, clientSession);

        const { createDuplicateError } = await import('./AdValidationService');
        throw createDuplicateError(duplicateCheck.reason, duplicateCheck.matchedAdId);
    }
}
