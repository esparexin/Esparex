import { describe, expect, it } from "vitest";
import { buildBusinessPayloadBase } from "@/components/user/business-registration/profile-flow/helpers";
import { CreateBusinessPayloadSchema, UpdateBusinessPayloadSchema, ID_PROOF_TYPE, TEXT_LIMITS } from "@esparex/contracts";
import { businessEditSchema } from "@/schemas/businessEditPayload.schema";
import { businessRegistrationSchema } from "@/schemas/businessRegistration.schema";

const validRegistrationPayload = {
    name: "City Repair Hub",
    description: "Professional mobile and laptop repair service with same-day diagnostics.",
    address: "Shop 4, MG Road, Near Metro, Hyderabad, Telangana 500001",
    currentLocationDisplay: "Abids, Hyderabad",
    currentLocationCity: "Hyderabad",
    currentLocationState: "Telangana",
    currentLocationCountry: "India",
    coordinates: {
        type: "Point" as const,
        coordinates: [78.4867, 17.385],
    },
    mobile: "9876543210",
    email: "owner@example.com",
    idProofType: "aadhaar",
    idProof: "https://example.com/id-proof.pdf",
    businessProof: "https://example.com/business-proof.pdf",
    certificates: [],
    images: ["https://example.com/shop-1.jpg"],
    shopImages: ["https://example.com/shop-1.jpg"],
};

describe("businessRegistrationSchema", () => {
    it("builds valid wire payloads and distinguishes absent proof types on create and edit", () => {
        const input = { ...validRegistrationPayload, idProofType: "" };
        const create = businessRegistrationSchema.parse(input);
        const edit = businessEditSchema.parse(input);
        const base = buildBusinessPayloadBase(create);
        const documents = { idProof: [input.idProof], businessProof: [input.businessProof] };
        const payload = CreateBusinessPayloadSchema.parse({ ...base, documents: { ...documents, idProofType: create.idProofType } });
        expect(payload.documents.idProofType).toBe(ID_PROOF_TYPE.AADHAAR);
        expect(payload.location.coordinates).toEqual(input.coordinates);
        expect(edit.idProofType).toBeUndefined();
        expect(UpdateBusinessPayloadSchema.safeParse(buildBusinessPayloadBase(edit)).success).toBe(true);
        expect(businessEditSchema.safeParse({ ...input, idProofType: "invalid" }).success).toBe(false);
    });

    it("honors the contract name bounds in registration and editing", () => {
        const { MIN, MAX } = TEXT_LIMITS.BUSINESS_NAME;
        for (const { shape } of [businessRegistrationSchema, businessEditSchema]) {
            for (const size of [MIN - 1, MIN, MAX, MAX + 1]) {
                expect(shape.name.safeParse("A".repeat(size)).success).toBe(size >= MIN && size <= MAX);
            }
        }
    });

    it("keeps registered and edited descriptions within the same wire bounds", () => {
        const { MIN, MAX } = TEXT_LIMITS.DESCRIPTION_EXTENDED;
        for (const { shape } of [businessRegistrationSchema, businessEditSchema]) {
            for (const size of [MIN - 1, MIN, MAX, MAX + 1]) {
                const description = "A".repeat(size);
                const valid = size >= MIN && size <= MAX;
                expect(shape.description.safeParse(description).success).toBe(valid);
                expect(UpdateBusinessPayloadSchema.safeParse({ description }).success).toBe(valid);
            }
            expect(shape.address.safeParse("Shop 4, Main Road 000000").success).toBe(false);
            expect(shape.address.safeParse(validRegistrationPayload.address).success).toBe(true);
        }
    });

    it("requires current location proof before submission", () => {
        const result = businessRegistrationSchema.safeParse({
            ...validRegistrationPayload,
            currentLocationDisplay: "",
            coordinates: null,
        });

        expect(result.success).toBe(false);
        expect(result.error?.flatten().fieldErrors.currentLocationDisplay).toContain("Use current location to continue");
        expect(result.error?.flatten().fieldErrors.coordinates).toContain("Use current location to continue");
    });

    it("requires a full address that includes a pincode", () => {
        const result = businessRegistrationSchema.safeParse({
            ...validRegistrationPayload,
            address: "Shop 4, MG Road, Near Metro, Hyderabad",
        });

        expect(result.success).toBe(false);
        expect(result.error?.flatten().fieldErrors.address).toContain(
            "Address must include a valid 6-digit pincode",
        );
    });

    it("rejects dummy pincodes starting with 0 like 000000", () => {
        const result = businessRegistrationSchema.safeParse({
            ...validRegistrationPayload,
            address: "Main road macherla-000000",
        });

        expect(result.success).toBe(false);
        expect(result.error?.flatten().fieldErrors.address).toContain(
            "Please verify the pincode entered",
        );
    });

    it("accepts valid business names containing common English words (Select, Drop, Script, Insert, Exec)", () => {
        const names = [
            "Select Auto Spares & Garage",
            "Drop Shipping & Delivery Hub",
            "Script Solutions Pvt Ltd",
            "Insert Tooling & Repair",
            "Executive Auto Spares",
        ];

        for (const name of names) {
            const result = businessRegistrationSchema.safeParse({
                ...validRegistrationPayload,
                name,
            });
            expect(result.success).toBe(true);
        }
    });

    it("rejects malicious script payloads and excessive symbol spam in business names", () => {
        const invalidNames = [
            "<script>alert('xss')</script>",
            "$$$$$$ Auto Repair $$$$$$",
            "<iframe>hack</iframe>",
            "javascript:void(0)",
        ];

        for (const name of invalidNames) {
            const result = businessRegistrationSchema.safeParse({
                ...validRegistrationPayload,
                name,
            });
            expect(result.success).toBe(false);
            expect(result.error?.flatten().fieldErrors.name).toContain(
                "Business name contains invalid characters",
            );
        }
    });

    it("accepts the payload without a canonical locationId", () => {
        const result = businessRegistrationSchema.safeParse(validRegistrationPayload);

        expect(result.success).toBe(true);
    });
});

