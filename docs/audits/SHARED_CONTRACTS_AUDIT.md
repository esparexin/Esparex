# Shared Contracts, Symmetry and SSOT Audit

## Remediation review · 14 December 2026

The [wallet decision](../architecture/adr/PDR-004-wallet-snapshot.md) covers F-01 and F-13. The same plansWalletV1Schema parses Redis entries, new snapshots, outgoing dashboard data, web responses and Playwright fixtures. Mismatched cache data is treated as a miss. Failed domain reads cannot be cached as empty balances. The mapper preserves a zero amount and uses canonical promotion types. Optional pack names and posting dates survive. Intentional nulls remain valid. Unknown keys are stripped.

The facade and HTTP suites exercise valid and invalid shapes, zero values, optional null rejection, stale cache and redacted failures. The free plan intentionally hides the paid banner. Tests cover both variants. Remaining work includes representative staging payloads and response validation on other routes. The existing DTO interfaces are still separate from their schemas.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict

Partial compliance; runtime symmetry fails for the traced plans-wallet response (F-01). Request validators and shared DTO imports exist, and `contract:api`, `repo:contracts`, `guard:validation-ssot`, `guard:shared-ssot`, and mapper ownership checks exited 0. Their success does not prove every response is parsed.

Canonical ownership is packages/contracts, with shared/src supplying reusable utilities and core domain services owning calculations. The complete contract-file list and direct dependencies/consumers are in FILE_INVENTORY.md. Indirect exports must be traced through packages/contracts/src/v1/index.ts and domain barrels.

## Traced boundaries

| Flow | Request / ownership | Response and frontend | Assessment |
|---|---|---|---|
| Plans/wallet | paymentRoutes.ts:28 uses protect; DashboardFacade is invoked by paymentQueryController.ts:182 | PlansWalletV1DTO interface; plansWalletV1Schema; usePlansWalletDashboard.ts:14 | Shared schema is not executed on output; F-01, F-08 |
| Listings/feed | getListings.controller.ts:211,312 parses query schemas | respond generics serialize results; common helper has no schema parameter | Schema-by-endpoint response matrix still required; not blanket certified |
| Chat | chatController.ts safeParse calls at 59,80,139,165 | respond serialization | Request validation observed; all output variants not runtime certified |
| Payment verification | paymentVerifyController.ts:20 manually checks three string fields; gateway signature verified | Generic success envelope | Shared request-schema adoption should be reviewed; not evidence of signature bypass |
| Error envelopes | errorResponseContract.ts; apiResponse.ts | Normalizes errors, does not validate success payloads | F-06 null predicate and F-07 redaction |

## Null and unknown-field discipline

serializeDoc (`core/src/utils/serialize.ts:30`) maps IDs and recursively serializes but preserves null scalar values. It is not schema-aware normalization. MongoListingMapper (`core/src/domains/listings/mappers/MongoListingMapper.ts:83`) normalizes selected IDs and uses nullish fallbacks for some fields, while optional scalar fields are copied. No safe claim can be made that arbitrary legacy nulls match optional contracts. Do not globally drop null: subscription and several wallet dates explicitly allow it. `plansWalletV1Schema` uses ordinary Zod objects, so a policy to strip versus reject undocumented keys must be made explicit and tested at the serialization boundary.

Backend schema parse failures should be classified as internal contract failures, not automatically reported as user input 400 errors. Validate request and response failure paths separately. Add compatibility matrices for omitted/undefined/null/0/false/empty-string and explicit removal, including cached results and aggregation output. Actual database null prevalence was not inspected.

## Tests and acceptance

Existing `backend/api/src/__tests__/listingContractCompatibility.spec.ts` and `core/src/domains/payments/__tests__/DashboardFacade.spec.ts` are relevant starting points. Test-file existence is not passing evidence. See REGRESSION_REPORT.md for fresh results. Completion requires schema-bound route tests across each declared API response and web/admin/mobile consumption, not only generic TypeScript assignments.

## Route declaration census

353 literal direct method declarations under backend/api/src/routes. Paths are router-relative. See `backend/api/src/app.ts:225` for mounts. Nested routers, factories and dynamic paths require separate tracing. This census makes no claim of runtime validation.

| Method | Relative path | Declaration |
|---|---|---|
| GET | `/stats` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:37` |
| GET | `/` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:38` |
| POST | `/bulk/approve` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:41` |
| POST | `/bulk/reject` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:46` |
| POST | `/bulk/mark-duplicate` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:51` |
| POST | `/bulk/delete` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:56` |
| GET | `/:id` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:62` |
| DELETE | `/:id` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:63` |
| POST | `/:id/approve` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:64` |
| POST | `/:id/reject` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:70` |
| POST | `/:id/mark-duplicate` | `backend/api/src/routes/adminCatalogRequestRoutes.ts:76` |
| GET | `/categories` | `backend/api/src/routes/adminCatalogRoutes.ts:14` |
| GET | `/categories/counts` | `backend/api/src/routes/adminCatalogRoutes.ts:15` |
| GET | `/categories/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:16` |
| POST | `/categories` | `backend/api/src/routes/adminCatalogRoutes.ts:17` |
| PATCH | `/categories/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:18` |
| PUT | `/categories/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:19` |
| DELETE | `/categories/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:20` |
| GET | `/categories/:id/schema` | `backend/api/src/routes/adminCatalogRoutes.ts:21` |
| PATCH | `/categories/:id/schema` | `backend/api/src/routes/adminCatalogRoutes.ts:22` |
| PUT | `/categories/:id/schema` | `backend/api/src/routes/adminCatalogRoutes.ts:23` |
| PATCH | `/categories/:id/status` | `backend/api/src/routes/adminCatalogRoutes.ts:24` |
| GET | `/brands` | `backend/api/src/routes/adminCatalogRoutes.ts:26` |
| GET | `/brands/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:27` |
| POST | `/brands` | `backend/api/src/routes/adminCatalogRoutes.ts:28` |
| PATCH | `/brands/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:29` |
| PUT | `/brands/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:30` |
| PATCH | `/brands/:id/status` | `backend/api/src/routes/adminCatalogRoutes.ts:31` |
| DELETE | `/brands/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:32` |
| PATCH | `/brands/:id/approve` | `backend/api/src/routes/adminCatalogRoutes.ts:33` |
| PATCH | `/brands/:id/reject` | `backend/api/src/routes/adminCatalogRoutes.ts:34` |
| GET | `/models` | `backend/api/src/routes/adminCatalogRoutes.ts:36` |
| GET | `/models/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:37` |
| POST | `/models` | `backend/api/src/routes/adminCatalogRoutes.ts:38` |
| PATCH | `/models/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:39` |
| PUT | `/models/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:40` |
| PATCH | `/models/:id/status` | `backend/api/src/routes/adminCatalogRoutes.ts:41` |
| DELETE | `/models/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:42` |
| PATCH | `/models/:id/approve` | `backend/api/src/routes/adminCatalogRoutes.ts:43` |
| PATCH | `/models/:id/reject` | `backend/api/src/routes/adminCatalogRoutes.ts:44` |
| GET | `/spare-parts` | `backend/api/src/routes/adminCatalogRoutes.ts:46` |
| GET | `/spare-parts/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:47` |
| POST | `/spare-parts` | `backend/api/src/routes/adminCatalogRoutes.ts:48` |
| PATCH | `/spare-parts/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:49` |
| PUT | `/spare-parts/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:50` |
| PATCH | `/spare-parts/:id/toggle-status` | `backend/api/src/routes/adminCatalogRoutes.ts:51` |
| DELETE | `/spare-parts/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:52` |
| GET | `/service-types` | `backend/api/src/routes/adminCatalogRoutes.ts:54` |
| GET | `/service-types/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:55` |
| POST | `/service-types` | `backend/api/src/routes/adminCatalogRoutes.ts:56` |
| PATCH | `/service-types/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:57` |
| PUT | `/service-types/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:58` |
| PATCH | `/service-types/:id/toggle-status` | `backend/api/src/routes/adminCatalogRoutes.ts:59` |
| DELETE | `/service-types/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:60` |
| GET | `/screen-sizes` | `backend/api/src/routes/adminCatalogRoutes.ts:62` |
| GET | `/screen-sizes/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:63` |
| POST | `/screen-sizes` | `backend/api/src/routes/adminCatalogRoutes.ts:64` |
| PATCH | `/screen-sizes/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:65` |
| PUT | `/screen-sizes/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:66` |
| PATCH | `/screen-sizes/:id/toggle-status` | `backend/api/src/routes/adminCatalogRoutes.ts:67` |
| DELETE | `/screen-sizes/:id` | `backend/api/src/routes/adminCatalogRoutes.ts:68` |
| GET | `/list` | `backend/api/src/routes/adminChatRoutes.ts:20` |
| GET | `/` | `backend/api/src/routes/adminChatRoutes.ts:21` |
| GET | `/:id` | `backend/api/src/routes/adminChatRoutes.ts:27` |
| POST | `/mute/:id` | `backend/api/src/routes/adminChatRoutes.ts:33` |
| POST | `/:id/mute` | `backend/api/src/routes/adminChatRoutes.ts:34` |
| POST | `/export/:id` | `backend/api/src/routes/adminChatRoutes.ts:40` |
| POST | `/:id/export` | `backend/api/src/routes/adminChatRoutes.ts:41` |
| GET | `/csrf-token` | `backend/api/src/routes/adminRoutes.ts:31` |
| POST | `/auth/login` | `backend/api/src/routes/adminRoutes.ts:32` |
| POST | `/forgot-password` | `backend/api/src/routes/adminRoutes.ts:33` |
| POST | `/reset-password/:token` | `backend/api/src/routes/adminRoutes.ts:34` |
| POST | `/auth/logout` | `backend/api/src/routes/adminRoutes.ts:37` |
| GET | `/me` | `backend/api/src/routes/adminRoutes.ts:38` |
| GET | `/stats` | `backend/api/src/routes/adminRoutes.ts:41` |
| GET | `/dashboard/stats` | `backend/api/src/routes/adminRoutes.ts:42` |
| GET | `/analytics` | `backend/api/src/routes/adminRoutes.ts:43` |
| GET | `/analytics/revenue/summary` | `backend/api/src/routes/adminRoutes.ts:44` |
| GET | `/analytics/revenue/categories` | `backend/api/src/routes/adminRoutes.ts:45` |
| GET | `/security/audit` | `backend/api/src/routes/adminRoutes.ts:46` |
| GET | `/users` | `backend/api/src/routes/adminRoutes.ts:49` |
| GET | `/users/:id` | `backend/api/src/routes/adminRoutes.ts:50` |
| PATCH | `/users/:id/status` | `backend/api/src/routes/adminRoutes.ts:51` |
| PATCH | `/users/:id/verify` | `backend/api/src/routes/adminRoutes.ts:52` |
| GET | `/user-management/overview` | `backend/api/src/routes/adminRoutes.ts:53` |
| GET | `/admin-users` | `backend/api/src/routes/adminRoutes.ts:55` |
| POST | `/admin-users` | `backend/api/src/routes/adminRoutes.ts:56` |
| GET | `/admin-users/:id` | `backend/api/src/routes/adminRoutes.ts:57` |
| PATCH | `/admin-users/:id` | `backend/api/src/routes/adminRoutes.ts:58` |
| DELETE | `/admin-users/:id` | `backend/api/src/routes/adminRoutes.ts:59` |
| PATCH | `/admin-users/:id/deactivate` | `backend/api/src/routes/adminRoutes.ts:60` |
| GET | `/admin-sessions` | `backend/api/src/routes/adminRoutes.ts:62` |
| POST | `/admin-sessions/:id/revoke` | `backend/api/src/routes/adminRoutes.ts:63` |
| GET | `/plans` | `backend/api/src/routes/adminRoutes.ts:66` |
| POST | `/plans` | `backend/api/src/routes/adminRoutes.ts:67` |
| GET | `/plans/:id` | `backend/api/src/routes/adminRoutes.ts:68` |
| PATCH | `/plans/:id` | `backend/api/src/routes/adminRoutes.ts:69` |
| PUT | `/plans/:id` | `backend/api/src/routes/adminRoutes.ts:70` |
| PATCH | `/plans/:id/toggle` | `backend/api/src/routes/adminRoutes.ts:71` |
| POST | `/plans/:id/archive` | `backend/api/src/routes/adminRoutes.ts:72` |
| POST | `/plans/:id/restore` | `backend/api/src/routes/adminRoutes.ts:73` |
| GET | `/businesses/accounts` | `backend/api/src/routes/adminRoutes.ts:76` |
| GET | `/businesses/overview` | `backend/api/src/routes/adminRoutes.ts:77` |
| GET | `/businesses/:id` | `backend/api/src/routes/adminRoutes.ts:78` |
| PATCH | `/businesses/:id/status` | `backend/api/src/routes/adminRoutes.ts:80` |
| PATCH | `/businesses/:id/approve` | `backend/api/src/routes/adminRoutes.ts:81` |
| PATCH | `/businesses/:id/reject` | `backend/api/src/routes/adminRoutes.ts:82` |
| PATCH | `/businesses/:id/renew` | `backend/api/src/routes/adminRoutes.ts:83` |
| PATCH | `/businesses/:id/expire` | `backend/api/src/routes/adminRoutes.ts:84` |
| PATCH | `/businesses/:id` | `backend/api/src/routes/adminRoutes.ts:85` |
| PUT | `/businesses/:id` | `backend/api/src/routes/adminRoutes.ts:86` |
| DELETE | `/businesses/:id` | `backend/api/src/routes/adminRoutes.ts:88` |
| POST | `/businesses/bulk/approve` | `backend/api/src/routes/adminRoutes.ts:90` |
| POST | `/businesses/bulk/reject` | `backend/api/src/routes/adminRoutes.ts:91` |
| POST | `/businesses/bulk/deactivate` | `backend/api/src/routes/adminRoutes.ts:92` |
| POST | `/businesses/bulk/expire` | `backend/api/src/routes/adminRoutes.ts:93` |
| POST | `/businesses/bulk/renew` | `backend/api/src/routes/adminRoutes.ts:94` |
| POST | `/businesses/bulk/resend-warnings` | `backend/api/src/routes/adminRoutes.ts:95` |
| GET | `/listings` | `backend/api/src/routes/adminRoutes.ts:98` |
| GET | `/listings/counts` | `backend/api/src/routes/adminRoutes.ts:99` |
| GET | `/listings/:id` | `backend/api/src/routes/adminRoutes.ts:100` |
| POST | `/listings/bulk/approve` | `backend/api/src/routes/adminRoutes.ts:103` |
| POST | `/listings/bulk/reject` | `backend/api/src/routes/adminRoutes.ts:104` |
| POST | `/listings/bulk/deactivate` | `backend/api/src/routes/adminRoutes.ts:105` |
| POST | `/listings/bulk/expire` | `backend/api/src/routes/adminRoutes.ts:106` |
| POST | `/listings/bulk/extend` | `backend/api/src/routes/adminRoutes.ts:107` |
| POST | `/listings/bulk/resend-warnings` | `backend/api/src/routes/adminRoutes.ts:108` |
| POST | `/listings/bulk/resend-spotlight-warnings` | `backend/api/src/routes/adminRoutes.ts:109` |
| POST | `/listings/:id/approve` | `backend/api/src/routes/adminRoutes.ts:112` |
| POST | `/listings/:id/reject` | `backend/api/src/routes/adminRoutes.ts:113` |
| POST | `/listings/:id/deactivate` | `backend/api/src/routes/adminRoutes.ts:114` |
| POST | `/listings/:id/expire` | `backend/api/src/routes/adminRoutes.ts:115` |
| POST | `/listings/:id/extend` | `backend/api/src/routes/adminRoutes.ts:116` |
| POST | `/listings/:id/report-resolve` | `backend/api/src/routes/adminRoutes.ts:117` |
| DELETE | `/listings/:id` | `backend/api/src/routes/adminRoutes.ts:118` |
| GET | `/reports` | `backend/api/src/routes/adminRoutes.ts:120` |
| GET | `/reports/:id` | `backend/api/src/routes/adminRoutes.ts:121` |
| PATCH | `/reports/:id/resolve` | `backend/api/src/routes/adminRoutes.ts:122` |
| PATCH | `/reports/:id/status` | `backend/api/src/routes/adminRoutes.ts:123` |
| GET | `/finance/transactions` | `backend/api/src/routes/adminRoutes.ts:126` |
| GET | `/finance/stats` | `backend/api/src/routes/adminRoutes.ts:127` |
| GET | `/invoices` | `backend/api/src/routes/adminRoutes.ts:128` |
| POST | `/invoices` | `backend/api/src/routes/adminRoutes.ts:129` |
| GET | `/invoices/:id` | `backend/api/src/routes/adminRoutes.ts:130` |
| GET | `/invoices/:id/print` | `backend/api/src/routes/adminRoutes.ts:131` |
| POST | `/notifications/send` | `backend/api/src/routes/adminRoutes.ts:134` |
| GET | `/notifications/history` | `backend/api/src/routes/adminRoutes.ts:135` |
| GET | `/notifications/recipients` | `backend/api/src/routes/adminRoutes.ts:136` |
| GET | `/notifications/email-templates` | `backend/api/src/routes/adminRoutes.ts:139` |
| GET | `/notifications/email-templates/:key` | `backend/api/src/routes/adminRoutes.ts:140` |
| POST | `/notifications/email-templates/:key/preview` | `backend/api/src/routes/adminRoutes.ts:141` |
| PATCH | `/notifications/email-templates/:key` | `backend/api/src/routes/adminRoutes.ts:142` |
| POST | `/notifications/email-templates/:key/reset` | `backend/api/src/routes/adminRoutes.ts:143` |
| POST | `/notifications/email-templates/:key/test` | `backend/api/src/routes/adminRoutes.ts:144` |
| POST | `/ai/generate` | `backend/api/src/routes/adminRoutes.ts:146` |
| GET | `/system/ai-config` | `backend/api/src/routes/adminRoutes.ts:147` |
| PATCH | `/system/ai-config` | `backend/api/src/routes/adminRoutes.ts:148` |
| POST | `/system/ai-config/test` | `backend/api/src/routes/adminRoutes.ts:149` |
| GET | `/api-keys` | `backend/api/src/routes/adminRoutes.ts:151` |
| POST | `/api-keys` | `backend/api/src/routes/adminRoutes.ts:152` |
| PATCH | `/api-keys/:id/revoke` | `backend/api/src/routes/adminRoutes.ts:153` |
| GET | `/locations` | `backend/api/src/routes/adminRoutes.ts:156` |
| POST | `/locations` | `backend/api/src/routes/adminRoutes.ts:157` |
| GET | `/locations/analytics` | `backend/api/src/routes/adminRoutes.ts:158` |
| GET | `/locations/states` | `backend/api/src/routes/adminRoutes.ts:159` |
| GET | `/locations/moderation-queue` | `backend/api/src/routes/adminRoutes.ts:160` |
| POST | `/locations/refresh-stats` | `backend/api/src/routes/adminRoutes.ts:161` |
| PATCH | `/locations/:id` | `backend/api/src/routes/adminRoutes.ts:162` |
| PATCH | `/locations/:id/toggle` | `backend/api/src/routes/adminRoutes.ts:163` |
| PATCH | `/locations/:id/review` | `backend/api/src/routes/adminRoutes.ts:164` |
| DELETE | `/locations/:id` | `backend/api/src/routes/adminRoutes.ts:165` |
| GET | `/geofences` | `backend/api/src/routes/adminRoutes.ts:167` |
| POST | `/geofences` | `backend/api/src/routes/adminRoutes.ts:168` |
| GET | `/geofences/:id` | `backend/api/src/routes/adminRoutes.ts:169` |
| PATCH | `/geofences/:id` | `backend/api/src/routes/adminRoutes.ts:170` |
| DELETE | `/geofences/:id` | `backend/api/src/routes/adminRoutes.ts:171` |
| GET | `/system/health` | `backend/api/src/routes/adminRoutes.ts:174` |
| GET | `/system/scan` | `backend/api/src/routes/adminRoutes.ts:175` |
| POST | `/system/fix` | `backend/api/src/routes/adminRoutes.ts:176` |
| GET | `/cache/health` | `backend/api/src/routes/adminRoutes.ts:177` |
| GET | `/system/config` | `backend/api/src/routes/adminRoutes.ts:179` |
| PATCH | `/system/config` | `backend/api/src/routes/adminRoutes.ts:180` |
| POST | `/system/config/test-email` | `backend/api/src/routes/adminRoutes.ts:181` |
| GET | `/support/contact` | `backend/api/src/routes/adminRoutes.ts:183` |
| PATCH | `/support/contact/:id/status` | `backend/api/src/routes/adminRoutes.ts:184` |
| POST | `/import/bulk` | `backend/api/src/routes/adminRoutes.ts:187` |
| POST | `/import/seed-devices` | `backend/api/src/routes/adminRoutes.ts:188` |
| GET | `/smart-alerts` | `backend/api/src/routes/adminRoutes.ts:190` |
| GET | `/smart-alerts/logs` | `backend/api/src/routes/adminRoutes.ts:191` |
| DELETE | `/smart-alerts/:id` | `backend/api/src/routes/adminRoutes.ts:192` |
| POST | `/smart-alerts/bulk/resend-warnings` | `backend/api/src/routes/adminRoutes.ts:193` |
| GET | `/google-ads/placements` | `backend/api/src/routes/adminRoutes.ts:196` |
| POST | `/google-ads/placements` | `backend/api/src/routes/adminRoutes.ts:197` |
| PATCH | `/google-ads/placements/:id` | `backend/api/src/routes/adminRoutes.ts:198` |
| PATCH | `/google-ads/placements/:id/status` | `backend/api/src/routes/adminRoutes.ts:199` |
| DELETE | `/google-ads/placements/:id` | `backend/api/src/routes/adminRoutes.ts:200` |
| GET | `/monetization/campaigns` | `backend/api/src/routes/adminRoutes.ts:203` |
| POST | `/monetization/campaigns` | `backend/api/src/routes/adminRoutes.ts:204` |
| PATCH | `/monetization/campaigns/:id` | `backend/api/src/routes/adminRoutes.ts:205` |
| DELETE | `/monetization/campaigns/:id` | `backend/api/src/routes/adminRoutes.ts:206` |
| GET | `/monetization/config` | `backend/api/src/routes/adminRoutes.ts:207` |
| PATCH | `/monetization/config` | `backend/api/src/routes/adminRoutes.ts:208` |
| POST | `/generate` | `backend/api/src/routes/aiRoutes.ts:10` |
| POST | `/catalog-suggest` | `backend/api/src/routes/aiRoutes.ts:11` |
| GET | `/status` | `backend/api/src/routes/aiRoutes.ts:12` |
| POST | `/post-ad-event` | `backend/api/src/routes/analyticsRoutes.ts:6` |
| POST | `/send-otp` | `backend/api/src/routes/authRoutes.ts:24` |
| POST | `/verify-otp` | `backend/api/src/routes/authRoutes.ts:33` |
| POST | `/cancel-otp` | `backend/api/src/routes/authRoutes.ts:63` |
| POST | `/logout` | `backend/api/src/routes/authRoutes.ts:70` |
| GET | `/` | `backend/api/src/routes/businessRoutes.ts:42` |
| POST | `/` | `backend/api/src/routes/businessRoutes.ts:45` |
| POST | `/upload` | `backend/api/src/routes/businessRoutes.ts:51` |
| GET | `/me` | `backend/api/src/routes/businessRoutes.ts:54` |
| DELETE | `/me` | `backend/api/src/routes/businessRoutes.ts:57` |
| GET | `/me/stats` | `backend/api/src/routes/businessRoutes.ts:60` |
| POST | `/me/deactivate` | `backend/api/src/routes/businessRoutes.ts:63` |
| POST | `/me/reactivate` | `backend/api/src/routes/businessRoutes.ts:64` |
| POST | `/me/close` | `backend/api/src/routes/businessRoutes.ts:65` |
| POST | `/:id/renew` | `backend/api/src/routes/businessRoutes.ts:66` |
| GET | `/:id/stats` | `backend/api/src/routes/businessRoutes.ts:70` |
| GET | `/:id` | `backend/api/src/routes/businessRoutes.ts:73` |
| PATCH | `/:id` | `backend/api/src/routes/businessRoutes.ts:76` |
| GET | `/:id/services` | `backend/api/src/routes/businessRoutes.ts:79` |
| GET | `/:id/ads` | `backend/api/src/routes/businessRoutes.ts:82` |
| GET | `/:id/spare-parts` | `backend/api/src/routes/businessRoutes.ts:85` |
| GET | `/:id/listings` | `backend/api/src/routes/businessRoutes.ts:88` |
| GET | `/categories` | `backend/api/src/routes/catalogRoutes.ts:15` |
| GET | `/categories/counts` | `backend/api/src/routes/catalogRoutes.ts:16` |
| GET | `/categories/:id` | `backend/api/src/routes/catalogRoutes.ts:17` |
| GET | `/categories/:id/schema` | `backend/api/src/routes/catalogRoutes.ts:18` |
| GET | `/brands` | `backend/api/src/routes/catalogRoutes.ts:23` |
| GET | `/brands/slug/:slug` | `backend/api/src/routes/catalogRoutes.ts:24` |
| GET | `/brands/:id` | `backend/api/src/routes/catalogRoutes.ts:25` |
| GET | `/models` | `backend/api/src/routes/catalogRoutes.ts:30` |
| GET | `/models/slug/:slug` | `backend/api/src/routes/catalogRoutes.ts:31` |
| GET | `/models/:id` | `backend/api/src/routes/catalogRoutes.ts:32` |
| GET | `/spare-parts` | `backend/api/src/routes/catalogRoutes.ts:37` |
| GET | `/spare-parts/:id` | `backend/api/src/routes/catalogRoutes.ts:38` |
| GET | `/service-types` | `backend/api/src/routes/catalogRoutes.ts:45` |
| GET | `/service-types/:id` | `backend/api/src/routes/catalogRoutes.ts:46` |
| GET | `/screen-sizes` | `backend/api/src/routes/catalogRoutes.ts:49` |
| GET | `/screen-sizes/:id` | `backend/api/src/routes/catalogRoutes.ts:50` |
| POST | `/start` | `backend/api/src/routes/chatRoutes.ts:39` |
| GET | `/list` | `backend/api/src/routes/chatRoutes.ts:45` |
| POST | `/upload-url` | `backend/api/src/routes/chatRoutes.ts:51` |
| GET | `/:id` | `backend/api/src/routes/chatRoutes.ts:57` |
| GET | `/:id/messages` | `backend/api/src/routes/chatRoutes.ts:63` |
| POST | `/send` | `backend/api/src/routes/chatRoutes.ts:69` |
| POST | `/read` | `backend/api/src/routes/chatRoutes.ts:75` |
| POST | `/block` | `backend/api/src/routes/chatRoutes.ts:81` |
| POST | `/hide` | `backend/api/src/routes/chatRoutes.ts:87` |
| POST | `/unhide` | `backend/api/src/routes/chatRoutes.ts:93` |
| POST | `/report` | `backend/api/src/routes/chatRoutes.ts:99` |
| POST | `/` | `backend/api/src/routes/contactRoutes.ts:19` |
| GET | `/` | `backend/api/src/routes/editorialRoutes.ts:17` |
| GET | `/:slug` | `backend/api/src/routes/editorialRoutes.ts:18` |
| PATCH | `/:slug` | `backend/api/src/routes/editorialRoutes.ts:21` |
| PUT | `/:slug` | `backend/api/src/routes/editorialRoutes.ts:22` |
| GET | `/entitlements/posting` | `backend/api/src/routes/entitlementRoutes.ts:11` |
| GET | `/listings/feed` | `backend/api/src/routes/fallbackRoutes.ts:26` |
| GET | `/google-ads/placements` | `backend/api/src/routes/googleAdsRoutes.ts:9` |
| GET | `/health` | `backend/api/src/routes/healthRoutes.ts:13` |
| GET | `/health/worker` | `backend/api/src/routes/healthRoutes.ts:15` |
| GET | `/system/status` | `backend/api/src/routes/healthRoutes.ts:29` |
| GET | `/system/metrics-summary` | `backend/api/src/routes/healthRoutes.ts:69` |
| GET | `/` | `backend/api/src/routes/healthRoutes.ts:99` |
| GET | `/metrics` | `backend/api/src/routes/healthRoutes.ts:115` |
| POST | `/` | `backend/api/src/routes/invoiceRoutes.ts:11` |
| GET | `/` | `backend/api/src/routes/invoiceRoutes.ts:12` |
| GET | `/:id` | `backend/api/src/routes/invoiceRoutes.ts:13` |
| GET | `/feed` | `backend/api/src/routes/listingRoutes.ts:30` |
| GET | `/home` | `backend/api/src/routes/listingRoutes.ts:34` |
| GET | `/trending` | `backend/api/src/routes/listingRoutes.ts:37` |
| GET | `/nearby` | `backend/api/src/routes/listingRoutes.ts:40` |
| GET | `/suggestions` | `backend/api/src/routes/listingRoutes.ts:43` |
| GET | `/` | `backend/api/src/routes/listingRoutes.ts:47` |
| POST | `/` | `backend/api/src/routes/listingRoutes.ts:56` |
| POST | `/upload-presign` | `backend/api/src/routes/listingRoutes.ts:60` |
| GET | `/mine/stats` | `backend/api/src/routes/listingRoutes.ts:66` |
| GET | `/my/status-counts` | `backend/api/src/routes/listingRoutes.ts:69` |
| GET | `/mine` | `backend/api/src/routes/listingRoutes.ts:73` |
| GET | `/my` | `backend/api/src/routes/listingRoutes.ts:76` |
| GET | `/:id` | `backend/api/src/routes/listingRoutes.ts:84` |
| GET | `/:id/view` | `backend/api/src/routes/listingRoutes.ts:88` |
| GET | `/:id/phone` | `backend/api/src/routes/listingRoutes.ts:92` |
| PATCH | `/:id/edit` | `backend/api/src/routes/listingRoutes.ts:96` |
| PATCH | `/:id/sold` | `backend/api/src/routes/listingRoutes.ts:100` |
| PATCH | `/:id/deactivate` | `backend/api/src/routes/listingRoutes.ts:104` |
| PATCH | `/:id/activate` | `backend/api/src/routes/listingRoutes.ts:108` |
| DELETE | `/:id` | `backend/api/src/routes/listingRoutes.ts:112` |
| POST | `/:id/repost` | `backend/api/src/routes/listingRoutes.ts:116` |
| POST | `/:id/promote` | `backend/api/src/routes/listingRoutes.ts:120` |
| GET | `/:id/analytics` | `backend/api/src/routes/listingRoutes.ts:124` |
| GET | `/` | `backend/api/src/routes/locationRoutes.ts:20` |
| GET | `/pincode/:pincode` | `backend/api/src/routes/locationRoutes.ts:21` |
| GET | `/states` | `backend/api/src/routes/locationRoutes.ts:24` |
| GET | `/cities` | `backend/api/src/routes/locationRoutes.ts:25` |
| GET | `/areas` | `backend/api/src/routes/locationRoutes.ts:26` |
| GET | `/default-center` | `backend/api/src/routes/locationRoutes.ts:29` |
| GET | `/ip-locate` | `backend/api/src/routes/locationRoutes.ts:33` |
| GET | `/geocode` | `backend/api/src/routes/locationRoutes.ts:36` |
| POST | `/log-event` | `backend/api/src/routes/locationRoutes.ts:39` |
| POST | `/resolve` | `backend/api/src/routes/monetizationRoutes.ts:9` |
| POST | `/:id/impression` | `backend/api/src/routes/monetizationRoutes.ts:12` |
| POST | `/:id/click` | `backend/api/src/routes/monetizationRoutes.ts:13` |
| POST | `/register` | `backend/api/src/routes/notificationRoutes.ts:15` |
| GET | `/` | `backend/api/src/routes/notificationRoutes.ts:18` |
| PATCH | `/all/read` | `backend/api/src/routes/notificationRoutes.ts:21` |
| PUT | `/all/read` | `backend/api/src/routes/notificationRoutes.ts:24` |
| PATCH | `/:id/read` | `backend/api/src/routes/notificationRoutes.ts:27` |
| PUT | `/:id/read` | `backend/api/src/routes/notificationRoutes.ts:30` |
| DELETE | `/:id` | `backend/api/src/routes/notificationRoutes.ts:33` |
| GET | `/account/plans-wallet` | `backend/api/src/routes/paymentRoutes.ts:28` |
| GET | `/history` | `backend/api/src/routes/paymentRoutes.ts:31` |
| GET | `/invoice/:id` | `backend/api/src/routes/paymentRoutes.ts:34` |
| POST | `/orders` | `backend/api/src/routes/paymentRoutes.ts:39` |
| POST | `/verify` | `backend/api/src/routes/paymentRoutes.ts:45` |
| POST | `/credits/evaluate` | `backend/api/src/routes/paymentRoutes.ts:50` |
| GET | `/credits/wallet` | `backend/api/src/routes/paymentRoutes.ts:51` |
| GET | `/credits/history` | `backend/api/src/routes/paymentRoutes.ts:52` |
| POST | `/credits/renew-business` | `backend/api/src/routes/paymentRoutes.ts:53` |
| GET | `/plans` | `backend/api/src/routes/paymentRoutes.ts:57` |
| POST | `/webhook` | `backend/api/src/routes/paymentRoutes.ts:64` |
| POST | `/` | `backend/api/src/routes/reportRoutes.ts:14` |
| GET | `/health` | `backend/api/src/routes/rootRoutes.ts:7` |
| GET | `/csrf-token` | `backend/api/src/routes/rootRoutes.ts:8` |
| GET | `/` | `backend/api/src/routes/smartAlertRoutes.ts:13` |
| GET | `/quota` | `backend/api/src/routes/smartAlertRoutes.ts:16` |
| GET | `/matches` | `backend/api/src/routes/smartAlertRoutes.ts:19` |
| POST | `/` | `backend/api/src/routes/smartAlertRoutes.ts:23` |
| GET | `/saved-searches` | `backend/api/src/routes/smartAlertRoutes.ts:32` |
| POST | `/saved-searches` | `backend/api/src/routes/smartAlertRoutes.ts:35` |
| DELETE | `/saved-searches/:id` | `backend/api/src/routes/smartAlertRoutes.ts:44` |
| PATCH | `/:id` | `backend/api/src/routes/smartAlertRoutes.ts:53` |
| PATCH | `/:id/toggle-status` | `backend/api/src/routes/smartAlertRoutes.ts:63` |
| DELETE | `/:id` | `backend/api/src/routes/smartAlertRoutes.ts:72` |
| GET | `/me` | `backend/api/src/routes/userRoutes.ts:69` |
| GET | `/sellers` | `backend/api/src/routes/userRoutes.ts:70` |
| GET | `/:id/profile` | `backend/api/src/routes/userRoutes.ts:71` |
| POST | `/:id/block` | `backend/api/src/routes/userRoutes.ts:72` |
| DELETE | `/:id/block` | `backend/api/src/routes/userRoutes.ts:73` |
| GET | `/me/wallet` | `backend/api/src/routes/userRoutes.ts:75` |
| GET | `/me/posting-balance` | `backend/api/src/routes/userRoutes.ts:76` |
| GET | `/me/benefits` | `backend/api/src/routes/userRoutes.ts:77` |
| GET | `/benefits/resolve` | `backend/api/src/routes/userRoutes.ts:78` |
| GET | `/me/transactions` | `backend/api/src/routes/userRoutes.ts:80` |
| GET | `/me/boosts` | `backend/api/src/routes/userRoutes.ts:81` |
| PATCH | `/me` | `backend/api/src/routes/userRoutes.ts:82` |
| DELETE | `/me` | `backend/api/src/routes/userRoutes.ts:83` |
| POST | `/saved-ads` | `backend/api/src/routes/userRoutes.ts:86` |
| DELETE | `/saved-ads/:adId` | `backend/api/src/routes/userRoutes.ts:87` |
| GET | `/saved-ads` | `backend/api/src/routes/userRoutes.ts:88` |

## Named contract definitions

Directly declared symbols with source lines. Re-export-only barrels and their consumers appear in the file inventory.

| Contract module | Symbols |
|---|---|
| `packages/contracts/src/v1/admin/dto/admin.ts` | AdminUser L1, AdminStats L17, CatalogHealthMetricsDTO L28, AdminDashboardNotificationsDTO L34, AdminDashboardStatsDTO L41 |
| `packages/contracts/src/v1/admin/dto/aiTest.ts` | AiTestPayload L8 |
| `packages/contracts/src/v1/admin/dto/apiKeys.ts` | ApiKeysListResponse L8, CreatedApiKeyResponse L12 |
| `packages/contracts/src/v1/authentication/constants/otpTiming.ts` | OTP_TIMING L9, OTP_EXPIRY_SECONDS L20, OTP_RESEND_COOLDOWN_SECONDS L21, OTP_MAX_RESEND_ATTEMPTS L22, OTP_MAX_ATTEMPTS L23 |
| `packages/contracts/src/v1/authentication/dto/auth.ts` | AuthPayloadFields L11, AuthResponse L24 |
| `packages/contracts/src/v1/authentication/dto/jwt.ts` | JwtPayload L9 |
| `packages/contracts/src/v1/authentication/enums/apiKeyStatus.ts` | API_KEY_STATUS L4, ApiKeyStatusValue L10, API_KEY_STATUS_VALUES L11 |
| `packages/contracts/src/v1/authentication/schema/auth.schema.ts` | normalizeIndianMobileInput L8, authMobileSchema L24, authNameSchema L37, authOtpSchema L43, LoginPayloadSchema L47, VerifyOtpPayloadSchema L52, loginFormSchema L58, LoginPayload L64, VerifyOtpPayload L65, LoginFormValues L66 |
| `packages/contracts/src/v1/authorization/enums/roles.ts` | Role L1, ROLE_VALUES L9 |
| `packages/contracts/src/v1/businesses/dto/business.ts` | BusinessLocation L4, BusinessDocument L23, BusinessStatus L32, Business L34 |
| `packages/contracts/src/v1/businesses/enums/businessStatus.ts` | BUSINESS_STATUS L6, BusinessStatusValue L23, BUSINESS_STATUS_VALUES L26 |
| `packages/contracts/src/v1/businesses/schema/business.schema.ts` | businessPhoneSchema L9, businessLocationSchema L16, businessDocumentsSchema L54, BaseBusinessPayloadShape L61, BaseBusinessPayloadSchema L92, CreateBusinessPayloadSchema L94, UpdateBusinessPayloadSchema L100, BaseBusinessPayload L107, CreateBusinessPayload L108, UpdateBusinessPayload L109 |
| `packages/contracts/src/v1/catalog/dto/catalogHierarchy.ts` | HierarchyTreeModelNode L1, HierarchyTreeBrandNode L9, HierarchyTreeCategoryNode L17, HierarchyTreeResponse L27 |
| `packages/contracts/src/v1/catalog/dto/servicePayloads.ts` | CatalogRequestPayload L14, SparePartRelationPayload L26, ScreenSizeRelationPayload L32, ModelHierarchyMutationPayload L37 |
| `packages/contracts/src/v1/catalog/enums/catalogApprovalStatus.ts` | CATALOG_APPROVAL_STATUS L1, CatalogApprovalStatusValue L7, CATALOG_APPROVAL_STATUS_VALUES L10 |
| `packages/contracts/src/v1/catalog/enums/catalogStatus.ts` | CATALOG_STATUS L7, CatalogStatusValue L16, CATALOG_STATUS_VALUES L17 |
| `packages/contracts/src/v1/catalog/enums/inventoryStatus.ts` | INVENTORY_STATUS L6, InventoryStatusValue L8, INVENTORY_STATUS_VALUES L11 |
| `packages/contracts/src/v1/catalog/enums/physicalStatus.ts` | PHYSICAL_STATUS L5, PhysicalStatusValue L11, PHYSICAL_STATUS_VALUES L14 |
| `packages/contracts/src/v1/catalog/schema/catalog.schema.ts` | ObjectIdSchema L9, CategoryFilterSchema L12, CreateCategorySchema L31, UpdateCategorySchema L51, CategorySchema L53, CreateBrandSchema L63, UpdateBrandSchema L75, BrandSchema L77, CreateModelSchema L85, UpdateModelSchema L104, ModelSchema L106, CreateSparePartSchema L114, UpdateSparePartSchema L130, SparePartSchema L132, CreateServiceTypeSchema L143, UpdateServiceTypeSchema L156, ServiceTypeSchema L158, CreateScreenSizeSchema L166, UpdateScreenSizeSchema L181, ScreenSizeSchema L183, CategoryFilter L191, CreateCategoryDTO L192, UpdateCategoryDTO L193, Category L194, CreateBrandDTO L196, UpdateBrandDTO L197, Brand L198, CreateModelDTO L200, UpdateModelDTO L201, Model L202, DeviceModel L204, CreateSparePartDTO L206, UpdateSparePartDTO L207, SparePart L208, CreateServiceTypeDTO L210, UpdateServiceTypeDTO L211, ServiceType L212, CreateScreenSizeDTO L214, UpdateScreenSizeDTO L215, ScreenSize L216 |
| `packages/contracts/src/v1/catalog/schema/sparePartPayload.schema.ts` | BaseSparePartPayloadSchema L14, SparePartPayloadSchema L36, PartialSparePartPayloadSchema L39, PostSparePartFormSchema L44, EditPostSparePartFormSchema L57, SparePartPayload L65, PartialSparePartPayload L66, PostSparePartFormValues L67 |
| `packages/contracts/src/v1/chat/dto/adminChat.ts` | AdminConvSummary L8, AdminChatListResponse L22 |
| `packages/contracts/src/v1/chat/dto/chat.contracts.ts` | ChatUserRef L12, ChatAdRef L18, ChatAttachmentStatus L27, ChatAttachment L29, IConversationDTO L45, IConversationListResponse L61, IConversationResponse L68, IMessageDTO L77, IMessageListResponse L90, IChatStartPayload L100, IChatStartResponse L104, IChatSendPayload L110, IChatSendResponse L116, IChatReadPayload L121, IChatBlockPayload L125, IChatReportPayload L130, IChatUploadUrlPayload L137, IChatUploadUrlResponse L143, IAdminChatListQuery L158, IAdminMutePayload L166, IAdminDeleteMessagePayload L170, IChatMessageEvent L178, IChatReadEvent L183, IChatTypingEvent L189, IPresenceStatusEvent L195, IChatInboxUpdatedEvent L201 |
| `packages/contracts/src/v1/chat/dto/messagePayloads.ts` | ChatSendMessagePayload L14, MobileChatSendMessagePayload L20 |
| `packages/contracts/src/v1/chat/enums/chatStatus.ts` | CHAT_STATUS L10, ChatStatusValue L16, CHAT_STATUS_VALUES L17, MSG_STATUS L23, MsgStatusValue L30, MSG_STATUS_VALUES L31, CHAT_REPORT_STATUS L37, ChatReportStatusValue L44, CHAT_REPORT_STATUS_VALUES L45, CHAT_REPORT_REASON L51, ChatReportReasonValue L59, CHAT_REPORT_REASON_VALUES L60, ALLOWED_CHAT_MIME_TYPES L66, AllowedChatMimeType L76 |
| `packages/contracts/src/v1/common/constants/adLimits.ts` | AD_LIMITS L1, MIN_AD_IMAGES L12, MAX_AD_IMAGES L13, MAX_AD_IMAGE_BYTES L14, MIN_AD_TITLE_CHARS L15, MAX_AD_TITLE_CHARS L16, MIN_AD_DESCRIPTION_CHARS L17, MAX_AD_DESCRIPTION_CHARS L18, MAX_AD_SPARE_PARTS L19 |
| `packages/contracts/src/v1/common/constants/adminNotificationTargets.ts` | ADMIN_NOTIFICATION_TARGET_TYPE L1, AdminNotificationTargetTypeValue L7, ADMIN_NOTIFICATION_TOPIC L10, AdminNotificationTopicValue L16, ADMIN_NOTIFICATION_TOPIC_VALUES L19, ADMIN_NOTIFICATION_TOPIC_OPTIONS L23 |
| `packages/contracts/src/v1/common/constants/brand.ts` | ESPAREX_COMPANY_IDENTITY L8, EsparexCompanyIdentity L38 |
| `packages/contracts/src/v1/common/constants/fieldLimits.ts` | TEXT_LIMITS L18, CONTACT_LIMITS L102, BUSINESS_LIMITS L142, SERVICE_LIMITS L180, PRICE_LIMITS L200, SPARE_PART_LIMITS L211, EMAIL_TEMPLATE_LIMITS L228, PAGINATION_LIMITS L247, COORDINATE_LIMITS L263, TextLimitKey L273, ContactLimitKey L274, BusinessLimitKey L275 |
| `packages/contracts/src/v1/common/constants/location.ts` | DEFAULT_COUNTRY L1, DEFAULT_RADIUS_KM L2, MIN_RADIUS_KM L3, MAX_RADIUS_KM L4 |
| `packages/contracts/src/v1/common/constants/locationEvents.ts` | LOCATION_EVENT_SOURCES L1, LOCATION_EVENT_REASONS L3, LOCATION_EVENT_TYPES L19, LocationEventSource L30, LocationEventReason L31, LocationEventType L32 |
| `packages/contracts/src/v1/common/constants/mobileVisibility.ts` | MOBILE_VISIBILITY L1, MOBILE_VISIBILITY_VALUES L7, MobileVisibilityValue L9 |
| `packages/contracts/src/v1/common/constants/notificationRetention.ts` | READ_NOTIFICATION_RETENTION_HOURS L1, READ_NOTIFICATION_RETENTION_MS L2 |
| `packages/contracts/src/v1/common/constants/serviceTypes.ts` | DEFAULT_SERVICE_TYPES L6, DefaultServiceType L19 |
| `packages/contracts/src/v1/common/dto/api.ts` | Pagination L1, PaginatedResponse L13, ApiResponse L27, HomeAdsResponse L33, HomeFeedResponse L38, ContactResponse L48 |
| `packages/contracts/src/v1/common/dto/common.ts` | MongoId L1, BaseEntity L3 |
| `packages/contracts/src/v1/common/dto/location.ts` | LocationLevel L1, GeoJSONPoint L9, CanonicalGeoPoint L13, ListingLocation L19, Location L28 |
| `packages/contracts/src/v1/common/dto/revalidate.ts` | RevalidatePayload L9 |
| `packages/contracts/src/v1/common/enums/ai.ts` | AiErrorCode L1 |
| `packages/contracts/src/v1/common/enums/errors.ts` | BusinessErrorCode L4 |
| `packages/contracts/src/v1/common/enums/lifecycle.ts` | LIFECYCLE_STATUS L12, LifecycleStatus L57, LIFECYCLE_STATUS_VALUES L58 |
| `packages/contracts/src/v1/common/enums/locationStatus.ts` | LOCATION_STATUS L5, LocationStatusValue L11, LOCATION_STATUS_VALUES L12 |
| `packages/contracts/src/v1/common/enums/otpProvider.ts` | OtpProvider L1, OtpChannel L6 |
| `packages/contracts/src/v1/common/enums/requestStatus.ts` | REQUEST_STATUS L5, RequestStatusValue L11, REQUEST_STATUS_VALUES L12 |
| `packages/contracts/src/v1/common/schema/common.schemas.ts` | trimString L39, optionalTrimmedString L44, optionalTrimmedStringSchema L51, objectIdSchema L54, phoneSchema L57, emailSchema L67, optionalEmailSchema L75, urlSchema L78, imageArraySchema L84, priceSchema L90, priceRangeSchema L95, dateRangeSchema L109, paginationQuerySchema L123, sortQuerySchema L129, locationSchema L135, statusSchema L146, ObjectId L157, Coordinates L158, Phone L159, Email L160, PriceRange L161, LocationPayload L162, PaginationQuery L163, SortQuery L164, Status L165 |
| `packages/contracts/src/v1/common/schema/coordinates.schema.ts` | coordinatesSchema L26, Coordinates L31 |
| `packages/contracts/src/v1/common/schema/location.schema.ts` | LocationLevelSchema L6, LocationEventSourceSchema L18, LocationEventReasonSchema L19, LocationEventTypeSchema L20, LogLocationEventSchema L22, AppLocationSchema L32, LocationMetaSchema L49, LocationMeta L66, LogLocationEvent L67, AppLocationSchemaValue L68, ListingLocationSchema L70 |
| `packages/contracts/src/v1/common/schema/text.schema.ts` | validatedTextSchema L7, titleSchema L32, titleExtendedSchema L37, descriptionSchema L42, descriptionExtendedSchema L47, shortTextSchema L52, nameSchema L57, businessNameSchema L62, searchQuerySchema L67, addressSchema L73, optionalTextSchema L79, ValidatedTitle L83, ValidatedTitleExtended L84, ValidatedDescription L85, ValidatedDescriptionExtended L86, ValidatedShortText L87, ValidatedName L88, ValidatedBusinessName L89 |
| `packages/contracts/src/v1/dashboard/dto/CreditLedgerDTO.ts` | CreditLedgerDTO L3 |
| `packages/contracts/src/v1/dashboard/dto/CreditPackDTO.ts` | CreditPackDTO L3 |
| `packages/contracts/src/v1/dashboard/dto/PaymentSummaryDTO.ts` | PaymentSummaryDTO L1 |
| `packages/contracts/src/v1/dashboard/dto/PlansWalletV1DTO.ts` | PlansWalletV1DTO L8 |
| `packages/contracts/src/v1/dashboard/dto/PromotionDTO.ts` | PromotionDTO L3 |
| `packages/contracts/src/v1/dashboard/dto/SubscriptionSummaryDTO.ts` | SubscriptionSummaryDTO L1 |
| `packages/contracts/src/v1/dashboard/dto/WalletSummaryDTO.ts` | WalletSummaryDTO L1 |
| `packages/contracts/src/v1/dashboard/dto/ledgerHistory.ts` | PaginatedLedgerResponse L10 |
| `packages/contracts/src/v1/dashboard/schema/plansWallet.schema.ts` | subscriptionSummarySchema L3, walletSummarySchema L13, creditPackSchema L27, promotionSchema L39, creditLedgerSchema L49, paymentSummarySchema L68, plansWalletV1Schema L78 |
| `packages/contracts/src/v1/entitlement/dto/postingBalance.ts` | PostingBalancePayload L8, PostingBalanceResponse L14 |
| `packages/contracts/src/v1/entitlement/schema/entitlement.schema.ts` | EntitlementAction L3, EntitlementReason L12, EntitlementType L19, EntitlementSourceType L27, EntitlementStatus L34, MonetizationErrorCode L42, EntitlementDTO L52, SingleEntitlementState L68, PostingEntitlementMatrixDTO L79, UserBenefitsResponseDTO L86, entitlementSchema L103, postingEntitlementMatrixSchema L119 |
| `packages/contracts/src/v1/googleAds.ts` | AD_PLACEMENT_LOCATION L3, AdPlacementLocationValue L23, AD_FORMAT L25, AdFormatValue L34, GOOGLE_AD_STATUS L36, GoogleAdStatusValue L44, AD_FALLBACK_STRATEGY L46, AdFallbackStrategyValue L51, GoogleAdPlacementDTO L53, createGoogleAdPlacementSchema L76, updateGoogleAdPlacementSchema L127, mutateGoogleAdStatusSchema L129 |
| `packages/contracts/src/v1/identity/dto/deleteAccount.ts` | DeleteAccountPayload L12 |
| `packages/contracts/src/v1/identity/dto/sellerProfile.ts` | SellerPublicUser L20, SellerListingSummary L33, SellerProfileResponse L39, SellerProfileServiceResult L45 |
| `packages/contracts/src/v1/identity/dto/user.ts` | UserRole L4, UserNotificationSettings L6, User L16 |
| `packages/contracts/src/v1/identity/enums/actor.ts` | ACTOR_TYPE L5, ActorTypeValue L11, ACTOR_TYPE_VALUES L13, ActorMetadata L15 |
| `packages/contracts/src/v1/identity/enums/idProofType.ts` | ID_PROOF_TYPE L4, IdProofTypeValue L11, ID_PROOF_TYPE_VALUES L12 |
| `packages/contracts/src/v1/identity/enums/userStatus.ts` | USER_STATUS L6, UserStatusValue L17, USER_STATUS_VALUES L20 |
| `packages/contracts/src/v1/identity/schema/userProfile.schema.ts` | DELETE_ACCOUNT_REASONS L4, DeleteAccountReason L12, personalProfileSchema L14, PersonalProfileValues L36, notificationSettingsSchema L38, NotificationSettingsValues L43, deleteAccountFormSchema L45, DeleteAccountFormValues L57 |
| `packages/contracts/src/v1/listings/dto/CreateListingRequest.ts` | CreateListingRequest L18 |
| `packages/contracts/src/v1/listings/dto/CreatedListingResponseDto.ts` | CreatedListingResponseDto L4 |
| `packages/contracts/src/v1/listings/dto/ListingContactNumberResponse.ts` | ListingContactNumberResponse L1 |
| `packages/contracts/src/v1/listings/dto/ListingQueryParams.ts` | ListingQueryParams L1 |
| `packages/contracts/src/v1/listings/dto/PostAdDraft.ts` | PostAdDraftImage L12, PostAdDraft L20 |
| `packages/contracts/src/v1/listings/dto/ad.ts` | AdLocation L7, PresignedUploadResult L9 |
| `packages/contracts/src/v1/listings/dto/discovery.ts` | HomeAdsPayload L19, TrendingAdsPayload L28, ListingStatsResponse L32, HomeFeedCursor L34, HomeFeedLevel L39, HomeFeedRequest L41 |
| `packages/contracts/src/v1/listings/dto/reporting.ts` | AdReportPayload L12, ListingApprovedEventPayload L22 |
| `packages/contracts/src/v1/listings/dto/service.ts` | ServiceStatus L4, Service L6 |
| `packages/contracts/src/v1/listings/enums/adStatus.ts` | AdStatusValue L7 |
| `packages/contracts/src/v1/listings/enums/listingStatus.ts` | LISTING_STATUS L8, ListingStatus L10, LISTING_DISPLAY_STATUSES L15, ListingDisplayStatus L24, LISTING_STATUS_VALUES L26, LISTING_DISPLAY_STATUS_VALUES L27 |
| `packages/contracts/src/v1/listings/enums/listingType.ts` | LISTING_TYPE L6, ListingTypeValue L12, LISTING_TYPE_VALUES L15 |
| `packages/contracts/src/v1/listings/enums/promotion.ts` | PromotionType L5, PromotionTypeValue L11 |
| `packages/contracts/src/v1/listings/enums/serviceStatus.ts` | SERVICE_STATUS L7, ServiceStatusValue L15, SERVICE_STATUS_VALUES L18 |
| `packages/contracts/src/v1/listings/enums/serviceType.ts` | SERVICE_SELECTION_MODES L4, ServiceSelectionMode L9, DEFAULT_SERVICE_SELECTION_MODE L11 |
| `packages/contracts/src/v1/listings/schema/ad.schema.ts` | AdSchema L6, Ad L92 |
| `packages/contracts/src/v1/listings/schema/adPayload.schema.ts` | BaseAdPayloadSchema L21, AdPayloadSchema L87, PartialAdPayloadSchema L143, BaseAdPayload L148, AdPayload L149, PartialAdPayload L150 |
| `packages/contracts/src/v1/listings/schema/servicePayload.schema.ts` | BaseServicePayloadSchema L76, ServicePayloadSchema L84, PartialServicePayloadSchema L102, ServicePayload L111, PartialServicePayload L112, ServiceListingPayloadSchema L119, ServiceListingFormData L137 |
| `packages/contracts/src/v1/monetization/schemas.ts` | inContentPlacementIdSchema L7, adProviderTypeSchema L12, adCampaignStatusSchema L19, adFallbackStrategySchema L26, adTargetingCriteriaSchema L32, adFrequencyConfigSchema L41, adRenderingRulesSchema L46, adProviderConfigSchema L54, adMetricsSchema L65, adCampaignItemSchema L72, createAdCampaignSchema L91, updateAdCampaignSchema L106, monetizationSystemStateSchema L108, resolveAdRequestSchema L122 |
| `packages/contracts/src/v1/monetization/types.ts` | AdProviderType L5, CANONICAL_PLACEMENTS L11, LEGACY_PLACEMENT_ALIASES L31, CanonicalPlacementId L40, LegacyPlacementId L41, InContentPlacementId L43, PLACEMENT_ALIASES_MAP L45, normalizePlacementId L54, getPlacementEquivalents L58, AdCampaignStatus L66, AdFallbackStrategy L68, AdTargetingCriteria L70, AdFrequencyConfig L79, AdRenderingRules L84, AdProviderConfig L92, AdMetrics L103, AdCampaignItem L110, MonetizationSystemState L129, ResolveAdRequest L143, ResolveAdResponse L155 |
| `packages/contracts/src/v1/notifications/dto/emailTemplate.ts` | EmailTemplateVariable L6, EmailTemplateCustomization L15, EmailTemplateDTO L27, EmailTemplatePreviewDTO L47, UpdateEmailTemplatePayload L56 |
| `packages/contracts/src/v1/notifications/dto/pushNotification.ts` | PushNotificationPayload L21, PushNotificationActionResponse L28, Notification L33, NotificationListResponse L50 |
| `packages/contracts/src/v1/notifications/dto/pushToken.ts` | RegisterPushTokenRequestDTO L9 |
| `packages/contracts/src/v1/notifications/enums/emailTemplate.ts` | EMAIL_TEMPLATE_KEY L8, EmailTemplateKey L25, EMAIL_TEMPLATE_KEYS L27, EMAIL_TEMPLATE_CATEGORY L32, EmailTemplateCategory L40, EMAIL_TEMPLATE_CATEGORIES L42 |
| `packages/contracts/src/v1/notifications/enums/notificationType.ts` | NOTIFICATION_TYPE L9, NotificationTypeValue L20, NOTIFICATION_TYPE_VALUES L22 |
| `packages/contracts/src/v1/notifications/schema/contact.schema.ts` | contactSubmissionRequestSchema L13, ContactSubmissionRequest L22 |
| `packages/contracts/src/v1/notifications/schema/emailTemplate.schema.ts` | emailTemplateKeySchema L5, emailTemplateCustomizationSchema L7, updateEmailTemplateSchema L16, sendTestEmailTemplateSchema L25 |
| `packages/contracts/src/v1/payments/constants/quotas.ts` | PLATFORM_QUOTAS L7, PlatformQuotas L12 |
| `packages/contracts/src/v1/payments/dto/credit.ts` | CreditEvaluationInput L6, CreditEvaluationOutput L12, CreditWalletSummaryPayload L19 |
| `packages/contracts/src/v1/payments/dto/invoice.ts` | InvoiceType L1, TaxBreakup L3, InvoiceGstDetails L13, InvoiceDTO L21, GSTIN_REGEX L44, TaxCalculationResult L46, computeInvoiceTax L54 |
| `packages/contracts/src/v1/payments/dto/order.ts` | CreatePaymentOrderPayload L9 |
| `packages/contracts/src/v1/payments/dto/plan.ts` | PlanFeatures L1, PlanLimits L8, SmartAlertConfig L16, PlanCategory L23, PlanType L24, PlanUserType L25, PlanStatus L26, Plan L28 |
| `packages/contracts/src/v1/payments/dto/processing.ts` | PaymentProcessResult L9, ProcessPaymentResponse L11 |
| `packages/contracts/src/v1/payments/enums/paymentStatus.ts` | PAYMENT_STATUS L5, PaymentStatusValue L17, PAYMENT_STATUS_VALUES L18, TRANSACTION_STATUS L21, TransactionStatusValue L22 |
| `packages/contracts/src/v1/payments/enums/planStatus.ts` | PLAN_STATUS L4, PlanStatusValue L10, PLAN_STATUS_VALUES L11 |
| `packages/contracts/src/v1/payments/schema/planPayload.schema.ts` | BasePlanPayloadSchema L37, PlanPayloadSchema L55, PartialPlanPayloadSchema L58, PlanPayload L60, PartialPlanPayload L61 |
| `packages/contracts/src/v1/reports/enums/moderationStatus.ts` | MODERATION_STATUS L8, ModerationStatusValue L21, MODERATION_STATUS_VALUES L24 |
| `packages/contracts/src/v1/reports/enums/reportReason.ts` | REPORT_REASON L4, ReportReasonValue L14, REPORT_REASON_VALUES L15 |
| `packages/contracts/src/v1/reports/enums/reportStatus.ts` | REPORT_STATUS L5, ReportStatusValue L13, REPORT_STATUS_VALUES L14 |
| `packages/contracts/src/v1/search/schema/savedSearch.schema.ts` | SavedSearchCreateSchema L8, SavedSearchCreatePayload L35 |
| `packages/contracts/src/v1/smart-alerts/dto/alerts.ts` | SmartAlertMatchRecord L11, FetchSmartAlertMatchesResponse L36, SmartAlertCriteriaPayload L44, SmartAlertPayload L55 |
| `packages/contracts/src/v1/smart-alerts/schema/smartAlert.schema.ts` | smartAlertCriteriaBaseSchema L8, smartAlertCriteriaSchema L25, smartAlertBodyBaseSchema L40, smartAlertBodySchema L52, SmartAlertCreateSchema L68, SmartAlertUpdateSchema L97, SmartAlertCreatePayload L119, SmartAlertUpdatePayload L120, SmartAlertDeliveryLogSchema L122, SmartAlertDeliveryLogDTO L149, SmartAlertMatchAdSummarySchema L151, SmartAlertMatchAdSummaryDTO L167, SmartAlertMatchSchema L169, SmartAlertMatchDTO L180, SmartAlertMatchesResponseSchema L182, SmartAlertMatchesResponseDTO L190, SmartAlertQuotaSchema L192, SmartAlertQuotaDTO L199 |

## F-20261213-13 · P1 · Checkout fixture symmetry

The dashboard mock in `tests/plans-purchase.spec.ts:41` failed plansWalletV1Schema.safeParse at [15 paths](evidence/wallet-fixture.json). Its lowercase subscription status, legacy wallet field names, promotion type and missing recentUsage diverge from `packages/contracts/src/v1/dashboard/schema/plansWallet.schema.ts:78`. The manually assembled mock lacks a schema assertion. Checkout tests can therefore exercise an impossible response. Parse the fixture during setup and type it from the shared schema. Verify both invalid and valid fixtures and all five browser tests without reducing assertions. Existing selectors may depend on obsolete mock values.

The payment verification route at `backend/api/src/routes/paymentRoutes.ts:45` already invokes validateRequest with `core/src/validators/finance.validator.ts:63`. The controller repeats presence checks. The outstanding question is shared ownership of that request definition.
