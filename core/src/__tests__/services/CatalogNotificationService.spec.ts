import { NOTIFICATION_TYPE, Role } from '@esparex/contracts';
import { CatalogNotificationService } from '../../domains/catalog/application/services/CatalogNotificationService';
import { NotificationDispatcher } from '../../domains/notifications';

const mockFind = jest.fn();
jest.mock('../../models/User', () => ({ __esModule: true, default: { find: (query: object) => mockFind(query) } }));
jest.mock('../../domains/notifications', () => ({
    ...jest.requireActual('../../domains/notifications/domain/NotificationIntent'),
    ...jest.requireActual('../../domains/notifications/application/NotificationTemplateService'),
    NotificationDispatcher: { dispatch: jest.fn() },
}));

describe('CatalogNotificationService', () => {
    const dispatch = jest.mocked(NotificationDispatcher.dispatch);
    const select = jest.fn();

    beforeEach(() => {
        jest.resetAllMocks();
        mockFind.mockReturnValue({ select });
        dispatch.mockResolvedValue({ success: true });
    });

    it.each(['brand', 'model'] as const)('sends %s suggestions only to active administrators', async type => {
        select.mockResolvedValue([{ _id: 'admin' }]);
        const requestId = type === 'brand' ? 'request' : undefined;
        await CatalogNotificationService.notifyAdminsOfSuggestion({ type, name: 'Pixel', suggestedBy: 'seller', requestId });
        expect(mockFind).toHaveBeenCalledWith({
            role: { $in: [Role.ADMIN, Role.SUPER_ADMIN] }, isDeleted: { $ne: true },
        });
        expect(dispatch).toHaveBeenCalledTimes(1);
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({
            userId: 'admin', priority: 'high', type: NOTIFICATION_TYPE.SYSTEM,
            message: {
                title: type === 'brand' ? 'New Brand Suggestion' : 'New Model Suggestion',
                body: `A new ${type} "Pixel" has been suggested and is awaiting approval.`,
                data: {
                    kind: 'catalog_request_submitted', requestId, suggestedBy: 'seller', entityType: type,
                    name: 'Pixel', actionUrl: requestId ? '/catalog-requests/request' : '/catalog-requests?status=pending',
                },
            },
        }));
    });

    it('sends one approval per distinct seller and preserves the listing link', async () => {
        await CatalogNotificationService.notifySellersOfApproval(['a', 'b', 'a'], 'request', 'Pixel');
        expect(dispatch.mock.calls.map(([intent]) => intent.userId)).toEqual(['a', 'b']);
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({
            type: NOTIFICATION_TYPE.CATALOG_ITEM_APPROVED, priority: 'medium',
            entityRef: { domain: 'catalog_request', id: 'request' },
            message: {
                title: 'Catalog Request Approved',
                body: 'Your requested catalog item has been approved. Your listing is now back in moderation review.',
                data: { requestId: 'request', brandName: 'Pixel', link: '/dashboard/my-ads' },
            },
        }));
    });

    it('contains dispatch failures so they cannot reject the caller', async () => {
        dispatch.mockRejectedValue(new Error('queue unavailable'));
        await expect(CatalogNotificationService.notifySellersOfApproval(['a'], 'request', 'Pixel'))
            .resolves.toBeUndefined();
        expect(dispatch).toHaveBeenCalledTimes(1);
    });

    it('skips empty recipient lists', async () => {
        select.mockResolvedValue([]);
        await CatalogNotificationService.notifyAdminsOfSuggestion({ type: 'brand', name: 'Pixel', suggestedBy: 'seller' });
        await CatalogNotificationService.notifySellersOfApproval([], 'request', 'Pixel');
        expect(dispatch).not.toHaveBeenCalled();
    });
});
