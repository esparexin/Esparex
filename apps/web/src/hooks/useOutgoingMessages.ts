'use client';
import { useCallback } from 'react';
import { chatApi } from "@/lib/api/chatApi";
import { dispatchChatInboxUpdated } from '@/lib/chatEvents';
import { uploadChatAttachment } from '@/lib/chat/chatAttachmentUpload';
import type { IMessageDTO } from "@esparex/contracts";
import { useConversationHistory } from './useConversationHistory';

export function useOutgoingMessages(conversationHistoryState: ReturnType<typeof useConversationHistory>) {
    const {
        conversationId, currentUserId, messages, setMessages, setIsSending, setError,
        latestCreatedAtRef,
    } = conversationHistoryState;

  /* Send a new message with optimistic UI rendering */
  const sendMessage = useCallback(
    async (text: string, attachmentFile?: File) => {
      const trimmed = text.trim();
      if (!trimmed && !attachmentFile) return false;

      const tempId = `temp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const nowIso = new Date().toISOString();

      const optimisticMsg: IMessageDTO = {
        id: tempId,
        tempId,
        conversationId,
        senderId: currentUserId,
        text: trimmed,
        deliveryStatus: 'sending',
        createdAt: nowIso,
        attachments: attachmentFile
          ? [
              {
                url: URL.createObjectURL(attachmentFile),
                displayUrl: URL.createObjectURL(attachmentFile),
                mimeType: attachmentFile.type,
                size: attachmentFile.size,
                name: attachmentFile.name,
                status: 'available' as const,
              },
            ]
          : undefined,
      };

      setMessages((prev) => [...prev, optimisticMsg]);
      setIsSending(true);
      setError(null);

      try {
        const attachments = attachmentFile
          ? await uploadChatAttachment(conversationId, attachmentFile)
          : undefined;

        const res = await chatApi.send({ conversationId, text: trimmed, attachments });
        const confirmed: IMessageDTO = {
          ...res.message,
          deliveryStatus: res.message.readAt ? 'read' : 'sent',
        };

        setMessages((prev) => {
          // If socket already replaced or added the message with confirmed ID, remove any leftover temp entry
          const alreadyHasConfirmed = prev.some((m) => m.id === confirmed.id && m.id !== tempId);
          if (alreadyHasConfirmed) {
            return prev.filter((m) => m.id !== tempId && m.tempId !== tempId);
          }
          return prev.map((m) => (m.id === tempId || m.tempId === tempId ? confirmed : m));
        });
        latestCreatedAtRef.current = confirmed.createdAt;
        dispatchChatInboxUpdated();
        return true;
      } catch (err) {
        const errorMessage = err instanceof Error && err.message
          ? err.message
          : 'Failed to send message';

        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId || m.tempId === tempId
              ? { ...m, deliveryStatus: 'failed' }
              : m
          )
        );
        setError(errorMessage);
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [latestCreatedAtRef, setError, setIsSending, setMessages, conversationId, currentUserId]
  );

  /* Retry a failed message */
  const retryFailedMessage = useCallback(
    async (tempId: string) => {
      const failedMsg = messages.find((m) => m.id === tempId || m.tempId === tempId);
      if (!failedMsg || failedMsg.deliveryStatus !== 'failed') return false;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId || m.tempId === tempId
            ? { ...m, deliveryStatus: 'sending' }
            : m
        )
      );

      try {
        const res = await chatApi.send({
          conversationId,
          text: failedMsg.text,
          attachments: failedMsg.attachments,
        });
        const confirmed: IMessageDTO = {
          ...res.message,
          deliveryStatus: res.message.readAt ? 'read' : 'sent',
        };

        setMessages((prev) =>
          prev.map((m) => (m.id === tempId || m.tempId === tempId ? confirmed : m))
        );
        latestCreatedAtRef.current = confirmed.createdAt;
        dispatchChatInboxUpdated();
        return true;
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId || m.tempId === tempId
              ? { ...m, deliveryStatus: 'failed' }
              : m
          )
        );
        return false;
      }
    },
    [latestCreatedAtRef, setMessages, conversationId, messages]
  );

    return { sendMessage, retryFailedMessage };
}
