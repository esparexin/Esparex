# Phase-wise Implementation Audit

## P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

| Phase | Scope | Resolved | Remaining originals |
|---|---|---:|---:|
| P1 | General source | 70 | 238 |
| P2 | Tests | 23 | 215 |
| P3 | Hooks | 32 | 183 |
| P4 | Page shells | 28 | 155 |
| P5 | UI components | 155 | 0 |

The repository gate, type-check, changed-file guard (1,147 sources) and lint passed. JSCPD found zero clones. Two mobile fixtures now live in Jest mock directories. Seven hook warnings remain around admin filter synchronization and web cleanup refs. The gate also warns about HTTP client creation in `ApiTransport.ts`. No release approval is implied.

## Historical size verification · 15 December 2026

Release remains open. The absolute guard still fails on 308 oversized files. [Per-file evidence](evidence/post/size-verification.json) and [verification details](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md) supersede earlier counts.

| Completed batch | Oversized after batch | Complexity after batch | Verification |
|---|---:|---:|---|
| Starting state | 382 | 12 | Absolute scan |
| Parameter objects and control flow | 372 | 0 | Core, web and API suites |
| Six information pages and API controllers | 348 | 0 | Rendered body comparison, controller tests and ID validation |
| Core utilities | 328 | 0 | Core and API suites |
| Web and admin libraries | 320 | 0 | Type checks, dependency cycles and duplicate scan |
| Seed orchestration | 318 | 0 | Compared all seven ordered calls with mocked persistence |
| Core test structure and browse loading | 312 | 0 | 52 focused core cases and seven browse cases |
| Catalog repository and discovery | 309 | 0 | Category and brand adapters, home and trending filters |
| Wallet dashboard policy | 308 | 0 | Six consistency tests and 362 fixed-clock output comparisons |

## Release follow-up · 14 December 2026

The dependency phase reached zero registry findings. Five additional payment and entitlement sources met their size limits and all three measured clones were removed. The absolute guard still fails on 382 files and 12 complexity findings. See the [register](REMEDIATION_PLAN.md) for remaining acceptance and the [test record](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md) for evidence.

## Remediation review · 14 December 2026

The [approved work register](REMEDIATION_PLAN.md) and [regression evidence](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md) supersede the original findings below. Local build, wallet contracts, database omission policy, invoice persistence, OTP suite organization, governance checks and responsive actions have changed. Source debt, moderate dependency findings and operational evidence remain open. Clean iOS and Android Expo exports passed. No phase is certified for production and the permanent lock remains inactive.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict and phase sources

No phase is newly certified complete by this audit. Historical completion marks are requirements/claims to test, not evidence that the current checkout passes. Sources are TODO.md (platform workflow checklists), docs/governance/enterprise-remediation-program.md (Waves 0–5), docs/audits/TECHNICAL_DEBT_REMEDIATION_BASELINE.md (Phases 0–10), governance/phases/phase-1.json (RN foundation IN_PROGRESS), and docs/governance/enterprise-audit-manual.md (60 audit phases grouped into five volumes). Their phase namespaces are distinct and must not be conflated.

Original acceptance detail is retained at the exact source references below. Where the repository only supplies a group-level phase description, individual phase objectives are unverified rather than invented. Fresh results are in REGRESSION_REPORT.md; source files alone cannot close acceptance.

## Cross-platform implementation matrix

| Workflow | Frontend evidence | Backend/shared owner | Current status and risk | Required acceptance |
|---|---|---|---|---|
| Auth/OTP/session | mobile auth feature; web AuthContext/Login; admin auth routes | identity domain, auth routes/middleware, contracts | Implemented source; provider delivery/session-device behavior unverified | OTP expiry/replay/rate-limit/logout and device recovery |
| Listings/services/parts | web ListingForm/BrowseListingsView/ad-card; mobile listings/postAd | listings/catalog/location domains and shared listing contracts | Implemented source; all state/variant paths not certified | Create/edit/publish/expire/sold/delete across listing types |
| Search/location/feed | web browse/location hosts; mobile listings | discovery/location and query validators | Source + targeted guards; real geospatial plans unverified | Hierarchy/zero-results/pagination/radius/expiry matrix |
| Wallet/plans/payments | usePlansWalletDashboard, mobile payment screens, admin finance | payments/credits/entitlements/idempotency | F-01 response validation, F-03 persistence boundary, F-08 error swallowing | Invalid DTO rejection; retry; callback/replay/atomic fulfillment |
| Chat/notifications | web account/messages; mobile chat/notifications | communications/notifications + Socket.IO workers | Source present; live delivery and reconnect unverified | Ownership, pagination, reconnect, read receipts and dedupe |
| Business/profile/admin | web account/business, admin pages, mobile business/user | identity/admin/core business services | Source present; role and KYC acceptance unverified | Actor/role/ownership/state transition matrix |
| UI/design system | packages/ui, mobile-ui, design-tokens | contracts and policy guards | Targeted static guards pass; rendered/device matrix incomplete | Keyboard/focus/ARIA/screen readers/mobile/desktop state matrix |
| Infrastructure/release | CI, render.yaml, jobs/workers, migrations | core config/models/adapters | F-02; advisories; live DB/DR/rulesets not certified | Isolated integration, clean builds, restore/load/SLO evidence |

## Enterprise remediation waves

| Wave / original objectives | Evidence and dependencies | Audit status / correction |
|---|---|---|
| 0 Safety: OTP, mobile auth/media, error envelope, CSRF, DLQ | enterprise-remediation-program.md:34; identity/auth routes; error middleware | Partial source evidence; F-06/F-07 and security dependency findings; provider staging proof needed |
| 1 Mobile parity: listing, refund, wallet, chat, notifications | program:50; apps/mobile/src/features; payments/communications | Acceptance unverified; depends on Wave 0 and provider/integration tests |
| 2 Contract & SSOT: contracts, state machines, domain migration, API coverage | program:61; contracts + 18 domain directories | Incomplete: F-01/F-03; no full OpenAPI coverage result |
| 3 Data integrity: TTL, cascades, atomic boosts/wallet, indexes | program:72; model indexes and entitlements/payment services | F-02; database state/atomicity not certified |
| 4 Frontend/observability: web CI, telemetry, SLOs/runbooks | program:83; root npm test and CI include web | Wiring verified; runtime SLO/alert evidence unverified |
| 5 Certification: E2E, DR, load, accessibility | program:94; Playwright and operations docs | Pending successful runtime/device/restore evidence; no release certification |

## Technical-debt program Phases 0–10

The September baseline records commits and historic PASS results. Those commits are not substitutes for current verification. Phase 0 discovery exists; Phase 1 detection tools exist; Phases 2–3 legacy deletion/redirect claims need external-consumer compatibility evidence; Phase 4 shared schemas exist; Phase 5 migration is incomplete globally (F-03); Phase 6 AdMetrics exists; Phase 7 canonical admin modals exist; Phases 8–9 prevention still retain nonzero baselines; Phase 10 current certification remains open. The strict new line policy adds F-04/F-05 debt rather than retroactively proving those historic checks failed.

## Checklist requirement ledger

Each row preserves the original checklist section reference, objectives and explicit file-path existence evidence. Status is source evidence only / acceptance unverified. Missing paths may be moves or stale documentation, not necessarily missing functionality. Dependencies are the matching domain row above; failures and remedies are in REMEDIATION_PLAN.md. Tests cannot be assigned to every requirement without a maintained acceptance-to-test mapping.

| Original requirement section | Objectives / acceptance references | Explicit maintained paths found / referenced | Status |
|---|---|---:|---|
| TODO.md:7 — 🔐 1. Authentication Stack (`AuthNavigator`) — ✅ **COMPLETED** | Login Screen (apps/mobile/src/features/auth/screens/LoginScreen.tsx); Brand Header & Logo layout alignment; Phone input formatting (+91 prefix, 10-digit validation) | 2/2 | Unverified acceptance; no new completion claim |
| TODO.md:28 — 🏠 2. Home & Marketplace (`MarketplaceScreen`) — ✅ **COMPLETED** | Marketplace Feed & Layout (apps/mobile/src/features/listings/presentation/screens/MarketplaceScreen.tsx); Header with Location selector trigger & Notification bell with unread badge; Pull-to-refresh listings stream | 2/2 | Unverified acceptance; no new completion claim |
| TODO.md:49 — 🔍 3. Search & Discovery (`SearchScreen`) — ✅ **COMPLETED** | Search Screen (apps/mobile/src/features/listings/presentation/screens/SearchScreen.tsx); Instant search query input with clear (X) button; Recent searches history list with tap-to-search & "Clear All" | 2/2 | Unverified acceptance; no new completion claim |
| TODO.md:68 — 📝 4. Post Ad 3-Step Wizard (`PostAdScreen`) — ✅ **COMPLETED** | Step 1: Category Selection (apps/mobile/src/features/postAd/presentation/steps/StepCategory.tsx); Visual category cards grid (CategoryCard); Stepper indicator (WizardProgress Step 1 of 3) | 3/3 | Unverified acceptance; no new completion claim |
| TODO.md:96 — 💬 5. Chat & Real-Time Messaging (`ChatNavigator`) — ✅ **COMPLETED** | Conversation List Screen (apps/mobile/src/features/chat/presentation/screens/ConversationListScreen.tsx); Search conversations bar with real-time text filter; Conversation rows (Avatar, Store/User Name, Listing thumbnail snippet, Last message preview, Timestamp) | 2/2 | Unverified acceptance; no new completion claim |
| TODO.md:114 — 👤 6. Profile, Business & Settings (`ProfileNavigator`) — ✅ **COMPLETED** | Profile Overview Screen (apps/mobile/src/features/user/presentation/screens/ProfileScreen.tsx); Header with user avatar, name, verification badge, and contact details; Categorized menu sections (ProfileMenuSection: My Activity, Business & Plans, Preferences & Legal) | 12/12 | Unverified acceptance; no new completion claim |
| TODO.md:175 — 🔎 7. Product Detail Screen (`ListingDetailsScreen`) — ✅ **COMPLETED** | Listing Details Screen (apps/mobile/src/features/listings/presentation/screens/ListingDetailsScreen.tsx); Full-width image gallery swipe with pagination dots (ImageCarousel); Fullscreen lightbox image zoom view & share action | 1/1 | Unverified acceptance; no new completion claim |
| TODO.md:191 — 🔔 8. Notifications Screen (`NotificationScreen`) — ✅ **COMPLETED** | Notifications Hub (apps/mobile/src/features/notifications/presentation/screens/NotificationScreen.tsx); Notification list stream with categorized icons (Chat, Ad status, Price drop, Smart Alert); "Mark all read" action & unread indicator badge | 1/1 | Unverified acceptance; no new completion claim |
| TODO.md:200 — 🎨 9. Design System & Accessibility Quality Gate — ✅ **COMPLETED** | Design Tokens Compliance; Zero hardcoded color literals (all colors use @esparex/design-tokens semantic tokens); Zero unhoisted inline style objects (StyleSheet.create utilized) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:223 — 🧭 1. Header & Global Navigation Shell (`components/layout/`) — ✅ **COMPLETED** | Global Header (apps/web/src/components/user/Header.tsx); Single-instance responsive component (CSS breakpoints hidden md:flex, flex md:hidden); Location selector modal trigger & active city pill | 2/3 | Unverified acceptance; no new completion claim |
| TODO.md:242 — 🏠 2. Home Feed & Discovery Experience (`app/page.tsx`) — ✅ **COMPLETED** | Hero & Banner Placement; Monetization display slot & hero announcement; Dynamic location-aware greeting & stats | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:256 — 🔍 3. Search & Browse Results View (`app/search/page.tsx`) — ✅ **COMPLETED** | Search Engine & Filter Drawer; URL search params synchronization (q, categoryId, minPrice, maxPrice, condition, verifiedOnly, sort); Multi-faceted filter sidebar on Desktop / Bottom Sheet on Mobile | 2/2 | Unverified acceptance; no new completion claim |
| TODO.md:273 — 📱 4. Listing Detail & Media Lightbox (`app/ads/[slug]/page.tsx`) — ✅ **COMPLETED** | Media Viewer & Lightbox (apps/web/src/components/user/listing-detail/AdImageLightbox.tsx); High-res image carousel with thumbnail navigation; Fullscreen zoomable lightbox modal with keyboard Escape / Arrow key support | 3/3 | Unverified acceptance; no new completion claim |
| TODO.md:291 — 📝 5. Post Ad, Service & Spare Part Publishing (`apps/web`) — ✅ **COMPLETED** | Post Ad 3-Step Wizard (apps/web/src/app/(private)/post-ad/page.tsx); Step 1: Category & Device identification (Category, Brand, Model, Condition); Step 2: Details & Pricing (Title, Description, Price, Location with Zod empty-string unions) | 5/5 | Unverified acceptance; no new completion claim |
| TODO.md:311 — 💬 6. Chat & Real-Time Messaging (`app/chat/page.tsx`) — ✅ **COMPLETED** | Conversation Hub; Thread list with search filter & unread counter badges; Active conversation pane with real-time WebSocket connection | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:323 — 👤 7. User Account & Management (`app/account/`) — ✅ **COMPLETED** | Account Dashboard & Inventory; My Ads management (app/account/ads/page.tsx: Active, Pending, Sold, Expired) with edit / delete / mark sold actions; My Services inventory (app/account/services/page.tsx: Active, Expired) with edit / renew / delete actions | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:334 — 🏢 8. Business & Service Center Directory (`app/business/`) — ✅ **COMPLETED** | Business Directory & Profile Management; Verified repair shops & spare part wholesaler profiles; Location-based service center locator | 1/1 | Unverified acceptance; no new completion claim |
| TODO.md:345 — ♿ 9. Accessibility, Design Tokens & CWV Quality Gate — ✅ **COMPLETED** | WCAG 2.2 AA Compliance; 100% keyboard navigable with visible focus rings (focus-visible:ring-2); Semantic HTML and descriptive aria-label / role attributes | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:364 — 📋 1. Listing Moderation & Content Safety (`app/ads/`) — ✅ **COMPLETED** | Moderation Queue & Table; High-density moderation queue (Pending Review, Live, Rejected, Expired); Bulk & single-action approval / rejection with preset rejection reasons | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:373 — 👥 2. User & Business Verification (`app/users/` & `app/businesses/`) — ✅ **COMPLETED** | User Management & KYC; User directory with search, ban/unban toggle, and session revocation; Business KYC verification approval / rejection flow (/business-requests) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:381 — 💳 3. Monetization, Plans & Finance (`app/plans/` & `app/finance/`) — ✅ **COMPLETED** | Plans & Revenue Ledger; User listing plans & Business subscription plans configuration; Order history, payment gateway transaction status (Razorpay/Stripe), and refund actions | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:390 — 🚨 4. Disputes, Reports & Security Audit (`app/reports/` & `app/security/audit/`) — ✅ **COMPLETED** | Dispute Resolution Hub; User report triage queue (Fraud, Prohibited Item, Spam, Duplicate); Seller penalty & ad takedown actions with automated user notifications | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:398 — 📊 5. Catalog, Locations & Admin Density UI Gate — ✅ **COMPLETED** | Catalog & Geo-Location Management; Hierarchical catalog manager (Categories, Brands, Device Models, Spare Part Types); Location hierarchy manager (State, City, Tier-1/2/3 metro tagging, Geofencing) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:415 — 🔒 1. Auth, Sessions & Security Middleware (`backend/api`) — ✅ **COMPLETED** | OTP Engine & Session Security; SMS OTP dispatch with rate limiting & exponential lockout protection; JWT access token issuance, refresh token rotation, and single-session revocation | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:423 — 💰 2. Payment Webhooks, Plans & Idempotency (`core` & `backend/api`) — ✅ **COMPLETED** | Payment Processing Engine; Razorpay & Stripe webhook signature verification with replay protection; FEFO Entitlement consumption engine for paid listing credits | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:431 — 🗄️ 3. Domain Services, Spatial Queries & Lifecycle (`core`) — ✅ **COMPLETED** | Listing Engine & Spatial Location Search; Listing lifecycle state machine (Draft → Pending → Live → Sold → Expired → Deleted); MongoDB 2dsphere spatial indexing & GeoJSON point validation | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:446 — 🌐 1. Public Pages Audit (Guest Accessible) | See referenced checklist for detailed sub-requirements | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:448 — 1.1 Marketplace / Home Screen (`ROUTES.HOME_TAB`) — ✅ **AUDITED & VERIFIED** | iOS & Android UI parity (feed rendering, header spacing, status bar inset); Location selector modal trigger & debounced city search; Category pill horizontal scroll & selection state | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:463 — 1.2 Search & Discovery Screen (`ROUTES.SEARCH_TAB`) — ✅ **AUDITED & VERIFIED** | iOS & Android keyboard auto-dismiss & clear search query (X) button; Recent searches localStorage cache & "Clear All" action; Trending searches chips tap-to-search behavior | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:474 — 1.3 Listing Details Screen (`ROUTES.LISTING_DETAILS`) — ✅ **AUDITED & VERIFIED** | Image carousel pagination dots & smooth swipe on iOS & Android; Native share sheet trigger (Share.share); Dynamic sticky action bar: "Edit" for owner vs "Chat with Seller" for buyer | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:488 — 1.4 Login Screen (`ROUTES.LOGIN`) — ✅ **AUDITED & VERIFIED** | Mobile input format (+91 prefix, 10-digit strict validation & paste normalization); Input font size >= 16px to prevent viewport zoom jumps; "Send OTP" CTA button active/disabled states & loading spinner | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:498 — 1.5 OTP Verification Screen (`ROUTES.OTP`) — ✅ **AUDITED & VERIFIED** | 6-digit segmented OTP input cells auto-focus progression; SMS OTP auto-fill & clipboard paste support (iOS & Android); Resend OTP countdown timer & cooldown lock | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:510 — 1.6 Terms & Privacy Policy Screen (`ROUTES.TERMS_AND_PRIVACY`) — ✅ **AUDITED & VERIFIED** | Accessible navigation back button (44px touch target, safe dismissal fallback to MAIN_STACK, Android BackHandler) & clean typography hierarchy; Segmented section filter tabs (All, Terms of Service, Privacy Policy, Safety & Grievance) with badge indicators; Statutory compliance review: Intermediary status (IT Act 2000 Sec 79), 18+ eligibility (Indian Contract Act 1872), in-person safety advisory, Rule 3(1)(b) prohibited goods, DPDP Act 2023 data rights & deletion | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:523 — 🔒 2. Hybrid / Gated Pages Audit (In-Screen Barrier for Guests) | See referenced checklist for detailed sub-requirements | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:525 — 2.1 Post Ad Screen (`ROUTES.POST_AD_TAB`) | Guest gate: Unauthenticated users see "Sign in to post an ad" CTA; 3-step wizard workflow (Category → Details & Pricing → Media & Publishing); Step-isolated form validation (cannot advance without required fields) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:538 — 2.2 Chat / Messages Screen (`ROUTES.CONVERSATION_LIST`) | Guest gate: Unauthenticated users see "Sign in to view messages" CTA; Real-time conversation list with participant avatar, listing snippet, last message, and timestamp; Unread conversation badge counter | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:549 — 2.3 Profile Overview Screen (`ROUTES.PROFILE_OVERVIEW`) | Guest gate: Welcome card with Guest Avatar & "Sign In / Register" CTA; Authenticated view: User profile card, verification badge, and categorized menu sections; Dynamic menu routing (My Listings, Saved Ads, Smart Alerts, Business, Plans, Settings) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:561 — 🔐 3. Strictly Private Pages Audit (Auth Session Required) | See referenced checklist for detailed sub-requirements | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:563 — 3.1 Chat Thread Screen (`ROUTES.CHAT_THREAD`) | Buyer vs. Seller message bubble styling & layout; Message receipts (MobileChatMessageReceipt: Sent, Delivered, Read, Failed); Quick reply chips ("Is this still available?", etc.) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:575 — 3.2 Notifications Screen (`ROUTES.NOTIFICATIONS`) | Categorized notification icons (Chat, Ad Status, Price Drop, Smart Alert); Deep-link navigation on tap (esparex://chat/thread/:id, esparex://listing/:id); "Mark all read" action & unread indicator badge | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:586 — 3.3 Account Settings Screen (`ROUTES.PROFILE_SETTINGS`) | Account details card with "Edit" modal (EditProfileModal.tsx); Push notification toggle switch with optimistic UI update; Sign Out action with confirmation dialog & token cleanup | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:595 — 3.4 My Listings Screen (`ROUTES.MY_LISTINGS`) | Status tabs filter (All, Live, Pending, Sold, Expired, Draft); Infinite scroll pagination & pull-to-refresh; Tap to navigate to listing details or edit listing | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:603 — 3.5 Edit Listing Screen (`ROUTES.EDIT_LISTING`) | Pre-filled form with current title, price, description; Client-side validation: title required, non-negative price; Optimistic mutation handling & back navigation upon success | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:611 — 3.6 Saved Ads Screen (`ROUTES.SAVED_ADS`) | Grid/list of favorited ads with optimistic unsave/remove action; Empty state with "Explore Listings" navigation button; GET /api/v1/listings/saved (returns bookmarked ads for the authenticated user) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:619 — 3.7 Smart Alerts Screen (`ROUTES.SMART_ALERTS`) | Active search alerts list with criteria overview (keyword, category, location, max price); "Create Smart Alert" modal dialog (CreateSmartAlertModal.tsx); Delete alert action with confirmation alert | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:629 — 3.8 Business Registration Screen (`ROUTES.BUSINESS_REGISTRATION`) | 4-step wizard (Business Info, Location Details, Document Uploads, Review & Submit); GSTIN format validation & document upload handling; Cancellation & exit confirmation dialog | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:637 — 3.9 Business Status Screen (`ROUTES.BUSINESS_STATUS`) | Status banner states (Pending Verification, Verified Business, Application Rejected); Rejection explanation & "Update Application" navigation; GET /api/v1/business/profile (returns business verification status) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:644 — 3.10 Edit Business Profile Screen / Flow (`ROUTES.BUSINESS_REGISTRATION` / Edit Mode) | Edit flow for active/verified businesses to update store information, shop address, and contact details; Form pre-hydration with current business profile data; Dynamic CTA in BusinessStatusScreen for verified businesses | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:653 — 3.11 Plan Selection & Wallet Screen (`ROUTES.PLAN_SELECTION`) | Tier cards: Ad posting credit packages & Spotlight promotion slots; Current credit balance overview; Razorpay payment checkout integration with dismiss & error handlers | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:663 — 3.12 Transaction History Screen (`ROUTES.TRANSACTION_HISTORY`) | Transaction cards: order amount, credits granted, date, and status (SUCCESS, PENDING, FAILED); Pull-to-refresh & empty history view; GET /api/v1/payments/transactions (user transaction ledger) | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:672 — 📱 4. Cross-Platform Parity & Technical Verification Gate | Platform Native Parity:; iOS vs Android visual inspection (spacing, typography, borders, shadows); Hardware back button navigation on Android tested across all modal & wizard screens | 0/0 | Unverified acceptance; no new completion claim |
| TODO.md:689 — 📚 5. Documentation & Supporting Files Audit Remediation — ✅ **COMPLETED** | Internal Link Audit: 166 markdown files scanned; 0 broken links remaining (EA-060); Canonical Ownership & Registry: Synchronized CANONICAL_OWNERSHIP_REGISTRY.json & PROJECT_CONTEXT.json with monorepo state (EA-061); Architecture SSOT Alignment: Resolved component ownership and admin framework contradictions (EA-062) | 0/0 | Unverified acceptance; no new completion claim |

## Audit manual phases 1–60

The checked-in manual provides volume-level coverage, not an individual acceptance matrix for each numbered phase. Every phase is recorded below to keep missing evidence explicit.

| Phase | Original volume scope | Status and closure requirement |
|---|---|---|
| 1 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 2 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 3 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 4 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 5 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 6 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 7 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 8 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 9 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 10 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 11 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 12 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 13 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 14 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 15 | V1 modules / SSOT; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 16 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 17 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 18 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 19 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 20 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 21 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 22 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 23 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 24 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 25 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 26 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 27 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 28 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 29 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 30 | V2 API / FE / business / DB / UX / security / tests / deployment; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 31 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 32 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 33 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 34 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 35 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 36 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 37 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 38 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 39 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 40 | V3 journeys / queues / lifecycle / observability / ownership; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 41 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 42 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 43 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 44 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 45 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 46 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 47 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 48 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 49 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 50 | V4 architecture / certification / infra / AI / readiness; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 51 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 52 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 53 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 54 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 55 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 56 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 57 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 58 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 59 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |
| 60 | V5 data / integration / flags / DR / scale / governance; manual:56 | Individual requirements and acceptance evidence unverified; map to source/tests before certification |

## RN foundation and action ledger

governance/phases/phase-1.json:4 remains IN_PROGRESS and names Esparex-RN; it is not evidence that all current monorepo mobile workflows are incomplete or complete. Confirm its intended repository/version scope. The action register reuses EA-042–EA-051; F-10 prevents unambiguous phase traceability until those references are disambiguated. No speculative feature additions are proposed.

## Domain migration evidence

Counts cover TypeScript under each domain. Tests elsewhere in core and backend are excluded here. A model import may be type-only. F-03 confirms direct queries in the invoice path.

| Context | Files | Ports directory | Colocated specs | Application files importing models | Sample evidence |
|---|---:|---:|---:|---:|---|
| admin | 2 | 1 | 0 | 0 | `core/src/domains/admin/index.ts` |
| analytics | 6 | 0 | 0 | 4 | `core/src/domains/analytics/application/services/AnalyticsService.ts` |
| boosts | 10 | 1 | 0 | 6 | `core/src/domains/boosts/application/services/AdSlotService.ts` |
| catalog | 51 | 8 | 0 | 14 | `core/src/domains/catalog/application/hierarchy/mutation.ts` |
| communications | 11 | 2 | 0 | 6 | `core/src/domains/communications/application/services/ChatAvailabilityService.ts` |
| credits | 2 | 0 | 0 | 1 | `core/src/domains/credits/application/CreditRulesEngine.ts` |
| discovery | 11 | 0 | 0 | 3 | `core/src/domains/discovery/application/services/SavedSearchService.ts` |
| entitlements | 6 | 0 | 1 | 4 | `core/src/domains/entitlements/application/EntitlementBalanceService.ts` |
| fraud | 4 | 0 | 0 | 1 | `core/src/domains/fraud/application/services/FraudDetectionService.ts` |
| idempotency | 3 | 1 | 0 | 0 | `core/src/domains/idempotency/adapters/outbound/database/MongoIdempotencyRepositoryAdapter.ts` |
| identity | 20 | 1 | 0 | 10 | `core/src/domains/identity/application/auth/AuthService.ts` |
| listings | 48 | 3 | 0 | 15 | `core/src/domains/listings/application/ad/AdCreationService.ts` |
| location | 6 | 5 | 0 | 0 | `core/src/domains/location/index.ts` |
| moderation | 11 | 0 | 0 | 0 | `core/src/domains/moderation/classifiers/DuplicateImageService.ts` |
| monetization | 2 | 0 | 0 | 1 | `core/src/domains/monetization/application/MonetizationRulesEngine.ts` |
| notifications | 34 | 1 | 4 | 11 | `core/src/domains/notifications/application/AdminNotificationService.ts` |
| payments | 29 | 9 | 2 | 13 | `core/src/domains/payments/application/AdminPlanService.ts` |
| trust | 2 | 0 | 0 | 1 | `core/src/domains/trust/application/services/TrustService.ts` |

## Current acceptance evidence · 14 December 2026

Backend 417/417, core 538/542, Web 525/525, Admin 111/111 and mobile 307/307. The four core failures affect C-15 balance agreement. Phase 10 and Wave 5 remain open because build and browser acceptance failed. Wave 0 has a confirmed release blocker F-15. Wave 2 has the F-13 fixture mismatch. Web discovery has the measured F-14 target-size issue. The full results and limits are in [regression evidence](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md).
