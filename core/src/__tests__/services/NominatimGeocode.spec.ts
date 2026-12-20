import { EventEmitter } from 'node:events';

const mockFindOne = jest.fn();
const mockGet = jest.fn();
jest.mock('../../domains/location/application/_shared/locationServiceBase', () => ({
    https: { get: (...args: unknown[]) => mockGet(...args) },
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    locationRepository: { findOne: (...args: unknown[]) => mockFindOne(...args) },
    escapeRegExp: jest.requireActual('../../utils/stringUtils').escapeRegExp,
    normalizeLocationNameForSearch: jest.requireActual('@esparex/shared').normalizeLocationNameForSearch,
    withPublicCanonicalLocationFilter: (filter: object) => ({ ...filter, isActive: true }),
}));

import { resolveSettlementWithNominatim } from '../../domains/location/application/NominatimGeocode';

const canonicalCity = {
    _id: '69464c1414759c4fa9b94b64', name: 'Macherla', country: 'India', level: 'city',
    coordinates: { type: 'Point', coordinates: [79.29, 16.48] }, isActive: true,
};
const queryResult = (location: typeof canonicalCity | null) => ({
    select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(location) }),
});
const respondWith = (county: string, city?: string) => {
    mockGet.mockImplementation((_url: string, _options: object, callback: (response: EventEmitter) => void) => {
        const response = new EventEmitter();
        callback(response);
        queueMicrotask(() => {
            response.emit('data', Buffer.from(JSON.stringify({
                address: { county, city, state: 'Andhra Pradesh', country: 'India' },
            })));
            response.emit('end');
        });
        return { on: jest.fn(), destroy: jest.fn() };
    });
};

describe('Nominatim settlement matching', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockFindOne.mockReset().mockReturnValue(queryResult(null));
    });

    it('resolves the reproduced Macherla Mandal label before nearest-place fallback', async () => {
        respondWith('Macherla Mandal');
        mockFindOne.mockReturnValueOnce(queryResult(null)).mockReturnValueOnce(queryResult(canonicalCity));
        expect(await resolveSettlementWithNominatim(16.48, 79.44, 50000)).toBe(canonicalCity);
        expect(mockFindOne).toHaveBeenNthCalledWith(2, expect.objectContaining({
            $or: expect.arrayContaining([{ normalizedName: 'macherla' }]),
        }));
        expect(mockGet).toHaveBeenCalledWith(expect.stringContaining('zoom=10'), expect.objectContaining({
            headers: { 'User-Agent': 'Esparex/1.0' }, timeout: 4000,
        }), expect.any(Function));
    });

    it.each(['Taluk', 'Taluka', 'Tehsil', 'Tahsil', 'County', 'District'])('matches administrative suffix %s without a place-specific override', async (suffix) => {
        respondWith(`Sample ${suffix}`);
        await resolveSettlementWithNominatim(16.48, 79.44, 50000);
        expect(mockFindOne).toHaveBeenNthCalledWith(2, expect.objectContaining({
            $or: expect.arrayContaining([{ normalizedName: 'sample' }]),
        }));
    });

    it('keeps an exact canonical match ahead of suffix normalization', async () => {
        respondWith('Macherla Mandal');
        mockFindOne.mockReturnValueOnce(queryResult(canonicalCity));
        await resolveSettlementWithNominatim(16.48, 79.44, 50000);
        expect(mockFindOne).toHaveBeenCalledTimes(1);
        expect(mockFindOne).toHaveBeenCalledWith(expect.objectContaining({
            $or: expect.arrayContaining([{ normalizedName: 'macherlamandal' }]),
        }));
    });

    it('matches aliases and keeps every lookup within the requested geographic radius', async () => {
        respondWith('Macherla Mandal');
        expect(await resolveSettlementWithNominatim(16.48, 79.44, 50000)).toBeNull();
        for (const [filter] of mockFindOne.mock.calls) {
            expect(filter).toEqual(expect.objectContaining({
                $or: expect.arrayContaining([{ aliases: expect.any(RegExp) }]),
                coordinates: { $near: { $geometry: { type: 'Point', coordinates: [79.44, 16.48] }, $maxDistance: 50000 } },
            }));
        }
    });

    it('falls back to county when a city has no canonical match', async () => {
        respondWith('Macherla Mandal', 'Unmatched City');
        mockFindOne.mockReturnValueOnce(queryResult(null)).mockReturnValueOnce(queryResult(null))
            .mockReturnValueOnce(queryResult(canonicalCity));
        expect(await resolveSettlementWithNominatim(16.48, 79.44, 50000)).toBe(canonicalCity);
    });

    it('degrades to null on a transport error without querying unrelated locations', async () => {
        mockGet.mockImplementation(() => ({
            on: (event: string, handler: (error: Error) => void) => {
                if (event === 'error') queueMicrotask(() => handler(new Error('offline')));
            }, destroy: jest.fn(),
        }));
        expect(await resolveSettlementWithNominatim(16.48, 79.44, 50000)).toBeNull();
        expect(mockFindOne).not.toHaveBeenCalled();
    });
});
