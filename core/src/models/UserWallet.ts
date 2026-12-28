// core/src/models/UserWallet.ts
import { PLATFORM_QUOTAS } from "@esparex/contracts";
import { Schema, Model, Types } from "mongoose";
import { getUserConnection } from "../config/db";
import { applyToJSONTransform } from '../utils/schemaOptions';

/**
 * ARCHITECTURAL NOTICE:
 * `UserWallet` represents the user-facing benefit snapshot / projection view.
 * Per Esparex Monetization SSOT Architecture (ADR-001 & BR-006):
 * `Entitlement` records are the SINGLE SOURCE OF TRUTH for user benefits.
 * `UserWallet` MUST NOT be updated directly; it is projected from active `Entitlement` records.
 */
export interface IUserWallet {
    userId: Types.ObjectId;
    adCredits: number;
    boostCredits: number;
    monthlyFreeAdsUsed: number;
    monthlyFreeAlertsUsed: number;
    spotlightCredits: number;
    smartAlertSlots: number;
    consumedSlots?: Types.ObjectId[];
    lastMonthlyReset?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const UserWalletSchema = new Schema<IUserWallet>(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },

        adCredits: { type: Number, default: 0 }, // never expires
        boostCredits: { type: Number, default: 0 },
        monthlyFreeAdsUsed: { type: Number, default: 0 },
        monthlyFreeAlertsUsed: { type: Number, default: 0 },
        spotlightCredits: { type: Number, default: 0 },
        smartAlertSlots: { type: Number, default: PLATFORM_QUOTAS.FREE_SMART_ALERT_LIMIT }, // stored wallet offset
        consumedSlots: [{ type: Schema.Types.ObjectId, ref: 'Ad' }],

        lastMonthlyReset: { type: Date }, // for free ad slots logic
    },
    { timestamps: true }
);

/* -------------------------------------------------------------------------- */
/* Indexes (Explicitly Named)                                                 */
/* -------------------------------------------------------------------------- */

UserWalletSchema.index({ userId: 1 }, { name: 'idx_userwallet_userId_unique_idx', unique: true });

const connection = getUserConnection();
const UserWallet: Model<IUserWallet> = (connection.models.UserWallet as Model<IUserWallet>) ||
    connection.model<IUserWallet>("UserWallet", UserWalletSchema);
applyToJSONTransform(UserWalletSchema);

export default UserWallet;
