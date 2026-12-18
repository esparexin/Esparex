"use client";
import { type BroadcastComposerProps, DEFAULT_TOPIC } from './broadcastComposerSupport';

export function renderBroadcastMessage(props: BroadcastComposerProps) {
    const { targetType, setTargetType, targetValue, setTargetValue } = props;
    return (
        <div>
            <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                Audience
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                    type="button"
                    onClick={() => setTargetType("all")}
                    className={`rounded-lg border px-3 py-2 text-caption font-bold transition-all cursor-pointer ${
                        targetType === "all"
                             ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-muted/30 text-foreground-tertiary hover:bg-muted"
                    }`}
                >
                    All Users
                </button>
                <button
                    type="button"
                    onClick={() => {
                        setTargetType("topic");
                        if (!targetValue) setTargetValue(DEFAULT_TOPIC);
                    }}
                    className={`rounded-lg border px-3 py-2 text-caption font-bold transition-all cursor-pointer ${
                        targetType === "topic"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-muted/30 text-foreground-tertiary hover:bg-muted"
                    }`}
                >
                    Device Platform
                </button>
                <button
                    type="button"
                    onClick={() => setTargetType("users")}
                    className={`rounded-lg border px-3 py-2 text-caption font-bold transition-all cursor-pointer ${
                        targetType === "users"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-muted/30 text-foreground-tertiary hover:bg-muted"
                    }`}
                >
                    Specific Users
                </button>
            </div>
        </div>
    );
}
