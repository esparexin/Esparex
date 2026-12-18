# Code Quality, Size and Technical Debt Audit

## విడుదల తనిఖీల ఫలితాలు · 16 డిసెంబర్ 2026

ఈ దశలో మారిన 12 ఫైళ్లు పరిమితుల్లో ఉన్నాయి. నాలుగు హుక్‌లలో 7 హెచ్చరికలు, API నిర్మాణంలో 1 హెచ్చరిక తొలగాయి. గత పూర్తి ఆడిట్ గణాంకాలు అప్పటి స్నాప్‌షాట్‌కు వర్తిస్తాయి. [పరీక్షల ఆధారాలు](evidence/post/verification.json) · [తదుపరి పనులు](../tracking/engineering-action-register.md#release-checkpoint-20261216)

## Historical P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

| Phase | Scope | Resolved | Remaining originals |
|---|---|---:|---:|
| P1 | General source | 70 | 238 |
| P2 | Tests | 23 | 215 |
| P3 | Hooks | 32 | 183 |
| P4 | Page shells | 28 | 155 |
| P5 | UI components | 155 | 0 |

## Historical size verification · 15 December 2026

**F-05 remains open.** The [phase comparison](evidence/post/size-verification.json) tracks the same absolute policy from the start of this work. The [inventory](FILE_INVENTORY.md) lists 2,833 files, including six declaration or generated entries outside the 2,827 assessed by the absolute guard. All 74 resolved files still exist and meet their original limits. No new oversized file appeared. The remaining files exceed their limits by 25,684 lines in total.

| Classification | At start | Resolved | Remaining |
|---|---:|---:|---:|
| Backend handler | 18 | 18 | 0 |
| Utility | 20 | 20 | 0 |
| Page shell | 36 | 8 | 28 |
| UI component | 156 | 1 | 155 |
| Hook | 33 | 1 | 32 |
| Test | 28 | 5 | 23 |
| Other source | 91 | 21 | 70 |
| **Total** | **382** | **74** | **308** |

All seven excessive positional parameter findings and five deep nesting findings cleared. Changes include typed query and action inputs, explicit control flow, and separation of scoring, telemetry and database filter construction. The default-center lookup lives in LocationQueryService. Catalog name matching uses the Mongo category adapter through the existing port. The home feed continues to prioritize an explicit category ID. Trending also accepts an ID in the category field.

An export comparison checked 43 split modules. The two exceptions are internal location hierarchy aliases and redundant catalog helper re-exports. The catalog index still exports CatalogRequest and hasAdminAccess directly from their owner. The backend admin logger no longer re-exports two unused core types. No route handler name changed. A malformed ID on migrated catalog operations now receives HTTP 400 before persistence. See [regression results](REGRESSION_REPORT.md) for test scope.

## Size and complexity phase · 14 December 2026

Public page impact. The six information routes retain metadata, structured data, InfoPage, legal constants and all existing controls. Their long topic sections are unique static content without separate owners. Use route-local section modules and typed FAQ collections. No new focus targets, client state, responsive variants or CSS changes. The existing navigation route utility retains path resolution and delegates the page catalogue to a separate data module.

Starting census of 382 size and 12 complexity findings. The first group changes the internal call sites for admin audit events, idempotency errors, radius queries, location actions, navigation and category selection. Preserve the HTTP shapes, callback compatibility and storage behavior. Reuse existing ports, services, URL utilities and tests. Discovery found no independent owner for the listing filter translator or the default center policy. The filter translator moves beside the listing adapter and the default center policy joins the existing location query service. Search scoring, measurement and behavior are distinct responsibilities within catalog search. Keep their original exports and share ranking weights. No new application DTOs, render trees or public endpoints.

## Controller extraction record

The 18 over-budget controllers combine distinct operations. Existing route modules keep their named exports. The extracted modules beside them own bulk changes, reads, request helpers, creation, lifecycle, recovery, session, history and upload paths where no dedicated owner existed. Retain service calls and response schemas. Use shared request parameter validation for catalog IDs. Verify the original export set, TypeScript, controller tests and guards before accepting the split.

## Utility ownership · 15 December 2026

The utility inventory mixes conversion, persistence, telemetry, external transports and policy. Preserve the public imports. Extract only the named internal responsibilities that lack dedicated owners, such as the hierarchy parent lookup, storage URL policy, alert delivery, logging format, SLO state and search filter types. Use the current health return types, coordinate normalizer and Redis interfaces. Keep side-effect registration and singleton state in one module per subsystem.

### Web and admin API ownership

Retain public import paths, endpoint names, request clients and all presentation output. Separate admin error definitions, API error conversion, business normalization and lifecycle, listing normalization, navigation data, location labels, browse parsing and browser push runtime from the modules that also coordinate requests. Reuse existing route and schema types. Only move responsibilities without existing standalone owners.

## Catalog seed ownership · 15 December 2026

Two backend seeds combine static catalogs with import orchestration. The seed runner, catalog import service and device importer remain the owners. No other seed holds the ordered model lists or device specifications. Group model names by brand in four category data modules and place laptop and TV fixtures in one module. Compare all ordered import payloads before and after using mocked services without writing to a database.

## Core test ownership · 15 December 2026

Four core service suites repeat filter matrices, quota scenarios or mock setup, or combine search scoring with offline ranking experiments. Reuse existing mocks and parameterize equivalent cases, with a separate case per original input. The catalog ranking and experiment assertions have no separate test owner. Move these independent tests to a single sibling suite using the same catalog search service. No production contract or fixture behavior changes.

## Search and services data loading · 15 December 2026

Both pages use the same category resolver, parsed browse parameters and listings API. No server loader combines them. Add one loader to the existing browse library and use both original clients. Estimated overlap for this block is 100% UI (no output), 95% business rules, 100% validation, 100% API and 85% workflow. Preserve sequential category lookup on services and slug searches and parallel fetches on direct searches. Keep headings, skeletons, controls, focus order, metadata and responsive rendering in place. Verify request shapes and results against the prior implementations.

## Discovery filter ownership · 15 December 2026

Home and trending feeds repeat the identical case-insensitive name or lowercase slug lookup. The shared query scores 100% across UI (none), rules, validation, API and workflow. Keep different direct-ID policies in the two callers. Extend the existing catalog port and Mongo adapter with an ID projection since the current exact slug method cannot match names. Use the existing escapeRegExp and composition root. Separate brand adapter cases from the mixed repository suite to isolate their model mock. No other suite owns these tests. Check both adapters and both query paths.

## Wallet dashboard policy · 15 December 2026

The payments mapper combines DTO construction with time, eligibility and visibility decisions. PlanEngine combines permissions and EntitlementBalanceService reads current persisted balances. Neither implements the dashboard's historical snapshot semantics. Two pure policies beside PlanEngine will evaluate credit availability and dashboard activity without new persistence, mapping or formatting owners. Keep the mapper as the sole constructor of the same six DTO sections. Extend its existing consistency tests and compare outputs with a fixed clock.

## Release follow-up · 14 December 2026

Repository impact and new file justification. Five existing payment and entitlement modules exceed their budgets. The existing payment application layer owns the behavior. Discovery found no separate wallet ledger, payment verification step, invoice HTML renderer or invoice print stylesheet. Extract these four responsibilities there, retaining the original imports and contracts. Keep all session boundaries, credit ordering, invoice markup and print styles. PaymentProcessingService tests mock the wallet and wallet query tests mock writes, so a fifth file directly tests credit and debit against mocked persistence. No alternative public service.

### Clone ownership and similarity review

Seven existing source files change with no new duplicate owner. The following estimates apply to the extracted blocks alone. An identical absence of UI or API behavior counts as shared. In order, the columns cover UI, rules, validation, API and workflow.

| Shared block | UI | Rules | Validation | API | Flow | Owner |
|---|---:|---:|---:|---:|---:|---|
| Listing preview shell | 90% | 100% | 100% | 100% | 100% | BusinessListingPageBackdrop |
| OTP exception mapping | 100% | 95% | 100% | 100% | 95% | authSmsDispatcher |
| Catalog identity fields | 100% | 100% | 100% | 100% | 100% | catalogLifecycle |

Both listing previews are inert, pointer-disabled decoration without controls, ARIA widgets, focus handlers or keyboard stops. Retain the single responsive subtree outside the wizard, its search copy and the wizard’s own focus management. Preserve model-specific indexes and OTP retry messages.

### Results

All five targeted files now meet the 250-line budget. Wallet operations share the ordered pool definitions and a single ledger. Payment verification shares mismatch handling and keeps the transaction session. The print stylesheet and HTML renderer preserve invoice output. The four focused suites passed 22 tests, including three new wallet cases. The remaining 382 files require owner-specific work. No size limits or exclusions changed.

## Remediation review · 14 December 2026

**F-03 and F-05**. The [comparable census](evidence/post/budget-comparison.json) uses git blobs at 77f954154 and the current tree. The original classifier fell from 379 to 367 oversized files. Retaining the stricter 150-line TS utility rule in AGENTS §7 gives **394 to 382**. Twelve files crossed below or reached their limits. No new oversized source was added.

| Category | Remaining |
|---|---:|
| Page or layout | 36 |
| UI component | 156 |
| Hook | 33 |
| Backend handler | 18 |
| Test | 28 |
| TS utility | 20 |
| Other source | 91 |

[Inventory](FILE_INVENTORY.md) covers 2,735 files. Absolute mode reported 394 findings, including 12 complexity findings. JSCPD found zero clones across 1,510 sources with the unchanged 8-line and 100-token thresholds. Its own baseline tightened to 0%. Mobile and test exclusions still apply. The repository gate tightened Mongoose value imports from 61 to 60 and unused types from 81 to 80. InvoiceService delegates persistence, while other domain services still use models directly. A local replica set verified the invoice seam. Extend that rollback coverage to the remaining payment boundaries.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict

379 maintained source files exceed the requested physical-line budgets. FILE_INVENTORY.md records every row and its classification; generated declaration paths are included but excluded from the debt count. Tests, seeds, migrations, native code and styles are not silently exempted. F-05 is the size finding; F-03 is a verified separation-of-concerns defect.

| Category | Oversized |
|---|---:|
| Page shells (100) | 36 |
| UI components (150) | 156 |
| Hooks (150) | 33 |
| Backend handlers (200) | 18 |
| Tests (250) | 31 |
| Other source (250) | 105 |

Examples: backend/api/src/seeds/brands-models-expansion.seed.ts (4,946), apps/web/src/styles/chat.css (1,179), apps/web/src/lib/api/client.ts (569), core/src/models/Ad.ts (568). Large seeds are not dead business code merely because they are large. Refactor by ownership and coherent responsibility; do not compress formatting or split arbitrary line ranges.

## Dead-code and duplication discipline

The pre-existing audit-reports/repository-audit-summary.md says PASS while recording transitional modules and clones. It is historical and uses different criteria. Knip baseline entries and domain-boundary allowances also demonstrate that a green ratchet does not mean zero debt. Current execution evidence is in REGRESSION_REPORT.md.

Inventory import/consumer analysis handles literal static and dynamic imports, common aliases and package source barrels. Framework routes, side effects, exports conditions, native wiring, CLI scripts, migrations and computed imports require manual verification. No file has been deleted. No unused-export result is accepted as deletion authority without external-consumer and backward-compatibility review.

## Source findings

- F-03: InvoiceService persistence logic violates domain boundary ownership.
- F-06: error middleware null predicate is demonstrably defective.
- F-08: query error swallowing prevents retry/error-state behavior.
- F-04: incomplete classifier and +5 growth ratchet permit requested policy violations.

Suppression, primitive-parameter, hardcoded-value and mock searches are signals, not standalone defect proof. Payment verification mock acknowledgement is gated by both order_mock_ prefix and MOCK_PAYMENTS and does not itself fulfill payment; do not label it a production bypass without checking environment and fulfillment paths. Any removals or structural fixes remain approval-gated.

## Current duplication and reachability evidence

JSCPD reported three clone pairs across 1,503 scanned files, 35 duplicated lines out of 182,160. Inspect `apps/web/src/components/user/BusinessListingPageBackdrop.tsx:46` against `apps/web/src/components/user/post-ad/PostAdPageClient.tsx:44`, `core/src/domains/identity/application/auth/authSmsDispatcher.ts:138` against line 224, and `core/src/models/Brand.ts:37` against `core/src/models/Model.ts:38`. Token similarity alone cannot justify merging different domain work. Knip reported 174 unused exports, 81 unused types, 41 duplicate exports and zero unused files under its configured scope. Inspect external consumers, native discovery and barrel exports before any deletion.
