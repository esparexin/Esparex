'use client';
import { Paperclip, Send, Spinner } from '@esparex/ui';
import { ChatInputAttachmentBanner } from './ChatInputAttachmentBanner';
import { type ChatInputProps, useChatComposer, MAX_LENGTH } from './useChatComposer';

// 5 MB
export function ChatInput(props: ChatInputProps) {
    const chatComposerState = useChatComposer(props);
    const {
        disabled, disabledReason, isSending, selectedFile, setSelectedFile, fileError, uploadProgress,
        text, textareaRef, fileInputRef, handleFileSelect, handleSend, handleKeyDown, handleChange,
        handlePaste, isNearCharLimit,
    } = chatComposerState;

  if (disabled) {
    return (
      <div className="chat-input chat-input--disabled">
        <p className="chat-input__disabled-msg">
          {disabledReason ?? 'This chat is closed'}
        </p>
      </div>
    );
  }

  return (
    <div className="chat-input-shell space-y-2">
      <ChatInputAttachmentBanner
        selectedFile={selectedFile}
        onRemoveFile={() => setSelectedFile(null)}
        fileError={fileError}
        uploadProgress={uploadProgress}
      />

      <div className="chat-input">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => { void handleFileSelect(e); }}
          aria-label="Choose image attachment"
        />
        <button
          type="button"
          className="h-11 w-11 md:h-9 md:w-9 shrink-0 flex items-center justify-center text-foreground-subtle hover:text-foreground-secondary rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach file"
          disabled={isSending}
        >
          <Paperclip className="h-5 w-5" />
        </button>

        <textarea
          ref={textareaRef}
          className="chat-input__textarea"
          placeholder="Type a message…"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          rows={1}
          maxLength={MAX_LENGTH}
          aria-label="Message input"
        />
        <span className={`chat-input__count ${isNearCharLimit ? 'text-warning-dark dark:text-warning font-bold' : ''}`}>
          {text.length}/{MAX_LENGTH}
        </span>
        <button
          type="button"
          className="chat-input__send"
          onClick={() => {
            void handleSend();
          }}
          disabled={(!text.trim() && !selectedFile) || isSending}
          aria-label="Send message"
        >
          {isSending ? (
            <Spinner size="sm" />
          ) : (
            <Send className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
}
