"use client";
import { Button, Container } from "@esparex/ui";
import { PageSection } from "@/components/layout";
import { CheckCircle2, LayoutDashboard, Wrench } from "@esparex/ui";
import { useBusinessApplication } from './useBusinessApplication';

export function renderBusinessOverview(businessApplicationState: ReturnType<typeof useBusinessApplication>) {
    const { router, businessData } = businessApplicationState;
    return (
        <Container variant="md" className="py-8 sm:py-12 space-y-4">
            <PageSection
                variant="bordered"
                className="border-success/20 bg-success/10"
                title={
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                        <span className="text-h3 font-bold text-foreground">{businessData?.name || "Verified Business"}</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-caption font-semibold text-foreground">
                            Verified
                        </span>
                    </div>
                }
                subtitle="Your business application is approved and active on Esparex."
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <Button
                        onClick={() => router.push("/account/business")}
                        className="h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-2"
                    >
                        <LayoutDashboard className="h-4 w-4" /> Go to Business Hub
                    </Button>
                    <Button
                        onClick={() => router.push("/account/services")}
                        variant="outline"
                        className="h-11 rounded-xl border-border font-semibold gap-2"
                    >
                        <Wrench className="h-4 w-4" /> Manage Services & Parts
                    </Button>
                </div>
            </PageSection>
        </Container>
    );
}
