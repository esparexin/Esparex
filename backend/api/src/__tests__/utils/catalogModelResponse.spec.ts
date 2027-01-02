import { catalogResponseSchemas } from '@esparex/contracts';
import { respond } from '../../utils/respond';

it('omits historical optional model nulls in serialized catalog responses', () => {
    const input = { _id: 'model', name: 'Sample', parentModelId: null, variantOfModelId: null,
        suggestedBy: null, variantType: null, rejectionReason: '', isActive: false, treeDepth: 0 };
    const model = respond(input, catalogResponseSchemas.Model);
    expect(model).toMatchObject({ parentModelId: null, variantOfModelId: null,
        rejectionReason: '', isActive: false, treeDepth: 0 });
    expect(model).not.toHaveProperty('suggestedBy');
    expect(model).not.toHaveProperty('variantType');
    expect(input.suggestedBy).toBeNull();
});
