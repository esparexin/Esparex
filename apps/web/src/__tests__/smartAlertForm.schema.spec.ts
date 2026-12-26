import { describe, expect, it } from "vitest";
import { smartAlertFormSchema } from "@/schemas/smartAlertForm.schema";
import { SmartAlertCreateSchema, SmartAlertUpdateSchema, smartAlertCriteriaBaseSchema, smartAlertBodyBaseSchema, TEXT_LIMITS } from "@esparex/contracts";

describe("smartAlertFormSchema", () => {
    it("applies create defaults only on creation and preserves explicit location clearing", () => {
        const criteria = { locationId: null, minPrice: 0 };
        expect(SmartAlertCreateSchema.parse({ name: 'Local', criteria }).frequency).toBe('instant');
        const patch = SmartAlertUpdateSchema.parse({ criteria });
        expect(JSON.parse(JSON.stringify(patch))).toEqual({ criteria });
        expect(SmartAlertUpdateSchema.safeParse({}).success).toBe(false);
        expect(SmartAlertUpdateSchema.safeParse({ name: null }).success).toBe(false);
    });

    it("accesses Base Schema shapes directly from @esparex/contracts", () => {
        expect(smartAlertCriteriaBaseSchema.shape).toBeDefined();
        expect(smartAlertCriteriaBaseSchema.shape.category).toBeDefined();
        expect(smartAlertCriteriaBaseSchema.shape.location).toBeDefined();

        expect(smartAlertBodyBaseSchema.shape).toBeDefined();
        expect(smartAlertBodyBaseSchema.shape.radiusKm).toBeDefined();
    });

    it("enforces the keyword limit even on a saved alert with a selected model", () => {
        const { MAX, ERROR_MAX } = TEXT_LIMITS.SMART_ALERT_KEYWORDS;
        const field = smartAlertFormSchema.shape.keywords;
        expect(field.parse("a".repeat(MAX))).toHaveLength(MAX);
        expect(field.safeParse("a".repeat(MAX + 1)).error?.issues[0]?.message).toBe(ERROR_MAX);
    });

    it("validates form data when model is selected (keywords optional)", () => {
        const validDataWithModel = {
            name: "iPhone Alerts",
            category: "mobiles",
            brand: "Apple",
            model: "iPhone 12",
            keywords: "",
            location: "Bengaluru",
            radiusKm: 25,
            notificationChannels: ["email"],
        };

        const result = smartAlertFormSchema.safeParse(validDataWithModel);
        expect(result.success).toBe(true);
    });

    it("validates form data when model is empty but keywords provided", () => {
        const validDataWithKeywords = {
            name: "LED TV Alerts",
            category: "electronics",
            brand: "LG",
            model: "",
            keywords: "OLED 55 inch",
            location: "Mumbai",
            radiusKm: 50,
            notificationChannels: ["push"],
        };

        const result = smartAlertFormSchema.safeParse(validDataWithKeywords);
        expect(result.success).toBe(true);
    });

    it("rejects when brand is missing", () => {
        const missingBrandData = {
            name: "Alert Test",
            category: "mobiles",
            brand: "",
            keywords: "iPhone",
            location: "Bengaluru",
            radiusKm: 25,
            notificationChannels: ["email"],
        };

        const result = smartAlertFormSchema.safeParse(missingBrandData);
        expect(result.success).toBe(false);
    });

    it("rejects when no model is selected AND keywords are empty", () => {
        const missingBothData = {
            name: "Alert Test",
            category: "mobiles",
            brand: "Apple",
            model: "",
            keywords: "",
            location: "Bengaluru",
            radiusKm: 25,
            notificationChannels: ["email"],
        };

        const result = smartAlertFormSchema.safeParse(missingBothData);
        expect(result.success).toBe(false);
    });

    it("rejects gibberish search keywords using @esparex/shared textValidator", () => {
        const gibberishData = {
            name: "iPhone Alerts",
            keywords: "bcdfghjklmnpqrstvwxyz", // Consonant mash
            category: "mobiles",
            brand: "Apple",
            model: "",
            location: "Bengaluru",
            radiusKm: 25,
            notificationChannels: ["email"],
        };

        const result = smartAlertFormSchema.safeParse(gibberishData);
        expect(result.success).toBe(false);
    });

    it("accepts null, empty string, and slug locationId in compliance with Zod empty-string governance", () => {
        const base = {
            name: "iPhone Alerts",
            keywords: "iPhone 14 Pro",
            category: "mobiles",
            brand: "Apple",
            model: "",
            location: "Hyderabad",
            radiusKm: 25,
            notificationChannels: ["email"],
        };

        expect(smartAlertFormSchema.safeParse({ ...base, locationId: null }).success).toBe(true);
        expect(smartAlertFormSchema.safeParse({ ...base, locationId: "" }).success).toBe(true);
        expect(smartAlertFormSchema.safeParse({ ...base, locationId: "hyderabad" }).success).toBe(true);
        expect(smartAlertFormSchema.safeParse({ ...base, locationId: "507f1f77bcf86cd799439011" }).success).toBe(true);
    });
});
