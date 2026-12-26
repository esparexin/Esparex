// @vitest-environment jsdom
import { act, createElement, Fragment } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { renderPlanType } from "@/components/plans/RenderPlanType";
import { renderPlanPricing } from "@/components/plans/RenderPlanPricing";
import { usePlanEditor, type PlanFormModalProps } from "@/components/plans/usePlanEditor";
import { CatalogTextInputField } from "@/components/catalog/primitives/CatalogTextInputField";

it("associates each catalog label with its own required control across edit hydration", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const render = (value: string) => act(async () => {
        root.render(["Brand", "Model"].map(label => createElement(CatalogTextInputField, {
            key: label, label, value, placeholder: label, onChange: vi.fn(),
        })));
    });
    try {
        await render("");
        const inputs = host.querySelectorAll("input");
        await render("Display");
        expect(host.querySelectorAll("label")).toHaveLength(2);
        host.querySelectorAll("label").forEach((label, index) => expect(label.control).toBe(inputs[index]));
        expect(inputs).toHaveLength(2);
        expect(inputs[0]?.required).toBe(true);
        expect(inputs[1]?.value).toBe("Display");
    } finally {
        act(() => root.unmount());
        host.remove();
        vi.unstubAllGlobals();
    }
});

it("keeps plan type and code disabled only during edit and keeps the plan name editable", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    function Fields(props: PlanFormModalProps) {
        const state = usePlanEditor(props);
        return createElement(Fragment, null, renderPlanType(state), renderPlanPricing(state));
    }
    const props = { open: true, onSaved: vi.fn(), onClose: vi.fn() };
    try {
        await act(async () => root.render(createElement(Fields, props)));
        const type = host.querySelector("select");
        const code = host.querySelector<HTMLInputElement>('[name="code"]');
        expect(type?.disabled).toBe(false);
        expect(code?.disabled).toBe(false);
        await act(async () => root.render(createElement(Fields, { ...props, editPlan: {
            id: "plan", code: "AD_PACK", name: "Ad Pack", type: "AD_PACK", userType: "both",
            credits: 2, price: 100, currency: "INR", active: true,
        } })));
        expect(type?.disabled).toBe(true);
        expect(type?.selectedOptions[0]?.textContent).toBe("Ad Pack");
        expect(code?.value).toBe("AD_PACK");
        expect(code?.disabled).toBe(true);
        expect(host.querySelector<HTMLInputElement>('[name="name"]')?.disabled).toBe(false);
        expect(host.textContent).not.toContain("cannot be changed");
        host.querySelectorAll("label").forEach(label => expect(label.control).toBeTruthy());
    } finally {
        act(() => root.unmount());
        host.remove();
        vi.unstubAllGlobals();
    }
});
