'use client';
import { useState } from 'react';
import { useChatActions } from '@/hooks/useChatActions';
import { CHAT_REPORT_REASON } from "@esparex/contracts";
import { ChatReportReasonValue } from "@esparex/contracts";

interface ChatActionsMenuProps {
  conversationId: string;
  isArchived?: boolean;
  onActionComplete: (action: 'block' | 'hide' | 'restore') => void;
}

export const REPORT_REASONS = [
  { value: CHAT_REPORT_REASON.SPAM,  label: 'Spam or unsolicited messages' },
  { value: CHAT_REPORT_REASON.SCAM,  label: 'Scam or fraud attempt' },
  { value: CHAT_REPORT_REASON.ABUSE, label: 'Harassment or abuse' },
  { value: CHAT_REPORT_REASON.FAKE,  label: 'Fake listing or identity' },
  { value: CHAT_REPORT_REASON.OTHER, label: 'Other' },
];

export function useChatActionsMenuModel({ conversationId, isArchived = false, onActionComplete }: ChatActionsMenuProps) {

  const [modal, setModal] = useState<null | 'block' | 'report' | 'hide'>(null);
  const [reportReason, setReportReason] = useState<ChatReportReasonValue>(REPORT_REASONS[0]!.value);
  const [reportDesc, setReportDesc] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { block, hide, unhide, report } = useChatActions({ conversationId });

  const handleBlock = async () => {
    setIsSubmitting(true);
    try {
      await block();
      setFeedback('User blocked. This chat is now read-only.');
      setModal(null);
      onActionComplete('block');
    } catch {
      setModal(null);
      setFeedback('Failed to block. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReport = async () => {
    setIsSubmitting(true);
    try {
      await report({
        reason: reportReason,
        description: reportDesc.trim() || undefined,
      });
      setFeedback('Report submitted. Our team will review within 24 hours.');
      setModal(null);
      setReportDesc('');
    } catch {
      setFeedback('Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHide = async () => {
    setIsSubmitting(true);
    try {
      await hide();
      setFeedback('Conversation hidden from your inbox.');
      setModal(null);
      onActionComplete('hide');
    } catch {
      setModal(null);
      setFeedback('Failed to hide. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestore = async () => {
    setIsSubmitting(true);
    try {
      await unhide();
      setFeedback('Conversation restored to your inbox.');
      onActionComplete('restore');
    } catch {
      setFeedback('Failed to restore. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

    return {
        isArchived, modal, setModal, reportReason, setReportReason, reportDesc, setReportDesc,
        isSubmitting, feedback, setFeedback, handleBlock, handleReport, handleHide, handleRestore,
    };
}
