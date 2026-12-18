import mongoose, { Document } from 'mongoose';
import { Business as SharedBusiness } from "@esparex/contracts";
import { type IdProofTypeValue } from '@esparex/contracts';

export interface IBusinessDocument {
    type: 'id_proof' | 'business_proof' | 'certificate';
    url: string;
    uploadedAt: Date;
    expiryDate?: Date;
    version: number;
    idProofType?: IdProofTypeValue;
}

export interface IBusiness extends Document {
    userId: mongoose.Types.ObjectId;
    name: string;
    description: string;
    businessTypes: string[];
    locationId?: mongoose.Types.ObjectId | null;
    location: SharedBusiness['location'];
    mobile: string;
    email: string;
    website?: string;
    gstNumber?: string;
    registrationNumber?: string;
    workingHours?: SharedBusiness['workingHours'];
    images: string[];
    documents: IBusinessDocument[];
    trustScore: number;
    isVerified: boolean;
    status: SharedBusiness['status'];
    rejectionReason?: string;
    approvedAt?: Date;
    expiresAt?: Date;
    expiryWarningSentAt?: Date;
    expiryWarningCount: number;
    lastExpiryWarningChannel?: string;
    slug?: string;
    branding?: {
        logoUrl?: string;
        bannerUrl?: string;
        tagline?: string;
        description?: string;
        socialLinks?: {
            facebook?: string;
            instagram?: string;
            whatsapp?: string;
        };
    };
    createdAt: Date;
    updatedAt: Date;
    isDeleted: boolean;
    deletedAt?: Date;
    softDelete(): Promise<this>;
    restore(): Promise<this>;
}
