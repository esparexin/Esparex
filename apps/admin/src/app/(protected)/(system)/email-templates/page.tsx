"use client";
import { Button, RefreshCw } from "@esparex/ui";
import { AdminModuleTabs } from "@/components/layout/AdminModuleTabs";
import { AdminPageShell } from "@/components/layout/AdminPageShell";
import { notificationsTabs } from "@/components/layout/adminModuleTabSets";
import { EmailTemplatePreviewModal } from "./components/EmailTemplatePreviewModal";
import { EmailTemplateEditorModal } from "./components/EmailTemplateEditorModal";
import { useEmailTemplates } from './useEmailTemplates';
import { renderTemplateLibrary } from './RenderTemplateLibrary';

export default function EmailTemplatesPage() {
    const emailTemplatesState = useEmailTemplates();
    const {
        loading, refreshing, loadTemplates, updateTemplate, resetTemplate, getPreview, sendTestEmail,
        previewingTemplate, setPreviewingTemplate, editingTemplate, setEditingTemplate,
    } = emailTemplatesState;

    return (
        <AdminPageShell
            title="Email Templates"
            description="Preview and customize canonical system and transactional email templates across the Esparex platform."
            tabs={<AdminModuleTabs tabs={notificationsTabs} />}
            actions={
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void loadTemplates(true)}
                    disabled={refreshing || loading}
                    className="h-8 px-3 text-caption gap-1.5"
                    aria-label="Refresh email templates"
                >
                    <RefreshCw className={`size-[theme(spacing[3.5])] ${refreshing ? "animate-spin" : ""}`} />
                    <span className="hidden sm:inline">Refresh</span>
                </Button>
            }
        >
            {renderTemplateLibrary(emailTemplatesState)}

            {/* Preview Modal */}
            <EmailTemplatePreviewModal
                template={previewingTemplate}
                isOpen={Boolean(previewingTemplate)}
                onClose={() => setPreviewingTemplate(null)}
                onGetPreview={getPreview}
            />

            {/* Editor Modal */}
            <EmailTemplateEditorModal
                template={editingTemplate}
                isOpen={Boolean(editingTemplate)}
                onClose={() => setEditingTemplate(null)}
                onSave={updateTemplate}
                onReset={resetTemplate}
                onSendTest={sendTestEmail}
            />
        </AdminPageShell>
    );
}
