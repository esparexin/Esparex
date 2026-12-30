import { Schema, Document } from "mongoose";
import { getUserConnection } from "../config/db";
import type { Model } from "mongoose";
import { applyToJSONTransform } from '../utils/schemaOptions';
import type { Plan as SharedPlan } from "@esparex/contracts";

export interface IPlan extends Document, Omit<SharedPlan, "id" | "createdAt" | "updatedAt"> {
    createdByAdmin: Schema.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

// Keep missing free limits distinguishable from an explicitly configured zero.
function defaultPackLimit(this: IPlan) {
    return this.type === 'FREE_DEFAULT' ? undefined : 0;
}

const PlanSchema = new Schema<IPlan>(
    {
        code: { type: String, required: true }, // AD_PACK_5, SPOTLIGHT_1
        name: { type: String, required: true },
        description: { type: String },

        type: {
            type: String,
            enum: ["FREE_DEFAULT", "AD_PACK", "BOOST_AD", "SPOTLIGHT", "SMART_ALERT"],
            required: true
        },

        category: {
            type: String,
            enum: ["FREE", "AD_PACK", "BOOST", "SPOTLIGHT", "SMART_ALERT"],
            default: "FREE"
        },

        userType: {
            type: String,
            enum: ["normal", "business", "both"],
            default: "both"
        },

        durationDays: { type: Number, default: 30 }, // Default 30 days

        limits: {
            maxAds: { type: Number, default: defaultPackLimit, min: 0 },
            maxServices: { type: Number, default: defaultPackLimit, min: 0 },
            maxParts: { type: Number, default: defaultPackLimit, min: 0 },
            smartAlerts: { type: Number, default: defaultPackLimit, min: 0 },
            spotlightCredits: { type: Number, default: 0 }
        },

        features: {
            priorityWeight: { type: Number, default: 1 },
            businessBadge: { type: Boolean, default: false },
            canEditAd: { type: Boolean, default: true },
            showOnHomePage: { type: Boolean, default: false }
        },

        smartAlertConfig: {
            maxAlerts: { type: Number, min: 0, default: 0 },
            matchFrequency: { type: String, enum: ['realtime', 'hourly', 'daily'], default: 'daily' },
            radiusLimitKm: { type: Number, min: 0, default: 50 },
            notificationChannels: { type: [String], default: [] }
        },

        /**
         * @deprecated Legacy field kept for backward compatibility with old plans.
         * New plans use `limits` (maxAds, spotlightCredits, smartAlerts).
         * Used as a fallback in planEntitlements.ts via getPrimaryPlanCreditCount().
         * Do NOT remove — old UserPlan records may reference plans that only have this field.
         */
        credits: { type: Number, default: 0 }, // Legacy/Fallback
        price: { type: Number, required: true }, // final payable amount
        currency: { type: String, default: "INR" },

        active: { type: Boolean, default: true },
        isDefault: { type: Boolean, default: false },

        /** Canonical lifecycle status — Single Source of Truth for plan state. */
        status: {
            type: String,
            enum: ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"],
            default: "ACTIVE",
        },
        /** System-protected plans cannot be archived. Checked as single SSOT guard. */
        isSystemPlan: { type: Boolean, default: false },

        // Archival audit trail
        archivedAt: { type: Date, default: null },
        archivedByAdmin: { type: Schema.Types.ObjectId, ref: "User", default: null },
        archiveReason: { type: String, default: null },
        restoredAt: { type: Date, default: null },
        restoredByAdmin: { type: Schema.Types.ObjectId, ref: "User", default: null },

        createdByAdmin: { type: Schema.Types.ObjectId, ref: "User" }, // Refers back to an admin user
    },
    { timestamps: true }
);

/* -------------------------------------------------------------------------- */
/* Indexes (Explicitly Named)                                                 */
/* -------------------------------------------------------------------------- */

PlanSchema.index({ code: 1 }, { name: 'idx_plan_code_unique_idx', unique: true });
PlanSchema.index({ type: 1 }, { name: 'idx_plan_type_idx' });
PlanSchema.index({ status: 1 }, { name: 'idx_plan_status_idx' });
PlanSchema.index({ isSystemPlan: 1 }, { name: 'idx_plan_isSystemPlan_idx' });
PlanSchema.index({ createdByAdmin: 1 }, { name: 'idx_plan_createdByAdmin_idx' });

/**
 * Singleton invariant: exactly one plan may have isDefault=true AND active=true.
 * This partial unique index enforces the constraint at the database level,
 * independent of service-layer logic.
 */
PlanSchema.index(
    { isDefault: 1 },
    {
        unique: true,
        partialFilterExpression: { isDefault: true, active: true },
        name: 'unique_active_default_plan',
    }
);

const connection = getUserConnection();
const Plan: Model<IPlan> =
    (connection.models.Plan as Model<IPlan>) ||
    connection.model<IPlan>("Plan", PlanSchema);
applyToJSONTransform(PlanSchema);

export default Plan;
