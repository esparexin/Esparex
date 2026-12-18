import mongoose from 'mongoose';

const mockGetUserConnection = jest.fn();
const mockCatalogRequestFindById = jest.fn();
const mockBrandFindOne = jest.fn();
const mockBrandCreate = jest.fn();
const mockCategoryFindOne = jest.fn();
const mockModelFindOne = jest.fn();
const mockModelCreate = jest.fn();
const mockInvalidateCatalogCache = jest.fn();
const mockNotifySellersOfApproval = jest.fn();

jest.mock('@esparex/core/config/db', () => ({
    getUserConnection: () => mockGetUserConnection(),
}));
jest.mock('../../config/db', () => ({
    getUserConnection: () => mockGetUserConnection(),
}));

jest.mock('@esparex/core/models/CatalogRequest', () => ({
    __esModule: true,
    default: {
        findById: (...args: unknown[]) => mockCatalogRequestFindById(...args),
    },
    CATALOG_REQUEST_STATUS_VALUES: ['pending', 'approved', 'rejected', 'duplicate'],
}));

jest.mock('@esparex/core/models/Brand', () => ({
    __esModule: true,
    default: {
        findOne: (...args: unknown[]) => mockBrandFindOne(...args),
        create: (...args: unknown[]) => mockBrandCreate(...args),
    },
}));

jest.mock('@esparex/core/models/Category', () => ({
    __esModule: true,
    default: {
        findOne: (...args: unknown[]) => mockCategoryFindOne(...args),
    },
}));

jest.mock('@esparex/core/models/Model', () => ({
    __esModule: true,
    default: {
        findOne: (...args: unknown[]) => mockModelFindOne(...args),
        create: (...args: unknown[]) => mockModelCreate(...args),
    },
}));

jest.mock('@esparex/core/models/SparePart', () => ({
    __esModule: true,
    default: {},
}));

jest.mock('@esparex/core/models/ScreenSize', () => ({
    __esModule: true,
    default: {},
}));

jest.mock('@esparex/core/domains/catalog/application/services/CatalogNotificationService', () => ({
    __esModule: true,
    CatalogNotificationService: {
        notifySellersOfApproval: (...args: unknown[]) => mockNotifySellersOfApproval(...args),
    },
}));

jest.mock('@esparex/core/domains/catalog/application/services/CatalogOrchestrator', () => ({
    __esModule: true,
    default: {
        invalidateCatalogCache: (...args: unknown[]) => mockInvalidateCatalogCache(...args),
    },
}));

import {
    approveCatalogRequest,
    markCatalogRequestDuplicate,
    rejectCatalogRequest,
} from '../../domains/catalog/application/requests/catalogRequestApprovalService';

const buildSession = () => {
    const session = {
        withTransaction: jest.fn(async (operation: () => Promise<void>) => {
            await operation();
        }),
        endSession: jest.fn(async () => undefined),
    };
    return session;
};

const buildRequestDoc = (overrides: Partial<Record<string, unknown>> = {}) => {
    const requestId = new mongoose.Types.ObjectId();
    const requestedBy = new mongoose.Types.ObjectId();

    return {
        _id: requestId,
        requestType: 'brand',
        categoryId: new mongoose.Types.ObjectId(),
        parentBrandId: null,
        requestedName: 'Pixel',
        canonicalName: 'pixel',
        normalizedName: 'pixel',
        requestedBy,
        status: 'pending',
        approvedEntityId: null,
        duplicateOfEntityId: null,
        rejectionReason: null,
        adminNotes: null,
        approvedBy: null,
        approvedAt: null,
        rejectedBy: null,
        rejectedAt: null,
        save: jest.fn(async () => undefined),
        ...overrides,
    } as any;
};

export {
    mockInvalidateCatalogCache,
    mockNotifySellersOfApproval,
    buildSession,
    mockGetUserConnection,
    buildRequestDoc,
    mongoose,
    mockCatalogRequestFindById,
    mockCategoryFindOne,
    mockBrandFindOne,
    mockBrandCreate,
    approveCatalogRequest,
    mockModelFindOne,
    markCatalogRequestDuplicate,
    rejectCatalogRequest,
    mockModelCreate
};
