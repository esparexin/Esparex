import { Document, Types } from 'mongoose';
import { type UserStatusValue } from '@esparex/contracts';
import { Role } from '@esparex/contracts';

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface IUser extends Document {
  mobile: string;
  name: string;
  email?: string;
  gstin?: string;
  password?: string;
  avatar?: string;

  isPhoneVerified: boolean;
  isEmailVerified: boolean;
  isVerified: boolean;

  userType: 'marketplace' | 'admin';
  role: Role;
  status: UserStatusValue;
  statusChangedAt?: Date;
  statusReason?: string;

  businessId?: Types.ObjectId;

  location?: {
    coordinates?: GeoJSONPoint;
    locationId?: Types.ObjectId;
    city?: string;
    state?: string;
  };

  trustScore: number;
  adminBadges?: string[];
  strikeCount: number;

  failedLoginAttempts: number;
  lockUntil?: Date;
  tokenVersion: number;

  fcmTokens?: Array<{
    token: string;
    platform?: string;
    lastActive?: Date;
  }>;
  notificationSettings?: Record<string, unknown>;

  mobileVisibility: 'show' | 'hide' | 'on-request' | 'public' | 'contacts' | 'private';

  isDeleted: boolean;
  deletedAt?: Date;

  lastLoginAt?: Date | null;

  createdAt?: Date;
  updatedAt?: Date;

  createdBy?: Types.ObjectId;
  approvedBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}
