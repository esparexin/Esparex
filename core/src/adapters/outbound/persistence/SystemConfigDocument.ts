import { Document } from 'mongoose';
import type { EmailTemplateCustomization } from '@esparex/contracts';

export interface ISystemConfig extends Document {
    singletonKey?: string;
    ai: {
        moderation: {
            enabled: boolean;
            autoFlag: boolean;
            autoBlock: boolean;
            confidenceThreshold: number;
            /** Number of community reports required to auto-hide an ad. */
            reportAutoHideThreshold: number;
            thresholds: {
                scamDetection: number;
                inappropriateContent: number;
                spamDetection: number;
                counterfeits: number;
                prohibitedItems: number;
            };
        };
        seo: {
            enableTitleSEO: boolean;
            enableDescriptionSEO: boolean;
            titleProvider: 'openai' | 'local' | 'custom';
            descriptionProvider: 'openai' | 'local' | 'custom';
            openaiApiKey?: string;
            customApiEndpoint?: string;
            model?: string; // e.g. 'gpt-4o'
            temperature?: number;
            maxTokens?: number;
        };
        capabilities?: {
            post_ad_title?: { provider: string; model: string; temperature: number; maxTokens: number };
            post_ad_description?: { provider: string; model: string; temperature: number; maxTokens: number };
            device_identification?: { provider: string; model: string; temperature: number; maxTokens: number };
            content_moderation?: { provider: string; model: string; temperature: number; maxTokens: number };
            spam_detection?: { provider: string; model: string; temperature: number; maxTokens: number };
        };
        providers?: {
            gemini?: { enabled: boolean; apiKeyEncrypted?: string; defaultModel: string };
            openai?: { enabled: boolean; apiKeyEncrypted?: string; defaultModel: string };
            claude?: { enabled: boolean; apiKeyEncrypted?: string; defaultModel: string };
            deepseek?: { enabled: boolean; apiKeyEncrypted?: string; defaultModel: string };
        };
    };
    platform: {
        maintenance: {
            enabled: boolean;
            message: string;
            allowedIps: string[];
            scheduledEnd?: Date;
            bypassToken?: string;
        };
        branding: {
            platformName: string;
            tagline: string;
            primaryColor: string;
            secondaryColor: string;
            logoUrl: string;
            faviconUrl: string;
        };
    };
    security: {
        twoFactor: {
            enabled: boolean;
            issuer: string;
        };
        sessionTimeoutMinutes: number;
        ipWhitelist: string[];
        maxLoginAttempts: number;
    };
    notifications: {
        email: {
            enabled: boolean;
            provider: 'smtp' | 'sendgrid' | 'aws-ses';
            senderName: string;
            senderEmail: string;
            // SMTP Settings
            host?: string;
            port?: number;
            username?: string;
            password?: string;
            encryption?: 'none' | 'ssl' | 'tls';
        };
        push: {
            enabled: boolean;
            provider: 'firebase' | 'onesignal';
        };
    };
    location: {
        radiusKm: number;
        enableGeolocation: boolean;
        defaultCenter: {
            type: 'Point',
            coordinates: [number, number]
        };
        mapProvider: 'google' | 'mapbox' | 'openstreetmap';
        mapboxAccessToken?: string;
        distanceUnit: 'km' | 'miles';
        defaultSearchRadius: number;
        maxSearchRadius: number;
        geocodingProvider: 'google' | 'mapbox' | 'nominatim';
        enableReverseGeocoding: boolean;
        enableAutoComplete: boolean;
        autoCompleteMinChars: number;
        requireLocationVerification: boolean;
        autoApproveHighConfidence: boolean;
        confidenceThreshold: number;
        showExactCoordinates: boolean;
        blurLocationRadius: number;
        allowGpsTracking: boolean;
        enableGeofencing: boolean;
        enableLocationHistory: boolean;
        enableNearbySearch: boolean;
        showDistanceInListings: boolean;
    };
    integrations: {
        googleMaps: {
            apiKey: string;
            enabled: boolean;
        };
        sms: {
            provider: string;
            apiKey: string;
            apiSecret: string;
            senderId: string;
            rateLimit: number;
        };
        googleAdsense?: {
            enabled: boolean;
            publisherId: string;
            slots?: {
                listingDetailBottom?: string;
                homepageHero?: string;
                searchSidebar?: string;
            };
        };
        payment: {
            razorpay: {
                enabled: boolean;
                keyId: string;
                keySecret: string;
            };
            stripe: {
                enabled: boolean;
                publishableKey: string;
                secretKey: string;
            };
        };
    };
    listing: {
        expiryDays: {
            ad: number;
            service: number;
            spare_part: number;
        };
        thresholds: {
            proSparePartLimit: number;
            businessServiceLimit?: number;
            businessSparePartLimit?: number;
        };
    };
    emailTemplates?: EmailTemplateCustomization[];
    notificationTemplates?: unknown[];
    updatedBy?: string; // Admin ID
    updatedAt: Date;
}
