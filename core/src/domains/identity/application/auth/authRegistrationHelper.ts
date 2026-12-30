import User from '../../../../models/User';
import UserPlan from '../../../../models/UserPlan';
import { getActiveFreeDefaultPlan } from '../../../payments/application/planQueryHelpers';
import { provisionMonthlyUsage, withWalletTransaction } from '../../../entitlements/application/EntitlementWalletWriter';
import { USER_STATUS, Role } from '@esparex/contracts';
import { canonicalizeToIndian } from '../../../../utils/phoneUtils';

export async function provisionNewUser(mobile: string, name: string, now: Date) {
    return createMarketplaceUser({
        mobile: canonicalizeToIndian(mobile), name, isPhoneVerified: true, isVerified: true, lastLoginAt: now,
    }, now);
}

export async function createMarketplaceUser(data: Record<string, unknown>, now: Date) {
    const freePlan = await getActiveFreeDefaultPlan();
    return withWalletTransaction(undefined, async session => {
        const [user] = await User.create([{
            ...data, role: Role.USER, status: USER_STATUS.LIVE,
        }], { session });
        const validityDays = Math.max(30, freePlan.durationDays || 0);
        const expiryDate = new Date(now.getTime() + validityDays * 86400000);
        await UserPlan.findOneAndUpdate(
            { userId: user._id, planId: freePlan._id },
            { $set: { startDate: now, endDate: expiryDate, status: 'active' } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, session }
        );
        await provisionMonthlyUsage(user._id.toString(), freePlan, now, session);
        return user;
    });
}
