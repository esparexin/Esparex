# Esparex Architecture

Working tree based on `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13–14 December 2026 (Asia/Kolkata).

This document includes approved local remediation. AGENTS.md remains the policy authority. Source inventory and audit findings are evidence, not parallel governance. The prior assertion that all domain migration was complete is not supported by current service/model imports; see F-03.

## Product and workspace boundaries

Esparex is a marketplace for listings, repair services and spare parts, with business profiles, location-based discovery, chat, notifications and paid credits/promotions. Listing variants share the unified listing domain and contracts.

| Directory | Actual responsibility / technology |
|---|---|
| apps/web | Next.js App Router, React marketplace, TanStack Query/RHF, shared web UI |
| apps/admin | Next.js App Router administration/moderation/catalog/finance |
| apps/mobile | React Native / Expo application, feature layers and native integrations |
| backend/api | Express 5 HTTP routes/controllers/middleware, authentication, Socket.IO wiring |
| core | Domain services/ports, composition, persistence/integration adapters, Mongoose models, workers/jobs |
| shared | @esparex/shared formatters/utilities and compatibility exports |
| packages/contracts | Authoritative DTOs, request/response schemas, constants and permissions |
| packages/ui | Shared web primitives, overlays and layout controls |
| packages/mobile-ui | Shared native primitives |
| packages/design-tokens | Typography, colors and generated platform token outputs |
| tests / workspace tests | Playwright, Jest and Vitest verification |
| scripts / tooling | Governance guards, architecture analysis, migrations/operational helpers |
| governance | Machine-readable phases/commits/decisions and schema validation |
| docs / audit-reports | Architecture/operations/tracking and point-in-time evidence |
| .github / .agents | CI/ownership configuration and engineering workflow/skills |

The npm workspace graph is defined by root package.json. Node 22 is the declared baseline (.nvmrc); this audit host ran Node 26.10.0/npm 11.19.1, so host results are not an exact CI-runtime reproduction. package-lock.json owns dependency resolution.

## Maintained source inventory

[FILE_INVENTORY.md](docs/audits/FILE_INVENTORY.md) inventories 2,720 source/style/native/tooling files with layer, role, static dependencies, resolved consumers, direct contract imports, physical line counts and status. Regenerate with `npm run docs:inventory`. The generator documents resolution limitations; empty consumer lists do not establish dead code. JSON/YAML configurations, assets and lockfiles are outside the source table and are represented by their directory owners above.

## Frontend architecture

Web/admin app directories own route composition and layouts; components/hooks/context own presentation and UI state. apps/web/src/lib/api/client.ts centralizes transport, result/error normalization and session-related behavior. Shared contracts flow into clients and forms. Canonical listing/browse/card controls and entity comboboxes should be extended rather than forked per listing type. Native features live under apps/mobile/src/features with presentation/application/infrastructure boundaries and platform adapters.

Geist and semantic tokens come from design-tokens; web controls use packages/ui; native controls use mobile-ui. Dialog/sheet/drawer primitives own portal and focus behavior. Token/responsive/input guards passed this audit, but screen-reader/device-wide compliance is not certified by static checks. Wallet query errors currently collapse to null (F-08).

## Backend and domain architecture

backend/api/src/app.ts assembles middleware and routes; controllers call core entry points. Middleware handles authentication/authorization, rate limiting, CSRF, request/error concerns. core/src/composition wires domain dependencies. The following inventory tracks directory migration only. A check indicates that the directory exists. Service isolation and rollout acceptance remain separate checks.

```text
Migrated Bounded Contexts — directories present under core/src/domains
✅ admin
✅ analytics
✅ boosts
✅ catalog
✅ communications
✅ credits
✅ discovery
✅ entitlements
✅ fraud
✅ idempotency
✅ identity
✅ listings
✅ location
✅ moderation
✅ monetization
✅ notifications
✅ payments
✅ trust
```


Ports and adapters are established patterns, but migration is partial. core/src/services and core/src/models remain active. InvoiceService delegates billing profile, invoice and PDF persistence to the payments Mongo adapter. PaymentProcessingService uses the same billing port for session-bound invoice lookup and creation. Other model imports remain in the application layer. Do not describe core as entirely persistence-independent. Existing mappers own transformations; repository adapters should delegate to them.

Workers/jobs handle asynchronous payment, image, notification and lifecycle operations. Redis/BullMQ, S3, Razorpay, Firebase, MSG91 and AI integrations belong to server/platform adapters. Runtime credentials remain outside documentation.

## Shared contracts and actual response flow

packages/contracts/src/v1 owns domain contract modules; barrels expose their public surface. Shared schema existence and TypeScript generics are not runtime validation. Request parsing exists in controllers/middleware, while respond() delegates to serializeDoc without parsing an output schema. The wallet facade, controller and web query explicitly parse plansWalletV1Schema. Invalid cached snapshots are ignored. The error middleware passes null and other non-record bodies through safely.

```mermaid
flowchart LR
  UI[Web / Admin / Mobile] --> Client[Shared typed API client]
  Client --> Request[Request contract validation]
  Request --> Route[Express route and middleware]
  Route --> Controller[Controller]
  Controller --> Service[Core domain service]
  Service --> Port[Repository port / adapter]
  Port --> DB[(MongoDB)]
  DB --> Mapper[Mapper / DTO projection]
  Mapper --> Schema[Wallet response schema]
  Schema --> Response[Serialization and response boundary]
  Response --> UI
  Service -. existing migration debt .-> DB
```

The diagram distinguishes actual serialization from required response validation. It does not imply the desired boundary already exists everywhere.

## Database architecture

core/src/config/db.ts owns cached user/admin connections and health/retry/shutdown behavior. Equal URIs share a connection; separate environment isolation must be verified operationally. Models declare schemas, references, indexes and TTL policies and bind to explicit connection factories. A local replica set confirmed invoice commit and rollback. Distributed failure recovery and full ledger reconciliation remain open. Both connection factories share ignoreUndefined enabled. The cache module owns retry resets, and the health module owns the ping. Use $unset for explicit field removal. Serialization is not schema-aware null normalization.

[DATABASE_AUDIT.md](docs/audits/DATABASE_AUDIT.md) inventories model ownership/index declarations and a safe null-migration plan. Actual clusters, grants, index state, backups, duplicate/orphan counts and restore results were not inspected. No production writes were performed.

## Deployment and verification

render.yaml declares the API service build/start/health settings. OTP_PROVIDER is dashboard-managed through a single sync-false declaration. The deployed value is unverified. Metro resolves peer roots from apps/mobile to support hoisted and nested packages. For Metro 0.81, the root postinstall script adapts image-size 2.x to its asset reader. Standard npm ci runs that step. Both clean Expo exports passed. CI workflows run build, governance, lint, typecheck, tests and security tooling; [GitHub protection settings](docs/audits/evidence/post/branch-protection.json) require the CI job on develop and main but require zero approving reviews.

Root npm scripts orchestrate workspace checks sequentially. Jest/Vitest unit suites and Playwright E2E exist. [REGRESSION_REPORT.md](docs/audits/REGRESSION_REPORT.md) is the current command-result ledger; historical PASS reports are not current certification.

## Governance and phase status

AGENTS §7 sets 100 lines for page shells, 150 for hooks, components and TS utilities, 200 for handlers and 250 for remaining maintained source. The guard and inventory share scripts/policy/source-limits.cjs. Modified debt cannot grow. CI retains the quarterly ceilings and runs a text-only DangerJS review for pull requests. The December 16 size census found zero oversized files in its snapshot. The design-token guard in GOV-GUARDS-001 requires a zero baseline for the UI tree. Missing, corrupt or increased limits fail verification. This lock applies only to design tokens.

[PHASE_AUDIT_REPORT.md](docs/audits/PHASE_AUDIT_REPORT.md) reconciles workflow checklists, Waves 0–5, remediation Phases 0–10, RN foundation and the 60-phase audit manual. No phase is newly certified solely from source presence. [REMEDIATION_PLAN.md](docs/audits/REMEDIATION_PLAN.md) owns the current finding register and approval-gated corrections. Future architecture changes must update this guide and regenerate the inventory.

## Release evidence

The production build passed using loopback endpoints on Next.js 16.4.6. Release certification remains open. See [security findings](docs/audits/SECURITY_AUDIT.md), [response symmetry](docs/audits/SHARED_CONTRACTS_AUDIT.md), [UI evidence](docs/audits/UI_UX_AUDIT.md), [code quality](docs/audits/CODE_QUALITY_AUDIT.md) and [governance](docs/audits/GOVERNANCE_AUDIT.md).
