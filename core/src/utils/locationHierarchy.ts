import mongoose from 'mongoose';
import { locationRepository } from '../composition/location';
import { toObjectId } from './idUtils';
import logger from './logger';
import { type HierarchyLocationNode } from './locationSummary';

export { asString, type CanonicalLocationDoc, buildLocationSummary, loadHierarchyMapForLocations, resolveLocationSummary } from './locationSummary';
export { normalizeStateLabel, resolveParentLocation } from './locationParent';
export { resolveLocationScope } from './locationScope';
/**
 * Builds a canonical location hierarchy path (array of ObjectIds) from self to root.
 * NOTE: The implementation below produces [root...parent, self] order.
 */
export const buildHierarchyPath = (
    selfId: mongoose.Types.ObjectId | string,
    parent?: { _id?: unknown; path?: unknown[] } | null
): mongoose.Types.ObjectId[] => {
    const parentPath = Array.isArray(parent?.path) ? parent.path.map(p => toObjectId(p)).filter(Boolean) as mongoose.Types.ObjectId[] : [];
    const parentId = parent?._id ? toObjectId(parent._id) : null;
    const selfObjId = toObjectId(selfId) || new mongoose.Types.ObjectId();
    const chain = parentPath.length > 0
        ? [...parentPath, selfObjId]
        : parentId
            ? [parentId, selfObjId]
            : [selfObjId];

    const deduped: mongoose.Types.ObjectId[] = [];
    const seen = new Set<string>();
    for (const item of chain) {
        const key = String(item);
        if (seen.has(key)) continue;
        seen.add(key);
        deduped.push(item);
    }
    return deduped;
};

export const resolveLocationPathIds = async (
    locationId: unknown
): Promise<mongoose.Types.ObjectId[]> => {
    const objectId = toObjectId(locationId);
    if (!objectId) return [];

    const start = await locationRepository.findById(objectId)
        .select('_id parentId path')
        .lean<HierarchyLocationNode | null>();
    if (!start?._id) return [];

    if (Array.isArray(start.path) && start.path.length > 0) {
        const containsSelf = start.path.some((entry) => String(entry) === String(start._id));
        if (containsSelf) {
            return buildHierarchyPath(start._id, { _id: start._id, path: start.path.slice(0, -1) });
        }
    }

    const visited = new Set<string>([String(start._id)]);
    const chain: mongoose.Types.ObjectId[] = [start._id];
    let currentParentId = start.parentId ?? null;

    while (currentParentId) {
        const key = String(currentParentId);
        if (visited.has(key)) {
            logger.error('Location hierarchy cycle detected', { locationId: currentParentId, visitedChain: Array.from(visited) });
            throw new Error(`Location hierarchy cycle detected at locationId: ${String(currentParentId)}`);
        }
        visited.add(key);

        const parent = await locationRepository.findById(currentParentId)
            .select('_id parentId path')
            .lean<HierarchyLocationNode | null>();
        if (!parent?._id) break;

        if (Array.isArray(parent.path) && parent.path.length > 0) {
            return buildHierarchyPath(start._id, parent);
        }

        chain.unshift(parent._id);
        currentParentId = parent.parentId ?? null;
    }

    return chain;
};
