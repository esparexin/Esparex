import { Schema, Model } from 'mongoose';
import { MOBILE_VISIBILITY } from "@esparex/contracts";
import { normalizeMobileVisibility } from "@esparex/shared";
import { getUserConnection } from '../config/db';
import { USER_STATUS, USER_STATUS_VALUES } from '@esparex/contracts';
import { Role, ROLE_VALUES } from '@esparex/contracts';
import { normalizeRole } from '../utils/roleNormalization';
import { type IUser } from '../adapters/outbound/persistence/UserDocument';
import { normalizeUserLocation, toUserGeoPoint } from '../adapters/outbound/persistence/UserLocation';

export { type GeoJSONPoint, type IUser } from '../adapters/outbound/persistence/UserDocument';
const normalizeUserMobileVisibility = (value: unknown) =>
  normalizeMobileVisibility(value, MOBILE_VISIBILITY.SHOW);

const UserSchema: Schema = new Schema({
  mobile: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String },
  gstin: { type: String, trim: true, uppercase: true },
  password: { type: String },
  avatar: { type: String },

  isPhoneVerified: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  isVerified: { type: Boolean, default: false },

  userType: {
    type: String,
    enum: ['marketplace', 'admin'],
    required: true,
    default: 'marketplace',
  },
  role: {
    type: String,
    enum: ROLE_VALUES,
    default: Role.USER,
  },
  status: {
    type: String,
    enum: USER_STATUS_VALUES,
    default: USER_STATUS.LIVE,
  },
  statusChangedAt: { type: Date },
  statusReason: { type: String },

  businessId: { type: Schema.Types.ObjectId, ref: 'Business' },

  location: {
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
      },
    },
    locationId: { type: Schema.Types.ObjectId },
    city: { type: String },
    state: { type: String },
  },

  trustScore: { type: Number, default: 0 },
  adminBadges: [{ type: String }],
  strikeCount: { type: Number, default: 0 },

  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },
  tokenVersion: { type: Number, default: 0 },

  fcmTokens: [{
    token: { type: String },
    platform: { type: String },
    lastActive: { type: Date }
  }],
  notificationSettings: { type: Schema.Types.Mixed },

  mobileVisibility: {
    type: String,
    enum: ['show', 'hide', 'on-request', 'public', 'contacts', 'private'],
    default: MOBILE_VISIBILITY.SHOW,
    set: normalizeUserMobileVisibility,
  },

  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date },

  lastLoginAt: { type: Date, default: null },

  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: function (_doc, ret) {
      const json = ret as Record<string, unknown> & { _id?: { toString(): string }; id?: string };
      json.id = json._id?.toString();
      delete json._id;
      return json;
    }
  },
  toObject: { virtuals: true, versionKey: false }
});

// Indexes
UserSchema.index({ userType: 1, role: 1, isDeleted: 1 }, { name: 'idx_user_type_role_deleted' });

UserSchema.index({ userType: 1, createdAt: -1 }, { name: 'idx_user_type_createdAt' });

UserSchema.index({ mobile: 1 }, { unique: true, name: 'idx_user_mobile_unique_idx' });

UserSchema.index({ email: 1 }, { unique: true, sparse: true, name: 'idx_user_email_unique_idx' });

UserSchema.index({ role: 1, status: 1 }, { name: 'idx_user_role_status_idx' });

UserSchema.index({ isDeleted: 1 }, { name: 'idx_user_deletedAt_idx' });

UserSchema.index({ 'location.coordinates': '2dsphere' }, { sparse: true, name: 'idx_user_location_coordinates_2dsphere' });

UserSchema.pre('save', function (this: IUser) {
  // 🛡️ Normalize legacy roles
  if (this.role) {
    this.role = normalizeRole(this.role);
  }

  if (typeof this.email === 'string') {
    const trimmed = this.email.trim().toLowerCase();
    this.email = trimmed ? trimmed : undefined;
  }

  this.location = normalizeUserLocation(this.location) as IUser['location'];
  this.mobileVisibility = normalizeUserMobileVisibility(this.mobileVisibility);
});

// 🛡️ COMPATIBILITY: Normalize role when loading from DB
UserSchema.post('init', function (doc: IUser) {
  if (doc.role) {
    doc.role = normalizeRole(doc.role);
  }
});

UserSchema.pre(['findOneAndUpdate', 'updateOne', 'updateMany'], function () {
  const update = this.getUpdate() as Record<string, unknown> | undefined;
  if (!update || Array.isArray(update)) return;

  if ('location' in update) {
    update.location = normalizeUserLocation(update.location);
  }

  if ('mobileVisibility' in update) {
    update.mobileVisibility = normalizeUserMobileVisibility(update.mobileVisibility);
  }

  if (update.role && typeof update.role === 'string') {
    update.role = normalizeRole(update.role);
  }

  if ('location.coordinates' in update) {
    const nextGeo = toUserGeoPoint(update['location.coordinates']);
    if (!nextGeo) {
      delete update['location.coordinates'];
    } else {
      update['location.coordinates'] = nextGeo;
    }
  }

  if ('email' in update) {
    if (typeof update.email === 'string' && update.email.trim()) {
      update.email = update.email.trim().toLowerCase();
    } else {
      delete update.email;
      update.$unset = { ...((update.$unset as Record<string, unknown>) || {}), email: 1 };
    }
  }

  if (update.$set && typeof update.$set === 'object' && !Array.isArray(update.$set)) {
    const setObj = update.$set as Record<string, unknown>;
    if ('email' in setObj) {
      if (typeof setObj.email === 'string' && setObj.email.trim()) {
        setObj.email = setObj.email.trim().toLowerCase();
      } else {
        delete setObj.email;
        update.$unset = { ...((update.$unset as Record<string, unknown>) || {}), email: 1 };
      }
    }
    if ('location' in setObj) {
      setObj.location = normalizeUserLocation(setObj.location);
    }
    if ('mobileVisibility' in setObj) {
      setObj.mobileVisibility = normalizeUserMobileVisibility(setObj.mobileVisibility);
    }
    if (setObj.role && typeof setObj.role === 'string') {
      setObj.role = normalizeRole(setObj.role);
    }
    if ('location.coordinates' in setObj) {
      const nextGeo = toUserGeoPoint(setObj['location.coordinates']);
      if (!nextGeo) {
        delete setObj['location.coordinates'];
      } else {
        setObj['location.coordinates'] = nextGeo;
      }
    }
  }
});

export const User: Model<IUser> = (getUserConnection().models.User as Model<IUser>) || getUserConnection().model<IUser>('User', UserSchema);

export default User;
