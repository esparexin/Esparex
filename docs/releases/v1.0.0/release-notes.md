# Esparex v1.0.0 Beta Release Notes

**Target Milestone**: `v1.0.0-beta`  
**Target Release Date**: August 2026  
**Commit SHA**: `cf467f31e44981ec9725196f8a29349337874f7f`  

---

## Key Highlights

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

Wallet loading failures now surface a retry action. Checkout rate limits now tell the user when to try again. Dashboard snapshots retain zero-value transactions, pack names and posting dates. Mobile search actions have larger touch targets. Browse and admin messages use higher contrast colors. Deployment awaits the [regression review](../../audits/REGRESSION_REPORT.md).

Post Ad and business listing dialogs now use the same decorative background. The background stays outside keyboard navigation and the accessibility tree while users interact with the foreground.

### 15 December 2026 · Unreleased catalog validation

Catalog operations using the shared ID validator now return HTTP 400 for a malformed ID before calling the catalog service. Valid IDs keep the existing route and response shape.
