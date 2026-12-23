import { mockBrandFindOne, mockModelFindOne, mongoose } from './catalogRequestApprovalService.fixtures';
import { resolveCatalogRequestsForSubmission } from '../../domains/catalog/application/services/CatalogRequestService';

it('resolves eligible entities in the selected category and preserves variant punctuation when canonicalName is missing', async () => {
    const id = () => new mongoose.Types.ObjectId().toString();
    const categoryId = id();
    const brandId = id();
    const modelId = id();
    mockBrandFindOne.mockResolvedValueOnce({ _id: brandId });
    mockModelFindOne.mockResolvedValueOnce({ _id: modelId });
    const result = await resolveCatalogRequestsForSubmission({
        categoryId, userId: id(), customBrandName: ' Samsung ', customModelName: 'Galaxy Tab S9+',
    });
    expect(result).toEqual({ brandId, modelId });
    const scope = { categoryIds: categoryId, isActive: true, approvalStatus: 'approved', deletedAt: null };
    expect(mockBrandFindOne).toHaveBeenCalledWith(expect.objectContaining(scope));
    expect(mockModelFindOne).toHaveBeenCalledWith(expect.objectContaining({ ...scope, brandId }));
    const [canonical, nameMatch] = mockModelFindOne.mock.calls[0][0].$or;
    expect(canonical.canonicalName).toBe('galaxy tab s9+');
    expect('Galaxy Tab S9+').toMatch(nameMatch.name);
    expect('Galaxy Tab S9').not.toMatch(nameMatch.name);
});
