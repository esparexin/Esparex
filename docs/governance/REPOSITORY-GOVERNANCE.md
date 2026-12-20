# Repository Governance Manual (`REPOSITORY-GOVERNANCE.md`)

> **Status:** Enforced · **Owner:** Engineering Governance · Strong reference: Vol-2 §28, Vol-4 §42

---

## 1. Folder structure (authoritative)

```
apps/            web · admin · mobile
backend/api/     Express API (routes → controllers → core)
core/            domains (DDD) · validators · services (legacy shim — Wave 2)
packages/        contracts · design-tokens · mobile-ui · ui
shared/          domain constants · geofencing · route paths
docs/            architecture · governance · audits · releases · performance
tooling/         architecture checks · guards
.governance/     automated evidence & gate outputs (CI-generated)
audit-reports/   audit volumes + baselines (evidence store)
```

Rules: no app-local `types/` or `schemas/` (goes to contracts); no per-app UI primitive trees (SSOT); feature folders inside app as `features/*`.

## 2. Branch strategy

| Branch | Purpose | Protection |
| --- | --- | --- |
| `main` | only permanent branch, production (tagged) | protected — merging via PR + CI+gate |
| `live` | reserved name, not a release target | protected by BRANCH-001 |
| `feat/issue-{N}-{description}` / `fix/issue-{N}-{description}` / `chore/issue-{N}-{description}` | issue work | open a PR |
| `archive/*` | dead experiment barn | read-only |
| release tags | `vMAJOR.MINOR.PATCH` (+`-rc.N`) | — |

Run `npm run repo:branch-protection` ([BRANCH-001](../../scripts/git/esparex/branch-protection.js)). Require a passing `npm run repo:gate` on the revision under review.

## 3a. Enforcement tiers (canonical — supersedes `ENFORCEMENT_HIERARCHY.md`)

Run the [required checks](../../AGENTS.md) locally. The [pre-commit hook](../../.husky/pre-commit) checks staged changes. The [pre-push hook](../../.husky/pre-push) runs `repo:gate` and adds type checks and tests for code changes. Its documentation and evidence path still requires `repo:gate`. [CI](../../.github/workflows/ci.yml) independently installs dependencies and runs the required checks. Local hook bypass cannot satisfy branch protection. CI is final authority.

## 3. Git practices

- **Commits:** Conventional Commits `type(scope): subject` (`feat`, `fix`, `chore`, `refactor`, `security`, `docs`, `test`); one logical change per commit; issue ref if tracked.
- **Merges:** squash merge per PR; no direct pushes to main.
- **Pr:** description must include [Change Impact Analysis](../../.github/PULL_REQUEST_TEMPLATE.md) for all PRs, including core, contracts and platform changes.
- **Labels:** `feature|fix|refactor|chore|security|dependency|wave-N` mandatory ≥ 1.
- **Milestones:** wave milestones (Wave 0–5 from Remediation Program) + sprint-rolling.
- **Review:** CODEOWNERS required (response ≤48h); no silent merges without approved review.
- **Hooks:** follow §3a and run `npm run lint:changed` before submitting.

## 3. CODEOWNERS responsibilities

- Every top-level directory must have one owner group in [CODEOWNERS](../../.github/CODEOWNERS).
- Adding files outside your group’s path = review required from that group.
- Doctrine: owner keeps their surface free of `knip`/`jscpd`/suppression drift.

## 4. Hygiene standards

- No checked-in `dist/`, `*.tsbuildinfo`, coverage or CI artifacts (one historical exception tracked: `design-tokens/dist` — Wave 5 cleanup).
- `.env*` never committed; secrets only via env providers (Render sync:false).
- Lockfile must be committed and updated atomically (`repo:lockfile`).
- Dead/abandoned artifacts flagged via `guard:knip` weekly.

## 5. Lifecycle of branches & tags

- One task → one temporary branch from the latest `origin/main` → one PR targeting `main`. Run local tests and required CI, obtain explicit owner approval before merge, verify deployment health, then delete the merged task branch. Keep the previous release tag for rollback.
- Create tags only after [release sign-off](RELEASE-GOVERNANCE.md#6-sign-off-matrix) and update the release record.

---

*Standard refs: ENTERPRISE-AUDIT-MANUAL §17, .github/PULL_REQUEST_TEMPLATE.md, .github/CODEOWNERS.*
