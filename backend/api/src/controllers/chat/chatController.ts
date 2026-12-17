import { Request, Response } from 'express';
import { logger } from '@esparex/core';
import { sendErrorResponse } from "../../utils/errorResponse";
import { respond } from "../../utils/respond";
import { startConversation, listConversations, getConversationForUser, getMessages, sendMessage, markRead } from '@esparex/core/domains/communications';
import { startChatSchema, sendMessageSchema, readReceiptSchema, conversationListQuerySchema, messagesQuerySchema } from '@esparex/core';
import { getUserId, validateConversationId } from './chatRequestContext';

export { blockChat, hideChat, unhideChat, reportChat } from './chatModerationController';
export { getChatUploadUrl } from './chatUploadController';
/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/start                                                     */
/* -------------------------------------------------------------------------- */
export const startChat = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = startChatSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    const result = await startConversation(parsed.data.adId, userId);
    res.status(result.isNew ? 201 : 200).json(respond({ success: true, ...result }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] startChat error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to start chat');
  }
};

/* -------------------------------------------------------------------------- */
/* GET /api/v1/chat/list                                                       */
/* -------------------------------------------------------------------------- */
export const getChatList = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = conversationListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid query');
      return;
    }
    const { convs, nextCursor } = await listConversations(userId, parsed.data.before, parsed.data.view);
    res.json(respond({ success: true, data: convs, nextCursor }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] getChatList error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to load chat list');
  }
};

/* -------------------------------------------------------------------------- */
/* GET /api/v1/chat/:id                                                        */
/* -------------------------------------------------------------------------- */
export const getChatConversation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const conversationId = validateConversationId(req, res);
    if (!conversationId) return;

    const conversation = await getConversationForUser(conversationId, userId);
    res.json(respond({ success: true, data: conversation }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] getChatConversation error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to load conversation');
  }
};

/* -------------------------------------------------------------------------- */
/* GET /api/v1/chat/:id/messages                                              */
/* -------------------------------------------------------------------------- */
export const getConversationMessages = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const conversationId = validateConversationId(req, res);
    if (!conversationId) return;

    const parsed = messagesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid query');
      return;
    }
    const { msgs, nextCursor } = await getMessages({
      conversationId,
      userId,
      before: parsed.data.before,
      after: parsed.data.after
    });
    res.json(respond({ success: true, data: msgs, nextCursor }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] getConversationMessages error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to load messages');
  }
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/send                                                      */
/* -------------------------------------------------------------------------- */
export const sendChatMessage = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    const { conversationId, text, attachments } = parsed.data;
    const msg = await sendMessage(conversationId, userId, text, attachments);
    res.status(201).json(respond({ success: true, message: msg }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number; code?: string };
    logger.error('[Chat] sendChatMessage error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to send message');
  }
};

/* -------------------------------------------------------------------------- */
/* POST /api/v1/chat/read                                                      */
/* -------------------------------------------------------------------------- */
export const markChatRead = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getUserId(req);
    const parsed = readReceiptSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErrorResponse(req, res, 400, parsed.error.issues[0]?.message ?? 'Invalid payload');
      return;
    }
    await markRead(parsed.data.conversationId, userId);
    res.json(respond({ success: true, message: 'Marked as read' }));
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number };
    logger.error('[Chat] markChatRead error', err);
    sendErrorResponse(req, res, e.status ?? 500, e.message ?? 'Failed to mark read');
  }
};
