import { ListingCreatePayloadSchema } from '@esparex/contracts';
import { apiClient } from '../../../../infrastructure/api/apiClient';
import { ApiListingRepository } from '../../../listings/application/ApiListingRepository';
import { PostAdDraft } from '../../domain/PostAdDraft';
import { ApiImageUploadService } from '../../application/IImageUploadService';
import { PostAdService } from '../../application/PostAdService';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'ce0d1469-c49f-45cf-8ec8-c3e54744615d') }));
jest.mock('../../../../infrastructure/api/apiClient', () => ({ apiClient: { get: jest.fn(), post: jest.fn() } }));

const draft: PostAdDraft = {
  title: 'Laptop with working keyboard',
  description: 'Used laptop with an intact display and original power adapter.',
  categoryId: '60d5ec49f1b2c8a1e4a1b2c1',
  brandId: '60d5ec49f1b2c8a1e4a1b2c2',
  modelId: '60d5ec49f1b2c8a1e4a1b2c3',
  price: 25000,
  location: {
    locationId: 'city', city: 'Pune', state: 'Maharashtra',
    coordinates: { type: 'Point', coordinates: [73.86, 18.52] },
  },
  pickedImages: [{ uri: 'file:///photo.jpg', mimeType: 'image/jpeg' }],
  hasScreenSizes: true,
  screenSize: '14',
};

const originalFetch = global.fetch;
const post = jest.mocked(apiClient.post);
const presign = { data: { data: { key: 'listings/photo.jpg', uploadUrl: 'https://storage.example/upload' } } };
const read = { ok: true, blob: async () => new Blob(['photo']) };
const repository = new ApiListingRepository();
const service = new PostAdService(new ApiImageUploadService(), repository);

afterEach(() => {
  global.fetch = originalFetch;
  jest.clearAllMocks();
});

it('stops a failed upload, retries and replays an uncertain create before reopening the saved listing', async () => {
  const transport = jest.fn().mockResolvedValueOnce(read).mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce(read).mockResolvedValueOnce({ ok: true });
  global.fetch = transport;
  const receipt = { id: 'saved', title: draft.title };
  post.mockResolvedValueOnce(presign).mockResolvedValueOnce(presign)
    .mockRejectedValueOnce(new Error('Lost response')).mockResolvedValueOnce({ data: { data: receipt } });

  await expect(service.submit(draft)).resolves.toMatchObject({ kind: 'upload' });
  expect(post).toHaveBeenCalledTimes(1);
  const pending = service.submit(draft);
  expect(service.submit(draft)).toBe(pending);
  await expect(pending).resolves.toMatchObject({ kind: 'api' });
  const result = await service.submit(draft);
  if (!result.success) throw new Error(result.message);
  expect(transport).toHaveBeenCalledTimes(4);
  expect(post).toHaveBeenCalledTimes(4);
  const [path, body, config] = post.mock.calls[2];
  expect(path).toBe('/listings');
  expect(config?.headers?.['Idempotency-Key']).toBeTruthy();
  expect(post.mock.calls[3]).toEqual(post.mock.calls[2]);
  const payload = ListingCreatePayloadSchema.parse(body);
  expect(payload).toMatchObject({ screenSize: '14', images: ['listings/photo.jpg'], location: draft.location });
  jest.mocked(apiClient.get).mockResolvedValueOnce({ data: { data: {
    ...payload, ...receipt, sellerId: 'owner', status: 'pending', createdAt: new Date().toISOString(),
  } } });
  const saved = await repository.getListingById(result.listingId);
  expect(apiClient.get).toHaveBeenCalledWith('/listings/saved');
  expect(saved).toMatchObject(receipt);
});

it.each([{ location: undefined, locationId: 'city' }, { screenSize: undefined }, { brandId: undefined }])(
  'rejects incomplete selections before uploading %#', async change => {
    await expect(service.submit({ ...draft, ...change })).resolves.toMatchObject({ kind: 'validation' });
    expect(post).not.toHaveBeenCalled();
  },
);
