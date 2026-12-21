# Esparex v1.0.0 Beta Release Notes

**Target Milestone**: `v1.0.0-beta`  
**Target Release Date**: August 2026  
**Commit SHA**: `cf467f31e44981ec9725196f8a29349337874f7f`  

---

## Key Highlights

- The Post Ad form loads when opened. You can close it while it loads and return to the listing page.

- Listing details use a single responsive heading and clearer dark mode owner notice. Post Ad focuses the first invalid field in the current step. Business profile Next advances to review without saving, and cancelling photo selection no longer reports an upload limit.

- Service cards and detail pages use consistent prices and quote requests. Business registration and editing now accept names up to the 120-character contract limit. Sign-in uses the shared OTP validation rule.

- The user website follows the device theme. Dark forms have clearer dropdowns, validation messages and action buttons. Switching Make Free off restores the price entered in the current form.

- Service and spare-part listings now show one compatible brand. Services still support multiple service types. Photo counters reflect the applicable upload limit. Field labels, validation focus, keyboard selection and alert radius announcements have been improved.

- Location and brand searches retain typed text across rotation. Landscape sign-in keeps the phone field visible with the keyboard open. Listing owners can select promotion options using arrow keys.

- Mobile keyboard (local candidate, EA-096) — Location and brand pickers follow the keyboard edge. Editable dialogs keep focused fields in view. Automatic location denial no longer interrupts sign-in.

- Mobile location search (local candidate, EA-095) — The search field follows the visible area as the keyboard opens. The location panel now has one close button.

- Listing navigation (local candidate, EA-094) — Detail links fit on one mobile row. Seller and Saved share the marketplace grid. Removing a saved item keeps keyboard focus in the list or moves it to Explore Marketplace when empty.

- Listing grid (local candidate, EA-093) — Cards reserve two title lines and keep the photo clear of type badges. The favorite button reflects saved items and regains focus after closing sign-in.

- Home feed (local candidate, EA-092) — Listing tabs now reserve card space during loading and keep footer links available while scrolling. The tester confirmed smooth tab swipes on iPhone Safari.

- **Home categories (pending deployment)**. Rotating to landscape keeps the Smartphones label on one line at standard text size.

- **Short Home feeds (pending deployment)**. Fewer swipes are needed to reach the footer when results are limited. On mobile, the three footer link groups now sit side by side.

- **Scrolled Home filters (pending deployment)**. Switching listing types clears the previous tab’s links while new results load. Cached first pages appear immediately, and the footer stays below the visible filters during slow updates.

- **Home filters (pending deployment)**. Switching between long, short and empty results keeps the footer below the first screen. Empty results suggest another listing type or location.

- **Home and tablet search (pending deployment)**. Tablet search has more typing space and a shorter hint. The desktop Home footer stays in place when a single row of listings refreshes to an empty result.

- **Desktop header (pending deployment)**. Search and Post Ad stay in place while the site restores your session.

- **Web readability (pending deployment)**. Home headings and grid prices are larger. Listing names have more natural spacing. Slow connections can keep the initial fallback font for the page visit, preventing a late text change. The Home footer stays in place when the inline placement loads without an ad.

- **Location correction (pending deployment)**: Reverse geocoding matches administrative labels such as “Macherla Mandal” to the canonical nearby settlement before nearest-place fallback. The Web picker uses API location labels and IDs, removes hardcoded city shortcuts and fabricated coordinates, and improves keyboard navigation.
- **Post Ad 2.0 Wizard**: 4-step streamlined listing creation flow with Zod validation, auto-draft recovery, and WebP image optimization.
- **Single-Instance Responsive UI**: Unified responsive layouts across Web and Mobile with zero component duplication (`hidden md:flex`).
- **Platform Reliability Probes**: Express `/health/liveness` and `/health/readiness` endpoints monitoring Redis & MongoDB connectivity.
- **Design System SSOT**: 100% design token compliance across all 11 workspace packages with 0 suppressions.
- **Mobile Frontend UI/UX SSOT & Viewport Zoom Prevention**: Normalized 100% of user forms, eliminated sub-16px input zoom jumps on iOS Safari (`text-body-lg md:text-body`), enforced 44px minimum mobile touch targets, and standardized all action buttons to `@esparex/ui/Button` variants.
- **Mobile Virtual Keyboard & Overlay Viewport Elevation**: Dynamic `--keyboard-height` computation, seamless bottom sheet elevation above virtual keyboards, safe delayed focus preventing WebKit layout jumps, Android `interactiveWidget: 'resizes-content'`, and sticky primary CTA accessibility across all mobile dialogs and drawers.
- **High-Performance Feeds**: `@shopify/flash-list` mobile feed rendering for 60fps scrolling performance.

---

## Included Deliverables Matrix

| Pillar | Capability | Status | Reference |
|---|---|:---:|---|
| **Marketplace Experience** | Post Ad 2.0 Wizard | ✅ Beta Ready | `apps/web`, `apps/mobile` |
| **Marketplace Experience** | Search & Keyword Matching | ✅ Beta Ready | `@esparex/core` AdQueryService |
| **Marketplace Experience** | Buyer-Seller Real-Time Chat & Thread Controls | ✅ Beta Ready | `@esparex/core`, `backend/api`, `apps/web`, `apps/mobile` |
| **Marketplace Experience** | Buyer-Seller Chat Accessibility & Design Token Remediation | ✅ Beta Ready | `apps/web`, `apps/mobile` |
| **Marketplace Experience** | Real-Time Notifications & Push Engine Remediation | ✅ Beta Ready | `apps/web`, `apps/mobile` |
| **Marketplace Experience** | Mobile Virtual Keyboard & Overlay Viewport Elevation | ✅ Beta Ready | `apps/web`, `packages/ui` |
| **Finance & Payments** | FEFO Entitlements, Payments & Invoice Engine | ✅ Beta Ready | `@esparex/core`, `backend/api` |
| **Finance & Payments** | Invoice PDF Design & Order Details Integration | ✅ Beta Ready | `@esparex/core` InvoicePdfService |
| **Finance & Payments** | Optional GST & Unconfigured Email System Handling | ✅ Beta Ready | `@esparex/contracts`, `@esparex/core`, `backend/api`, `apps/web` |
| **Location & Discovery** | India Geo-Taxonomy, Radius Search & IP Auto-Location | ✅ Beta Ready | `@esparex/core`, `apps/web`, `apps/mobile` |
| **Location & Discovery** | Search & Filter Aggregation Pipeline Remediation | ✅ Beta Ready | `@esparex/core`, `apps/web` |
| **Admin Governance** | Select, Multi-Select & Checkbox Indeterminate Remediation | ✅ Beta Ready | `packages/ui`, `apps/admin` |
| **Admin Governance** | Admin Dashboard Semantic Token Alignment | ✅ Beta Ready | `apps/admin` Layout Primitives |
| **Design System** | Mobile & Shared UI Design Token Remediation | ✅ Beta Ready | `@esparex/design-tokens`, `packages/mobile-ui`, `apps/mobile` |
| **Marketplace Experience** | Mobile Frontend UI/UX SSOT Remediation & Viewport Zoom Prevention | ✅ Beta Ready | `apps/web` Form Controls, Dialogs & Touch Targets |
| **Platform Reliability** | Express Health Probes | ✅ Beta Ready | `backend/api/src/routes/health.ts` |
| **Performance** | FlashList Feed Integration | ✅ Beta Ready | `apps/mobile/src/features/listings` |
| **Security** | CORS & Secure Cookies | ✅ Beta Ready | `backend/api` Middleware |

---

## Engineering & Reliability Notes

- **CI lifecycle fix — recurring 45-minute workflow cancellation eliminated**: The `Esparex CI / Lint, Test, and Build Monorepo` smoke step booted the full backend and never exited, so GitHub killed runs at the job timeout. The backend lifecycle is now explicit (`bootstrap()` → `startListener()` → `shutdownServer()`) with a dedicated bounded smoke entrypoint (`backend/api/src/smoke.ts`) that verifies the real `/health` endpoint and shuts down cleanly in ~1s. Reference `EA-034`.

## Unreleased · 14 December 2026

Wallet loading failures now surface a retry action. Checkout rate limits now tell the user when to try again. Dashboard snapshots retain zero-value transactions, pack names and posting dates. Mobile search actions have larger touch targets. Browse and admin messages use higher contrast colors. Deployment awaits the [regression review](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md).

Post Ad and business listing dialogs now use the same decorative background. The background stays outside keyboard navigation and the accessibility tree while users interact with the foreground.

### 15 December 2026 · Unreleased catalog validation

Catalog operations using the shared ID validator now return HTTP 400 for a malformed ID before calling the catalog service. Valid IDs keep the existing route and response shape.

### 18 December 2026 · Unreleased user Web usability

Search filters now fit small screens and keep their actions visible. Mobile filter, view, sort and listing-type controls have larger touch areas; price fields have accessible names and search location text has improved contrast. The footer uses one responsive set of links, and the posting invitation has simpler copy and one clear action. Empty category headings and repeated modal errors during passive discovery have been removed. These changes are local and await release acceptance; real-device, screen-reader and production performance verification remain open. See [EA-079](../../tracking/engineering-action-register.md#ea-079--user-web-mobile-ui-audit-and-targeted-remediation--18-december-2026).

The follow-up adds retry feedback for failed listing requests, keyboard access to shortcuts and photo zoom, and reduced-motion scrolling. Search cards use responsive image sizes. Account pages have simpler headers, photo controls and plan cards. The changes remain local pending visual verification. See [EA-080](../../tracking/engineering-action-register.md#ea-080--web-discovery-gallery-and-account-usability--18-december-2026).

The mobile search grid now shows two cards per row. A single control switches to List. Sorting keeps the current reading position. Signed-in users can find additional posting and alert actions under More without covering a listing. Post Ad remains available in navigation. The tablet search field has more room. Local browser findings and remaining performance checks are recorded in [EA-081](../../tracking/engineering-action-register.md#ea-081--mobile-search-and-navigation--18-december-2026).

Home and search now request photo sizes closer to their displayed card widths. Account listings, conversations and edit previews request smaller versions of stored photos. Local previews and the original listing pictures are preserved.

### 19 December 2026 · Unreleased public profiles

Seller pages show more listings on the first screen. Store profiles keep contact options together, show only populated categories and keep search in place between tabs. Stores without listings now explain that the catalog is empty.

### 19 December 2026 · Unreleased mobile keyboard

Mobile header search holds the page in place while typing. The location sheet extends below the visible results area to cover content behind the keyboard toolbar.

### 19 December 2026 · Unreleased verification and scrolling

The verification field accepts a full code in one insertion and supports selecting and editing digits. Swiping within a form with the keyboard open no longer repeatedly scrolls back to the focused field on viewport pan.

### 19 December 2026 · Unreleased mobile forms

Profile Save now follows GSTIN. Mobile forms can scroll the final field above the keyboard. Business registration directs focus to the address once after location detection. Smart Alerts no longer schedules a second scroll on location focus. Verification codes display in separate boxes while accepting the entire code at once.
