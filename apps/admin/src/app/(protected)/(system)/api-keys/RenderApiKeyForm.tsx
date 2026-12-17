"use client";
import { Button, Plus, ShieldCheck, Loader2 } from "@esparex/ui";
import { useApiKeysPage } from './UseApiKeysPage';

export function renderApiKeyForm(apiKeysPageState: ReturnType<typeof useApiKeysPage>) {
    const { name, setName, scopes, setScopes, newKey, isMutating, onCreateKey } = apiKeysPageState;
    return (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-foreground">
                <Plus size={16} />
                <h2 className="text-body-lg font-semibold">Create API Key</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
                <input
                    className="rounded-lg border border-input bg-background text-body-lg md:text-body text-foreground placeholder:text-muted-foreground px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    placeholder="Internal integrations"
                    value={name}
                    disabled={isMutating}
                    onChange={(event) => setName(event.target.value)}
                />
                <input
                    className="rounded-lg border border-input bg-background text-body-lg md:text-body text-foreground placeholder:text-muted-foreground px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    placeholder="Scope list, comma separated"
                    value={scopes}
                    disabled={isMutating}
                    onChange={(event) => setScopes(event.target.value)}
                />
                <Button
                    type="button"
                    variant="primary"
                    disabled={isMutating}
                    onClick={() => void onCreateKey()}
                >
                    {isMutating ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />} Create
                </Button>
            </div>
            {newKey && (
                <div className="mt-4 rounded-lg border border-success/20 bg-success/10 p-4 text-body text-success-dark animate-in fade-in slide-in-from-top-2">
                    <div className="font-bold flex items-center gap-2">
                        <ShieldCheck size={16} /> IMPORTANT: Copy this key now!
                    </div>
                    <p className="mt-1 text-tiny opacity-80">We only show it once for security reasons. If lost, you must revoke and create a new one.</p>
                    <div className="mt-2 font-mono break-all bg-white/50 p-2 rounded border border-success/20 select-all">{newKey}</div>
                </div>
            )}
        </div>
    );
}
