import { ShieldCheck, Wrench, ShieldAlert, CreditCard } from "@esparex/ui";
import { LEGAL_GRIEVANCE_EMAIL, LEGAL_SUPPORT_PHONE } from "@/lib/legal";
import type { FaqCategory } from "./marketplaceQuestions";

export const supportQuestions: FaqCategory[] = [
    {
        id: "repair-services",
        title: "Repair Services & Technicians",
        description: "Listing technician services, on-site vs walk-in repairs, turnaround times, and reviews",
        icon: Wrench,
        items: [
            {
                id: "rs-1",
                question: "How do I list my electronic repair services as a technician?",
                answer: "Click 'Post Service' from the main menu. Select the service categories you specialize in (e.g., Screen Replacement, Battery Service, Motherboard Micro-soldering, Water Damage Diagnostics), specify your turnaround time, starting prices, and whether you offer on-site service or shop walk-in."
            },
            {
                id: "rs-2",
                question: "What is the difference between 'On-Site' and 'Shop Walk-In' services?",
                answer: "'Shop Walk-In' means customers bring devices directly to your physical workshop. 'On-Site' indicates that you or your technicians travel to the customer's home or office location to perform diagnosis and repairs."
            },
            {
                id: "rs-3",
                question: "How are repair service disputes or warranties handled?",
                answer: "Technicians are required to clearly state their warranty duration (e.g., 30-day screen touch warranty, 90-day battery warranty) in their listing description and written customer receipts. Disputes should be resolved amicably between the parties based on the advertised warranty terms."
            },
            {
                id: "rs-4",
                question: "Can customers leave reviews for repair services?",
                answer: "Yes. Customers who engage with technicians on Esparex can leave verified star ratings and feedback to help build long-term reputation and credibility across the local community."
            },
            {
                id: "rs-5",
                question: "Are unauthorized IMEI alteration or FRP bypass services permitted?",
                answer: "No. Esparex strictly prohibits any services that violate Indian cyber laws, including IMEI reprogramming, illegal unlocking of stolen devices, or unauthorized SIM duplication. Listings of this nature are immediately banned."
            }
        ]
    },
    {
        id: "moderation-rules",
        title: "Moderation, Approvals & Prohibited Items",
        description: "Ad screening, 'Held for Review' status, prohibited goods blacklist, and appeals",
        icon: ShieldAlert,
        items: [
            {
                id: "mr-1",
                question: "Why is my new ad showing 'Held for Review' or 'Pending'?",
                answer: "To protect buyers from scams and counterfeit goods, newly submitted or edited ads are scanned by our automated AI moderation system. If an ad contains high-value keywords, new image uploads, or price anomalies, it is queued for a brief manual check (typically completed within 15–60 minutes)."
            },
            {
                id: "mr-2",
                question: "What items and services are strictly prohibited on Esparex?",
                answer: "Prohibited items include: stolen devices/parts, counterfeit products falsely branded as OEM, devices with tampered IMEI numbers, iCloud/FRP bypass tools for stolen phones, hazardous damaged batteries, weapons, non-tech goods, adult content, and deceptive financial/loan schemes."
            },
            {
                id: "mr-3",
                question: "Why was my listing rejected?",
                answer: "Common reasons for ad rejection include: (1) Uploading stock/internet photos instead of real photos; (2) Including phone numbers or URLs in titles or images; (3) Prohibited or counterfeit products; (4) Deceptive pricing (e.g., ₹1 for a high-end smartphone); (5) Duplicate listing submissions."
            },
            {
                id: "mr-4",
                question: "How do I report a suspicious ad or scammer?",
                answer: "On any listing page or in a chat conversation, click the 'Report' flag icon. Select the appropriate reason (Spam, Scam, Prohibited Item, Offensive Content, Misleading Info, or Sold Elsewhere) and add details. Our Trust & Safety team reviews reports promptly."
            },
            {
                id: "mr-5",
                question: "How can I appeal a rejected ad or account suspension?",
                answer: "If you believe your listing was rejected in error, you can edit the ad to address the flagged issue or email our moderation support desk at support@esparex.in with your listing ID."
            }
        ]
    },
    {
        id: "payments-spotlight",
        title: "Spotlight Ads, Payments & Billing",
        description: "Promoting listings, spotlight visibility, accepted payment methods, and no-refund policy",
        icon: CreditCard,
        items: [
            {
                id: "ps-1",
                question: "What is an 'Ads Spotlight' promotion?",
                answer: "Spotlight is a paid promotional boost that pins your spare part or service listing to the top of category feeds, homepage highlights, and search result headers, increasing views by up to 5x."
            },
            {
                id: "ps-2",
                question: "What payment methods are supported for Spotlight promotions?",
                answer: "We support secure digital payments through authorized Indian payment gateways, including UPI (Google Pay, PhonePe, Paytm, BHIM), Net Banking, Debit Cards, and Credit Cards."
            },
            {
                id: "ps-3",
                question: "What is the Esparex Refund Policy for paid promotions and subscriptions?",
                answer: "Esparex maintains a strict No-Refund Policy. All payments made for Spotlight ads, listing promotions, boost credits, and business storefront subscriptions are non-refundable once activated or served on the platform. In the event of a verified duplicate technical charge, refunds will be reversed to the original payment method upon verification."
            },
            {
                id: "ps-4",
                question: "Can I get a GST tax invoice for business advertising expenses?",
                answer: "Yes. Business users with a registered GSTIN on file automatically receive a GST-compliant tax invoice for all paid Spotlight promotions and subscription renewals in their Account Dashboard."
            }
        ]
    },
    {
        id: "trust-safety",
        title: "Trust, Safety & Scam Prevention",
        description: "Safe transaction practices, fake UPI alerts, testing parts, and avoiding fraud",
        icon: ShieldCheck,
        items: [
            {
                id: "ts-1",
                question: "What is the #1 rule for avoiding scams on Esparex?",
                answer: "Never pay upfront to unverified individual sellers. Always meet in person at a public place or technician shop, physically inspect and test the device/part, and only then transfer payment."
            },
            {
                id: "ts-2",
                question: "How do fake UPI payment screenshot scams work, and how can sellers stay safe?",
                answer: "Fraudulent buyers sometimes generate fake UPI transfer screenshots using simulation apps. As a seller, NEVER hand over your item based on a screenshot shown by the buyer. Always verify that you have received the official transaction SMS or notification directly from your own bank app."
            },
            {
                id: "ts-3",
                question: "What should I do if a seller asks for a 'courier booking fee' or 'delivery deposit'?",
                answer: "Do not transfer money. Legitimate local sellers will arrange an in-person exchange. Demanding upfront courier deposits or customs clearance fees is a classic scam pattern. Report the user immediately."
            },
            {
                id: "ts-4",
                question: "Why should I keep all communications inside the Esparex chat?",
                answer: "Keeping conversations within the Esparex chat protects you. If a dispute or scam attempt occurs, our moderation and safety team can review the verified chat logs to take swift enforcement action or provide evidence to law enforcement."
            },
            {
                id: "ts-5",
                question: "Where can I report illegal activity or contact the Grievance Officer?",
                answer: `For critical safety concerns, cyber fraud, or statutory complaints, contact our Grievance Officer directly at ${LEGAL_GRIEVANCE_EMAIL} or call ${LEGAL_SUPPORT_PHONE}. All statutory grievances are acknowledged within 24 hours.`
            }
        ]
    }
];
