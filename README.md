# Esparex

A marketplace for electronics, spare parts and repair services with web, admin and native clients.

## Local setup

1. Use the Node version in `.nvmrc` and run `npm ci` from the repository root.
2. Configure local environment files from the [environment reference](ENVIRONMENT_VARIABLES.md).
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

## Brand

Esparex covers electronics and repairs. Avoid implying affiliation with agricultural brand Sparex.
Review Indian trademark clearance and registrations in classes 9, 35 and 37 with qualified counsel.
