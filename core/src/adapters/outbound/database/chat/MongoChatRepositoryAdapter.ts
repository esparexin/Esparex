import { Types } from 'mongoose';
import { parseHexObjectId } from '../../../../utils/idUtils';
import { Conversation } from '../../../../models/Conversation';
import { ChatReport } from '../../../../models/ChatReport';
import { ChatMessage } from '../../../../models/ChatMessage';
import Ad from '../../../../models/Ad';
import BlockedUser from '../../../../models/BlockedUser';
import type {
    ChatRepositoryPort,
    ChatAdSummary,
    ChatConversationEntity,
    ChatMessageEntity,
    ChatReportEntity,
    CreateConversationData,
    CreateMessageData,
    CreateReportData,
    CreateSystemMessageData,
    PopulatedConv,
} from '../../../../domains/communications/ports/ChatRepositoryPort';
import { PAGE_SIZE_INBOX, PAGE_SIZE_MESSAGES } from '../../../../domains/communications/application/services/chat/ChatUtils';

function requireChatId(value: string): Types.ObjectId {
    const id = parseHexObjectId(value);
    if (!id) throw new Error('Invalid format for id: Expected 24-character hex ID');
    return id;
}

export class MongoChatRepositoryAdapter implements ChatRepositoryPort {
    public async findConversationById(conversationId: string): Promise<ChatConversationEntity | null> {
        return await Conversation.findById(requireChatId(conversationId)).lean<ChatConversationEntity | null>();
    }

    public async createReport(data: CreateReportData): Promise<ChatReportEntity> {
        const created = await ChatReport.create({
            conversationId: new Types.ObjectId(data.conversationId),
            reporterId: new Types.ObjectId(data.reporterId),
            reportedUserId: new Types.ObjectId(data.reportedUserId),
            messageId: data.messageId ? new Types.ObjectId(data.messageId) : undefined,
            reason: data.reason,
            description: data.description,
        });
        return created.toObject() as ChatReportEntity;
    }

    public async getAdChatInfo(adId: string): Promise<ChatAdSummary | null> {
        return await Ad.findById(requireChatId(adId)).select('sellerId status isDeleted isChatLocked').lean<ChatAdSummary | null>();
    }

    public async checkBlockRelationship(buyerId: string, sellerId: string): Promise<boolean> {
        const exists = await BlockedUser.exists({
            $or: [
                { blockerId: new Types.ObjectId(buyerId), blockedId: new Types.ObjectId(sellerId) },
                { blockerId: new Types.ObjectId(sellerId), blockedId: new Types.ObjectId(buyerId) },
            ],
        });
        return !!exists;
    }

    public async findExistingConversation(adId: string, buyerId: string): Promise<ChatConversationEntity | null> {
        return await Conversation.findOne({ adId: requireChatId(adId), buyerId: requireChatId(buyerId) }).lean<ChatConversationEntity | null>();
    }

    public async removeUserFromDeleted(conversationId: string, userId: string): Promise<void> {
        await Conversation.updateOne({ _id: requireChatId(conversationId) }, { $pull: { deletedFor: new Types.ObjectId(userId) } });
    }

    public async createConversation(data: CreateConversationData): Promise<ChatConversationEntity> {
        const created = await Conversation.create({
            adId: new Types.ObjectId(data.adId),
            buyerId: new Types.ObjectId(data.buyerId),
            sellerId: new Types.ObjectId(data.sellerId),
            isAdClosed: data.isAdClosed,
        });
        return created.toObject({ transform: false, virtuals: false }) as ChatConversationEntity;
    }

    public async listConversations(userId: string, before?: string, view: 'active' | 'archived' = 'active'): Promise<PopulatedConv[]> {
        const userObjId = new Types.ObjectId(userId);
        const query: Record<string, unknown> = { $or: [{ buyerId: userObjId }, { sellerId: userObjId }] };
        query.deletedFor = view === 'archived' ? userObjId : { $ne: userObjId };
        if (before) query.lastMessageAt = { $lt: new Date(before) };
        return (
            (await Conversation.find(query)
                .sort({ lastMessageAt: -1 })
                .limit(PAGE_SIZE_INBOX)
                .populate('adId', 'title images price status listingType seoSlug isDeleted isChatLocked')
                .populate('buyerId', 'name avatar')
                .populate('sellerId', 'name avatar')
                .lean<PopulatedConv[]>()) || []
        );
    }

    public async getPopulatedConversation(conversationId: string, userId: string): Promise<PopulatedConv | null> {
        const convObjId = new Types.ObjectId(conversationId);
        const userObjId = new Types.ObjectId(userId);
        return await Conversation.findOne({ _id: convObjId, $or: [{ buyerId: userObjId }, { sellerId: userObjId }] })
            .populate('adId', 'title images price status listingType seoSlug isDeleted isChatLocked')
            .populate('buyerId', 'name avatar')
            .populate('sellerId', 'name avatar')
            .lean<PopulatedConv | null>();
    }

    public async blockConversation(conversationId: string, userId: string): Promise<void> {
        await Conversation.updateOne({ _id: requireChatId(conversationId) }, { $set: { isBlocked: true, blockedBy: new Types.ObjectId(userId) } });
    }

    public async addUserToDeleted(conversationId: string, userId: string): Promise<void> {
        await Conversation.updateOne({ _id: requireChatId(conversationId) }, { $addToSet: { deletedFor: new Types.ObjectId(userId) } });
    }

    public async findMessages(conversationId: string, userId: string, before?: string, after?: string): Promise<{ msgs: ChatMessageEntity[]; nextCursor?: string }> {
        const convObjId = new Types.ObjectId(conversationId);
        const userObjId = new Types.ObjectId(userId);
        const baseFilter: Record<string, unknown> = { conversationId: convObjId, deletedFor: { $ne: userObjId } };
        if (after) {
            const msgs =
                (await ChatMessage.find({ ...baseFilter, createdAt: { $gt: new Date(after) } })
                    .sort({ createdAt: 1 })
                    .lean<ChatMessageEntity[]>()) || [];
            return { msgs, nextCursor: undefined };
        }
        if (before) baseFilter.createdAt = { $lt: new Date(before) };
        const msgs =
            (await ChatMessage.find(baseFilter)
                .sort({ createdAt: -1 })
                .limit(PAGE_SIZE_MESSAGES)
                .lean<ChatMessageEntity[]>()) || [];
        const lastMsg = msgs[msgs.length - 1];
        const nextCursor =
            msgs.length === PAGE_SIZE_MESSAGES && lastMsg?.createdAt
                ? (lastMsg.createdAt instanceof Date ? lastMsg.createdAt.toISOString() : new Date(lastMsg.createdAt).toISOString())
                : undefined;
        return { msgs: msgs.reverse(), nextCursor };
    }

    public async updateConversationAdClosedStatus(conversationId: string, isAdClosed: boolean): Promise<void> {
        await Conversation.updateOne({ _id: requireChatId(conversationId) }, { $set: { isAdClosed } });
    }

    public async createMessage(data: CreateMessageData): Promise<ChatMessageEntity> {
        const created = await ChatMessage.create({
            conversationId: new Types.ObjectId(data.conversationId),
            senderId: new Types.ObjectId(data.senderId),
            receiverId: new Types.ObjectId(data.receiverId),
            text: data.text,
            attachments: data.attachments,
            riskScore: data.riskScore,
            badWordDetected: data.badWordDetected,
        });
        return created.toObject() as ChatMessageEntity;
    }

    public async updateConversationPreview(conversationId: string, unreadField: string, senderId: string, preview: string, messageDate: Date): Promise<void> {
        await Conversation.updateOne(
            { _id: requireChatId(conversationId) },
            {
                $set: { lastMessage: preview, lastMessageAt: messageDate },
                $inc: { [unreadField]: 1 },
                $pull: { deletedFor: new Types.ObjectId(senderId) },
            }
        );
    }

    public async createSystemMessage(data: CreateSystemMessageData): Promise<void> {
        await ChatMessage.create({
            conversationId: new Types.ObjectId(data.conversationId),
            senderId: new Types.ObjectId(data.senderId),
            receiverId: new Types.ObjectId(data.receiverId),
            text: data.text,
            isSystemMessage: true,
            riskScore: 0,
        });
    }

    public async markMessagesRead(conversationId: string, userId: string): Promise<void> {
        await ChatMessage.updateMany(
            { conversationId: requireChatId(conversationId), receiverId: new Types.ObjectId(userId), readAt: null },
            { $set: { readAt: new Date() } }
        );
    }

    public async resetUnreadCount(conversationId: string, unreadField: string): Promise<void> {
        await Conversation.updateOne({ _id: requireChatId(conversationId) }, { $set: { [unreadField]: 0 } });
    }
}
