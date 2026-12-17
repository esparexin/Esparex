# Database and Infrastructure Audit

## Remediation review · 14 December 2026

**F-02 verified locally**. A disposable MongoDB 8.2.6 process bound to loopback used distinct wallet_test and admin_test databases. The compiled connection factories both exposed db.bsonOptions.ignoreUndefined equal to true. Native collection insertOne, updateOne, bulkWrite and aggregate verified absent undefined keys, preservation of a prior value when the update was undefined, explicit removal by $unset, and round trips of zero, false, empty text and explicit null. Repeated after extracting cache lifecycle and reusing the health ping. The instance was stopped after testing.

**F-03 invoice transactions**. A second disposable loopback instance ran as a single-member replica set. Session-only edits to a test user and business were visible through billingProfile. An issued invoice was visible within the transaction and absent outside it. Aborting removed the invoice and restored the profile. Committing a second transaction persisted the expected amount. Lookup by transaction and invoice number, owner pagination and the atomic PDF write all passed. A second PDF write preserved the first URL.

These checks do not establish production data quality, all Mongoose casting paths, distributed failover, staging indexes, backups or restore performance. No existing database was migrated.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict

Configuration and model source audited; live database certification is blocked on read-only environment access and an isolated test database. No production queries, migrations, index mutations or deletions were executed. F-02 is the missing ignoreUndefined option; F-03 is persistence leakage into services. Existing null prevalence, duplicates, orphan records and actual index health remain unknown.

## Connection and lifecycle

`core/src/config/db.ts:76` defines selection/connect timeouts of 10 seconds, socket timeout 45 seconds, pool min 5/max 50, heartbeat 10 seconds and retryWrites. Separate cached user/admin connections are created at lines 116/143; equal URIs intentionally share a connection. Test mode can create disconnected connections. Retry/reset/health functions are centralized. `core/src/config/db/validation.ts` requires URIs in production, rejects a root-user substring, and warns on explicit TLS/SCRAM absence. These string checks do not prove effective TLS, grants, isolation or cluster topology.

Automatic index creation defaults to the configured ALLOW_BOOT_AUTO_INDEX policy; deployed indexes must be compared to source with listIndexes, not assumed present. Models bind via getUserConnection/getAdminConnection. User/listing/business/wallet/transaction data predominantly uses the user connection; administrative identity/catalog/configuration models must be checked individually below. Shared URI mode means logical ownership does not establish physical isolation.

## Integrity, retention and operations

- Transaction.ts:82 defines a sparse unique gateway payment ID index; replay safety also requires service/queue integration testing.
- Otp.ts:35 defines expiry TTL. TTL execution timing is not an exact deletion deadline.
- Ad.ts:332 defines a 30-day TTL restricted to soft-deleted documents; do not treat all listing expiry as hard deletion.
- Domain repository ports/adapters and mapper directories exist, but InvoiceService queries models directly (F-03).
- `backend/api/migrations` and scripts include explicit maintenance operations; none were executed. Backup/restore commands are present in package scripts; actual backup availability, encryption, RPO/RTO and successful restore drills are unverified.

## Safe null migration plan (not executed)

1. Map each persisted field to its authoritative optional/nullable contract, including nested objects and aggregation projections.
2. On a non-production snapshot, read-only count explicit null with BSON type checks; distinguish missing fields. Do not use equality-to-null as a missing/null discriminator.
3. Preserve intentionally nullable fields. For optional non-nullable fields, normalize at canonical mapper boundaries first; preserve 0, false and permitted empty strings.
4. Define explicit unset semantics for PATCH; omitted fields must remain unchanged. Implement bounded, idempotent $unset migration batches only for reviewed fields.
5. Capture IDs and before-images in protected operational storage for rollback, rehearse restore and backfill on a clone, then validate counts and schema compatibility.
6. Production migration needs separate approval and maintenance controls; audit approval does not authorize writes.

## Model source inventory

This is declared schema/index/reference evidence, not an assertion about actual collections. Collection names inferred by Mongoose pluralization must be confirmed live. Table captures model declarations, connection ownership, references and index-definition line numbers; full field structures remain in linked model source.

| Model source | Connection calls | Declared references | Index declaration lines |
|---|---|---|---|
| `core/src/models/Ad.ts` | getUserConnection | Ad, Brand, Business, CatalogRequest, Category, Location, Model, ServiceType, SparePart, User | 312, 315, 316, 324, 325, 326, 327, 328, 329, 330, 332, 333, 334, 336, 337, 338, 339, 343, 348, 357, 366, 374, 381, 387, 394, 396, 401, 407, 416, 425, 428, 436, 445, 449, 453 |
| `core/src/models/AdImage.ts` | getUserConnection | Ad | 27, 28, 29 |
| `core/src/models/AdMetrics.ts` | getUserConnection | Ad | 35, 38, 41 |
| `core/src/models/Admin.ts` | getAdminConnection | None literal | 106, 107, 108, 109, 110, 111 |
| `core/src/models/AdminBoundary.ts` | getUserConnection | Location | 53, 54, 55, 56 |
| `core/src/models/AdminLog.ts` | getAdminConnection | Admin | 44, 45, 46, 47, 48, 50, 51, 52 |
| `core/src/models/AdminMetrics.ts` | getAdminConnection | None literal | 25, 26, 27 |
| `core/src/models/AdminSession.ts` | getAdminConnection | Admin | 35, 36, 37, 39, 40 |
| `core/src/models/AdvertisementCampaign.ts` | getUserConnection | None literal | 130, 134, 138, 142 |
| `core/src/models/AlertDeliveryLog.ts` | getUserConnection | Ad, SmartAlert | 20, 21 |
| `core/src/models/ApiKey.ts` | getAdminConnection | Admin | 38, 39, 40, 41, 42, 43 |
| `core/src/models/BlockedUser.ts` | getUserConnection | User | 30, 32, 34 |
| `core/src/models/Boost.ts` | getUserConnection | Transaction | 35, 36, 37, 38, 39 |
| `core/src/models/Brand.ts` | getUserConnection | Category, User | 82, 83, 84, 85, 86, 87, 88, 90, 93, 103, 106, 115, 119 |
| `core/src/models/Business.ts` | getUserConnection | Location, User | 170, 171, 172, 173, 174, 175, 176, 179, 180, 187, 195, 199, 204, 208, 217, 221, 230, 234, 242, 246 |
| `core/src/models/CatalogRequest.ts` | getUserConnection | Admin, Brand, Category, Listing, User | 167, 176, 182, 187, 193, 199, 204 |
| `core/src/models/Category.ts` | getUserConnection | Category | 79, 81, 85, 86, 88, 89, 90, 91, 92, 94, 95, 96, 97, 101, 106 |
| `core/src/models/ChatMessage.ts` | getUserConnection | Conversation, User | 100, 106, 112 |
| `core/src/models/ChatReport.ts` | getUserConnection | ChatMessage, Conversation, User | 85, 91, 97, 103 |
| `core/src/models/ContactSubmission.ts` | getUserConnection | None literal | 31, 37, 44, 46 |
| `core/src/models/Conversation.ts` | getUserConnection | Ad, User | 75, 77, 81, 87, 93, 99 |
| `core/src/models/Counter.ts` | getUserConnection | None literal | 21 |
| `core/src/models/CreditRule.ts` | getUserConnection | Category, Location | 38, 39 |
| `core/src/models/CreditTransaction.ts` | getUserConnection | Ad, User | 46, 47 |
| `core/src/models/DuplicateEvent.ts` | getAdminConnection | Ad, User | 41, 42, 43, 44, 45, 46, 47, 48 |
| `core/src/models/Entitlement.ts` | getUserConnection | User | 79, 80 |
| `core/src/models/FraudScore.ts` | getUserConnection | User | 31, 32, 33 |
| `core/src/models/FraudSignal.ts` | getUserConnection | Ad, User | 28, 29, 30, 31, 32 |
| `core/src/models/Geofence.ts` | getUserConnection | None literal | 56 |
| `core/src/models/GoogleAdPlacement.ts` | getAdminConnection | None literal | 85, 87, 89, 93, 97, 101 |
| `core/src/models/IdempotencyRequest.ts` | getUserConnection | User | 37, 38 |
| `core/src/models/Invoice.ts` | getUserConnection | Transaction, User | 103, 104, 105, 106, 107, 108 |
| `core/src/models/JobLog.ts` | getAdminConnection | None literal | 26, 33, 34, 35 |
| `core/src/models/Location.ts` | getUserConnection | Location, User | 176, 179, 185, 186, 187, 188, 189, 190, 191, 193, 194, 195, 196, 197, 198, 199, 200, 203, 204, 205, 206, 207, 210, 219 |
| `core/src/models/LocationAnalytics.ts` | getAdminConnection | Location | 44, 45, 46, 47, 48 |
| `core/src/models/LocationEvent.ts` | getAdminConnection | User | 49 |
| `core/src/models/Model.ts` | getUserConnection | Brand, Category, Model, User | 73, 77, 86, 90, 95, 99, 105, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 129 |
| `core/src/models/Notification.ts` | getUserConnection | User | 56, 57, 58, 59 |
| `core/src/models/NotificationLog.ts` | getAdminConnection | Admin, User | 43 |
| `core/src/models/Otp.ts` | getUserConnection | None literal | 33, 35, 36 |
| `core/src/models/PageContent.ts` | getAdminConnection | None literal | 39 |
| `core/src/models/PhoneRequest.ts` | getUserConnection | User | 30, 31, 32, 33, 34, 36 |
| `core/src/models/PhoneRevealLog.ts` | getUserConnection | User | 30, 31, 32, 33 |
| `core/src/models/Plan.ts` | getUserConnection | User | 99, 100, 101, 102, 103, 110, 113 |
| `core/src/models/RankingTelemetry.ts` | getUserConnection | Ad | 87 |
| `core/src/models/Report.ts` | getUserConnection | Ad, User | 54, 55, 56, 57, 58, 59, 60, 61, 65, 69, 78, 82 |
| `core/src/models/RevenueAnalytics.ts` | getAdminConnection | None literal | 56, 58 |
| `core/src/models/SavedAd.ts` | getUserConnection | Ad, User | 19, 22 |
| `core/src/models/SavedSearch.ts` | getUserConnection | Category, Location, User | 42, 43, 44, 45, 46 |
| `core/src/models/ScheduledNotification.ts` | getAdminConnection | Admin | 44, 45 |
| `core/src/models/ScreenSize.ts` | getUserConnection | Brand, Category | 68, 72, 77, 78, 79, 80, 81, 82, 83, 84, 85, 89 |
| `core/src/models/ServiceType.ts` | getUserConnection | Category | 70, 71, 72, 73, 74, 75, 76, 77, 81, 85, 89, 93 |
| `core/src/models/SmartAlert.ts` | getUserConnection | Brand, Category, Model, User | 87, 88, 89, 90 |
| `core/src/models/SparePart.ts` | getUserConnection | Admin, Brand, Category, Model | 100, 102, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114 |
| `core/src/models/StatusHistory.ts` | getUserConnection | User | 36, 37, 38, 39, 40, 41, 42 |
| `core/src/models/SystemConfig.ts` | getAdminConnection | None literal | 391 |
| `core/src/models/Transaction.ts` | getUserConnection | Plan, User | 80, 81, 82, 83, 84, 85, 86 |
| `core/src/models/User.ts` | getUserConnection | Business, User | 236, 237, 238, 239, 240, 241, 242 |
| `core/src/models/UserPlan.ts` | getUserConnection | Plan, User | 29, 30, 31, 32 |
| `core/src/models/UserWallet.ts` | getUserConnection | Ad, User | 48 |
| `core/src/models/Variant.ts` | getUserConnection | Category, Model | 80, 81, 82, 83, 84, 85, 86, 87, 91, 95 |
| `core/src/models/registry.ts` | getAdminConnection, getUserConnection | None literal | None literal |

## Remaining verification

Obtain environment-isolated read-only credentials through the normal secret mechanism; inspect cluster version/replica topology, grants, listCollections/listIndexes, bounded duplicate/orphan/null aggregations, explain plans for feed/search/payment queries, transaction support, pool telemetry and recovery drills. Record redacted counts and plans only. Do not include URIs, account identifiers or document payloads in these reports.
