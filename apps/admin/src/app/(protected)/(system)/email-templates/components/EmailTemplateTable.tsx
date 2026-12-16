"use client";
import { Card } from "@esparex/ui";
import { renderTemplateRows } from './RenderTemplateRows';
import { type EmailTemplateTableProps } from './emailTemplateTableSupport';

export function EmailTemplateTable(props: EmailTemplateTableProps) {
    const { templates } = props;

    if (templates.length === 0) {
        return (
            <Card className="p-12 text-center border-dashed border-border bg-card/40">
                <div className="flex flex-col items-center justify-center space-y-2">
                    <p className="text-body font-medium text-foreground">No email templates match the current filter</p>
                    <p className="text-caption text-muted-foreground">Try clearing the search query or changing the category filter.</p>
                </div>
            </Card>
        );
    }

    return (
        <Card className="border border-border overflow-hidden bg-card/60">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-caption">
                    <thead>
                        <tr className="border-b border-border bg-muted/40 font-semibold text-muted-foreground">
                            <th className="py-3 px-4">Template</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4 hidden md:table-cell">Trigger Event</th>
                            <th className="py-3 px-4 hidden lg:table-cell">Active Subject</th>
                            <th className="py-3 px-4 text-center">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    {renderTemplateRows(props)}
                </table>
            </div>
        </Card>
    );
}
