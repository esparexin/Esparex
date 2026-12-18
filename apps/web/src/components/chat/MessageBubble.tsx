'use client';
import { useState } from 'react';
import type { ChatAttachment, IMessageDTO } from "@esparex/contracts";
import { ChatImageLightbox } from './ChatImageLightbox';
import { formatAppTime } from '@/lib/formatters';
import { renderMessageAttachments } from './MessageAttachments';

interface MessageBubbleProps {
  message: IMessageDTO;
  isOwn: boolean;
  onRetry?: (tempId: string) => void;
}

function formatTime(iso: string): string {
  return formatAppTime(iso);
}

function isImageAttachment(attachment: ChatAttachment): boolean {
  return attachment.mimeType.toLowerCase().startsWith('image/');
}

export function MessageBubble({ message, isOwn, onRetry }: MessageBubbleProps) {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (message.isSystemMessage) {
    return (
      <div className="chat-system-msg">
        <span>⚠️ {message.text}</span>
      </div>
    );
  }

  const attachments = message.attachments ?? [];
  const imageAttachments = attachments.filter(isImageAttachment);
  const fileAttachments = attachments.filter((attachment) => !isImageAttachment(attachment));
  const hasText = message.text.trim().length > 0;
  const status = message.deliveryStatus || (message.readAt ? 'read' : 'sent');

  const openLightbox = (index: number) => {
    setActiveImageIndex(index);
    setIsLightboxOpen(true);
  };

  const handleRetryClick = () => {
    if (onRetry && (message.tempId || message.id)) {
      onRetry(message.tempId || message.id);
    }
  };

  return (
    <div className={`chat-bubble-wrapper ${isOwn ? 'own' : 'other'}`}>
      <div
        className={[
          'chat-bubble',
          isOwn ? 'chat-bubble--own' : 'chat-bubble--other',
          !hasText && attachments.length > 0 ? 'chat-bubble--media-only' : '',
          status === 'failed' ? 'border border-destructive/40 bg-destructive/5' : '',
        ].join(' ')}
      >
        {hasText && <p className="chat-bubble__text">{message.text}</p>}

        {attachments.length > 0 && (
          renderMessageAttachments({ imageAttachments, fileAttachments, openLightbox })
        )}
        <div className="chat-bubble__footer flex items-center gap-1.5 justify-end">
          <span className="chat-bubble__time">{formatTime(message.createdAt)}</span>
          {isOwn && (
            <>
              {status === 'sending' && (
                <span
                  className="chat-bubble__receipt text-muted-foreground animate-pulse text-tiny"
                  title="Sending message..."
                  aria-label="Sending message"
                >
                  🕒
                </span>
              )}
              {status === 'sent' && (
                <span
                  className="chat-bubble__receipt text-muted-foreground text-tiny"
                  title="Sent"
                  aria-label="Sent"
                >
                  ✓
                </span>
              )}
              {status === 'read' && (
                <span
                  className="chat-bubble__receipt chat-bubble__receipt--read text-success-dark dark:text-success font-bold text-tiny"
                  title={message.readAt ? `Read ${formatTime(message.readAt)}` : 'Read'}
                  aria-label="Read"
                >
                  ✓✓
                </span>
              )}
              {status === 'failed' && (
                <div className="flex items-center gap-1">
                  <span className="text-destructive font-bold text-tiny" title="Failed to send">
                    ⚠️ Failed
                  </span>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={handleRetryClick}
                      className="text-tiny text-primary underline hover:text-primary/80 font-bold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded px-0.5"
                      aria-label="Retry sending message"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {imageAttachments.length > 0 && (
        <ChatImageLightbox
          images={imageAttachments}
          open={isLightboxOpen}
          initialIndex={activeImageIndex}
          onOpenChange={setIsLightboxOpen}
        />
      )}
    </div>
  );
}
