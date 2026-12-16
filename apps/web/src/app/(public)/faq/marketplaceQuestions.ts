import { HelpCircle, Tag, ShoppingBag, Store } from "@esparex/ui";
interface FaqItem {
    id: string;
    question: string;
    answer: string;
}

export interface FaqCategory {
    id: string;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    items: FaqItem[];
}


export const marketplaceQuestions: FaqCategory[] = [
    {
        id: "general-account",
        title: "Account & Registration",
        description: "Login, OTP authentication, profile settings, and data privacy",
        icon: HelpCircle,
        items: [
            {
                id: "ga-1",
                question: "How do I create an account or log in to Esparex?",
                answer: "Esparex uses passwordless authentication. Simply click 'Login' or 'Post Ad', enter your 10-digit Indian mobile number, and submit the 6-digit One-Time Password (OTP) sent to your phone via SMS. No passwords or email verifications are required for standard user accounts."
            },
            {
                id: "ga-2",
                question: "What should I do if I do not receive the OTP SMS?",
                answer: "First, verify that you entered a valid 10-digit mobile number. Wait 60 seconds for network latency and use the 'Resend OTP' button if needed. Ensure your mobile number is not in Do-Not-Disturb (DND) mode for transactional SMS. If issues persist, try again after 5 minutes or contact support."
            },
            {
                id: "ga-3",
                question: "Can I control who sees my mobile number?",
                answer: "Yes. In your Account Profile Settings, under 'Mobile Number Visibility', you can choose between 'Show' (visible to all buyers), 'Hide' (buyers can only communicate via Esparex in-app chat), or 'On-Request' (buyers must request your number via chat)."
            },
            {
                id: "ga-4",
                question: "How do I permanently delete my Esparex account?",
                answer: "You can permanently delete your account at any time by going to Account Settings > Delete Account. Type 'DELETE' to confirm. Upon submission, all your active listings and chat profiles are immediately removed from public view, and identifiable data is purged in accordance with our data retention schedule."
            },
            {
                id: "ga-5",
                question: "Can I use multiple accounts with the same phone number?",
                answer: "No. Each 10-digit Indian mobile number is mapped to exactly one unique Esparex user profile. Maintaining duplicate or fraudulent secondary accounts is prohibited under our platform terms."
            }
        ]
    },
    {
        id: "buying-safety",
        title: "Buying & Finding Spare Parts",
        description: "Searching inventory, checking device fitment, chatting with sellers, and safe meetups",
        icon: ShoppingBag,
        items: [
            {
                id: "bs-1",
                question: "How do I search for specific device parts or repair services?",
                answer: "Use the top search bar to type the exact device brand and model (e.g., 'iPhone 13 display' or 'Samsung S22 battery') or select a category from the navigation menu. You can apply filters for Brand, Model, Condition, Location (City/Radius), and Price Range to find exact matches in your locality."
            },
            {
                id: "bs-2",
                question: "What is the difference between OEM, Refurbished, and Compatible parts?",
                answer: "OEM (Original Equipment Manufacturer) parts are authentic original components manufactured by or for the device brand. Refurbished parts are pre-owned original parts restored to full working order. Compatible (Aftermarket) parts are third-party replacements that match specifications but are produced by independent accessory manufacturers. Sellers are mandated to disclose this condition explicitly in every listing."
            },
            {
                id: "bs-3",
                question: "How do I contact and negotiate with a seller?",
                answer: "Click the 'Chat with Seller' button on any active ad. This opens our secure, real-time messaging portal where you can negotiate pricing, ask technical questions, request additional photos, and agree on a public meetup location."
            },
            {
                id: "bs-4",
                question: "Can I pay sellers through Esparex escrow or delivery?",
                answer: "Esparex is currently an open, hyper-local discovery marketplace. Payment and handover occur directly between you and the seller. We strongly advise meeting in person at a public location or technician shop to test components prior to making payments via UPI or cash."
            },
            {
                id: "bs-5",
                question: "What precautions should I take when buying screens or motherboard parts?",
                answer: "Always inspect electronic items in person. For screens, bring testing tools or meet at a local technician's workshop to test touch sensitivity, dead pixels, and brightness before paying. Never transfer advance booking fees to unverified sellers."
            }
        ]
    },
    {
        id: "selling-ads",
        title: "Selling & Posting Ads",
        description: "Listing devices, photo requirements, pricing, editing, and ad lifecycle",
        icon: Tag,
        items: [
            {
                id: "sa-1",
                question: "Is it free to post ads for used electronics and spare parts?",
                answer: "Yes! Posting standard classified ads on Esparex is completely free. We also offer optional premium 'Spotlight' ad boosts for sellers seeking top search placement and maximum reach."
            },
            {
                id: "sa-2",
                question: "What are the rules for uploading photos to an ad?",
                answer: "You must upload between 1 and 5 clear, real photographs of the actual item being sold (JPEG/PNG/WebP format, maximum 5MB each). Stock renders, internet photos, watermarks with external contact numbers, and inappropriate images are automatically rejected by our visual moderation engine."
            },
            {
                id: "sa-3",
                question: "Why does my ad title or description get a validation error?",
                answer: "Titles must be between 10 and 80 characters long and accurately name the brand, model, or part. Descriptions must be between 20 and 500 characters. Phone numbers, external URL links, repetitive keyword stuffing, and profanity are strictly forbidden in titles and descriptions."
            },
            {
                id: "sa-4",
                question: "How do I edit or mark my ad as 'Sold'?",
                answer: "Navigate to Account > My Ads. Click 'Edit' on any active listing to update the price, photos, or description. Once an item has been sold, click 'Mark as Sold' to immediately hide it from public search results and prevent unnecessary inquiries."
            },
            {
                id: "sa-5",
                question: "How long does a posted ad remain active?",
                answer: "Standard ads remain active for 30 days. You will receive an automated notification before expiration, allowing you to renew or reactivate the listing with a single click if the item is still available."
            },
            {
                id: "sa-6",
                question: "Can I list multiple spare parts in a single ad?",
                answer: "For clarity and search accuracy, we recommend creating individual listings for distinct high-value items (such as a display or motherboard). For stripped donor boards or bulk small ICs, you may list them as a single lot while detailing the components in the description."
            }
        ]
    },
    {
        id: "business-b2b",
        title: "Verified Business & Storefronts",
        description: "B2B wholesale suppliers, GST verification, trust badges, and storefront features",
        icon: Store,
        items: [
            {
                id: "bb-1",
                question: "What is a 'Verified Business' account on Esparex?",
                answer: "A Verified Business account is designed for wholesalers, repair shop owners, and electronics retailers. Verified profiles receive an official green 'Verified Business' shield badge on all listings, a dedicated public storefront URL, and enhanced buyer trust."
            },
            {
                id: "bb-2",
                question: "What documents are required to get the Verified Business shield?",
                answer: "To register your business, go to Account > Register Business and provide your registered Business Name, GSTIN (Goods and Services Tax Number), Shop & Establishment Act license or trade certificate, and physical shop address. Our compliance team verifies documents within 24 to 48 hours."
            },
            {
                id: "bb-3",
                question: "Can I manage inventory across multiple repair branches?",
                answer: "Yes. Business users can specify their primary workshop address and secondary service coverage localities to ensure nearby buyers and repair seekers locate their nearest store."
            },
            {
                id: "bb-4",
                question: "What happens if a business account submits false GST or trade documents?",
                answer: "Esparex enforces zero tolerance for counterfeit or fraudulent business credentials. Any account submitting forged or third-party GST certificates will be permanently suspended, all active listings wiped, and details recorded for platform security."
            },
            {
                id: "bb-5",
                question: "How do wholesale buyers contact B2B sellers for bulk purchases?",
                answer: "Wholesale buyers can visit a business's public storefront page, view their full catalog, and initiate bulk chat inquiries directly to negotiate volume pricing."
            }
        ]
    },
];
