# Esparex

A marketplace for electronics, spare parts and repair services with web, admin and native clients.

## Local setup

1. Use the Node version in `.nvmrc` and run `npm ci` from the repository root.
2. Keep install scripts enabled for workspace compatibility. Configure local environment files from the [environment reference](ENVIRONMENT_VARIABLES.md).
   Use isolated development databases, Redis and sandbox services. Keep credentials outside Git.
3. Run `npm run build` for workspace dependencies. Use `npm run dev` for web or `npm run dev:all` for web, admin and API.
4. Use `npm run` to list root scripts or `npm run -w <workspace>` for workspace scripts.

See [architecture](ARCHITECTURE.md) for ownership, [development policy](AGENTS.md) for verification
and [security reporting](SECURITY.md) for private disclosure.

## Mobile builds

Use the pinned Expo toolchain and workspace build order. Check Expo compatibility before native builds.
For iOS use Xcode, the matching simulator runtime and CocoaPods. Open the generated workspace.
Use a development client for native integrations. Keep local signing overrides out of Git.
For physical devices verify provisioning, bundle ID, team, entitlements and APNs credentials.
For Android verify the SDK, package ID, signing keystore and matching Google services configuration.
Use the EAS preview profile for registered QA devices and production for signed releases.
Block distribution on debug signing, missing service configuration or mismatched push entitlements. Keep signing keys and service files in approved secret storage.
Verify signed builds on both physical platforms before release.

## Release and recovery

- Identify the approved commit, target environment and last known good release. Check secrets, backup freshness,
  dependency health and database compatibility with both versions before rollout.
- Inspect `npm run migrate:status -w @esparex/backend-api` against the intended database.
  Rehearse forward and recovery steps on an isolated restore. Review indexes, locks and irreversible writes.
  Coordinate a single migration runner with deployment automation. Apply approved expand changes before dependent
  code and delay destructive contraction until old readers and writers are retired. Verify status and data afterward.
- Check Render API and worker health, Vercel web and admin, `/health/liveness` and `/health/readiness`.
  Smoke-test authentication and listings. Monitor errors, queue retries, latency and database connections.
- Halt rollout for core errors above 1%, probes failing for over two minutes, migration failures or concurrency faults.
  Contain affected writes, preserve logs and notify the owner. Revert to compatible builds only with approval.
  A code rollback cannot undo data writes. Use a tested reverse migration only when reversible.
  Otherwise restore to an isolated target, validate counts and ledger integrity, reconcile intervening writes
  and obtain approval before cutover. Recheck probes and critical journeys before restoring traffic.
- Maintain daily backups and continuous point-in-time recovery. Exercise isolated restores quarterly.
  Target at most one hour of data loss and four hours to recover.

## Release checks requiring environment evidence

Follow [the launch tracker](https://github.com/esparexin/Esparex/issues/758) for outstanding work.
**Block hosted test writes and rollout until isolation is verified.** The former test service shared
[MongoDB and Redis](https://github.com/esparexin/Esparex/blob/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/docs/tracking/engineering-action-register.md#L3065-L3067)
and [S3](https://github.com/esparexin/Esparex/blob/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/docs/tracking/engineering-action-register.md#L3204)
with production. Its [reported removal](https://github.com/esparexin/Esparex/blob/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/docs/tracking/engineering-action-register.md#L3228-L3229)
does not establish a safe staging target. Never purge those resources as test data.
Confirm independent credentials, both databases, queues, bucket permissions and effective client API origins
before testing. Treat preview builds as production-connected until proven otherwise.

- Before traffic shifts, verify a dedicated `PROCESS_ROLE=worker` with the intended Redis queue and databases.
  Check one active payment consumer, heartbeat, backlog, retries and graceful shutdown. API and scheduler
  roles must not duplicate consumption. Verify staging reconciliation against authorized records.
- Exercise gateway timeouts, duplicate callbacks and rollback in a sandbox. Verify exact applied credits
  after restart. Test wallet variants in staging. Roll out the API before web and roll back web first.
- Verify guest, owner, other-user and restricted admin access. Check rate-limit envelopes, session expiry,
  storage permissions, secret rotation and least-privilege database roles. Disable production Swagger.
- Validate actual indexes and query plans, business-to-listing deletion behavior, orphan handling and
  backup restoration. Review duplicates, missing fields, soft deletes and index use quarterly.
- Stage with isolated accounts and seeded data. Record release evidence, rollback target, sign-off,
  enabled flags and monitoring in the release PR. Require owner acceptance before rollout.
  For general availability check refund readiness, API documentation coverage, service objectives,
  error budgets, disaster recovery and device certification.
- Verify message receipts, notification retries and logout token cleanup. Exercise free publishing
  and moderation with monetization off. Keep unverified financial operations disabled.
- Verify search and navigation state, admin navigation, listing edits and low-end feed performance
  on the target devices. Confirm Android release signing and production APNs before distribution.

For prior findings and rollback history use the [audit evidence](https://github.com/esparexin/Esparex/tree/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/docs/audits),
[engineering register](https://github.com/esparexin/Esparex/blob/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/docs/tracking/engineering-action-register.md)
and [decision log](https://github.com/esparexin/Esparex/blob/3d3bd2cbaec7aac4afb43e075f1cff91c917e408/.agents/logs/DECISION_LOG.md).
Keep local signing changes out of entitlements and restore production capabilities before packaging.
After Redis reconnect verify queued jobs resume without replaying committed operations.

## Brand

Esparex covers electronics and repairs. Avoid implying affiliation with agricultural brand Sparex.
Review Indian trademark clearance and registrations in classes 9, 35 and 37 with qualified counsel.
