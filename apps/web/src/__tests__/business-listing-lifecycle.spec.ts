import { closeBusiness, deactivateBusiness, reactivateBusiness, withdrawBusiness } from "@/lib/api/user/businessOperations";
import { activateListing, deactivateListing } from "@/lib/api/user/listings/listingMutationAPI";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LISTING_STATUS, LISTING_TYPE, ListingCreatePayloadSchema, PartialAdPayloadSchema } from "@esparex/contracts";
import { useListingFormOrchestration } from "@/components/user/shared/useListingFormOrchestration";
import { API_ROUTES } from "@/lib/api/routes";
import { buildServiceListingEditValues, buildSparePartListingEditValues } from "@/lib/listings/postingFormNormalization";

const { post, patch, remove } = vi.hoisted(() => ({ post: vi.fn(), remove: vi.fn(), patch: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiClient: { post, patch, delete: remove } }));
vi.mock("@/hooks/listings/useListingSubmission", () => ({
    useListingSubmission: ({ submitFn }: { submitFn: unknown }) => ({ onValidSubmit: submitFn }),
}));
vi.mock("@/components/user/shared/useListingFormLoad", () => ({
    ServiceListingEditSchema: {},
    useListingFormLoad: (props: { editId?: string }) => ({
        ...props, isEditMode: Boolean(props.editId),
        businessData: { location: {
            locationId: "507f1f77bcf86cd799439011", city: "Guntur", state: "Andhra Pradesh",
            coordinates: { type: "Point", coordinates: [80.4, 16.3] },
        } },
    }),
}));

describe("Web business listing lifecycle", () => {
    it.each([LISTING_TYPE.SERVICE, LISTING_TYPE.SPARE_PART])("creates, restores and edits %s", async listingType => {
        const id = "507f1f77bcf86cd799439012";
        const service = listingType === LISTING_TYPE.SERVICE;
        const form = {
            categoryId: id, title: "Laptop battery replacement", price: 450,
            description: "Laptop battery replacement for computer owners in Guntur.",
            images: ["https://example.org/image.jpg"],
            ...(service ? { serviceTypeIds: [id] } : { sparePartTypeId: id }),
        };
        const submit = (editId?: string) => {
            let submitListing!: ReturnType<typeof useListingFormOrchestration>["onValidSubmit"];
            function Probe() {
                submitListing = useListingFormOrchestration({
                    config: { listingType }, editId,
                } as Parameters<typeof useListingFormOrchestration>[0]).onValidSubmit;
                return null;
            }
            renderToString(createElement(Probe));
            return submitListing;
        };
        const created = { ...form, id, listingType, sparePartId: service ? undefined : id };
        post.mockResolvedValue({ data: { success: true, data: created } });
        await submit()(form);
        const [path, sent] = post.mock.lastCall ?? [];
        expect(path).toBe(API_ROUTES.USER.LISTINGS);
        const stored = ListingCreatePayloadSchema.parse(sent);
        expect(stored.price).toBe(form.price);
        const values = service ? buildServiceListingEditValues(stored) : buildSparePartListingEditValues(stored);
        expect(values).toMatchObject({ price: form.price, ...(service ? { serviceTypeIds: [id] } : { sparePartTypeId: id }) });

        patch.mockResolvedValue({ data: { success: true, data: { ...created, price: 500 } } });
        await submit(id)({ ...values, price: 500, images: form.images });
        const [editPath, changed] = patch.mock.lastCall ?? [];
        expect(editPath).toBe(API_ROUTES.USER.LISTING_EDIT(id));
        expect(changed).not.toHaveProperty("location");
        expect(changed).not.toHaveProperty("listingType");
        expect(PartialAdPayloadSchema.parse(changed)).toEqual({
            title: form.title, description: form.description, images: form.images, price: 500,
            ...(service ? { serviceTypeIds: [id] } : {}),
        });
    });
});

describe("Confirmation outcomes", () => {
    it.each([withdrawBusiness, deactivateBusiness, reactivateBusiness, closeBusiness])(
        "requires confirmed completion of %s", async submit => {
            const request = submit === withdrawBusiness ? remove : post;
            request.mockRejectedValueOnce(new Error("Offline"));
            await expect(submit()).rejects.toThrow("Offline");
            for (const response of [{ success: false }, { success: true, data: false }, undefined]) {
                request.mockResolvedValueOnce(response);
                await expect(submit()).rejects.toThrow();
            }
            const message = "Complete";
            request.mockResolvedValueOnce({ success: true, message, ...(request === remove ? { data: { message } } : {}) });
            await expect(submit()).resolves.toBe(true);
            expect(request.mock.lastCall?.[request === remove ? 1 : 2]).toEqual({ silent: true, maxRetries: 0 });
        }
    );

    it.each([[activateListing, LISTING_STATUS.LIVE], [deactivateListing, LISTING_STATUS.DEACTIVATED]] as const)(
        "checks the returned listing and status for %s", async (submit, status) => {
            const id = "507f1f77bcf86cd799439012";
            for (const data of [null, false, { id }, { id: "other", status }]) {
                patch.mockResolvedValueOnce({ success: true, data });
                await expect(submit(id)).rejects.toThrow();
            }
            patch.mockResolvedValueOnce({ success: true, data: { _id: id, status } });
            await expect(submit(id)).resolves.toBe(true);
        }
    );
});
