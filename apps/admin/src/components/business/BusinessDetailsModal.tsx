"use client";
import { Dialog, DialogContent } from "@esparex/ui";
import { Building2, FileText } from "@esparex/ui";
import { type BusinessDetailsModalProps, prepareBusinessDetails } from './PrepareBusinessDetails';
import { renderBusinessIdentity } from './RenderBusinessIdentity';
import { renderBusinessContact } from './RenderBusinessContact';
import { renderBusinessDocuments } from './RenderBusinessDocuments';
import { renderBusinessActions } from './RenderBusinessActions';

export function BusinessDetailsModal(props: BusinessDetailsModalProps) {
    const prepareBusinessDetailsState = prepareBusinessDetails(props);
    if (!prepareBusinessDetailsState) return null;
    const { business, onClose } = prepareBusinessDetailsState;

    return (
        <Dialog open={Boolean(business)} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl p-0 flex flex-col" hideClose>
                {/* Header */}
                {renderBusinessIdentity(prepareBusinessDetailsState)}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar space-y-6">
                    {/* Basic Info Grid — single row, each card full-width on mobile */}
                    {renderBusinessContact(prepareBusinessDetailsState)}

                    {/* Description */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground flex items-center gap-2">
                            <FileText size={18} className="text-primary" /> Description
                        </h3>
                        <p className="text-foreground-secondary text-body leading-relaxed bg-muted/30 p-4 rounded-xl border border-border">
                            {business.description || "No description provided."}
                        </p>
                    </div>

                    {/* Verification Documents */}
                    {renderBusinessDocuments(prepareBusinessDetailsState)}

                    {/* Shop Images */}
                    <div className="space-y-3">
                        <h3 className="font-bold text-foreground flex items-center gap-2">
                            <Building2 size={18} className="text-primary" /> Shop Images
                        </h3>
                        <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                            {(business.images || []).map((url, i) => (
                                <a key={i} href={url} target="_blank" className="shrink-0 w-48 h-32 rounded-xl overflow-hidden border border-border hover:border-primary transition-colors" rel="noreferrer">
                                    <img src={url} className="w-full h-full object-cover" alt={`Shop ${i + 1}`} />
                                </a>
                            ))}
                            {(!business.images || business.images.length === 0) && <span className="text-foreground-subtle text-body italic py-4">No images provided</span>}
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                {renderBusinessActions(prepareBusinessDetailsState)}
            </DialogContent>
        </Dialog>
    );
}
