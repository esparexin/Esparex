"use client";
import { Business } from "@esparex/contracts";
import { ExternalLink, FileText } from "@esparex/ui";
import { resolveBusinessLocationDisplay } from "@/lib/location/display";

export interface BusinessDetailsModalProps {
    business: Business;
    onClose: () => void;
    onApprove: (id: string) => void;
    onReject: (id: string) => void;
    onDelete?: (id: string) => void;
    onModify?: (business: Business) => void;
    onSuspend?: (id: string) => void;
    onActivate?: (id: string) => void;
}

export function prepareBusinessDetails({ business, onClose, onApprove, onReject, onDelete, onModify, onSuspend, onActivate }: BusinessDetailsModalProps) {

    if (!business) return null;

    const idProofTypeLabels = {
        aadhaar: "Aadhaar card",
        pan: "PAN card",
        driving_license: "Driving license",
        voter_id: "Voter ID",
    } as const;
    const selectedIdProofType = business.documents?.find((doc) => doc.type === "id_proof")?.idProofType;
    const idProofTypeLabel = selectedIdProofType ? idProofTypeLabels[selectedIdProofType] ?? null : null;

    const isPdf = (url?: string) => typeof url === "string" && /\.pdf($|[?#])/i.test(url);

    const renderDocumentPreview = (url: string | undefined, alt: string) => {
        if (!url) {
            return <span className="text-foreground-subtle text-caption italic">No document uploaded</span>;
        }

        if (isPdf(url)) {
            return (
                <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-full w-full flex-col items-center justify-center rounded-md border border-dashed border-border bg-card p-4 text-center transition-colors hover:border-primary hover:bg-muted/50"
                >
                    <FileText size={28} className="text-primary" />
                    <span className="mt-3 text-caption font-semibold text-foreground-secondary">Open PDF document</span>
                    <span className="mt-1 inline-flex items-center gap-1 text-tiny font-medium text-primary">
                        <ExternalLink size={12} /> View full file
                    </span>
                </a>
            );
        }

        return (
            <a href={url} target="_blank" rel="noreferrer" className="relative block h-full w-full">
                <img src={url} className="w-full h-full object-cover rounded-md" alt={alt} />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-caption font-bold gap-2">
                    <ExternalLink size={16} /> VIEW FULL
                </div>
            </a>
        );
    };

    const groupedDocs = {
        id_proof: business.documents?.filter(d => d.type === 'id_proof') || [],
        business_proof: business.documents?.filter(d => d.type === 'business_proof') || [],
        certificate: business.documents?.filter(d => d.type === 'certificate') || []
    };

    const trustScore = business.trustScore ?? 0;
    const scoreColor = trustScore > 70 ? 'text-primary' : trustScore > 40 ? 'text-warning' : 'text-destructive';
    const scoreBg = trustScore > 70 ? 'bg-primary/10' : trustScore > 40 ? 'bg-warning/10' : 'bg-destructive/10';
    const preferredLocationDisplay = resolveBusinessLocationDisplay(business);

    return {
        business, onClose, onApprove, onReject, onDelete, onModify, onSuspend, onActivate,
        idProofTypeLabel, renderDocumentPreview, groupedDocs, trustScore, scoreColor, scoreBg,
        preferredLocationDisplay,
    };
}
