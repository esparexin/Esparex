import { Types } from 'mongoose';
import { planModelMetadataCleanup } from '../../../migrations/20270101070305-omit-null-model-metadata';

describe('catalog model migration plan', () => {
    it.each(['esparex_admin', '', 'other'])('rejects a non-owner database "%s"', database => {
        expect(() => planModelMetadataCleanup(database)).toThrow('esparex_user');
    });

    it('pairs each scalar BSON null check with a single unset in the user models collection', () => {
        const plan = planModelMetadataCleanup('esparex_user');
        expect(plan.collection).toBe('models');
        expect(plan.operations).toStrictEqual(['variantType', 'suggestedBy', 'rejectionReason'].map(field => ({
            updateMany: {
                filter: { $expr: { $eq: [{ $type: '$' + field }, 'null'] } },
                update: { $unset: { [field]: '' } },
            },
        })));
    });

    it('leaves no work on replay and preserves valid siblings, nullable links and unrelated data', () => {
        const { operations } = planModelMetadataCleanup('esparex_user');
        const user = new Types.ObjectId();
        const original = {
            variantType: null, suggestedBy: user, rejectionReason: '',
            parentModelId: null, variantOfModelId: null, isActive: false, treeDepth: 0,
        };
        // Evaluate only the exact null/unset pairs asserted above against in-memory fixtures.
        const matchingFields = (row: Record<string, unknown>) => operations
            .flatMap(({ updateMany }) => Object.keys(updateMany.update.$unset))
            .filter(field => row[field] === null);

        const matched = matchingFields(original);
        expect(matched).toEqual(['variantType']);
        const cleaned = Object.fromEntries(Object.entries(original).filter(([key]) => !matched.includes(key)));
        expect(cleaned).toStrictEqual({
            suggestedBy: user, rejectionReason: '',
            parentModelId: null, variantOfModelId: null, isActive: false, treeDepth: 0,
        });
        expect(matchingFields(cleaned)).toEqual([]);
        expect(matchingFields({ variantType: [null], suggestedBy: null, rejectionReason: null }))
            .toEqual(['suggestedBy', 'rejectionReason']);
    });
});
