# Decision Log

Append-only. Every phase's evidence output is logged here, newest at the bottom. Do not edit or delete past entries — corrections get a new entry, not a rewrite.

Format per entry:

## [2026-07-13T19:17:57+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-13T20:29:16+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-13T22:23:55+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-13T22:42:00+05:30] EXECUTION-VERIFIED
- Task: PR-E — Complete the Listings Bounded Context (Repository-Wide Safe Migration)
- Scope: Migrated services (`ReportService`, `PlanService`, `CatalogSparePartService`, `CatalogReferenceService`, `CatalogBrandModelService`) from direct `Ad` model usage to `ListingRepositoryPort`. Added `getListingRepository()` singleton bridge in composition root.
- Verification Evidence:
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm test -w @esparex/core`: PASS (39 test suites, 248 tests)
  - `npm run guard:dependencies`: PASS (0 violations)
  - `npm run guard:circular`: PASS (0 circular dependencies)
  - `npm run architecture`: PASS (Score: 100/100, 0 violations)

## [2026-07-14T11:19:35+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-14T13:06:32+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-14T13:06:32+05:30] EXECUTION-VERIFIED
- Task: Phase 8 Repository Cleanup & LocationQueryService Decoupling
- Scope: De-tracked `.eslintcache/web` and `.gradle` build caches, updated `.gitignore`, cleaned local merged branches (`fix/issue-99-post-ad-stabilization`, `refactor/ddd-core-consolidation`), and decoupled `LocationQueryService` from `Ad` model using `getListingRepository().count()`.
- Verification Evidence:
  - `git log --oneline --decorate --graph -10`: PASS (`70a93bff` tracking remote `origin/feat/issue-architecture-platform-foundation`)
  - `git branch -vv`: PASS (`[origin/feat/issue-architecture-platform-foundation]` up to date)
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm test -w @esparex/core`: PASS (39 test suites, 246 tests)
  - `npm test -w backend/api`: PASS (63 test suites, 317 tests)
  - `graphify update .`: PASS (10,836 nodes, 25,738 edges synchronized)

## [2026-07-14T20:41:05+05:30] EXECUTION-VERIFIED
- Task: Phase D3.5 — ScreenSize Repository Migration
- Scope: Created `ScreenSizeRepositoryPort` (with `ScreenSizeBulkDeleteCriteria` criteria object), `MongoScreenSizeRepositoryAdapter`; updated catalog barrel, `CatalogOrchestrator`, and `composition/catalog.ts`. Replaced raw `ScreenSize.updateMany().session()` in `cascadeCategoryDelete` with `this.screenSizeRepository.softDeleteByCriteria(...)`. No ScreenSize Mongoose import remains in Orchestrator.
- Verification Evidence:
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm test -w @esparex/core`: PASS (39 test suites, 246 tests)
  - `npm run guard:dependencies`: PASS (0 violations, 2135 modules, 7377 dependencies)
  - `npm run guard:circular`: PASS (0 circular dependencies)
  - `npm run governance:guards`: PASS (all guards ✅)
  - `grep models/ScreenSize CatalogOrchestrator.ts`: 0 matches ✅
  - `grep ScreenSize.updateMany CatalogOrchestrator.ts`: 0 matches ✅
  - Committed: `fed6e5f2` — `refactor(catalog): migrate ScreenSize operations to repository (D3.5)`

## [2026-07-14T21:14:00+05:30] EXECUTION-VERIFIED
- Task: Phase D3.7 (Application-layer cleanup) & D4 (Cache abstraction)
- Scope:
  - Removed duplicate transactional helper methods `findCategoryByIdWithSession` and `softDeleteCategoryById` from `CatalogCategoryService.ts`.
  - Replaced redundant `mongoose.Types.ObjectId` cascade accumulators in `CatalogOrchestrator.ts` with plain `string[]` arrays.
  - Decoupled `CatalogOrchestrator.ts` from direct Redis `clearCachePattern` imports, delegating entirely to `this.cacheService` (`CatalogCachePort`).
  - Completely removed `mongoose` dependency from `CatalogOrchestrator.ts`.
- Verification Evidence:
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm test -w @esparex/core`: PASS (39 test suites, 246 tests)
  - `npm test -w backend/api`: PASS (63 test suites, 317 tests)
  - `npm run guard:dependencies`: PASS (0 violations)
  - `npm run guard:circular`: PASS (0 circular dependencies)
  - `npm run governance:guards`: PASS (all 10 guards ✅)
  - Repository-wide search check: 0 model imports, 0 session leakage, 0 Redis leakage in Catalog application layer.
  - Committed: `a55cb868` — `refactor(catalog): application-layer cleanup & cache abstraction (D3.7 & D4)`


## [2026-07-15T07:38:27+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-15T09:31:10+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`
- Context: Master Operating Prompt registration + /graphify (fast-path, graph.json exists, 13037 nodes / 28637 edges) + /repository_intelligence RIS v3.0 execution

## [2026-07-15T08:50:00+05:30] Listings Bounded Context Migration Completion (Phase C, D, E)
- Completed cache decoupling (Phase C):
  - Created `ListingsCachePort` and `RedisListingsCacheAdapter`.
  - Registered in composition listings root.
  - Decoupled all services and event listeners from direct redisCache helpers.
- Completed controller cleanup (Phase D):
  - Refactored `getAndVerifyOwnedListing` to use `ListingRepositoryPort` instead of Mongoose `AdModel`.
  - Cleaned up stats & lifecycle controllers to consume standard `listing.id` instead of `_id`.
  - Updated mock structures with transitional comments.
- Completed final architecture audit & cleanups (Phase E):
  - Refactored `AdRepostService.ts` and `AdPromotionService.ts` to remove mongoose and MongoDB transactions, routing through UOW instead.
- Validation Evidence:
  - `npx tsc --noEmit`: PASS
  - `npm test -w @esparex/core`: PASS
  - `npm test -w backend/api`: PASS
  - `npm run guard:dependencies`: PASS
  - `npm run guard:circular`: PASS
  - `npm run governance:guards`: PASS
  - `graphify update .`: PASS

## [2026-07-15T11:38:00+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`
- Context: System behavior audit & architectural investigation for Dynamic Brand / Model Creation Flow (`/graphify` & `/repository_intelligence` invoked).

## [2026-07-15T11:45:00+05:30] AUDIT-COMPLETED
- Task: System Behavior Audit for Dynamic Brand and Model Creation Flow (Post-Ad Wizard & Catalog Request API)
- Scope: Architectural & State Management investigation across `BrandSection`, `ModelSection`, `BrandSearchSelect`, `ModelSearchSelect`, `CatalogRequestDialog`, `useBrandCatalog`, `useCategoryDependents`, `catalogRequestController`, `CatalogResolutionPolicy`, and `resolvers.ts`.
- Findings & Root Causes Identified:
  1. `loadModelsForBrand` (`useBrandCatalog.ts`) only updates local React state (`selectedBrandId`) and never calls `queryClient.invalidateQueries` for the models query when invoked during `ModelSection.onRequestSuccess`.
  2. `ModelSearchSelect.onSuccess` calls `onChange(resolvedEntityId, name)` upon auto-approval without invoking `setLocalSelection({ id: resolvedEntityId, name })`, leaving local selection state `null` while `availableModels` is stale (`[]`).
  3. `refreshBrands()` (`useBrandCatalog.ts`) only invalidates `brands` and `screen-sizes`, never awaiting or triggering model cache invalidations during brand creation cascades.
- Output Artifacts Produced (`C:\Users\Administrator\.gemini\antigravity-ide\brain\d91d521f-53f5-47a2-802f-34a5139bf3c6`):
  - `dynamic_brand_model_audit_report.md` (Contains all 7 required audit artifacts: Request Trace, State Flow Diagram, API Sequence, Root Causes, File Responsibilities, Failure Analysis, and Architecture Verification)
  - `implementation_plan.md` (Architectural remediation proposal submitted for user review)
  - `task.md` (Audit checklist completed)

## [2026-07-15T11:50:00+05:30] AUDIT-REFINED (Mutation State Machines & SSOT Architecture)
- Task: Refine System Behavior Audit and Implementation Plan based on user architectural review.
- Scope: Evaluated all mutations (`Create Brand`, `Create Model`, `Category Change`) as state machines; analyzed source of truth complexity.
- Architectural Refinements Adopted:
  1. **No new refreshModels() API:** Existing `loadModelsForBrand` and `loadBrandsForCategory` in `useBrandCatalog.ts` will directly execute query invalidation (`invalidate: true` option) instead of creating redundant public state APIs.
  2. **Canonical Source of Truth (SSOT):** Eliminated intermediate `localSelection` bridges and complex fallback chains in `BrandSearchSelect` / `ModelSearchSelect`. Selection state resides strictly in React Hook Form (`form.watch`); catalog state resides strictly in React Query.
  3. **Transactional UI Orchestration:** Added unified orchestrator actions (`suggestAndSelectBrand`, `suggestAndSelectModel`) inside `useCategoryDependents.ts` so no UI component coordinates multi-step async refetches and form resets across ad-hoc callbacks.
- Output Artifacts Updated (`C:\Users\Administrator\.gemini\antigravity-ide\brain\d91d521f-53f5-47a2-802f-34a5139bf3c6`):
  - `dynamic_brand_model_audit_report.md` (Added Section 8: Mutation State Machine Audit & Duplication Analysis with Mermaid state diagrams)
  - `implementation_plan.md` (Updated to reflect Single Source of Truth, Transactional UI Orchestrator, and exact mutation workflows)

## [2026-07-15T12:35:00+05:30] AUDIT-FINALIZED (3-Layer Orchestration & Network Recovery)
- Task: Finalize architectural design for Dynamic Brand and Model Creation Flow per user review.
- Scope: Structured architecture into three strict, decoupled layers (`useBrandCatalog`, `useCategoryDependents`, `useCatalogMutations`) with network recovery fallback.
- Architectural Refinements Finalized:
  1. **Strict Separation of Concerns across 3 Layers:**
     - Layer 1 (`useBrandCatalog`): Pure query loading and explicit cache sync commands (`syncBrands`, `syncModels`). No boolean `invalidate` flags inside queries.
     - Layer 2 (`useCategoryDependents`): Form updates and centralized dependent clearing (`clearCategoryDependents`, `clearBrandDependents`). Does not execute HTTP mutations or cache invalidations.
     - Layer 3 (`useCatalogMutations`): Dedicated mutation hook (`createAndSelectBrand`, `createAndSelectModel`) composing the 3 distinct phases (`Mutation -> Cache Sync -> Selection`).
  2. **Packet Loss / Network Recovery Strategy:** If `syncBrands` or `syncModels` times out or fails over network post-creation (`201 Created`), the orchestrator falls back to directly injecting the newly created item into the TanStack React Query cache (`queryClient.setQueryData(...)`) before selecting, ensuring selection never drops under packet loss.
  3. **Zero Local UI State / Intent-Driven Naming:** Removed `localSelection` completely from `BrandSearchSelect` and `ModelSearchSelect`; renamed orchestrator methods (`createAndSelectBrand`, `createAndSelectModel`) to express domain intent.
- Output Artifacts Updated (`C:\Users\Administrator\.gemini\antigravity-ide\brain\d91d521f-53f5-47a2-802f-34a5139bf3c6`):
  - `dynamic_brand_model_audit_report.md` (Updated Section 7 and Verification Plan)
  - `implementation_plan.md` (Updated with 3-Layer architecture and `setQueryData` recovery fallback)

## [2026-07-15T12:45:00+05:30] EXECUTION-APPROVED (3-Layer Orchestration & Visibility Guarantee)
- Task: Execute approved 3-layer architecture for Dynamic Brand and Model Creation Flow.
- Scope: Refactoring across `useBrandCatalog.ts`, `useCategoryDependents.ts`, `useCatalogMutations.ts` (new), `provider.tsx`, `types.ts`, `BrandSearchSelect.tsx`, and `ModelSearchSelect.tsx`.
- Architectural Guardrails (Enforced by User Approval):
  1. React Query internals (`queryClient`, cache keys, `setQueryData`) remain strictly encapsulated inside Layer 1 (`useBrandCatalog`).
  2. Visibility capabilities (`ensureBrandVisible`, `ensureModelVisible`, `mergeBrand`, `mergeModel`) exposed cleanly by Layer 1 with ordering normalization (`Alphabetical` / `Popularity`).
  3. Recovery from any cache sync failure (`timeout`, `cancellation`, `offline`, `5xx`) handled inside `ensure*Visible` without leaking transport details to callers.
  4. Selection occurs strictly after entity visibility is guaranteed (`POST -> ensureVisible -> select`).
  5. Multi-outcome handling (`AUTO_APPROVE`, `MANUAL_REVIEW`, `REJECTED`) and mutex concurrency protection (`if (activeMutationRef.current) return;`) enforced inside `useCatalogMutations`.
  6. Layer Invariants 1-5 strictly documented and enforced across all layers.

## [2026-07-15T12:56:00+05:30] EXECUTION-VERIFIED
- Task: Refactor Dynamic Brand and Model Creation Flow to 3-Layer Architecture (Phases 1-6 Complete)
- Scope:
  - Layer 1 (`useBrandCatalog.ts`): Encapsulated React Query cache normalization via `mergeBrand` / `mergeModel` and exposed resilient visibility APIs (`ensureBrandVisible`, `ensureModelVisible`) that catch network/timeout errors and guarantee cache visibility with alphabetical normalization.
  - Layer 2 (`useCategoryDependents.ts`): Refactored to act strictly as selection & clearing SSOT (`selectCategory`, `selectBrand`, `selectModel`, `clearCategoryDependents`, `clearBrandDependents`) without HTTP or query cache responsibilities.
  - Layer 3 (`useCatalogMutations.ts`): Created dedicated mutation orchestration hook composing `POST -> ensureVisible -> select` with mutex concurrency protection (`activeMutationRef`) and comprehensive outcome handling (`AUTO_APPROVE`, `MANUAL_REVIEW`, `REJECTED`).
  - Context & UI Integration: Registered layer 3 hooks (`createAndSelectBrand`, `createAndSelectModel`) in `PostAdActionContextType` / `provider.tsx`. Updated `CatalogRequestDialog.tsx` (`onSubmitRequest`), `BrandSearchSelect.tsx`, and `ModelSearchSelect.tsx` to eliminate legacy `localSelection` overrides and ad-hoc cache hacks.
- Verification Evidence:
  - `npx tsc --noEmit -p apps/web/tsconfig.json`: PASS (0 errors across web app and layers)
  - `npm test -w @esparex/core`: PASS (39 test suites, 246 tests passed)
  - `npm test -w apps/web -- --passWithNoTests`: PASS (30 test suites, 117 tests passed)
  - Fixed pre-existing test typo `shopImages` -> `images` in `business-registration.schema.spec.ts` to ensure 100% web test suite green across the board.

## [2026-07-15T22:33:00+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-16T09:26:21+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-18T08:58:25+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-18T09:16:07+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`
### Executed Phase 1: The Delete Phase (Post Ad Excellence Audit)
- **Removed Unused Types**: Cleared out unused contexts, \CategoryData\, \AdImage\, and other zombie types from \pps/web/src/components/user/post-ad/context/types.ts\ and \	ypes.ts\ flagged by knip.
- **Removed Duplicate Exports**: Resolved \piClient\ default vs named export, and \markListingAsSold\ vs \markAsSold\ aliases.
- **Cleaned API Routes**: Deleted legacy image upload routes and controllers (\uploadImage\, \getUploadPresignedUrl\) from \ackend/api\ that are no longer used by the frontend.

## [2026-07-19T18:46:54+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-20T16:03:20+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`

## [2026-07-20T16:23:14+05:30] AGENTS-BOOTSTRAP
- Loaded files:
  - `.agents/AGENTS.md`
  - `.agents/governance/GOVERNANCE.md`
  - `.agents/workflow/AI_WORKFLOW.md`
  - `.agents/project/PROJECT_CONTEXT.json`



## [2026-08-07T22:30:00+05:30] EXECUTION-VERIFIED
- Task: Root-cause fix — Esparex CI workflow cancelled at ~45 minutes (issue-ci-security-and-metrics-hardening)
- Root Cause (evidence): Job `Lint, Test, and Build Monorepo` (`ci.yml`, timeout-minutes: 45) was cancelled by its own timeout. Runs 31187464282 / 31183233812: step `Backend startup smoke test` ran 37.5m / 38.9m with zero log output then `##[error]The operation was canceled.`. Step executed `node -e "require('./backend/api/dist/app')"` which booted Mongo/Redis/Socket.IO/monitors and kept the Node event loop alive forever. Successful develop run 3117364278 completed the same step in 1s (no services → fail-fast + continue-on-error). Regression introduced by commit af956999 (added mongo/redis services + removed continue-on-error).
- Action:
  - backend/api/src/server.ts — split startServer into exported bootstrap()/startListener()/shutdownServer(); production entrypoint behavior unchanged.
  - backend/api/src/smoke.ts (new) — bootstrap → GET /health (assert 200) → canonical shutdown → exit 0/1.
  - backend/api/package.json — added "smoke" script.
  - core/src/utils/shutdownHandler.ts — ERR_SERVER_NOT_RUNNING treated as success (closeIO closes HTTP server first; also fixes production SIGTERM exit code).
  - .github/workflows/ci.yml — smoke step now `npm run smoke -w @esparex/backend-api` with timeout-minutes: 3.
- Verification Evidence:
  - Smoke success (live mongo+redis): exit 0 in ~1.0s; clean shutdown of Socket.IO → HTTP → Redis → Mongoose.
  - Smoke failure (bogus mongo): exit 1 in 33.6s (bounded).
  - `npm run type-check` (root, all workspaces): PASS (exit 0)
  - `npm run build` (root, incl. web + admin Next.js): PASS (exit 0)
  - `npm test -w @esparex/backend-api`: PASS (69 suites, 345 tests)
  - `npm test -w @esparex/core`: PASS (60 suites, 352 tests)
  - ESLint changed files: PASS (clean)
  - `npm run repo:gate`: PASS (Health Score 100%, zero orphans/duplicates/circular)
  - EA-034 appended to engineering-action-register; release-notes Engineering & Reliability note added.

## [2026-09-29T12:00:00Z] EXECUTION-VERIFIED
- Task: Skills/SSOT/workflow consolidation (branch chore/issue-646-skills-ssot-workflow-consolidation) — audit remediation Phases 1–4.
- Evidence (Phase 0 baselines): docs/*.md count 65; DECISION_LOG 26 entries (last 2026-08-07); WAIVER-001/002 ACTIVE past 2026-08-15 expiry.
- Action:
  - skill-orchestrator/SKILL.md + policy_engine/POLICY_ENGINE.md — scoped to classifier/data; lifecycle owned by AI_WORKFLOW.md Phases 2.5/8.
  - DESIGN_SYSTEM_GOVERNANCE.md + ESPAREX_UI_UX_DESIGN_STANDARDS.md — CONSOLIDATED stubs (canonical: AGENTS.md §§19/21 + esparex-ui-ux/SKILL.md + packages/ui/GOVERNANCE.md).
  - esparex-ui-ux-complete-skill.md — deprecated snapshot pointer (skill identity now unique to SKILL.md).
  - clean-code/code-quality skills — scoped to discovery+TS standards; gates owned by verification/pre_implementation.md.
  - AUDIT_PROCESS.md + enterprise-audit-manual.md — router banners (form: AUDIT_TEMPLATE.md; lifecycle: AI_WORKFLOW Phases 2a–2f).
  - authorization-governance-guide.md + authorization-ownership-model.md — normative pointer to .agents/rules/* + roleNormalization.ts.
  - enforce-ad-ssot-guard.js — new checks: mongoose connection binding, expiresAt pre-save clamp, buildPublicAdFilter SSOT, toLocaleDateString ban; wired into GOV-GUARDS-001 as 'Ad SSOT & Listing Lifecycle'.
  - guard-location-ssot.js — new checks: Nominatim User-Agent (Esparex/), resolveSettlementWithNominatim before $near fallback.
  - AGENTS.md — Enforcement Tiers (Tier A blocking / Tier B manually audited); PR template §§1/4 labeled accordingly.
- Verification Evidence:
  - `node scripts/enforce-ad-ssot-guard.js`: PASS.
  - `node scripts/guard-location-ssot.js`: PASS.
  - `npm run guard:auth-ssot`: PASS (0 raw role string violations).
  - `npm run guard:ai-governance`: PASS.
  - `node scripts/git/repo-gate.js`: PASS (Health Score 100%) after every commit.

## [2026-12-01] USER WEB UI AND UX AUDIT

Baseline `96cdaf4` on `develop`. Scope was the user-facing Next.js web app at desktop, tablet, and mobile widths, including public and authenticated routes. The inventory was reconciled against `docs/USER_FACING_FRONTEND_CATALOG.md` and the route files on disk. Production observations below were made as a guest.

### Route and workflow coverage

| Route family | Entry points reviewed | Checks and status |
| --- | --- | --- |
| Marketplace discovery | `/`, `/search`, `/category/[category]`, `/services`, `/brands/[slug]`, `/models/[slug]` | Traced shell, cards, filter controls, loading, empty and error branches. Sampled home, search and services in production. |
| Public listing and identity | `/ads/[slug]`, `/services/[slug]`, `/spare-part-listings/[slug]`, `/business/[slug]`, `/seller/[id]` | Reviewed shared listing detail, galleries, contact, save and report controls, and profile surfaces. Verified duplicate title markup on a live service detail. |
| Public information and system | `/about`, `/contact`, `/faq`, `/how-it-works`, `/privacy`, `/safety-tips`, `/site-map`, `/terms`, `/unauthorized`, `/offline` | Audited content wrapper and recovery screens. Live About and FAQ reproduced the landmark defect. Offline and error branches were reviewed in source. |
| Public redirects | `/browse-services`, `/browse-spare-parts`, `/business`, `/spare-parts/[slug]` | Confirmed these delegate to canonical destinations. Design changes belong at the destinations. |
| Account and inventory | `/account/profile`, `/account/settings`, `/account/ads`, `/account/services`, `/account/spare-parts`, `/account/saved`, `/account/alerts` | Traced account shell, settings, tabs, inventory actions, dialogs and empty states. Confirmed a guest visit to Profile did not show the profile form. |
| Messaging and billing | `/account/messages`, `/account/messages/[conversationId]`, `/account/wallet`, `/account/plans`, `/account/purchases` | Reviewed inbox, thread, payment and ledger states, keyboard semantics, table reflow, invoice controls and retry paths in source. |
| Business and publishing | `/account/business`, `/account/business/apply`, `/business/edit`, `/post-ad`, `/post-service`, `/post-spare-part-listing`, `/edit-ad/[id]`, `/edit-service/[id]`, `/edit-spare-part/[id]` | Traced the posting and editing flow owners, form validation, media controls, entitlement and business gates, and unsaved-change dialogs in source. |
| Cross-route chrome and overlays | Header, footer, navigation drawer, cookie consent, OTP, location, share, report and listing promotion | Reviewed shared component ownership and visibility. Live desktop OTP opened with focus inside and returned focus to Login after Escape. Mobile dialog open and signed-in overlay tests need follow-up. |

Total was 46 route entry points, comprising 25 public or offline entries and 21 authenticated entries. Source coverage includes shared owners and guards. It does not establish successful authenticated, payment, or upload journeys.

### Findings and impact

| Status and priority | Artifact | Location | Type | Action | Current behavior, expected behavior and impact |
| --- | --- | --- | --- | --- | --- |
| Verified P0 | Page landmarks and bypass | `packages/ui/src/layout/PageLayout.tsx:81`, `apps/web/src/components/common/InfoPage.tsx:16`, `apps/web/src/app/(public)/unauthorized/page.tsx:12` | Architecture Violation | Extend | The shell and content wrappers each claim the main landmark. About and FAQ render two nested main landmarks. Desktop home offers no skip-to-content link. A single main landmark and a keyboard bypass should be available across the route groups. |
| Verified P0 | Listing card interaction | `apps/web/src/components/user/ad-card/primitives/AdCardShell.tsx:30`, `apps/web/src/components/user/ad-card/primitives/AdCardMeta.tsx:98` | Architecture Violation | Extend | The visual card declares itself a button and contains independent controls. The real destination link is excluded from sequential focus. The live accessibility tree showed the favorite button under the outer button. Browse and favorite actions should be separately discoverable and operable. |
| Verified P0 | Touch target and focus affordance | `apps/web/src/components/user/header/HeaderTopBar.tsx:43`, `apps/web/src/components/auth/AuthModal.tsx:58`, `apps/web/src/components/common/CookieConsentBanner.tsx:119` | Architecture Violation | Extend | Local size overrides shrink shared actions. The live mobile drawer trigger measured 36 × 36 CSS px. Auth back and close use 40 px on narrow layouts and 32 px from the next breakpoint in source. The Esparex touch target is 44 × 44 CSS px. |
| Verified P1 | Account keyboard tabs | `apps/web/src/components/user/profile/tabs/PlansTab.tsx:57`, `apps/web/src/components/user/profile/tabs/SmartAlertsTab.tsx:143`, `apps/web/src/components/user/profile/tabs/BuyPlansSection.tsx:41` | Architecture Violation | Extend | Feature-specific ARIA tabs use click handlers without the expected arrow-key and roving-tab-stop behavior. Wallet, alerts, and shopping tabs should expose a coherent keyboard model and correctly linked panels. |
| Verified P1 | Responsive listing detail | `apps/web/src/components/user/ListingDetail.tsx:195`, `apps/web/src/components/user/listing-detail/ListingDetailSidebar.tsx:72` | Duplicate | Extend | Two responsive placements render the same title and price markup. The live service page had two H1 elements in the DOM while CSS hid one. The title should have one responsive placement. |
| Verified P1 | Wallet and recovery states | `apps/web/src/components/user/profile/cards/CreditLedgerHistoryCard.tsx:95`, `apps/web/src/app/loading.tsx:4`, `apps/web/src/app/error.tsx:38`, `apps/web/src/app/not-found.tsx:19` | Architecture Violation | Extend | A failed ledger read can fall through to an empty result message because the branches are independent. The root fallback provides no visible feedback on its own. Error routes also use inconsistent visual and motion treatments. Loading, empty, failure and retry states should communicate distinct outcomes without leaking details. |
| Verified P1 | Wallet and invoice table controls | `apps/web/src/components/user/profile/cards/CreditLedgerTable.tsx:48`, `apps/web/src/components/user/profile/cards/RecentPaymentsCard.tsx:110` | Architecture Violation | Extend | The wallet repeats its activity detail trigger and invoice controls rely on small local button sizing. Small-screen users need a clear table reading order, accessible scrolling, and sufficient action targets with values and action context retained. |
| Verified P1 | Message workspace | `apps/web/src/components/chat/AccountMessagesWorkspace.tsx:35`, `apps/web/src/components/chat/AccountMessagesWorkspace.tsx:94` | Architecture Violation | Extend | An unselected desktop thread shows “No conversations yet” before inbox data can establish that. The desktop layout repeats a fixed 480 px cap. Inbox emptiness, thread selection and error recovery need distinct states. Short viewport and on-screen keyboard behavior need a runtime check. |
| Needs verification P2 | Baseline and test confidence | `docs/performance/baseline-report.md:11`, `apps/web/tests/a11y-wcag-suite.spec.ts:118`, `apps/web/tests/a11y-wcag-suite.spec.ts:177` | Architecture Violation | Extend | Historical performance figures are not measurements of this checkout. Assertions accepting a count of zero or greater cannot prove dismissal or a live region. Measure LCP, CLS and INP on representative routes and verify desktop, tablet and mobile input and focus behavior. |

### Business-rule boundaries

The redesign must retain account and ownership guards, quota and availability checks, business verification, and unsaved-change recovery. Source owners include `AuthGuard.tsx`, the private route layouts, the server-side posting gate in `post-ad/page.tsx`, and the listing and business form controllers. Preserve the current permission decisions for viewing or revealing phone numbers, chat participation and read-only conditions, listing status and retry handling, upload validation and submission, and provider-driven payment, ledger, and invoice rules. Route URLs and redirects, server authorization and metadata remain part of the verification surface. Runtime confirmation with representative authorized data is still required.

### Prioritized redesign plan

1. **P0 — Global accessibility and interaction.** Address landmarks, bypass, header and footer navigation, card actions and auth/dialog touch targets. Check keyboard order, visible focus, Escape and focus restoration, touch target dimensions and narrow viewport overflow.
2. **P1 — Marketplace and account journeys.** Normalize layouts and type hierarchy, category and search controls, listing details, account navigation, tables, chat, and create or edit flows. Use one shared source for loading, empty, error, offline and retry behavior where each state applies. Check pending, expired, unavailable, permission-denied, validation and upload-failure states.
3. **P2 — Performance and rollout verification.** Measure representative public and signed-in routes before and after, test reflow and zoom, check screen-reader announcements, and exercise auth, listing, chat, payment and recovery flows in staging. Release individual route groups only after regression checks.

Applicable checks were selected from `skill-orchestrator`, `esparex-ui-ux`, `esparex_engineering_stack` and `code-quality`. The UI technical specification, shared UI governance and design tokens define the design constraints. Browser inspection provided runtime corroboration. No substitute design system or product fixture was created.

Implementation remains at the audit approval gate in `.agents/workflow/AI_WORKFLOW.md` phases 2a–2f. Further gates require a linked GitHub issue and draft PR. The checkout lacks the workflow's referenced `.agents/governance/GOVERNANCE.md` and `.agents/verification/pre_implementation.md`; `docs/governance/REPOSITORY-GOVERNANCE.md` is present. The audit did not create duplicate governance files.

### Runtime baseline and approved P0 scope

The development checkout returned HTTP 200 for About through the local preview. The existing Chromium desktop and mobile suite completed with 20 passes and 10 failures. Failures included browse text contrast, home and post-ad accessibility runs, and duplicate search controls and location-prompt expectations. Those results predate implementation.

Approved implementation option is to correct the existing owners in place. A broader chrome or card replacement would increase risk to saved-item actions, focus, routing and authorization with limited benefit for the P0 defects. The feature branch starts from `main` to give the draft PR a focused diff. The separate `develop` changes include listing badge behavior and are outside this branch.

Repository impact statement

- Problem — inconsistent shell landmarks, card navigation semantics and small touch targets.
- Existing owners — shared `PageLayout`, web `CommonLayout`, `InfoPage`, the ad-card primitives, header and existing Radix-based auth and consent controls.
- New product files — zero. Existing owners and focused tests will be updated.
- State coverage — signed-out, loading, empty, error, forbidden, offline, pending and sold states retain their existing guards and state owners. P0 changes their shared navigation or affordance only. Existing form validation, upload, quota, favorite, auth and review behavior governs the corresponding states.
- Linked issue — https://github.com/esparexin/Esparex/issues/709


### P0 implementation and verification

[Draft PR #710](https://github.com/esparexin/Esparex/pull/710) contains the first implementation wave. The shared layout owns the main landmark and its keyboard bypass. The footer is a separate landmark. Listing destinations use native links or a native callback control, with a separate favorite action. The mobile menu, sign-in controls, and consent dismiss affordances use shared button sizing.

- Accessible navigation and focus — desktop and mobile Playwright confirmed a single main landmark, a usable skip link, sign-in autofocus, Escape dismissal and focus restoration, and 44 CSS px targets on the tested controls.
- Listing semantics — unit checks covered independent destination and favorite controls, callback markup, canonical listing routes, and existing badge and mobile focus regressions.
- Verification — 58 focused unit tests and 10 browser tests passed. Web, shared UI and Admin type checks passed. Staged design-token and code-quality checks passed.
- Repository gate — the shared Admin `SectionProps` duplicate is present on `main`, and the auditor reports one SSOT violation. The direct UI architecture guard reports inline SVG debt in unchanged files. The location guard uses a POSIX fallback unavailable in the Windows shell. The repository gate remains open.
- Remaining accessibility verification — complete real authenticated journeys, screen reader checks and device coverage in staging, then measure performance for the following waves.


### Brave Login and OTP viewport follow-up

The user identified Brave and the Login/OTP screen. A live browser measurement at a simulated 340 px visible height and 745 px page width showed a 480 px sign-in sheet anchored from −70 px to 410 px, with the submit button reaching 381 px. The 320 px portrait-height check kept the phone form visible. These are browser viewport simulations. The user's physical device keyboard and OTP delivery require device verification.

The existing AuthModal now derives its minimum and maximum height from the same visual viewport limit. It retains the shared visual viewport hook and its scrollable form body. Four desktop/mobile Chromium sign-in browser checks passed, including contained geometry and reachable actions after a resize.

Live mobile home measured a royal-blue primary token, slate background, Geist, 14 px body copy, and 14 px feed and listing titles. The engineering register's EA-042 records the active Royal Blue design decision, and AGENTS.md §21 still documents Green + Warm Neutral. Resolve that decision before changing shared color tokens. The mobile design proposal is to improve hierarchy using the existing Geist scale and review a Deep Green + Warm Neutral web palette with measured text contrast.

## [2026-12-04T03:19:10Z] Phase 1 — Governance reference integrity

- Phase 1 evidence for issue #716 and draft PR #717.
- Phases 0–7: Isolated checkout from `origin/develop` at
  `96cdaf456b85727360a03698527233edeffa3073`. Original OTP branch and working
  tree preserved. Reviewed open PR file overlap. Owner approved Phase 1 and the
  issue-linked draft PR. GitHub required an empty bootstrap commit before
  opening the draft against `develop`.
- AGENTS-BOOTSTRAP (Phase 0): Read and verified `AGENTS.md`,
  `docs/governance/REPOSITORY-GOVERNANCE.md`, `.agents/workflow/AI_WORKFLOW.md`
  , and `.agents/project/PROJECT_CONTEXT.json` as present, readable, and
  non-empty.
- Phase 2.5: Evaluated skill-orchestrator for classification; code-quality,
  esparex_engineering_stack, and esparex-ui-ux concern application code or UI
  and were out of scope. Workflow and policy data govern this reference repair.
- Phases 8–11: Source evidence from deletion commit `81d944a86` and its parent
  checklists. Use the existing owners for policy and discovery (`AGENTS.md`,
  repository governance, Workflow Gate 0), skill guidance (code-quality),
  verification (workflow Phases 11/15), and policy data (`POLICY_ENGINE.json`).
  UI registry documentation points to the existing package governance. Preserve
  historical entries above.
- Baseline: governance validation/check, AI governance guard, hygiene, PR
  quality, and Mobile Toolchain passed. Repository gate reached 100% with normal
  local IPC enabled. Sandboxed tsx invocation received EPERM on its IPC socket.
  Existing GitHub CI run 38019825170 failed at Android APK compilation.

### SCOPE-CONTRACT

- Request: Restore phase-scoped governance references and consolidate redundant
  pointers.
Declared files:

- AGENTS.md
- .agents/workflow/AI_WORKFLOW.md
- .agents/policy_engine/POLICY_ENGINE.md
- .agents/skills/skill-orchestrator/SKILL.md
- .agents/skills/code-quality/SKILL.md
- .agents/skills/README.md
- .agents/skills/esparex_engineering_stack/SKILL.md
- .agents/skills/esparex_engineering_stack/references/ownership.md
- .agents/decisions/ADR-002-knowledge-creation-rule.md
- .agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json
- .github/PULL_REQUEST_TEMPLATE.md
- .agents/logs/DECISION_LOG.md

High-risk touched:

- none; registry change is a documentation path in boundary
  prose.
- Ownership evidence: AGENTS.md, AI_WORKFLOW.md, POLICY_ENGINE.json,
  code-quality, and packages/ui/GOVERNANCE.md retain their existing authority.
- Blast radius and actual diff: Markdown references, gate instructions,
  evidence, and one registry documentation pointer. No application, API, schema,
  shared contract, CI configuration, or verification-profile changes.
- New owners: none. Scope exceeded: no.
- Regression rows: SKIP (no overlay/auth, listing-card, or API retry surface
  changed). Phase 16 governance check results recorded in PR #717.

- Phase 16/17: Architecture review now points to Phase 10, preserving the
  checklist from the standard removed in `b767f969`. Core's posting-balance
  contract suite failed four tests with a missing `UserWallet.updateOne` mock
  on both the branch and clean `develop`. The pre-push hook kept the draft
  at its bootstrap commit.

## Phase 1 and 2 · Skill resolution and KNIP-001

AGENTS-BOOTSTRAP verified AGENTS.md, docs/governance/REPOSITORY-GOVERNANCE.md, .agents/workflow/AI_WORKFLOW.md and .agents/project/PROJECT_CONTEXT.json. Applied skill-orchestrator for classification, code-quality for validation, esparex_engineering_stack for ownership and esparex-ui-ux for UI guidance. All four local skills apply.

Repository impact. Reuse the existing policy, workflow, skills, Knip validator, auditor and CI. The reporter nests files under issues and the auditor discards a second scan. Add one Node test file because no existing spec exercises the Knip contract. Preserve budgets, including zero unused files. Verify malformed output, file counts, ratchets, links and gate integration. No application or API changes.

Verification. All 10 workspace mappings, 7 profile inheritance paths and 60 local links checked. Node tests passed 12/12. Hygiene and diff checks passed. The local gate passed 21/23 checks. KNIP-001 and AUDIT-001 report the same six core file candidates against a zero limit. The baseline is unchanged. Review consumers before any removal. Hosted CI remains unverified.

## Phase 3 · Documentation routing

Repository impact. Reuse existing entry points, governance manuals, runtime manifests and CI sources. Preserve historical records, approval requirements and coverage targets. Repair portable links in place. No new files, deletions, code or workflow changes. Reused the Phase 1 skill resolution for documentation, with no UI implementation.

## Phase 4B · ADR · Core types, request validation and catalog notifications

2026-12-19 · Proposed for review. Reused skill-orchestrator, code-quality and engineering stack. No UI surface. Phase 4 found no runtime caller of the two request validators or the catalog notification service. Internal types have direct consumers bypassing their barrels. Approval copy duplicates the notifications template.

Repository impact. Use type-only imports and preserve internal type names. Relocate the two existing Zod modules to listing and entitlement schema owners. Expose their existing names through the respective contracts indexes for cross-workspace validation and compatibility tests. This is additive to contracts, with no new core public API, HTTP routes or changes to the active boost and credit write inputs. The shared object ID constraint must match. Keep the operations types internal. Keep the catalog dispatch opt-in, retaining recipient, priority, failure and link behavior. No publication of catalog methods or new events.

Extend existing promotion and wallet suites. One focused catalog service spec is needed because the approval fixture tests a separate flow and template tests cannot verify recipient filtering, deduplication or dispatch failure. Check old and relocated payload results, contract build, core type-check, domain tests and repo gates. Preserve file limits and avoid detection exceptions.

Phase 4B local evidence. Both builds and type checks passed. Compared 68 inputs against the previous validators, including error details. All 627 core tests passed across 99 suites. The repository gate passed 23/23 before the final test adapter cleanup. Knip passed again after cleanup, with 0 files, 115 exports, 50 types and 40 duplicates. No new exceptions. The five previously unreachable ops types now appear as unused types. Catalog dispatch remains test-only under its pre-existing DUP-001 exception. The two request contracts have compatibility tests and no active endpoint binding. No production activation or retirement is implied by a green gate. Hosted CI pending.
