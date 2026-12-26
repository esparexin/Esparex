// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, expect, it, vi } from "vitest";
import { ControlledInput, ControlledSelect, Field, Input, Textarea } from "@esparex/ui";
import { MultiSelectCatalogDropdown } from "@/components/user/shared/MultiSelectCatalogDropdown";
import { ListingLocationField } from "@/components/user/shared/ListingFormFields";
import { PersonalProfileEmailSection } from "@/components/user/profile/tabs/PersonalProfileEmailSection";
import type { PersonalProfileValues } from "@esparex/contracts";

function mount() {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    return { host, render: (ui: React.ReactNode) => act(async () => { root.render(ui); }),
        close: () => act(() => root.unmount()) };
}

afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
});

function descriptions(element: Element) {
    const ids = element.getAttribute("aria-describedby")?.split(" ") ?? [];
    return ids.map(id => document.getElementById(id)?.textContent);
}

it("keeps the field error alongside an external hint and removes only the error on recovery", async () => {
    const { host, render, close } = mount();
    for (const Control of [Input, Textarea]) {
        const field = (error?: string) => <Field label="Description" error={error} required>
            <span id="help">Use the product name</span>
            <Control aria-describedby="help" defaultValue="Display" />
        </Field>;
        await render(field("Too short"));
        const input = host.querySelector("label")!.control!;
        expect(descriptions(input)).toEqual(["Use the product name", "Too short"]);
        expect(input.getAttribute("aria-required")).toBe("true");
        await render(field());
        expect(descriptions(input)).toEqual(["Use the product name"]);
        expect(host.querySelector("input,textarea")).toBe(input);
    }
    close();
});

it("links only visible descriptions, supports conditional required state and preserves reset values", async () => {
    const { host, render, close } = mount();
    let form!: UseFormReturn<{ title: string; condition: string }>;
    function Listing({ required }: { required: boolean }) {
        form = useForm({ defaultValues: { title: "", condition: "" } });
        return <FormProvider {...form}>
            <ControlledInput label="Title" name="title" required={required} />
            <ControlledSelect label="Condition" name="condition" description="Choose condition"
                options={[{ label: "Used", value: "used" }]} />
        </FormProvider>;
    }
    await render(<Listing required />);
    const title = host.querySelector("input")!;
    const trigger = host.querySelector("button")!;
    expect.soft(descriptions(title)).toEqual([]);
    expect.soft(host.querySelectorAll("label")[1]?.control).toBe(trigger);
    await act(async () => { form.reset({ title: "Display", condition: "used" }); });
    expect.soft(trigger.textContent).toContain("Used");
    await act(async () => { form.setError("condition", { message: "Unavailable" }, { shouldFocus: true }); });
    expect(document.activeElement).toBe(trigger);
    expect(descriptions(trigger)).toEqual(["Choose condition", "Unavailable"]);
    await render(<Listing required={false} />);
    expect(title.required).toBe(false);
    expect(title.value).toBe("Display");
    close();
});

it("keeps a saved profile email and removes stale feedback", async () => {
    const { host, render, close } = mount();
    function Profile({ error }: { error?: string }) {
        const { register } = useForm<PersonalProfileValues>({ defaultValues: { email: "owner@example.test" } });
        return <PersonalProfileEmailSection register={register} emailError={error} />;
    }
    await render(<Profile error="Email unavailable" />);
    const input = host.querySelector("input")!;
    expect(host.querySelector("label")?.control).toBe(input);
    expect(descriptions(input)).toEqual(["Email unavailable"]);
    await render(<Profile />);
    expect(input.value).toBe("owner@example.test");
    expect(descriptions(input)).toEqual([]);
    close();
});

it("shows each service once and exposes removal only for editable selections", async () => {
    const { host, render, close } = mount();
    const items = [{ id: "battery", name: "Battery" }, { id: "screen", name: "Display" }];
    const onChange = vi.fn();
    const field = (disabled: boolean) => <MultiSelectCatalogDropdown id="services" items={items}
        value={items.map(item => item.id)} placeholder="Service types" disabled={disabled} onChange={onChange} />;
    await render(field(false));
    expect(host.textContent?.match(/Battery/g)).toHaveLength(1);
    const remove = host.querySelector<HTMLButtonElement>('[aria-label="Remove Battery"]');
    act(() => remove?.click());
    expect(onChange).toHaveBeenCalledWith(["screen"]);
    await render(field(true));
    expect(host.querySelectorAll("button")).toHaveLength(1);
    expect(host.querySelector("button")?.disabled).toBe(true);
    expect(host.textContent).toBe("Battery, Display");
    close();
});

it("keeps missing-location guidance, validation and the saved location mutually distinct", async () => {
    const { host, render, close } = mount();
    await render(<ListingLocationField />);
    expect(host.textContent).toContain("Business Hub");
    await render(<ListingLocationField error="Location required" />);
    expect(host.textContent).toContain("Location required");
    expect(host.textContent).not.toContain("Business Hub");
    await render(<ListingLocationField display="Vijayawada" />);
    expect(host.querySelector("input")?.readOnly).toBe(true);
    expect(host.querySelector("input")?.value).toBe("Vijayawada");
    expect(host.textContent).not.toMatch(/Fixed|Location required/);
    close();
});
