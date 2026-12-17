import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { sendErrorResponse } from "../../utils/errorResponse";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */
export function getUserId(req: Request): string {
  const id = (req.user as { id?: string; _id?: { toString(): string } } | undefined)?.id
    || (req.user as { _id?: { toString(): string } } | undefined)?._id?.toString();
  if (!id) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  return String(id);
}

export function validateConversationId(req: Request, res: Response): string | null {
  const conversationId = String(req.params.id ?? '');
  if (!conversationId) {
    sendErrorResponse(req, res, 400, 'Missing conversation id');
    return null;
  }

  if (!Types.ObjectId.isValid(conversationId)) {
    sendErrorResponse(req, res, 400, 'Invalid ID Format', {
      details: { message: `Parameter 'id' must be a valid ObjectId` }
    });
    return null;
  }
  return conversationId;
}
