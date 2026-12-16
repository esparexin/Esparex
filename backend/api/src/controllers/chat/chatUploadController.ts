import { Request, Response } from 'express';
import { logger } from '@esparex/core';
import { sendErrorResponse } from "../../utils/errorResponse";
import { respond } from "../../utils/respond";
import { getConversationForUser } from '@esparex/core/domains/communications';
import { chatUploadUrlSchema, type AllowedChatMimeType } from '@esparex/core';
import { generatePresignedUploadUrl } from '@esparex/core';
import { getUserId } from './chatRequestContext';

const MIME_TO_EXT: Record<AllowedChatMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'application/pdf': 'pdf',
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/upload-url                                               */
/* -------------------------------------------------------------------------- */
export const getChatUploadUrl = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = chatUploadUrlSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }

    const { conversationId, contentType } = parsed.data;
    await getConversationForUser(conversationId, userId);

    const normalizedMime = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
    const ext = normalizedMime in MIME_TO_EXT ? MIME_TO_EXT[normalizedMime as AllowedChatMimeType] : undefined;
    if (!ext) {
      sendErrorResponse(req, res, 400, 'Unsupported attachment type');
      return;
    }

    const timestamp = Date.now();
    const random = Math.random().toString(36).slice(2, 8);
    const key = `chat/${conversationId}/${userId}/${timestamp}-${random}.${ext}`;
    const result = await generatePresignedUploadUrl(key, normalizedMime);

    res.status(200).json(respond({
      success: true,
      data: {
        uploadUrl: result.uploadUrl,
        publicUrl: result.publicUrl,
        key: result.key,
        expiresIn: 300,
        method: 'PUT',
      },
    }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] getChatUploadUrl error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to prepare attachment upload');
  }
};
