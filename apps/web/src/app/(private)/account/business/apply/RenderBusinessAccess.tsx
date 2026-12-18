"use client";
import { Button, Container } from "@esparex/ui";
import { PageSection } from "@/components/layout";
import { Phone } from "@esparex/ui";
import { useBusinessApplication } from './useBusinessApplication';

export function renderBusinessAccess(businessApplicationState: ReturnType<typeof useBusinessApplication>) {
    const { router } = businessApplicationState;
    return (
        <Container variant="md" className="py-8 sm:py-12">
            <PageSection
                variant="bordered"
                className="border-warning/30 bg-warning/10"
                title={
                    <div className="flex items-center gap-2 text-foreground">
                        <Phone className="h-5 w-5 text-warning shrink-0" />
                        <span>Mobile Verification Required</span>
                    </div>
                }
                subtitle="Please verify your phone number via OTP before submitting a business application."
            >
                <Button
                    onClick={() => router.push("/account/profile")}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl mt-2"
                >
                    Verify Mobile Number
                </Button>
            </PageSection>
        </Container>
    );
}
