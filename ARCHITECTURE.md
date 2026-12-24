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

[Workspace paths](.agents/policy_engine/POLICY_ENGINE.json) and the [ownership registry](.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json) govern package boundaries. ARCH-001 checks literal imports and re-exports, including relative references. SSOT-001 checks prohibited directories and application symbol conflicts.
The inventory and quality guard share [classification and physical counting](scripts/policy/source-limits.cjs). Count blank and comment lines once, including a final unterminated line. The staged index, push and CI use the same ceilings without waivers. Scope changes require owner review.

The npm workspace graph is defined by root package.json. Node 22 is the declared baseline (.nvmrc); this audit host ran Node 26.10.0/npm 11.19.1, so host results are not an exact CI-runtime reproduction. package-lock.json owns dependency resolution.

## 1. Ownership and request flow

UI → typed API client → Express validation and authorization → core service → repository port → adapter.
The return path goes through the owning mapper, response schema, serialization and typed consumer.
Use the resource schemas in `packages/contracts` on serialized output, cached reads and clients.
Validate collections before caching or returning a conditional response. Keep compatibility projections
explicit. A transport envelope or TypeScript generic alone does not validate runtime data.
MongoDB clients inherit `core/src/config/db/driver-options.json` (CONTRACT-001). Listing mappers omit
absent fields, retain intentional nulls and distinguish an explicit `$unset` from an omitted update.

- Applications own rendering, navigation and view state. Pass typed objects across boundaries.
- Application mappers project domain objects to requests. Infrastructure mappers turn responses into domain values.
  Keep mapping out of services and repositories. Mappers do not call other mappers.
- Contracts own wire types. Core owns business decisions, transactions and presentation fields computed at the domain boundary.
  Consume those fields directly. Use one formatter per concept in core or shared, including deterministic dates.
- Shared utilities have no dependency on core. Platform SDKs belong in adapters.
- Shared web primitives serve multiple applications without domain knowledge. Feature-specific composition stays with the feature.
  PageShell or the existing route layout owns layout bounds. Design tokens supply platform values.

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

## Domain boundaries

- Use domain public exports. Contracts never import domain implementations. Cross-domain calls use
  public services, ports or events. Never access another domain's collections directly.
- Keep external providers, queues and SDKs behind adapters. Propagate transaction sessions through
  every participating repository. Send external notifications only after durable state changes.
- Preserve root workspace locations. The proposed kernel and package moves are outside the current design.
- On mobile, ListingMapper projects the shared ad DTO into the native Listing presentation model.
  Keep transport schemas in contracts. Use native splash configuration and shared theme assets.
- Catalog deletes tolerate replay. Invalidate list and count caches on mutations and refresh affected queries.
  Category depth remains subject to catalog rules. A proposed three-level cap needs live hierarchy evidence
  and product approval before any change.
- Wallet readers and writers share the dashboard v1 schema. Keep nullable subscription dates, optional
  pack names, ledger posting dates, zero amounts and stable promotion enums. Treat malformed snapshots as
  cache misses. Surface generic server errors and retryable client failures for invalid live data.
  Invoice arithmetic and PDF creation stay in payments. Retain atomic missing-PDF checks.

## Seller journey

- Check available posting slots and verification before entry. Show the purchase option when allowed.
  Preserve service business-profile gates, model linkage for parts, seller moderation and duplicate checks.
- Use catalog IDs, resolved city, state and coordinates. Enforce shared content, image and price constraints,
  including explicit free-listing semantics. Keep AI suggestions opt-in and preserve user-scoped draft recovery.
- Use one responsive wizard. Keep photo selection and review reachable with the keyboard. Keep list
  projections small and load detail-only content on demand. Avoid public exposure of seller contact data.
