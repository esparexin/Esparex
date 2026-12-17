"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Badge, Input, Textarea, Label } from "@esparex/ui";
import { type EmailTemplateEditorModalProps, useTemplateEditor } from './useTemplateEditor';
import { renderEditorHeading } from './RenderEditorHeading';
import { renderTemplateTest } from './RenderTemplateTest';
import { renderTemplateActions } from './RenderTemplateActions';

export function EmailTemplateEditorModal(props: EmailTemplateEditorModalProps) {
    const templateEditorState = useTemplateEditor(props);
    if (!templateEditorState) return null;
    const {
        template, isOpen, onClose, customHeadline, setCustomHeadline, customNote, setCustomNote,
        handleCopyVariable, handleSave,
    } = templateEditorState;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
                <DialogHeader className="p-5 border-b border-border bg-card/60 flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <DialogTitle className="text-body-lg font-semibold text-foreground">
                            Customize: {template.name}
                        </DialogTitle>
                        <Badge variant="secondary" className="text-caption uppercase">
                            {template.category}
                        </Badge>
                    </div>
                    <DialogDescription className="text-caption text-muted-foreground mt-1">
                        Configure custom subject lines, headline overlays, and footer notes for this email template.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* Trigger hint */}
                    <div className="bg-muted/40 border border-border rounded-lg p-3 text-caption text-muted-foreground">
                        <span className="font-semibold text-foreground">Trigger Event:</span> {template.trigger}
                    </div>

                    {/* Subject Line Input */}
                    {renderEditorHeading(templateEditorState)}

                    {/* Available Template Variables */}
                    {template.variables && template.variables.length > 0 && (
                        <div className="space-y-2">
                            <Label className="text-caption font-semibold text-foreground">
                                Available Dynamic Variables (Click to copy)
                            </Label>
                            <div className="flex flex-wrap gap-1.5 p-2.5 bg-muted/30 border border-border rounded-lg">
                                {template.variables.map((v) => (
                                    <button
                                        key={v.name}
                                        type="button"
                                        onClick={() => handleCopyVariable(v.name)}
                                        title={`${v.description} (Example: ${v.example})`}
                                        className="text-caption font-mono bg-background hover:bg-primary/10 hover:border-primary/40 border border-border px-2 py-1 rounded transition-colors text-foreground cursor-pointer"
                                    >
                                        &#123;&#123;{v.name}&#125;&#125;
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Optional Custom Headline */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="template-headline" className="text-caption font-semibold text-foreground">
                                Custom Primary Headline (Optional)
                            </Label>
                            <span className="text-tiny text-muted-foreground">
                                {customHeadline.length}/200
                            </span>
                        </div>
                        <Input
                            id="template-headline"
                            value={customHeadline}
                            maxLength={200}
                            onChange={(e) => setCustomHeadline(e.target.value)}
                            placeholder="Leave empty to use system default headline"
                            className="text-body-lg md:text-body"
                        />
                    </div>

                    {/* Optional Custom Note */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="template-note" className="text-caption font-semibold text-foreground">
                                Custom Body / Footer Note (Optional)
                            </Label>
                            <span className="text-tiny text-muted-foreground">
                                {customNote.length}/500
                            </span>
                        </div>
                        <Textarea
                            id="template-note"
                            value={customNote}
                            maxLength={500}
                            rows={3}
                            onChange={(e) => setCustomNote(e.target.value)}
                            placeholder="Leave empty to use system default note"
                            className="text-body-lg md:text-body"
                        />
                    </div>

                    {/* Send Test Section */}
                    {renderTemplateTest(templateEditorState)}

                    {/* Dialog Footer Actions */}
                    {renderTemplateActions(templateEditorState)}
                </form>
            </DialogContent>
        </Dialog>
    );
}
