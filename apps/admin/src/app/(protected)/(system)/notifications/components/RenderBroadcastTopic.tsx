"use client";
import { ADMIN_NOTIFICATION_TOPIC_OPTIONS } from "@esparex/contracts";
import { type BroadcastComposerProps } from './broadcastComposerSupport';

export function renderBroadcastTopic(props: BroadcastComposerProps) {
    const { targetValue, setTargetValue } = props;
    return (
        <div>
            <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                Platform Audience
            </label>
            <select
                className="w-full rounded-lg border border-input bg-background px-4 py-2 text-body-lg md:text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                value={targetValue}
                onChange={(event) => setTargetValue(event.target.value)}
                required
            >
                {ADMIN_NOTIFICATION_TOPIC_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            <p className="mt-1 text-tiny text-foreground-subtle">
                Platform audiences are device-platform segments with registered push tokens, not location or seller segments.
            </p>
        </div>
    );
}
