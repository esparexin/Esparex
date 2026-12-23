// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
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
