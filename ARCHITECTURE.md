# Esparex architecture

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

## 1. Ownership and request flow

UI → typed API client → Express validation and authorization → core service → repository port → adapter.
The return path goes through the owning mapper, response schema, serialization and typed consumer.
A transport envelope or TypeScript generic alone does not validate runtime data.

- Applications own rendering, navigation and view state. Pass typed objects across boundaries.
- Application mappers project domain objects to requests. Infrastructure mappers turn responses into domain values.
  Keep mapping out of services and repositories. Mappers do not call other mappers.
- Contracts own wire types. Core owns business decisions, transactions and presentation fields computed at the domain boundary.
  Consume those fields directly. Use one formatter per concept in core or shared, including deterministic dates.
- Shared utilities have no dependency on core. Platform SDKs belong in adapters.
- Shared web primitives serve multiple applications without domain knowledge. Feature-specific composition stays with the feature.
  PageShell or PageContainer owns layout bounds. Design tokens supply platform values.

| Need | Existing owner |
|---|---|
| Listings, repairs and parts | ListingDTO and the listings domain |
| Search and feed state | BrowseListingsView, BrowseResultsPanel and canonical feed filters |
| Grid and list views | AdCardGrid and AdCardList |
| Brand, category, model or device lookup | EntitySearchCombobox |
| Sponsored placements | InContentPlacementId, MonetizationService and AdPlacementSlot |
| Web requests | apiClient, domain API modules and toApiResult |
| Web feedback | popupBus and notify |
| Listing wizard | ListingModalLayout and shared dialog primitives |

## 2. Backend and domain architecture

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

Core services and Mongoose models remain active alongside the domain ports.
Listing dependencies follow category → brand → model or screen size. Category changes clear brand and descendants.
Brand changes clear model, size, condition and parts. Model changes clear condition and parts.
Size changes clear parts. Condition changes leave other fields alone. Keep title, description, images, location and price.

The payments adapter handles invoice persistence. Session-bound payment and invoice operations share the transaction.
A temporary cache lock cannot establish durable idempotency.

The [ownership registry](.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json) maps paths to owners.
The [policy engine](.agents/policy_engine/POLICY_ENGINE.json) maps affected surfaces to regression checks.
