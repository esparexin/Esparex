'use client';
import { MoreVertical, zIndexStyle } from "@esparex/ui";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@esparex/ui";
import { BlockChatDialog } from './BlockChatDialog';
import { ReportChatDialog } from './ReportChatDialog';
import { HideChatDialog } from './HideChatDialog';
import { useChatActionsMenuModel, REPORT_REASONS } from './useChatActionsMenuModel';

export function ChatActionsMenu(...args: Parameters<typeof useChatActionsMenuModel>) {
    const chatActionsMenuModelState = useChatActionsMenuModel(...args);
    const {
        isArchived, modal, setModal, reportReason, setReportReason, reportDesc, setReportDesc,
        isSubmitting, feedback, setFeedback, handleBlock, handleReport, handleHide, handleRestore,
    } = chatActionsMenuModelState;

  return (
    <div className="relative flex-shrink-0 ml-1">
      {/* Action feedback popup */}
      {feedback && (
        <div className="chat-actions__feedback" role="status">
          {feedback}
          <button onClick={() => setFeedback(null)} aria-label="Dismiss">✕</button>
        </div>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="chat-actions__trigger"
            aria-label="Conversation options"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={4} style={zIndexStyle("dropdown")} className="w-44">
          {isArchived ? (
            <DropdownMenuItem onClick={() => void handleRestore()}>
              ↩ Restore to inbox
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => setModal('hide')}>
              📦 Archive / Hide
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => setModal('block')}
            className="text-destructive focus:text-foreground focus:bg-destructive/10"
          >
            🚫 Block User
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setModal('report')}>
            ⚑ Report
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <BlockChatDialog
        open={modal === 'block'}
        isSubmitting={isSubmitting}
        onCancel={() => setModal(null)}
        onConfirm={handleBlock}
      />

      <ReportChatDialog
        open={modal === 'report'}
        isSubmitting={isSubmitting}
        reportReason={reportReason}
        reportDesc={reportDesc}
        reasons={REPORT_REASONS}
        onReasonChange={setReportReason}
        onDescriptionChange={setReportDesc}
        onCancel={() => setModal(null)}
        onSubmit={handleReport}
      />

      <HideChatDialog
        open={modal === 'hide'}
        isSubmitting={isSubmitting}
        onCancel={() => setModal(null)}
        onConfirm={handleHide}
      />
    </div>
  );
}
