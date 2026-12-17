import { MongoBrandRepositoryAdapter } from '../../../../../domains/catalog/adapters/outbound/database/MongoBrandRepositoryAdapter';
import BrandModel from '../../../../../models/Brand';

const mockExec = jest.fn();
const mockQuery = {
    lean: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    exec: mockExec,
};

jest.mock('../../../../../models/Brand', () => ({
    __esModule: true,
    default: {
        findById: jest.fn(() => mockQuery),
        findOne: jest.fn(() => mockQuery),
    },
}));

describe('Catalog Outbound Database Repositories', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockExec.mockReset();
    });

    describe('MongoBrandRepositoryAdapter', () => {
        const repo = new MongoBrandRepositoryAdapter();

        it('should implement BrandRepositoryPort', () => {
            expect(typeof repo.findById).toBe('function');
            expect(typeof repo.findByNameAndCategory).toBe('function');
            expect(typeof repo.exists).toBe('function');
        });

        it('should return mapped domain brand when entity is found', async () => {
            const dbBrand = {
                _id: '65fa29c9d2c1f2e165fa29ca',
                name: 'Samsung',
                canonicalName: 'samsung',
                isActive: true,
                isDeleted: false,
                categoryIds: ['65fa29c9d2c1f2e165fa29c9'],
                approvalStatus: 'approved',
            };
            mockExec.mockResolvedValueOnce(dbBrand);

            const result = await repo.findById('65fa29c9d2c1f2e165fa29ca');

            expect(BrandModel.findById).toHaveBeenCalledWith('65fa29c9d2c1f2e165fa29ca');
            expect(result).toEqual({
                id: '65fa29c9d2c1f2e165fa29ca',
                _id: '65fa29c9d2c1f2e165fa29ca',
                name: 'Samsung',
                canonicalName: 'samsung',
                isActive: true,
                isDeleted: false,
                categoryIds: ['65fa29c9d2c1f2e165fa29c9'],
                approvalStatus: 'approved',
            });

            expect(result?.constructor).toBe(Object);
        });

        it('should return null when entity is missing', async () => {
            mockExec.mockResolvedValueOnce(null);

            const result = await repo.findById('non-existent');

            expect(result).toBeNull();
        });

        it('should find by name and category and map correctly', async () => {
            const dbBrand = {
                _id: '65fa29c9d2c1f2e165fa29ca',
                name: 'Samsung',
                canonicalName: 'samsung',
                isActive: true,
                isDeleted: false,
                categoryIds: ['65fa29c9d2c1f2e165fa29c9'],
                approvalStatus: 'pending',
            };
            mockExec.mockResolvedValueOnce(dbBrand);

            const result = await repo.findByNameAndCategory('Samsung  ', '65fa29c9d2c1f2e165fa29c9');

            expect(BrandModel.findOne).toHaveBeenCalledWith({
                canonicalName: 'samsung',
                categoryIds: '65fa29c9d2c1f2e165fa29c9',
            });
            expect(result).toEqual({
                id: '65fa29c9d2c1f2e165fa29ca',
                _id: '65fa29c9d2c1f2e165fa29ca',
                name: 'Samsung',
                canonicalName: 'samsung',
                isActive: true,
                isDeleted: false,
                categoryIds: ['65fa29c9d2c1f2e165fa29c9'],
                approvalStatus: 'pending',
            });
            expect(result?.constructor).toBe(Object);
        });

        it('should return true for exists when record exists', async () => {
            mockExec.mockResolvedValueOnce({ _id: '65fa29c9d2c1f2e165fa29ca' });

            const result = await repo.exists('65fa29c9d2c1f2e165fa29ca');

            expect(BrandModel.findById).toHaveBeenCalledWith('65fa29c9d2c1f2e165fa29ca');
            expect(result).toBe(true);
        });

        it('should return false for exists when record does not exist', async () => {
            mockExec.mockResolvedValueOnce(null);

            const result = await repo.exists('65fa29c9d2c1f2e165fa29ca');

            expect(result).toBe(false);
        });
    });
});
