import { Field } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { Textarea } from "@esparex/ui";
import { TEXT_LIMITS, type User } from "@esparex/contracts";
import { cn } from "@/lib/utils";
import { type StepBaseProps } from "./types";

interface StepBasicDetailsProps extends StepBaseProps {
    user: User | null;
}

export function StepBasicDetails({
    formData,
    setFormData,
}: StepBasicDetailsProps) {
    return (
        <div className="space-y-3.5">
            <div className="grid gap-3 md:grid-cols-2">
                <Field id="reg-business-name"
                    label="Business name"
                    labelClassName="text-body font-semibold text-foreground-secondary"
                    required
                    error={formData.errors?.name}
                    headerExtra={
                        <span className={cn("text-tiny font-normal tabular-nums", formData.name.length > TEXT_LIMITS.BUSINESS_NAME.MAX ? "text-destructive" : "text-foreground-subtle")}>
                            {formData.name.length}/{TEXT_LIMITS.BUSINESS_NAME.MAX}
                        </span>
                    }
                    className="space-y-1.5"
                >
                    <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Tech Repair Solutions"
                        maxLength={TEXT_LIMITS.BUSINESS_NAME.MAX}
                        className="h-11 rounded-xl text-body-lg md:text-body font-normal placeholder:text-foreground-subtle border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                        aria-invalid={Boolean(formData.errors?.name)}
                    />
                </Field>

                <Field id="reg-email"
                    label="Business email"
                    labelClassName="text-body font-semibold text-foreground-secondary"
                    required
                    error={formData.errors?.email}
                    className="space-y-1.5"
                >
                    <Input
                        type="email"
                        autoComplete="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="business@example.com"
                        className="h-11 rounded-xl text-body-lg md:text-body font-normal placeholder:text-foreground-subtle border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                        aria-invalid={Boolean(formData.errors?.email)}
                    />
                </Field>
            </div>

            <Field id="reg-business-desc"
                label="About your business"
                labelClassName="text-body font-semibold text-foreground-secondary"
                required
                error={formData.errors?.description}
                headerExtra={
                    <span className={cn("text-tiny font-normal tabular-nums", formData.description.length > 2000 ? "text-destructive" : "text-foreground-subtle")}>
                        {formData.description.length}/2000
                    </span>
                }
                className="space-y-1.5"
            >
                <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value.slice(0, 2000) })}
                    placeholder="Describe your business, specialties, and services..."
                    maxLength={2000}
                    className="min-h-[84px] sm:min-h-[92px] rounded-xl text-body-lg md:text-body font-normal leading-relaxed placeholder:text-foreground-subtle border-border bg-card shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary resize-none p-3"
                    aria-invalid={Boolean(formData.errors?.description)}
                />
            </Field>
        </div>
    );
}
