import { z } from "zod";
import { BaseBusinessPayloadSchema, businessPhoneSchema, businessDescriptionSchema, businessAddressSchema, BUSINESS_LIMITS, emailSchema } from "@esparex/contracts";
import {
    SHOP_PHOTO_LIMIT,
    businessImageFileValidator,
    businessDocumentFileValidator,
} from "./businessUpload.validators";

const sanitizedBusinessText = (text: string): boolean => {
    if (!text || typeof text !== "string") return false;
    const trimmed = text.trim();
    if (trimmed.length === 0) return false;

    // Disallow excessive consecutive special punctuation (e.g. $$$$, ???? except standard formatting)
    const excessiveRepeatedSpecialChars = /[!@#$%^&*+=[\]{};:"<>/\\|`~]{4,}/.test(trimmed);
    if (excessiveRepeatedSpecialChars) return false;

    // Reject raw script or HTML tag injection payloads
    const containsHtmlOrScriptTag = /<\s*script\b[^>]*>|<\s*\/\s*script\s*>|<\s*iframe\b[^>]*>|javascript:/i.test(trimmed);
    if (containsHtmlOrScriptTag) return false;

    return true;
};

const requiredBusinessFields = {
    name: BaseBusinessPayloadSchema.shape.name
        .refine(sanitizedBusinessText, "Business name contains invalid characters"),

    description: businessDescriptionSchema
        .refine(sanitizedBusinessText, "Description contains invalid characters"),

    mobile: businessPhoneSchema,

    email: emailSchema,

    address: businessAddressSchema,

    currentLocationDisplay: z
        .string()
        .trim()
        .min(1, "Use current location to continue"),

    currentLocationSource: z.enum(["auto", "ip", "manual", "default"]).optional().or(z.literal("")),

    currentLocationCity: z.string().trim().max(50, "Detected city must be less than 50 characters").optional().or(z.literal("")),

    currentLocationState: z.string().trim().max(50, "Detected state must be less than 50 characters").optional().or(z.literal("")),

    currentLocationPincode: z.string().trim().max(10, "Detected pincode must be less than 10 characters").optional().or(z.literal("")),

    currentLocationCountry: z.string().trim().max(50, "Detected country must be less than 50 characters").optional().or(z.literal("")),

    coordinates: z
        .object({
            type: z.literal("Point"),
            coordinates: z.tuple([z.number(), z.number()]),
        })
        .readonly()
        .nullable()
        .refine((value) => value !== null, "Use current location to continue"),
};

const proofType = BaseBusinessPayloadSchema.shape.documents.shape.idProofType;
const proofInput = z.string().optional().transform(value => value === "" ? undefined : value);

const registrationOnlyFields = {
    idProofType: proofInput.pipe(proofType),
    idProof: businessDocumentFileValidator.nullable().refine((val) => val !== undefined, "ID Proof is required"),
    businessProof: businessDocumentFileValidator.nullable().refine((val) => val !== undefined, "Business Proof is required"),
    certificates: z.array(businessDocumentFileValidator).optional(),
    images: z
        .array(businessImageFileValidator)
        .min(1, "Upload at least one shop image")
        .max(BUSINESS_LIMITS.IMAGES.MAX, `Maximum ${BUSINESS_LIMITS.IMAGES.MAX} shop images allowed`)
        .refine(
            (images) =>
                images.every((img) => {
                    if (typeof img === "string") return img.length > 0;
                    return img instanceof File && img.size > 0;
                }),
            "One or more images are invalid or empty",
        ),
};

const editOnlyFields = {
    idProofType: proofInput.pipe(proofType.removeDefault()),
    idProof: businessDocumentFileValidator.nullable().optional(),
    businessProof: businessDocumentFileValidator.nullable().optional(),
    certificates: z.array(businessDocumentFileValidator).optional(),
    images: z.array(businessImageFileValidator).max(SHOP_PHOTO_LIMIT, `Maximum ${SHOP_PHOTO_LIMIT} shop images allowed`).optional(),
};

export const createBusinessRegistrationSchema = () =>
    z.object({
        ...requiredBusinessFields,
        ...registrationOnlyFields,
    });

export const createBusinessEditSchema = () =>
    z.object({
        ...requiredBusinessFields,
        ...editOnlyFields,
    });

