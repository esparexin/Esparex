import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@esparex/ui";
import type { FaqCategory } from "./marketplaceQuestions";

export function FaqSections({ categories }: { categories: FaqCategory[] }) {
    return (
        <div className="flex flex-col gap-8">
            {categories.map(category => (
                <section key={category.id} id={category.id} className="scroll-mt-20">
                    <div className="flex items-start gap-3 mb-3">
                        <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                            <category.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-h3 font-bold text-foreground">{category.title}</h2>
                            <p className="text-caption text-foreground-secondary">{category.description}</p>
                        </div>
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-2 sm:p-4 shadow-sm">
                        <Accordion type="single" collapsible className="w-full">
                            {category.items.map(faq => (
                                <AccordionItem value={faq.id} key={faq.id} className="border-border">
                                    <AccordionTrigger className="text-left text-body font-semibold text-foreground py-3.5 hover:text-primary hover:no-underline">
                                        {faq.question}
                                    </AccordionTrigger>
                                    <AccordionContent className="text-foreground-secondary leading-relaxed text-caption pb-4">
                                        {faq.answer}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                </section>
            ))}
        </div>
    );
}
