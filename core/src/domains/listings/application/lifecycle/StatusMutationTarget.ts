import type mongoose from 'mongoose';
import type { ClientSession } from 'mongoose';
import { type ValidDomain } from './LifecycleGuard';
import Ad from '../../../../models/Ad';
import User from '../../../../models/User';
import Business from '../../../../models/Business';

interface IStatusable {
    status: string;
    statusChangedAt?: Date;
    statusReason?: string;
    moderationStatus?: string;
    listingType?: string;
    save: (options?: { session?: ClientSession }) => Promise<mongoose.Document>;
    toObject: () => Record<string, unknown>;
    [key: string]: unknown;
}

export async function findEntityDoc(domain: ValidDomain, entityId: string | mongoose.Types.ObjectId, session?: unknown): Promise<(mongoose.Document & IStatusable) | null> {
    const s = (session || null) as ClientSession | null;
    switch (domain) {
        case 'ad':
        case 'service':
        case 'spare_part_listing':
            return Ad.findById(entityId).setOptions({ withDeleted: true }).session(s).exec() as Promise<(mongoose.Document & IStatusable) | null>;
        case 'user':
            return User.findById(entityId).setOptions({ withDeleted: true }).session(s).exec() as Promise<(mongoose.Document & IStatusable) | null>;
        case 'business':
            return Business.findById(entityId).setOptions({ withDeleted: true }).session(s).exec() as Promise<(mongoose.Document & IStatusable) | null>;
        case 'catalog_part':
            throw new Error('Domain \'catalog_part\' uses CatalogStatus — route through admin catalog service, not statusMutationService');
        default:
            throw new Error(`Unsupported domain: ${domain as string}`);
    }
}
