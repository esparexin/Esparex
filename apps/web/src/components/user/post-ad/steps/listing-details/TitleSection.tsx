"use client";

import { usePostAdFlow, usePostAdAction } from "../../context";
import { Input, Button, FormItem, FieldRoot, FieldLabel, FieldControl, FieldMessage } from "@esparex/ui";
import { Loader2 } from "@esparex/ui";
import { MAX_AD_TITLE_CHARS } from "@esparex/contracts";
import { AdPayload as PostAdFormData } from "@/schemas/adPayload.schema";
import { CharCounter } from "../common/Utils";

export function TitleSection() {
    const { isGeneratingAI, isAiAvailable } = usePostAdFlow();
    const { generateDescription } = usePostAdAction();

    return (
        <section className="space-y-3" aria-labelledby="title-heading">
            <h2 id="title-heading" className="sr-only">Title</h2>
            <FieldRoot<PostAdFormData, "title">
                name="title"
                render={({ field }) => (
                    <FormItem className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <FieldLabel required className="text-small font-medium leading-snug text-foreground-secondary">
                                Ad Title
                            </FieldLabel>
                            {isAiAvailable && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => generateDescription('title')}
                                    disabled={isGeneratingAI !== null}
                                    className="h-7 sm:h-8 px-2.5 sm:px-3 text-caption bg-primary/10 text-link-dark hover:bg-primary/20 rounded-lg font-medium shrink-0"
                                >
                                    {isGeneratingAI === 'title' ? <Loader2 className="w-3 h-3 animate-spin" /> : "AI Title"}
                                </Button>
                            )}
                        </div>
                        <FieldControl animateOnError>
                            <Input
                                {...field}
                                placeholder="e.g. iPhone 13 Pro - Screen issue"
                                maxLength={MAX_AD_TITLE_CHARS}
                                className="h-11 text-body-lg md:text-body font-normal text-foreground placeholder:font-normal placeholder:text-foreground-subtle border-border rounded-xl shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                            />
                        </FieldControl>
                        <div className="flex justify-between items-start mt-1">
                            <FieldMessage />
                            <CharCounter name="title" max={MAX_AD_TITLE_CHARS} />
                        </div>
                    </FormItem>
                )}
            />
        </section>
    );
}
