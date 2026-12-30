import { describe, it, expect } from "vitest";

import { planFormSchema } from "../components/plans/planForm.schema";
import { DEFAULT_FORM, formToPayload, planToForm } from "../components/plans/PlanFormHelpers";

it.each([0, 8])("maps default monthly slots to the plan limit (%i)", maxAds => {
    expect(formToPayload({ ...DEFAULT_FORM, type: "FREE_DEFAULT", maxAds, maxParts: 0, maxServices: 8, smartAlerts: 3 })).toMatchObject({
        credits: maxAds, limits: { maxAds, maxParts: 0, maxServices: 8, smartAlerts: 3 },
    });
});

it("requires explicit inventory and alert limits without copying ad credits", () => {
    const form = planToForm({
        id: "free", code: "FREE", name: "Free", type: "FREE_DEFAULT", userType: "both",
        active: true, credits: 7, price: 0, currency: "INR", limits: {},
    });
    expect(form.maxAds).toBeUndefined();
    expect(form.smartAlerts).toBeUndefined();
    expect(planFormSchema.safeParse(form).success).toBe(false);
    const valid = planFormSchema.parse({ ...form, maxAds: 7, maxServices: 0, maxParts: 3, smartAlerts: 0 });
    expect(formToPayload(valid).limits).toEqual({ maxAds: 7, maxParts: 3, maxServices: 0, smartAlerts: 0 });
});

describe("Admin Finance & Subscription Plans SSOT", () => {
    it("should recognize all valid plan types and fallback cleanly", () => {
        const PLAN_TYPES = new Set([
            "all",
            "FREE_DEFAULT",
            "AD_PACK",
            "BOOST_AD",
            "SPOTLIGHT",
            "SMART_ALERT",
        ]);

        const validatePlanType = (type: string | null | undefined): string => {
            if (!type) return "all";
            return PLAN_TYPES.has(type) ? type : "all";
        };

        expect(validatePlanType("FREE_DEFAULT")).toBe("FREE_DEFAULT");
        expect(validatePlanType("AD_PACK")).toBe("AD_PACK");
        expect(validatePlanType("BOOST_AD")).toBe("BOOST_AD");
        expect(validatePlanType("SPOTLIGHT")).toBe("SPOTLIGHT");
        expect(validatePlanType("SMART_ALERT")).toBe("SMART_ALERT");
        expect(validatePlanType("INVALID")).toBe("all");
        expect(validatePlanType(null)).toBe("all");
    });

    it("should correctly determine plan protection rules for default and system plans", () => {
        type PlanStub = {
            id: string;
            name: string;
            active: boolean;
            status?: string;
            isDefault?: boolean;
            isSystemPlan?: boolean;
        };

        const isPlanProtected = (plan: PlanStub): boolean => {
            const status = plan.status ?? (plan.active ? "ACTIVE" : "INACTIVE");
            const isActive = status === "ACTIVE";
            return Boolean((plan.isDefault && isActive) || plan.isSystemPlan);
        };

        const defaultActivePlan: PlanStub = {
            id: "plan_free",
            name: "Free Basic",
            active: true,
            isDefault: true,
        };
        expect(isPlanProtected(defaultActivePlan)).toBe(true);

        const systemProtectedPlan: PlanStub = {
            id: "plan_sys",
            name: "Internal System Plan",
            active: false,
            isSystemPlan: true,
        };
        expect(isPlanProtected(systemProtectedPlan)).toBe(true);

        const regularAdPack: PlanStub = {
            id: "plan_ad_10",
            name: "10 Ad Pack",
            active: true,
            isDefault: false,
            isSystemPlan: false,
        };
        expect(isPlanProtected(regularAdPack)).toBe(false);
    });
});
