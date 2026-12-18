'use client';
import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { validateImageMagicBytes } from '@/lib/uploads/profilePhotoUpload';

export interface ChatInputProps {
  onSend: (text: string, attachment?: File) => Promise<boolean>;
  disabled?: boolean;
  disabledReason?: string;
  isSending?: boolean;
  /** Controlled value — set by parent (e.g. quick reply) */
  value?: string;
  /** Called when internal textarea changes (for controlled mode) */
  onValueChange?: (text: string) => void;
  /** Triggered when user starts/stops typing */
  onTypingChange?: (isTyping: boolean) => void;
}

export const MAX_LENGTH = 2000;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function useChatComposer({ onSend, disabled, disabledReason, isSending, value, onValueChange, onTypingChange }: ChatInputProps) {

  const [internalText, setInternalText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const text = value !== undefined ? value : internalText;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetComposer = () => {
    if (onValueChange) onValueChange('');
    else setInternalText('');
    setSelectedFile(null);
    setFileError(null);
    setUploadProgress(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    if (onTypingChange) onTypingChange(false);
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);

    if (file.size > MAX_FILE_SIZE) {
      setFileError('File size exceeds 5 MB limit');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const isValidImage = await validateImageMagicBytes(file);
    if (!isValidImage) {
      setFileError('Only JPEG, PNG, and WebP images are allowed');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if ((!trimmed && !selectedFile) || disabled || isSending) return;

    if (selectedFile) setUploadProgress(30);
    const didSend = await onSend(trimmed, selectedFile ?? undefined);
    if (didSend) {
      setUploadProgress(100);
      resetComposer();
    } else {
      setUploadProgress(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && selectedFile) {
      setSelectedFile(null);
      setFileError(null);
    } else if ((e.key === 'Enter' && !e.shiftKey) || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const newVal = e.target.value.slice(0, MAX_LENGTH);
    if (onValueChange) {
      onValueChange(newVal);
    } else {
      setInternalText(newVal);
    }

    if (onTypingChange) {
      onTypingChange(true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        onTypingChange(false);
      }, 2500);
    }

    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          if (file.size > MAX_FILE_SIZE) {
            setFileError('Pasted image exceeds 5 MB limit');
            return;
          }
          const isValid = await validateImageMagicBytes(file);
          if (isValid) {
            setSelectedFile(file);
            setFileError(null);
          } else {
            setFileError('Pasted image must be JPEG, PNG, or WebP');
          }
          break;
        }
      }
    }
  };

  const isNearCharLimit = text.length > MAX_LENGTH * 0.9;

    return {
        disabled, disabledReason, isSending, selectedFile, setSelectedFile, fileError, uploadProgress,
        text, textareaRef, fileInputRef, handleFileSelect, handleSend, handleKeyDown, handleChange,
        handlePaste, isNearCharLimit,
    };
}
