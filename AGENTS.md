# Esparex development policy

Understand requirement → Reuse existing implementation → Reproduce defect → Fix root cause → Regression test → Verify → PR.

## Scope and ownership

- **One Related Task Group = One Branch = One PR.** Group related fixes, improvements and regression tests by
  functionality, domain, canonical owner or user journey. Resolve shared causes across affected layers in one
  focused, reviewable, independently deliverable change. Start from current main. Fetch main and the group
  branch before editing. Synchronize without overwriting local work. Reuse the relevant issue and prior evidence.
  Consolidate commits and pushes so final scope-aware verification covers the whole group once.
- Automatically read and apply the [engineering skill](.agents/skills/esparex_engineering_stack/SKILL.md)
  before engineering work, including review, debugging, API, core, databases, contracts, tests and governance.
  Also read and apply the [UI skill](.agents/skills/esparex-ui-ux/SKILL.md) whenever Web, Admin, Expo,
  shared UI, design tokens or a downstream interface is affected. No explicit invocation is needed.
  Select by intent first. Recheck when discovery or the diff reveals other consumers.
- Before editing, search for existing behavior, exports, aliases, hooks, services, contracts and tests.
  Trace [architecture](ARCHITECTURE.md) and the [ownership registry](.agents/governance/CANONICAL_OWNERSHIP_REGISTRY.json).
  Use @esparex/contracts for transport schemas and DTOs, shared for pure helpers and core for business rules.
  Establish what is missing and why extension cannot work before creating a new owner or file.
- Run `node scripts/git/esparex/diff-scope.js --plan <paths...>` for relevant repository-relative paths.
  Use the [policy engine](.agents/policy_engine/POLICY_ENGINE.json) to select checks and named regression rows.
  Reuse loaded guidance and read only affected implementations. Report missing guidance before editing.
- Extend the canonical implementation. Preserve public contracts, active aliases, permissions and business rules.
  Resolve unclear ownership before editing. Explain necessary new files and compatibility decisions in the PR.
- Keep unrelated work out. Obtain explicit approval for scope expansion, breaking changes, production writes,
  infrastructure changes, deployment or merge. Record architectural decisions and rollout risks on the PR.
- For defects, reproduce the failure and identify its cause. Fix it at the owner and in affected consumers.
  Retain a journey regression and strengthen guards only for demonstrated gaps.

## Safety invariants

- Enforce authentication, object ownership, roles and permissions on the server. Fail closed.
  Use shared permission definitions, restrict CORS and keep secrets and personal data out of logs, fixtures and clients.
- Authenticate admin sessions separately with `requireAdmin` and authorize routes with `requirePermission`.
  Never infer privileges in controllers or silently downgrade permissions. Preserve global, auth and mutation limits.
- Require encrypted transport, hashed passwords and OTPs. Rotate JWT and OTP secrets annually and on compromise.
  Correlate security events with request IDs. Escalate suspected exposure via [private reporting](SECURITY.md).
- Protect seller phone numbers and in-app communication. Preserve adult seller eligibility, business KYC,
  INR pricing and counterfeit moderation. Confirm destructive dependent-field resets before clearing selections.
- Use bound database connections. Preserve data, audit history and session consistency.
  Do not substitute TTL deletion for soft deletion. Keep wallet, boost and slot writes atomic.
  Record admin mutations with deterministic audit entries. Use versioned migrations and document
  data effects, recovery and compatibility for destructive changes.
  Require a verified backup and compatible recovery plan before approved migrations.
- Verify gateway order ID, payment ID and signature via `POST /api/v1/payments/verify`.
  Bind each purchase to the authenticated user, immutable intent and durable idempotency key.
  Protect concurrent writes, retries and webhook replays. Publish success only after confirmed commit.
  Confirm credits only for the exact applied transaction. Treat uncertain outcomes as pending.
- Razorpay environment credentials take precedence over seeded settings. Surface sanitized development errors.
  Mock fulfillment requires both `MOCK_PAYMENTS=true` and `NEXT_PUBLIC_MOCK_PAYMENTS=true` in an isolated sandbox.
  Never enable mock fulfillment in production.
- Preserve the listing expiry clamp of 30 days, expiry sweeper, bounded feed queries and Nominatim-first reverse geocoding.

## Verification and handoff

- During development run focused checks. Before committing inspect the entire staged diff and affected callers for
  duplicated logic, placeholders, hardcoded policy, unused files, stale references and unintended changes.
  Test behavior at its owner. Keep consumer tests for distinct integration and failure paths.
  Avoid repeating method-existence checks when the tests already call those methods.
- Use descriptive Conventional Commits. Preserve Git hooks, worker limits and coverage.
  Apply the [absolute physical line limits](scripts/policy/source-limits.cjs) to existing, moved and new source.
  Require zero Knip findings, jscpd clones and ESLint warnings or errors in configured scope.
  Never bypass checks, skip failing tests, add suppressions or lower baselines to pass.
- Run focused regressions during development. Let the pre-push hook run the repository gate once
  and select tests and type-checks from the outgoing changes. Synchronize a stale branch before retrying.
  Shared code, sensitive changes and uncertain impact require full local verification.
  Exercise failure, rollback, authorization and retry paths where applicable using isolated test data.
- Keep lint, builds, contract and integration checks, browser tests and mobile export gates in CI.
  Run builds locally for build-sensitive changes or when the required coverage is absent from CI.
  Reuse passing results for unchanged inputs within the same verification run.
- Prepare evidence without asking the owner to restate policy. Cite a tracked implementation as `path#symbol`,
  explain reuse and declare every changed path including removals and both ends of moves. Include the scope
  contract in branch commit messages and the PR. Record each applicable matrix ID with PASS or SKIP(reason)
  in Regression Rows. Use comma-separated entries in the PR and wrap commit lists at commas. Never mark
  an unrun check as passed or convert a failure into a skip. Record device and manual verification gaps.
- After local verification, commit with hooks enabled, push and create or update the draft PR.
  Complete the template with ownership, impact, results and remaining gaps.
  Report the commit, PR link and local results, then stop. The owner monitors CI and deployments.
  Unless explicitly requested, do not poll, wait for or retry remote checks or monitor deployments.
  Keep required CI checks and branch protection in sync. Both remain mandatory for merge.
- Use issues, PRs and Git history for progress and evidence. Update the owning document in place.
  Review semantic duplication manually. Document paths and limits are enforced by the
  [documentation guard](scripts/guard-doc-hygiene.js) and [Tier A map](governance/tier-a-enforcement.json).
