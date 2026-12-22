"use client";
import { AlertCircle, Button, CheckCircle2, Input, Loader2, Send, Textarea } from "@esparex/ui";
import { renderBroadcastMessage } from './RenderBroadcastMessage';
import { renderBroadcastTopic } from './RenderBroadcastTopic';
import { renderBroadcastRecipients } from './RenderBroadcastRecipients';
import { type BroadcastComposerProps } from './broadcastComposerSupport';

export function BroadcastComposer(props: BroadcastComposerProps) {
    const { sending, title, setTitle, body, setBody, targetType, actionUrl, setActionUrl, sendAt, setSendAt, handleSend, error, success } = props;

    return (
        <div className="h-fit rounded-xl border border-border bg-card p-6 shadow-sm lg:col-span-1">
            <h2 className="mb-4 flex items-center gap-2 text-body-lg font-bold text-foreground">
                <Send size={20} className="text-primary" />
                Compose Broadcast
            </h2>
            <form onSubmit={handleSend} className="space-y-4">
                {renderBroadcastMessage(props)}

                {targetType === "topic" ? (
                    renderBroadcastTopic(props)
                ) : null}

                {targetType === "users" ? (
                    renderBroadcastRecipients(props)
                ) : null}

                <div>
                    <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                        Notification Title
                    </label>
                    <Input
                        type="text"
                        placeholder="What’s new today?"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        required
                    />
                </div>

                <div>
                    <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                        Message Body
                    </label>
                    <Textarea
                        placeholder="Type your message here..."
                        rows={4}
                        className="resize-none"
                        value={body}
                        onChange={(event) => setBody(event.target.value)}
                        required
                    />
                </div>

                <div>
                    <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                        Action Link
                    </label>
                    <Input
                        type="text"
                        placeholder="/plans or https://example.com/offers"
                        value={actionUrl}
                        onChange={(event) => setActionUrl(event.target.value)}
                    />
                    <p className="mt-1 text-tiny text-foreground-subtle">
                        Optional deep link shown as an Open button in the user notification inbox.
                    </p>
                </div>

                <div>
                    <label className="mb-1 block text-tiny font-bold uppercase tracking-wider text-foreground-tertiary">
                        Schedule For
                    </label>
                    <Input
                        type="datetime-local"
                        value={sendAt}
                        onChange={(event) => setSendAt(event.target.value)}
                    />
                    <p className="mt-1 text-tiny text-foreground-subtle">Leave empty to send immediately.</p>
                </div>

                {error ? (
                    <div role="alert" className="flex items-center gap-1 text-caption text-destructive">
                        <AlertCircle size={14} /> {error}
                    </div>
                ) : null}
                {success ? (
                    <div role="status" className="flex items-center gap-1 text-caption text-success">
                        <CheckCircle2 size={14} /> {success}
                    </div>
                ) : null}

                <Button
                    type="submit"
                    disabled={sending}
                    className="w-full font-bold shadow-lg shadow-primary/20"
                >
                    {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                    {sending ? "Sending..." : sendAt ? "Schedule Broadcast" : "Send Broadcast"}
                </Button>
            </form>
        </div>
    );
}
