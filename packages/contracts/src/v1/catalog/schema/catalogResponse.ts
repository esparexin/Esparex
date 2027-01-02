import { z } from "zod";
import {
    BrandSchema, CategorySchema, ModelSchema, ScreenSizeSchema, ServiceTypeSchema, SparePartSchema,
} from "./catalog.schema";
import { compatibleSuccessSchema, responsePageSchema, identifiedResource, responseKey as key, responseReference as reference } from "../../common/dto/api";

// List projections omit administrative fields. Older endpoints use _id and
// populated category/brand references. Preserve the reference on the wire.
const fields = {
    slug: z.string().optional(),
    icon: z.string().optional(),
    isActive: z.boolean().optional(),
    categoryIds: z.array(reference).optional(),
    categoryId: reference.optional(),
    brandId: reference.optional(),
    status: z.string().optional(),
    brand: z.string().optional(),
};
const named = (name: z.ZodString) => identifiedResource(z.looseObject({ ...fields, id: key, name }));

export const catalogResponseSchemas = {
    Category: identifiedResource(z.looseObject({
        ...fields, id: key, name: CategorySchema.shape.name,
        serviceSelectionMode: CategorySchema.shape.serviceSelectionMode.optional(),
        sortOrder: CategorySchema.shape.sortOrder.optional(),
        displayName: CategorySchema.shape.displayName,
        filters: CategorySchema.shape.filters,
        listingType: CategorySchema.shape.listingType,
        hasScreenSizes: CategorySchema.shape.hasScreenSizes.optional(),
    })),
    Brand: named(BrandSchema.shape.name),
    Model: identifiedResource(z.looseObject({
        ...fields, id: key, name: ModelSchema.shape.name,
        variantType: z.string().optional(),
        suggestedBy: reference.optional(),
        rejectionReason: z.string().optional(),
    })),
    SparePart: named(SparePartSchema.shape.name),
    ServiceType: named(ServiceTypeSchema.shape.name),
    ScreenSize: identifiedResource(z.looseObject({
        ...fields, id: key, size: ScreenSizeSchema.shape.size, name: ScreenSizeSchema.shape.name,
    })),
};

export const catalogCollection = <T extends z.ZodType>(item: T) => {
    const items = z.array(item);
    const metadata = {
        total: responsePageSchema.shape.total,
        page: responsePageSchema.shape.page.optional(),
        limit: responsePageSchema.shape.limit.optional(),
        pagination: responsePageSchema.optional(),
    };
    return z.union([items, z.object({ items, ...metadata }), z.object({ data: items, ...metadata })]);
};

// Validate admin envelopes without changing their existing pagination or
// replacing populated records with the flat public picker projection.
export function catalogEnvelope(model: keyof typeof catalogResponseSchemas, many = false) {
    const item = catalogResponseSchemas[model];
    const schema = compatibleSuccessSchema.extend({ data: many ? catalogCollection(item) : item });
    return <T>(response: T): T => {
        schema.parse(response);
        return response;
    };
}

export function catalogRows<T extends z.ZodType>(schema: T, payload: unknown) {
    const rows = catalogCollection(schema).parse(payload);
    return Array.isArray(rows) ? rows : "items" in rows ? rows.items : rows.data;
}

// Old native category lists use public id, Mongo id, slug or name in that order.
const legacyCategoryIdentity = z.looseObject({
    id: key.optional(), _id: key.optional(), slug: key.optional(), name: CategorySchema.shape.name,
}).transform(({ id, _id, slug, name, ...rest }) => ({
    ...rest, id: id ?? _id ?? slug ?? name, slug, name,
}));
export const legacyCategoryOption = z.preprocess((value, ctx) => {
    const parsed = legacyCategoryIdentity.safeParse(value);
    if (parsed.success) return parsed.data;
    ctx.addIssue({ code: "custom", message: "Invalid category option" });
    return z.NEVER;
}, catalogResponseSchemas.Category);

const screenSizeSortValue = (raw: string): number => {
    const numeric = Number(raw.replace(/[^\d.]/g, ""));
    return Number.isFinite(numeric) ? numeric : Number.POSITIVE_INFINITY;
};

export const normalizeScreenSizeOptions = (sizes: Pick<z.output<typeof ScreenSizeSchema>, "size" | "name">[]): string[] => {
    const seen = new Set<string>();
    return sizes
        .map((item) => (item.size || item.name || "").trim())
        .filter((value) => value.length > 0)
        .filter((value) => {
            const key = value.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .sort((a, b) => screenSizeSortValue(a) - screenSizeSortValue(b));
};
