import { Request, Response } from 'express';
import { logger } from '@esparex/core';
import { sendErrorResponse } from "../../utils/errorResponse";
import { respond } from "../../utils/respond";
import { blockConversation, hideConversation, restoreConversation, reportConversation } from '@esparex/core/domains/communications';
import { blockChatSchema, reportChatSchema } from '@esparex/core';
import { getUserId } from './chatRequestContext';

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/block                                                     */
/* -------------------------------------------------------------------------- */
export const blockChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = blockChatSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    await blockConversation(parsed.data.conversationId, userId);
    res.json(respond({ success: true, message: 'Chat blocked' }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] blockChat error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to block chat');
  }
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/hide                                                      */
/* -------------------------------------------------------------------------- */
export const hideChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = blockChatSchema.safeParse(req.body); // reuse schema (same fields)
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    await hideConversation(parsed.data.conversationId, userId);
    res.json(respond({ success: true, message: 'Conversation hidden' }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] hideChat error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to hide chat');
  }
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/unhide                                                    */
/* -------------------------------------------------------------------------- */
export const unhideChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = blockChatSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    await restoreConversation(parsed.data.conversationId, userId);
    res.json(respond({ success: true, message: 'Conversation restored' }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] unhideChat error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to restore chat');
  }
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/report                                                    */
/* -------------------------------------------------------------------------- */
export const reportChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = reportChatSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    const { conversationId, reason, description, messageId } = parsed.data;
    const report = await reportConversation({
      conversationId,
      reporterId: userId,
      reason,
      description,
      messageId
    });
    res.status(201).json(respond({ success: true, data: report }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] reportChat error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to submit report');
  }
};
