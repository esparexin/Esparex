# PDR-004 · Wallet response validation

Mapper ownership and contract rules follow [AGENTS.md](../../../AGENTS.md).

14 December 2026 · Approved remediation, pending staging verification

The API, Redis snapshots, web query and checkout fixture share the existing dashboard v1 schema. Retain optional pack names and ledger posting dates already declared by the DTO. Promotion types carry stable enum values. Presentation labels belong to the existing shared formatter. Preserve explicit nullable subscription and dates, zero balances and amounts. Strip undeclared keys at the boundary. Reject malformed data with a generic server error or retryable query failure. Treat invalid cached values as misses.

Deploy the API before the web client. Older cache entries with presentation labels expire after 30 seconds. Verify representative plan and transaction variants in staging before rollout. Roll back the web reader first if incompatible records surface.

The existing mapper, facade, middleware and query own these changes. No new production module is needed. The existing facade test covers projection. A separate API regression suite is justified because no existing wallet controller suite exercises error envelopes or invalid facade results.

## Invoice boundary

The payments manifest declares InvoiceRepositoryPort but repository discovery found no invoice adapter. Add one Mongo adapter beside the domain ports, following the existing catalog pattern. Preserve public service entry points and transaction sessions, including the existing atomic missing-PDF predicate. Keep invoice arithmetic, PDF creation and mail in the service. Retain the original port surface for existing consumers and type the billing projection separately.
