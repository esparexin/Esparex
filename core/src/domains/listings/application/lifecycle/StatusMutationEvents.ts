import type { AdStatusChangedEvent } from '../../../../events/LifecycleEventDispatcher';
import { invalidateListing } from '../../../../events/listeners/CacheInvalidationListener';
import { lifecycleEvents } from '../../../../events';
import type { ActorMetadata } from '@esparex/contracts';

interface DispatchLifecycleEventsParams extends Pick<AdStatusChangedEvent, 'fromStatus' | 'toStatus' | 'reason'> {
    hasOuterTransaction: boolean;
    domain: string;
    entityId: string;
    actor: ActorMetadata;
    patch?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    resolvedListingType?: string;
}

export async function dispatchStatusMutationEvents({
    domain,
    hasOuterTransaction,
    entityId,
    fromStatus,
    toStatus,
    actor,
    reason,
    patch,
    metadata,
    resolvedListingType,
}: DispatchLifecycleEventsParams): Promise<void> {
    if (domain !== 'ad') {
        return;
    }

    if (!hasOuterTransaction) await invalidateListing(entityId);

    await lifecycleEvents.dispatch('ad.lifecycle.changed', {
        adId: entityId,
        fromStatus,
        toStatus,
        actorType: actor.type,
        actorId: actor.id,
        source: actor.type,
        reason,
    });

    if (
        toStatus === 'rejected' &&
        String(metadata?.action || '').trim().toLowerCase() === 'moderation_reject'
    ) {
        await lifecycleEvents.dispatch('listing.rejected', {
            listingId: entityId,
            listingType: resolvedListingType || 'ad',
            rejectionReason:
                typeof patch?.rejectionReason === 'string'
                    ? String(patch.rejectionReason)
                    : undefined,
            actorType: actor.type,
            actorId: actor.id,
        });
    }

    if (
        toStatus === 'live' &&
        String(metadata?.action || '').trim().toLowerCase() === 'moderation_approve'
    ) {
        const listingType =
            typeof metadata?.listingType === 'string'
                ? String(metadata.listingType)
                : typeof patch?.listingType === 'string'
                ? String(patch.listingType)
                : undefined;

        await lifecycleEvents.dispatch('listing.approved', {
            listingId: entityId,
            listingType: listingType || 'ad',
            approvedAt:
                patch?.approvedAt instanceof Date
                    ? patch.approvedAt.toISOString()
                    : new Date().toISOString(),
            actorType: actor.type,
            actorId: actor.id,
            source: String(metadata?.sourceRoute || metadata?.action || actor.type),
        });
    }
}
