"use client";
import { RefreshCcw, Search, Button } from "@esparex/ui";
import { AdminPageShell, AdminPagination } from "@/components/layout/AdminPageShell";
import { ADMIN_UI_ROUTES } from "@/lib/adminUiRoutes";
import { AdminChatTable } from "./components/AdminChatTable";
import { MuteConversationDialog } from "./components/MuteConversationDialog";
import { useAdminChatViewModel, FILTER_OPTIONS } from './UseAdminChatViewModel';

export default function AdminChatView() {
    const adminChatViewModelState = useAdminChatViewModel();
    const {
        router, filter, page, searchInput, setSearchInput, items, total, isLoading, error, mutingChat,
        setMutingChat, muteReason, setMuteReason, isMuting, replaceQueryState, refresh, handleMute,
        handleExport, totalPages,
    } = adminChatViewModelState;

  return (
    <AdminPageShell
      headerVariant="compact"
      title="Chat Moderation"
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refresh}
          className="gap-2 text-body font-medium text-foreground-secondary hover:bg-muted/50 cursor-pointer"
        >
          <RefreshCcw size={14} /> Refresh
        </Button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => replaceQueryState({ filter: option.value !== "all" ? option.value : null, page: null })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-caption font-medium transition-colors cursor-pointer ${
                filter === option.value
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground-secondary hover:bg-muted/50"
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
          <div className="relative ml-auto">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-subtle" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  replaceQueryState({ q: searchInput || null, search: null, page: null });
                }
              }}
              placeholder="Search buyer, seller, ad, or conversation ID"
              className="rounded-lg border border-input bg-background py-1.5 pl-7 pr-3 text-body text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-body text-destructive">
            {error}
          </div>
        )}

        <AdminChatTable
          items={items}
          isLoading={isLoading}
          onLocate={(id) => void router.push(ADMIN_UI_ROUTES.chat({ q: id }))}
          onMute={(conv) => { setMuteReason(""); setMutingChat(conv); }}
          onExport={handleExport}
        />

        <AdminPagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={20}
          onPageChange={(nextPage) => replaceQueryState({ page: nextPage > 1 ? nextPage : null })}
        />
      </div>

      <MuteConversationDialog
        chat={mutingChat}
        reason={muteReason}
        isMuting={isMuting}
        onReasonChange={setMuteReason}
        onClose={() => setMutingChat(null)}
        onConfirm={handleMute}
      />
    </AdminPageShell>
  );
}
