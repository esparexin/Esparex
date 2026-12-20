import mongoose from 'mongoose';
import User from '../../../../../models/User';
import Business from '../../../../../models/Business';
import BlockedUser from '../../../../../models/BlockedUser';
import {
    UserRepositoryPort,
    type UserProfileData,
    type UserPhoneVerificationData,
    type UserAvatarData,
    type UserAuthSnapshot,
    type UserCoordinatesData
} from '../../../ports/UserRepositoryPort';
import type { IBusiness } from '../../../../../models/Business';
import { normalizeRole } from '../../../application/roles/roleNormalization';

export class MongoUserRepositoryAdapter implements UserRepositoryPort {
    public async findActiveProfileById(id: string): Promise<UserProfileData | null> {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        return await User.findOne({ _id: new mongoose.Types.ObjectId(id), status: { $ne: 'deleted' } })
            .select('name avatar createdAt isVerified location.city location.state location.country')
            .lean<UserProfileData | null>();
    }

    public async updateUser(id: string, updates: Record<string, unknown>): Promise<Record<string, unknown> | null> {
        const safeId = typeof id === 'string' ? id : String(id);
        const rawUpdates = (updates && typeof updates === 'object' && !Array.isArray(updates)) ? updates : {};
        const sanitizedUpdates = Object.fromEntries(
            Object.entries(rawUpdates).filter(([key]) => !key.startsWith('$') && !key.includes('.'))
        );
        return await User.findByIdAndUpdate(
            safeId,
            { $set: sanitizedUpdates },
            { returnDocument: 'after', runValidators: true }
        ).select('-password').lean<Record<string, unknown> | null>();
    }

    public async removeUserFcmToken(userId: string | unknown, token: string): Promise<void> {
        const safeId = typeof userId === 'string' ? userId : String(userId ?? '');
        await User.findByIdAndUpdate(safeId, { $pull: { fcmTokens: { token: String(token ?? '') } } });
    }

    public async getUserById(userId: string): Promise<Record<string, unknown> | null> {
        const safeId = typeof userId === 'string' ? userId : String(userId);
        const user = await User.findById(safeId).lean<Record<string, unknown> | null>();
        if (user && user.role) user.role = normalizeRole(user.role as string);
        return user;
    }

    public async getUserWithBusiness(userId: string): Promise<{ user: Record<string, unknown> | null; business: Record<string, unknown> | null }> {
        const safeId = typeof userId === 'string' ? userId : String(userId);
        const [user, business] = await Promise.all([
            User.findById(safeId).select('-password -salt').lean<Record<string, unknown> | null>(),
            Business.findOne({ userId: String(userId) }).lean<Record<string, unknown> | null>(),
        ]);
        if (user && user.role) user.role = normalizeRole(user.role as string);
        return { user, business };
    }

    public async getUserPhoneVerification(userId: string): Promise<UserPhoneVerificationData | null> {
        const safeId = typeof userId === 'string' ? userId : String(userId);
        return await User.findById(safeId).select('isPhoneVerified mobile').lean<UserPhoneVerificationData | null>();
    }

    public async findUserByEmail(email: string): Promise<Record<string, unknown> | null> {
        const safeEmail = typeof email === 'string' ? email : String(email ?? '');
        return await User.findOne({ email: safeEmail }).lean<Record<string, unknown> | null>();
    }

    public async getUserAvatarById(userId: string): Promise<UserAvatarData | null> {
        const safeId = typeof userId === 'string' ? userId : String(userId);
        return await User.findById(safeId).select('avatar').lean<UserAvatarData | null>();
    }

    public async checkUserExistsById(userId: string): Promise<boolean> {
        const exists = await User.exists({ _id: new mongoose.Types.ObjectId(userId), isDeleted: { $ne: true } });
        return !!exists;
    }

    public async blockUserById(blockerId: string, blockedUserId: string): Promise<unknown> {
        return BlockedUser.updateOne(
            { blockerId: new mongoose.Types.ObjectId(blockerId), blockedId: new mongoose.Types.ObjectId(blockedUserId) },
            { $setOnInsert: { blockerId: new mongoose.Types.ObjectId(blockerId), blockedId: new mongoose.Types.ObjectId(blockedUserId) } },
            { upsert: true }
        );
    }

    public async unblockUserById(blockerId: string, blockedUserId: string): Promise<unknown> {
        return BlockedUser.deleteOne({ blockerId: new mongoose.Types.ObjectId(blockerId), blockedId: new mongoose.Types.ObjectId(blockedUserId) });
    }

    public async getUserAuthSnapshot(id: string): Promise<UserAuthSnapshot | null> {
        const safeId = typeof id === 'string' ? id : String(id);
        return await User.findById(safeId).select('status tokenVersion').lean<UserAuthSnapshot | null>();
    }

    public async *streamUsersWithCoordinates(): AsyncGenerator<UserCoordinatesData> {
        const cursor = User.find({ 'location.coordinates': { $exists: true } })
            .select('_id location.coordinates')
            .lean<UserCoordinatesData>()
            .cursor();
        for await (const doc of cursor) {
            yield doc;
        }
    }

    public async findBusinessByUserId(userId: string): Promise<IBusiness | null> {
        const safeId = typeof userId === 'string' ? userId : String(userId);
        return await Business.findOne({ userId: safeId }).lean<IBusiness | null>();
    }
}
