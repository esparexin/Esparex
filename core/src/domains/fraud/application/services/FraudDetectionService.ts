import type mongoose from 'mongoose';
import User from '../../../../models/User';
import FraudSignal from '../../../../models/FraudSignal';
import FraudScore from '../../../../models/FraudScore';
import logger from '../../../../utils/logger';

export interface FraudContext {
    userId?: mongoose.Types.ObjectId | string;
    ip: string;
    deviceFingerprint?: string;
    adId?: mongoose.Types.ObjectId | string;
    phone?: string;
    description?: string;
    price?: number;
    action: string;
    isAiSpam?: boolean;
    aiSpamScore?: number;
    isTextSpam?: boolean;
    textSpamScore?: number;
}

export type RiskLevel = 'allow' | 'flag' | 'captcha' | 'moderation' | 'block';

export interface FraudDecision {
    totalScore: number;
    riskLevel: RiskLevel;
    signals: string[];
}

export const analyzeFraudRisk = async (context: FraudContext): Promise<FraudDecision> => {
    let totalScore = 0;
    const activeSignals: string[] = [];

    // 1. Account Age Risk
    if (context.userId) {
        const user = await User.findById(context.userId).select('createdAt strikeCount trustScore');
        if (user) {
            const ageHours = (Date.now() - user.createdAt!.getTime()) / (1000 * 60 * 60);

            if (ageHours < 24) {
                totalScore += 20;
                activeSignals.push('Account age < 24 hours');
            }
            if (user.strikeCount && user.strikeCount > 0) {
                totalScore += 15 * user.strikeCount;
                activeSignals.push(`Previous strikes (${user.strikeCount})`);
            }
        }
    }

    // 2. IP / Device Fraud & Multi-Accounting
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    if (context.ip) {
        const parallelAcsByIp = await FraudSignal.distinct('userId', {
            ip: context.ip,
            signalType: 'ACCOUNT_USED',
            createdAt: { $gte: oneWeekAgo }
        });
        if (parallelAcsByIp.length > 2) {
            totalScore += 25;
            activeSignals.push(`Multiple accounts (${parallelAcsByIp.length}) from same IP`);
        }
    }

    if (context.deviceFingerprint) {
        const parallelAcsByDevice = await FraudSignal.distinct('userId', {
            deviceFingerprint: context.deviceFingerprint,
            signalType: 'ACCOUNT_USED',
            createdAt: { $gte: oneWeekAgo }
        });
        if (parallelAcsByDevice.length > 2) {
            totalScore += 20;
            activeSignals.push(`Multiple accounts (${parallelAcsByDevice.length}) from same Device`);
        }
    }

    // 3. Spams Texts & AI
    if (context.isTextSpam) {
        totalScore += (context.textSpamScore || 20);
        activeSignals.push('Keyword / Pattern Text Spam Detected');
    } else if (context.description) {
        const { detectSpam } = await import('./SpamDetectorService');
        const spamCheck = detectSpam(context.description);
        if (spamCheck.isSpam) {
            totalScore += spamCheck.score;
            activeSignals.push(spamCheck.reason || 'Keyword / Pattern Text Spam Detected');
        }
    }
    if (context.isAiSpam) {
        totalScore += (context.aiSpamScore || 20);
        activeSignals.push('LLM-Generated Spam Detected');
    }

    // 4. Suspicious Pricing Risk
    if (context.price !== undefined && context.price < 5) {
        totalScore += 20;
        activeSignals.push(`Suspicious pricing: ${context.price}`);
    }

    // 5. Compute Level
    let riskLevel: RiskLevel = 'allow';
    if (totalScore >= 81) riskLevel = 'block';
    else if (totalScore >= 61) riskLevel = 'moderation';
    else if (totalScore >= 41) riskLevel = 'captcha';
    else if (totalScore >= 21) riskLevel = 'flag';

    // 6. Record Fraud Signal & Persist Current Score Snapshot
    try {
        if (context.userId) {
            await FraudSignal.create({
                userId: context.userId,
                ip: context.ip,
                deviceFingerprint: context.deviceFingerprint,
                adId: context.adId,
                signalType: context.action,
                score: totalScore
            });

            await FraudScore.findOneAndUpdate(
                { userId: context.userId },
                {
                    $set: {
                        currentScore: totalScore,
                        riskLevel,
                        lastUpdated: new Date()
                    }
                },
                { upsert: true }
            );
        }
    } catch (err) {
        logger.error('Failed to log fraud signal/score snapshot', { error: err instanceof Error ? err.message : String(err) });
    }

    return {
        totalScore,
        riskLevel,
        signals: activeSignals
    };
};
