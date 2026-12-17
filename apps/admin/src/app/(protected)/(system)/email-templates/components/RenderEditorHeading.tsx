"use client";
import { Input, Label } from "@esparex/ui";
import { useTemplateEditor } from './useTemplateEditor';

export function renderEditorHeading(templateEditorState: NonNullable<ReturnType<typeof useTemplateEditor>>) {
    const { template, subject, setSubject } = templateEditorState;
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <Label htmlFor="template-subject" className="text-caption font-semibold text-foreground">
                    Subject Line *
                </Label>
                <span className="text-tiny text-muted-foreground">
                    {subject.length}/200
                </span>
            </div>
            <Input
                id="template-subject"
                value={subject}
                maxLength={200}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={template.defaultSubject}
                className="text-body-lg md:text-body"
                required
            />
            <p className="text-tiny text-muted-foreground">
                Default: <span className="font-mono text-foreground/80">{template.defaultSubject}</span>
            </p>
        </div>
    );
}
