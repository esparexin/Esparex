import { CREDIT_LEDGER_ACTIONS, CREDIT_LEDGER_POOLS, type CreditLedgerDTO } from "@esparex/contracts";
import { Schema, Model, Types } from "mongoose";
import { getUserConnection } from "../config/db";
import { applyToJSONTransform } from '../utils/schemaOptions';

interface ICreditTransaction extends Pick<CreditLedgerDTO, 'creditPool' | 'type' | 'amount' | 'reason'> {
    userId: Types.ObjectId;
    listingId?: Types.ObjectId;
    metadata?: Record<string, unknown>;
    createdAt: Date;
    updatedAt: Date;
}

const CreditTransactionSchema = new Schema<ICreditTransaction>(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        listingId: { type: Schema.Types.ObjectId, ref: "Ad" },
        creditPool: {
            type: String,
            enum: [...CREDIT_LEDGER_POOLS],
            required: true
        },
        amount: { type: Number, required: true },
        type: {
            type: String,
            enum: [...CREDIT_LEDGER_ACTIONS],
            required: true
        },
        reason: { type: String, required: true },
        metadata: { type: Schema.Types.Mixed },
    },
    { timestamps: true }
);

/* -------------------------------------------------------------------------- */
/* Indexes (Explicitly Named)                                                 */
/* -------------------------------------------------------------------------- */

CreditTransactionSchema.index({ userId: 1, createdAt: -1 }, { name: 'idx_credittransaction_user_created_idx' });
CreditTransactionSchema.index({ listingId: 1 }, { name: 'idx_credittransaction_listing_idx', sparse: true });

const connection = getUserConnection();
const CreditTransaction: Model<ICreditTransaction> =
    (connection.models.CreditTransaction as Model<ICreditTransaction>) ||
    connection.model<ICreditTransaction>("CreditTransaction", CreditTransactionSchema);
applyToJSONTransform(CreditTransactionSchema);

export default CreditTransaction;
