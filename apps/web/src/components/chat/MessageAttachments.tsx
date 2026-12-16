'use client';
import type { ChatAttachment } from "@esparex/contracts";
function formatFileSize(bytes?: number): string | null {
  if (!bytes || Number.isNaN(bytes)) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildAttachmentKindLabel(attachment: ChatAttachment): string {
  if (attachment.mimeType === 'application/pdf') return 'PDF';
  if (attachment.mimeType.toLowerCase().startsWith('video/')) return 'Video';
  return 'Attachment';
}

function buildAttachmentIcon(attachment: ChatAttachment): string {
  if (attachment.mimeType === 'application/pdf') return '📄';
  if (attachment.mimeType.toLowerCase().startsWith('video/')) return '🎞️';
  return '📎';
}

export function renderMessageAttachments({
  imageAttachments, fileAttachments, openLightbox,
}: {
  imageAttachments: ChatAttachment[];
  fileAttachments: ChatAttachment[];
  openLightbox: (index: number) => void;
}) {
  return (
    <div className="chat-bubble__attachments">
      {imageAttachments.length > 0 && (
        <div
          className={`chat-bubble__image-grid chat-bubble__image-grid--${Math.min(imageAttachments.length, 4)}`}
        >
          {imageAttachments.map((attachment, index) => {
            if (attachment.status === 'rejected') {
              return (
                <div
                  key={`${attachment.url}-${index}`}
                  className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg text-caption text-destructive font-medium flex items-center gap-2"
                  role="alert"
                >
                  <span>🔒</span>
                  <span>Attachment removed for security reasons</span>
                </div>
              );
            }

            const imgSrc = attachment.displayUrl || attachment.thumbnailUrl || attachment.url;
            return (
              <button
                key={`${attachment.url}-${index}`}
                type="button"
                className="chat-bubble__image-button"
                onClick={() => openLightbox(index)}
                aria-label={`Open image attachment ${index + 1}`}
              >
                <img
                  src={imgSrc}
                  alt={attachment.name ?? `Attachment ${index + 1}`}
                  className="chat-bubble__image"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}

      {fileAttachments.length > 0 && (
        <div className="chat-bubble__files">
          {fileAttachments.map((attachment, index) => {
            const kindLabel = buildAttachmentKindLabel(attachment);
            const sizeLabel = formatFileSize(attachment.size);
            return (
              <a
                key={`${attachment.url}-${index}`}
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="chat-bubble__file"
              >
                <span className="chat-bubble__file-icon" aria-hidden>
                  {buildAttachmentIcon(attachment)}
                </span>
                <span className="chat-bubble__file-meta">
                  <span className="chat-bubble__file-name">
                    {attachment.name?.trim() || kindLabel}
                  </span>
                  <span className="chat-bubble__file-kind">
                    {kindLabel}
                    {sizeLabel ? ` · ${sizeLabel}` : ''}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
