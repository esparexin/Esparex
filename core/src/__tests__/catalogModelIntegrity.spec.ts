import { Types } from 'mongoose';
import Model from '../models/Model';

it('omits non-nullable model metadata on creation while preserving nullable links', async () => {
    const doc = new Model({ name: 'Sample', brandId: new Types.ObjectId(), categoryIds: [],
        variantType: null, suggestedBy: null, rejectionReason: null });
    await doc.validate();
    expect(doc.toObject()).toMatchObject({ parentModelId: null, variantOfModelId: null, treeDepth: 0 });
    for (const field of ['suggestedBy', 'rejectionReason', 'variantType']) {
        expect(doc.toObject()).not.toHaveProperty(field);
    }
});
