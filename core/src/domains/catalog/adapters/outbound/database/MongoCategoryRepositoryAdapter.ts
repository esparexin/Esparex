import { escapeRegExp } from '../../../../../utils/stringUtils';
import type { ClientSession } from 'mongoose';
import {
    Category,
    CategoryRepositoryPort,
    CategoryId,
    ListingTypeValue,
    ServiceSelectionMode
} from '../../..';
import CategoryModel from '../../../../../models/Category';
import { CATALOG_APPROVAL_STATUS, CatalogApprovalStatusValue } from '@esparex/contracts';

interface DbCategory {
    _id: unknown;
    name: string;
    displayName: string;
    canonicalName: string;
    slug: string;
    isActive: boolean;
    isDeleted: boolean;
    listingType?: string[];
    serviceSelectionMode?: 'single' | 'multi';
    approvalStatus: string;
    hasScreenSizes?: boolean;
    filters?: unknown[];
}

export class MongoCategoryRepositoryAdapter implements CategoryRepositoryPort {
    private toDomain(doc: DbCategory): Category {
        return {
            id: String(doc._id),
            _id: String(doc._id),
            name: doc.name,
            displayName: doc.displayName,
            canonicalName: doc.canonicalName,
            slug: doc.slug,
            isActive: doc.isActive,
            isDeleted: doc.isDeleted,
            filters: doc.filters || [],
            configuration: {
                listingTypes: (doc.listingType || []) as ListingTypeValue[],
                serviceSelectionMode: (doc.serviceSelectionMode || 'multi') as ServiceSelectionMode,
                approvalStatus: doc.approvalStatus as CatalogApprovalStatusValue,
                hasScreenSizes: !!doc.hasScreenSizes,
            }
        };
    }

    async findById(id: string, includeDeleted?: boolean, tx?: unknown): Promise<Category | null> {
        const safeId = typeof id === 'string' ? id : String(id);
        const query = CategoryModel.findById(safeId).lean<DbCategory | null>();
        if (includeDeleted) query.setOptions({ withDeleted: true });
        if (tx) query.session(tx as ClientSession);
        const doc = await query.exec();
        return doc ? this.toDomain(doc) : null;
    }

    async findIdBySlugOrName(value: string): Promise<CategoryId | undefined> {
        const lookup = value.trim();
        if (!lookup) return undefined;

        const found = await CategoryModel.findOne({
            $or: [
                { slug: lookup.toLowerCase() },
                { name: { $regex: `^${escapeRegExp(lookup)}$`, $options: 'i' } },
            ],
        }).select('_id').lean<Pick<DbCategory, '_id'> | null>();
        return found ? String(found._id) : undefined;
    }

    async findBySlug(slug: string, tx?: unknown): Promise<Category | null> {
        const safeSlug = typeof slug === 'string' ? slug : String(slug ?? '');
        const query = CategoryModel.findOne({ slug: safeSlug }).lean<DbCategory | null>();
        if (tx) query.session(tx as ClientSession);
        const doc = await query.exec();
        return doc ? this.toDomain(doc) : null;
    }

    async exists(id: string, tx?: unknown): Promise<boolean> {
        const query = CategoryModel.findById(id).select('_id').lean();
        if (tx) query.session(tx as ClientSession);
        const doc = await query.exec();
        return doc !== null;
    }

    async resolveActiveCategoryIds(categoryIds?: readonly CategoryId[], tx?: unknown): Promise<readonly CategoryId[]> {
        const filter: Record<string, unknown> = {
            isActive: true,
            isDeleted: { $ne: true },
            approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
        };
        if (categoryIds && categoryIds.length > 0) {
            filter._id = { $in: categoryIds };
        }
        const query = CategoryModel.find(filter).select('_id').lean();
        if (tx) query.session(tx as ClientSession);
        const docs = await query.exec();
        return docs.map(doc => String(doc._id));
    }

    async create(data: Partial<Category> | Record<string, unknown>, tx?: unknown): Promise<Category> {
        const payload: Record<string, unknown> = { ...data };
        const docs = await CategoryModel.create([payload], { session: tx as ClientSession });
        const doc = docs[0];
        if (!doc) {
            throw new Error('Failed to create category');
        }
        return this.toDomain(doc.toObject() as DbCategory);
    }

    async update(id: string, data: Partial<Category> | Record<string, unknown>, tx?: unknown): Promise<Category | null> {
        const query = CategoryModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).lean<DbCategory | null>();
        if (tx) query.session(tx as ClientSession);
        const doc = await query.exec();
        return doc ? this.toDomain(doc) : null;
    }

    async softDelete(id: string, tx?: unknown): Promise<boolean> {
        const update = { isDeleted: true, isActive: false, deletedAt: new Date() };
        const query = CategoryModel.updateOne({ _id: id }, { $set: update });
        if (tx) query.session(tx as ClientSession);
        const res = await query.exec();
        return res.modifiedCount > 0;
    }

    async findActive(tx?: unknown): Promise<Category[]> {
        const query = CategoryModel.find({
            isActive: true,
            isDeleted: { $ne: true },
            approvalStatus: CATALOG_APPROVAL_STATUS.APPROVED
        }).lean<DbCategory[]>();
        if (tx) query.session(tx as ClientSession);
        const docs = await query.exec();
        return docs.map(doc => this.toDomain(doc));
    }
}
