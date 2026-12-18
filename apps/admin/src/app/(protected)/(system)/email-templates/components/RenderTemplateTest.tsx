"use client";
import { Button, Input, Label, Spinner, Send } from "@esparex/ui";
import { useTemplateEditor } from './useTemplateEditor';

export function renderTemplateTest(templateEditorState: NonNullable<ReturnType<typeof useTemplateEditor>>) {
    const { testEmail, setTestEmail, sendingTest, handleTest } = templateEditorState;
    return (
        <div className="border border-border/80 rounded-lg p-3.5 bg-muted/20 space-y-2.5">
            <Label htmlFor="test-recipient" className="text-caption font-semibold text-foreground">
                Dispatch Live Test Email
            </Label>
            <div className="flex gap-2">
                <Input
                    id="test-recipient"
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="admin@esparex.in"
                    className="text-body-lg md:text-body flex-1"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleTest}
                    disabled={sendingTest || !testEmail || !testEmail.includes("@")}
                    className="gap-1.5 text-caption h-9 px-3 flex-shrink-0"
                >
                    {sendingTest ? (
                        <Spinner className="size-[theme(spacing[3.5])] animate-spin" />
                    ) : (
                        <Send className="size-[theme(spacing[3.5])]" />
                    )}
                    <span>Send Test</span>
                </Button>
            </div>
        </div>
    );
}
