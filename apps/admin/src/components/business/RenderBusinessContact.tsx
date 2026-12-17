"use client";
import { Mail, Phone, MapPin, Globe } from "@esparex/ui";
import { prepareBusinessDetails } from './PrepareBusinessDetails';

export function renderBusinessContact(prepareBusinessDetailsState: NonNullable<ReturnType<typeof prepareBusinessDetails>>) {
    const { business, preferredLocationDisplay } = prepareBusinessDetailsState;
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-muted/30 border border-border">
                <div className="text-tiny font-bold text-foreground-subtle uppercase tracking-widest mb-2">Contact</div>
                <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-body text-foreground-secondary min-w-0">
                        <Mail size={13} className="text-primary shrink-0" />
                        <span className="truncate text-caption">{business.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-body text-foreground-secondary">
                        <Phone size={13} className="text-primary shrink-0" />
                        <span className="text-caption">{business.mobile}</span>
                    </div>
                    {business.website && (
                        <div className="flex items-center gap-2 text-body text-foreground-secondary min-w-0">
                            <Globe size={13} className="text-primary shrink-0" />
                            <span className="truncate text-caption">{business.website}</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="p-3 rounded-xl bg-muted/30 border border-border">
                <div className="text-tiny font-bold text-foreground-subtle uppercase tracking-widest mb-2">Identifiers</div>
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-caption text-foreground-secondary">GST</span>
                        <span className="font-mono text-tiny bg-card px-2 py-0.5 rounded border border-border truncate max-w-[100px]">
                            {business.gstNumber || 'N/A'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-caption text-foreground-secondary">Reg No</span>
                        <span className="font-mono text-tiny bg-card px-2 py-0.5 rounded border border-border truncate max-w-[100px]">
                            {business.registrationNumber || 'N/A'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="p-3 rounded-xl bg-muted/30 border border-border">
                <div className="text-tiny font-bold text-foreground-subtle uppercase tracking-widest mb-2">Location</div>
                <div className="flex gap-2">
                    <MapPin size={13} className="text-primary shrink-0 mt-0.5" />
                    <span className="text-caption text-foreground-secondary leading-snug">
                        {preferredLocationDisplay || "Location not available"}
                    </span>
                </div>
            </div>
        </div>
    );
}
