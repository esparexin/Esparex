"use client";
import { CircuitBoard, ShieldCheck, Wrench, Briefcase, Clock } from "@esparex/ui";
import { prepareDescription } from './prepareDescription';

export function renderDescriptionAttributes(prepareDescriptionState: NonNullable<ReturnType<typeof prepareDescription>>) {
    const { ad, isService, isSparePart, serviceListing, serviceTypes } = prepareDescriptionState;
    return (
        <div className="grid grid-cols-2 gap-2.5 pb-3 border-b border-border/60">
            {/* Service Types: rendered as chips (service listings only) */}
            {isService && serviceTypes.length > 0 && (
                <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-2.5 border border-border/60">
                    <Briefcase className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="text-tiny uppercase font-bold text-muted-foreground tracking-wider mb-1">Service Types</p>
                        <div className="flex flex-wrap gap-1.5">
                            {serviceTypes.map((st, idx) => (
                                <span
                                    key={st._id ?? idx}
                                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-tiny font-semibold bg-background text-foreground border border-border shadow-sm"
                                >
                                    {st.name}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {isService && ad.onsiteService !== undefined && (
                <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-2.5 border border-border/60">
                    <Wrench className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-tiny uppercase font-bold text-muted-foreground tracking-wider">Service Mode</p>
                        <p className="text-caption font-bold text-foreground mt-0.5">{ad.onsiteService ? 'Doorstep Service' : 'In-Shop Only'}</p>
                    </div>
                </div>
            )}

            {isService && Boolean(serviceListing.turnaroundTime) && (
                <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-2.5 border border-border/60">
                    <Clock className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-tiny uppercase font-bold text-muted-foreground tracking-wider">Turnaround Time</p>
                        <p className="text-caption font-bold text-foreground mt-0.5">{serviceListing.turnaroundTime}</p>
                    </div>
                </div>
            )}

            {!!ad.warranty && (
                <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-2.5 border border-border/60">
                    <ShieldCheck className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-tiny uppercase font-bold text-muted-foreground tracking-wider">Warranty</p>
                        <p className="text-caption font-bold text-foreground mt-0.5">{String(ad.warranty)}</p>
                    </div>
                </div>
            )}

            {isSparePart && ad.deviceCondition && (
                <div className="flex items-start gap-2 bg-muted/50 rounded-xl p-2.5 border border-border/60">
                    <CircuitBoard className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-tiny uppercase font-bold text-muted-foreground tracking-wider">Condition</p>
                        <p className="text-caption font-bold text-foreground mt-0.5">{ad.deviceCondition === 'power_on' ? 'Power On' : 'Power Off'}</p>
                    </div>
                </div>
            )}
        </div>
    );
}
