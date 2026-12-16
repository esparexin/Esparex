# Governance, Ratchet and CI Audit

## విడుదల తనిఖీల ఫలితాలు · 16 డిసెంబర్ 2026

ARCH-001లో API హెచ్చరిక తొలగింది. client.tsలో ఒకే HTTP క్లయింట్ నిర్మాణం ఉంది. నాలుగు హుక్‌లపై కఠిన లింట్‌లో 0 హెచ్చరికలు. GitHubలో develop, main రక్షణ, required checks కనిపించాయి. స్థానిక మార్పులకు remote CI ఇంకా జరగలేదు. గార్డులు, అనుమతులు మార్చలేదు. [పరీక్షల ఆధారాలు](evidence/post/verification.json) · [తదుపరి పనులు](../tracking/engineering-action-register.md#release-checkpoint-20261216)

## Historical P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

The repository gate, type-check, changed-file guard (1,147 sources) and lint passed. JSCPD found zero clones. Two mobile fixtures now live in Jest mock directories. Seven hook warnings remain around admin filter synchronization and web cleanup refs. The gate also warns about HTTP client creation in `ApiTransport.ts`. No release approval is implied.

## Historical size verification · 15 December 2026

The [absolute comparison](evidence/post/size-verification.json) found 308 size violations and zero complexity violations. The changed-file check passed 273 files. The duplicate scan found zero clones across 1,606 sources. The composite gate passed. Its Mongoose runtime import ceiling fell from 60 to 59. The existing Knip validator lowered ceilings to 169 unused exports and 78 unused types. No size limit, scanner exclusion or duplicate tolerance was increased. The absolute command still exits 1, so the permanent lock remains off. Earlier census results below are historical.

## Release follow-up · 14 December 2026

The unchanged JSCPD scanner returned zero clones. The repository’s duplicate validator tightened its baseline from 0.0396% to 0%. Its existing 0.01 percentage point tolerance remains in place. The workspace-wide permanent lock remains off with 394 absolute findings. Remote branch settings were unchanged.

## Remediation review · 14 December 2026

**F-04, F-09 and F-10**. AGENTS §7, the inventory and scripts/guard-pr-quality.js now share a stricter size policy. New files must fit. Oversized files cannot grow. Renames carry at most the prior debt and cannot increase the line count above a stricter ceiling. Missing merge bases, corrupt census data or higher caps fail. The original quarterly categories remain an additional ceiling. Checks do not initialize the census or spend legacy +5 waivers.

The guard reads staged content in staged mode. Branch mode includes working changes and non-ignored new sources. CI runs the policy fixtures, a text-only DangerJS 14.2.0 adapter on pull requests and the existing independent guard. No write token is needed. The local adapter passed. The CI workflow now checks the high advisory threshold, runs wallet journeys in the existing Chromium job and builds both Expo bundles for affected changes. Hosted execution remains unverified. The PR template requests review evidence for migration, compatibility and regression decisions. [Read-only GitHub settings](evidence/post/branch-protection.json) show both develop and main require the monorepo CI job containing Danger. Both require zero approving reviews and do not require code owner reviews. No remote setting was changed. Absolute mode remains red.

The previous lockfile validator could restore HEAD over unstaged dependency changes. The replacement uses npm ci dry-run and the gate preserved the validated bytes. The documentation allowance changed from 65 to 67 for the ten required reports and PDR-004 as recorded in EA-078. Code and dependency debt caps were not raised. The second EA-042–051 sequence now uses EA-068–077 with historical aliases. TODO and engineering skill guidance reflect current ownership and verification status.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict

Requested strict governance is not established. F-04 documents the line-policy mismatch; F-09 the missing Danger integration and unverified remote protection; F-10 documentation drift. No baselines were intentionally expanded or reset by this audit.

`check-line-budget.sh` is absent. The existing canonical owner is `scripts/guard-pr-quality.js`; extending it avoids a competing guard. It classifies selected TS/TSX names only, excludes app-tree components from its component rule, and has no universal source fallback or 100-line page rule. Its branch ratchet permits +5 lines. Its census writes baselines while checking, initializes a missing baseline, tightens counts quarterly and can skip on missing git information. These mechanisms do not satisfy the requested strict no-growth/permanent-zero policy.

## Enforcement map

| Requirement | Existing mechanism | Status |
|---|---|---|
| Shared schemas/ownership | repo:contracts, validation/shared/mapper guards | Targeted executions passed; semantic completeness not implied |
| Size/debt | guard-pr-quality, oversized-baseline.json | F-04/F-05; 379 violations under requested census |
| Duplication/dead code | JSCPD, duplicate-validator, Knip ratchets | Baselines are debt ceilings, not zero-code certificates |
| Contract symmetry | verify-api-contract and compatibility tests | F-01 proves output parsing remains incomplete |
| CI | .github/workflows/ci.yml | Build, guards, lint, typecheck and tests wired; live checks unverified |
| Security | codeql.yml, secret scan, npm audit tooling | Fresh evidence in SECURITY_AUDIT; remote alerts not inspected |
| Governance cadence | governance.yml | Scheduled/manual observability, not a PR trigger by design |
| DangerJS | No dependency/config/invocation discovered | Missing requested integration |
| Protected branches | Repository scripts and workflow definitions | Remote settings not established by local config |
| Permanent zero lock | Nonzero debt baselines retained | Not eligible to activate |

## Corrective design (approval required)

Use one classifier shared by the existing guard and documentation census; tests before handlers/hooks; page/layout 100; hooks and UI 150; handlers 200; all other maintained source 250. Review role-based ambiguities, generated declarations, vendor and lockfile exclusions explicitly. Store per-path/category baseline ceilings protected by code owners. Verification must not write them. Fail on new violations, increased existing lines, baseline increases, missing/corrupt baselines and missing comparison refs. Baseline reduction is an explicit reviewed change. Rename detection must retain prior identity. CI must evaluate staged/branch content consistently.

Danger should invoke/report existing deterministic checks and require review evidence for semantic concerns (business rules, UX, migration safety, architecture). It must not claim static pattern matching proves security or accessibility. Once every debt row and critical finding is closed with fresh tests, remove allowances and enforce zero in protected required CI; never auto-certify by deleting a baseline.

## Final local verification

CI=true npm run repo:gate reported 100% after the inventory command registration and documentation corrections. The separate absolute guard failed on 101 files. The requested broader census found 379. CI mode skipped remote branch protection. See [scope and command outcomes](REGRESSION_REPORT.md).
