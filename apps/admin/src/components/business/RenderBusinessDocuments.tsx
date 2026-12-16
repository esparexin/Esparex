"use client";
import { FileCheck } from "@esparex/ui";
import { prepareBusinessDetails } from './PrepareBusinessDetails';

export function renderBusinessDocuments(prepareBusinessDetailsState: NonNullable<ReturnType<typeof prepareBusinessDetails>>) {
    const { idProofTypeLabel, renderDocumentPreview, groupedDocs } = prepareBusinessDetailsState;
    return (
        <div className="space-y-3">
            <h3 className="font-bold text-foreground flex items-center gap-2">
                <FileCheck size={18} className="text-primary" /> Verification Documents (Versioned)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* ID Proof */}
                <div className="group relative rounded-xl border border-border overflow-hidden bg-muted/30 aspect-[4/3] flex flex-col">
                    <div className="p-3 bg-card border-b border-border flex items-center justify-between">
                        <div className="min-w-0">
                            <span className="text-caption font-bold uppercase text-foreground-secondary">ID Proof</span>
                            {idProofTypeLabel ? (
                                <p className="mt-1 text-tiny font-medium text-foreground-tertiary">{idProofTypeLabel}</p>
                            ) : null}
                        </div>
                        {groupedDocs.id_proof.length > 0 && (
                            <span className="text-tiny px-1.5 py-0.5 rounded bg-muted text-foreground-secondary">v{groupedDocs.id_proof[0]?.version}</span>
                        )}
                    </div>
                    <div className="flex-1 flex items-center justify-center p-4">
                        {groupedDocs.id_proof.length > 0 ? (
                            renderDocumentPreview(groupedDocs.id_proof[0]?.url, "ID Proof")
                        ) : (
                            <span className="text-foreground-subtle text-caption italic">No ID Proof uploaded</span>
                        )}
                    </div>
                </div>

                {/* Business Proof */}
                <div className="group relative rounded-xl border border-border overflow-hidden bg-muted/30 aspect-[4/3] flex flex-col">
                    <div className="p-3 bg-card border-b border-border flex items-center justify-between">
                        <span className="text-caption font-bold text-foreground-secondary uppercase">Business Proof</span>
                        {groupedDocs.business_proof.length > 0 && (
                            <span className="text-tiny px-1.5 py-0.5 rounded bg-muted text-foreground-secondary">v{groupedDocs.business_proof[0]?.version}</span>
                        )}
                    </div>
                    <div className="flex-1 flex items-center justify-center p-4">
                        {groupedDocs.business_proof.length > 0 ? (
                            renderDocumentPreview(groupedDocs.business_proof[0]?.url, "Business Proof")
                        ) : (
                            <span className="text-foreground-subtle text-caption italic">No Business Proof uploaded</span>
                        )}
                    </div>
                </div>

                {/* Certificates */}
                <div className="group relative rounded-xl border border-border overflow-hidden bg-muted/30 aspect-[4/3] flex flex-col">
                    <div className="p-3 bg-card border-b border-border flex items-center justify-between">
                        <span className="text-caption font-bold text-foreground-secondary uppercase">Certificates</span>
                    </div>
                    <div className="flex-1 overflow-hidden p-4">
                        <div className="grid grid-cols-2 gap-2 h-full">
                            {groupedDocs.certificate.length > 0 ? (
                                groupedDocs.certificate.slice(0, 4).map((doc, i) => (
                                    <div key={i} className="h-full">
                                        {renderDocumentPreview(doc.url, `Certificate ${i + 1}`)}
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-2 flex items-center justify-center text-foreground-subtle text-caption italic h-full">
                                    No certificates uploaded
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
