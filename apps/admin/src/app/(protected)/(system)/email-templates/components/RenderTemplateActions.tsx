"use client";
import { Button, DialogFooter, Spinner, RotateCcw } from "@esparex/ui";
import { useTemplateEditor } from './useTemplateEditor';

export function renderTemplateActions(templateEditorState: NonNullable<ReturnType<typeof useTemplateEditor>>) {
    const { template, onClose, saving, resetting, handleReset } = templateEditorState;
    return (
        <DialogFooter className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2">
            {template.isCustomized ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                    disabled={resetting || saving}
                    className="text-destructive hover:bg-destructive/10 gap-1.5 text-caption w-full sm:w-auto"
                >
                    {resetting ? (
                        <Spinner className="size-[theme(spacing[3.5])] animate-spin" />
                    ) : (
                        <RotateCcw className="size-[theme(spacing[3.5])]" />
                    )}
                    <span>Restore System Defaults</span>
                </Button>
            ) : (
                <div />
            )}

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onClose}
                    disabled={saving || resetting}
                    className="text-caption"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={saving || resetting}
                    className="text-caption gap-1.5"
                >
                    {saving && <Spinner className="size-[theme(spacing[3.5])] animate-spin" />}
                    <span>Save Customization</span>
                </Button>
            </div>
        </DialogFooter>
    );
}
