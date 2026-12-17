import { parseHexObjectId } from '../../../../utils/idUtils';
import type mongoose from 'mongoose';
import Category from '../../../../models/Category';

export const categoryParentExists = async (parentId: string | undefined) => {
    if (!parentId) return false;
    return Category.exists({ _id: parentId });
};

/**
 * Recursively validates that setting categoryId's parent to targetParentId
 * does not introduce a circular hierarchy loop (e.g. A -> B -> C -> A).
 * Returns true if valid, false if invalid/circular.
 */
export const validateCategoryParentHierarchy = async (
    categoryId: string | undefined,
    targetParentId: string | undefined
): Promise<boolean> => {
    if (!targetParentId) return true;
    const parentId = parseHexObjectId(targetParentId);
    if (!parentId) return false;

    const parentExists = await Category.exists({ _id: parentId, isDeleted: { $ne: true } });
    if (!parentExists) return false;

    if (categoryId && String(categoryId) === String(targetParentId)) {
        return false;
    }

    if (!categoryId) return true;

    const visited = new Set<string>([String(categoryId)]);
    let currentParentId: string | null = String(targetParentId);

    while (currentParentId) {
        if (visited.has(currentParentId)) {
            return false;
        }
        visited.add(currentParentId);

        const parentCategory: { parentId?: mongoose.Types.ObjectId } | null = await Category.findOne({
            _id: currentParentId,
            isDeleted: { $ne: true }
        }).select('parentId').lean();

        if (!parentCategory || !parentCategory.parentId) {
            break;
        }
        currentParentId = String(parentCategory.parentId);
    }

    return true;
};
