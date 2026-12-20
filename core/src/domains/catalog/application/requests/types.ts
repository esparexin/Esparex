import type { Types } from 'mongoose';
import type { ICatalogRequest } from '../../../../models/CatalogRequest';

export interface CatalogRequestApprovalResult {
    request: ICatalogRequest;
    resolvedEntityId: Types.ObjectId;
    createdCanonicalEntity: boolean;
}

export interface CatalogRequestRejectionResult {
    request: ICatalogRequest;
}
