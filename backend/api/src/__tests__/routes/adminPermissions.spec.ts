import express from 'express';
import inject from 'light-my-request';

const mockAction = jest.fn((_req: express.Request, res: express.Response) => res.sendStatus(204));
const mockAdmin = jest.fn();
jest.mock('@esparex/core/utils/auth', () => ({
    ...jest.requireActual('@esparex/core/utils/auth'),
    verifyAdminToken: () => ({ id: 'operator' }),
}));
jest.mock('@esparex/core/domains/identity', () => ({
    ...jest.requireActual('@esparex/core/domains/identity'),
    validateAdminSession: () => ({ id: 'session' }),
    getAdminSessionTtlMs: () => 60000,
    getAdminByIdForAdmin: () => mockAdmin(),
}));

// Keep the real routes, session middleware and permission policy. Stop at controller entry.
jest.mock('../../controllers/admin/system', () => ({
    ...jest.requireActual('../../controllers/admin/system'),
    getStats: mockAction,
    getDashboardStats: mockAction,
}));
jest.mock('../../controllers/admin/adminAnalyticsController', () => ({
    ...jest.requireActual('../../controllers/admin/adminAnalyticsController'),
    getRevenueSummary: mockAction,
    getRevenueByCategory: mockAction,
}));
jest.mock('../../controllers/admin/adminUsersController', () => ({
    ...jest.requireActual('../../controllers/admin/adminUsersController'),
    getUsers: mockAction,
    getUserById: mockAction,
    getUserManagementOverview: mockAction,
    getAdmins: mockAction,
    getAdminById: mockAction,
}));
jest.mock('../../controllers/admin/adminSessionController', () => ({
    ...jest.requireActual('../../controllers/admin/adminSessionController'),
    getAdminSessions: mockAction,
}));
jest.mock('../../controllers/admin/adminTransactionController', () => ({
    ...jest.requireActual('../../controllers/admin/adminTransactionController'),
    getAllTransactions: mockAction,
    getTransactionStats: mockAction,
}));
jest.mock('../../controllers/admin/adminInvoiceController', () => ({
    ...jest.requireActual('../../controllers/admin/adminInvoiceController'),
    getAllInvoices: mockAction,
    createInvoice: mockAction,
    getInvoiceById: mockAction,
    getPrintableInvoice: mockAction,
}));
jest.mock('../../controllers/admin/adminApiKeyController', () => ({
    ...jest.requireActual('../../controllers/admin/adminApiKeyController'),
    getApiKeys: mockAction,
}));
jest.mock('../../controllers/admin/adminLocationController', () => ({
    ...jest.requireActual('../../controllers/admin/adminLocationController'),
    createLocation: mockAction,
    refreshLocationStats: mockAction,
    updateLocation: mockAction,
    toggleLocationStatus: mockAction,
    approveRejectLocation: mockAction,
    deleteLocation: mockAction,
    createGeofence: mockAction,
    updateGeofence: mockAction,
    deleteGeofence: mockAction,
}));
jest.mock('../../controllers/admin/systemConfigController', () => ({
    ...jest.requireActual('../../controllers/admin/systemConfigController'),
    getSystemConfig: mockAction,
}));
jest.mock('../../controllers/admin/content/import.content.controller', () => ({
    ...jest.requireActual('../../controllers/admin/content/import.content.controller'),
    bulkImport: mockAction,
    seedDevices: mockAction,
}));

import adminRoutes from '../../routes/adminRoutes';

const app = express().use('/api/v1/admin', adminRoutes);
const call = (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, role?: string, permissions: string[] = []) => {
    mockAdmin.mockReturnValue({ _id: 'operator', status: 'live', role, permissions });
    return inject(app, { method, url: '/api/v1/admin' + path, headers: { authorization: 'Bearer session' } });
};

describe('sensitive admin routes', () => {
    beforeEach(() => { mockAction.mockClear(); });

    it('rejects missing credentials and a stored principal without a role', async () => {
        expect((await inject(app, { method: 'GET', url: '/api/v1/admin/users' })).statusCode).toBe(401);
        expect((await call('POST', '/invoices')).statusCode).toBe(401);
        expect(mockAction).not.toHaveBeenCalled();
    });

    it.each([
        ['GET', '/stats'], ['GET', '/dashboard/stats'],
        ['GET', '/finance/transactions'], ['GET', '/finance/stats'], ['GET', '/invoices'],
        ['GET', '/invoices/id'], ['GET', '/invoices/id/print'], ['POST', '/invoices'],
        ['GET', '/analytics/revenue/summary'], ['GET', '/analytics/revenue/categories'],
        ['GET', '/admin-users'], ['GET', '/admin-users/id'], ['GET', '/admin-sessions'],
        ['GET', '/api-keys'], ['GET', '/system/config'],
        ['POST', '/locations'], ['POST', '/locations/refresh-stats'], ['PATCH', '/locations/id'],
        ['PATCH', '/locations/id/toggle'], ['PATCH', '/locations/id/review'], ['DELETE', '/locations/id'],
        ['POST', '/geofences'], ['PATCH', '/geofences/id'], ['DELETE', '/geofences/id'],
        ['POST', '/import/bulk'], ['POST', '/import/seed-devices'],
    ] as const)('blocks restricted %s %s before invoking any controller', async (method, path) => {
        expect((await call(method, path, 'moderator')).statusCode).toBe(403);
        expect(mockAction).not.toHaveBeenCalled();
        expect((await call(method, path, 'admin')).statusCode).toBe(204);
        expect(mockAction).toHaveBeenCalledTimes(1);
    });

    it.each(['/users', '/users/id', '/user-management/overview'])('protects directory read %s', async path => {
        expect((await call('GET', path, 'user')).statusCode).toBe(403);
        expect(mockAction).not.toHaveBeenCalled();
        expect((await call('GET', path, 'moderator')).statusCode).toBe(204);
    });

    it('separates read, manage and super admin privileges', async () => {
        expect((await call('GET', '/invoices', 'moderator', ['finance:read'])).statusCode).toBe(204);
        expect((await call('POST', '/invoices', 'moderator', ['finance:read'])).statusCode).toBe(403);
        expect((await call('POST', '/invoices', 'moderator', ['finance:manage'])).statusCode).toBe(204);
        expect((await call('POST', '/import/bulk', 'superAdmin')).statusCode).toBe(204);
        expect(mockAction).toHaveBeenCalledTimes(3);
    });
});
