# Esparex

Esparex is a marketplace for listings, repair services and spare parts.

### 📦 Workspaces

See the [workspace map](ARCHITECTURE.md#product-and-workspace-boundaries) for application and package responsibilities. The [root manifest](package.json) registers workspaces. [The contracts package](packages/contracts/) owns DTOs and schemas. [Shared](shared/) supplies formatters and utilities.

### 📁 Folder Breakdown

The [repository structure](docs/governance/REPOSITORY-GOVERNANCE.md#1-folder-structure-authoritative) covers application and infrastructure directories. The repository also uses `.agents/` for execution instructions under [AGENTS.md](AGENTS.md), `.github/` for CI and review, `.husky/` for Git hooks, `governance/` for machine-readable records, `scripts/` for guards, `tests/` for end-to-end checks and [docs/](docs/README.md) for documentation.

## UI Documentation

- [UI Technical Specification (Cross-Platform Implementation Guide)](docs/architecture/UI_TECHNICAL_SPECIFICATION.md)
- [UI Foundation Blueprint (Modernization Reference)](docs/architecture/ui-foundation-blueprint.md)

> **Workspace Governance Rule**: Every top-level directory in this repository must either be a registered npm workspace (listed in the root `package.json` `workspaces` array), or explicitly documented as an infrastructure/runtime wrapper in this README. Undocumented directories are not permitted.

## Setup

Use the [Node version CI reads](.nvmrc) and the npm version pinned in [package.json](package.json). Install from the repository root with `npm ci` using [package-lock.json](package-lock.json).

## CI/CD (GitHub Actions)

[Main CI](.github/workflows/ci.yml) defines triggers and required jobs. See the [workflow directory](.github/workflows/) for Playwright, security, governance and release jobs. Use the root [build and test scripts](package.json) for the current workspace order.

## Governance & Guardrails

### Repository Health & Governance Status

Run `npm run repo:gate` on the current revision and inspect `npm run repo:governance-dashboard` for trends. Existing debt ceilings can only tighten. A previous score cannot certify a new change.

### Pre-commit & Pre-push

See [contribution requirements](CONTRIBUTING.md) and [enforcement tiers](docs/governance/REPOSITORY-GOVERNANCE.md#3a-enforcement-tiers-canonical--supersedes-enforcement_hierarchymd). Run `npm run guard:duplicate-code` to check duplication.

### Platform Governance

Use `npm run guard:platform-governance` for the checks registered in [package.json](package.json). Resolve violations at their source. Preserve the restrictions on legacy and compatibility markers.

## Reliability Layer

The backend exposes enterprise reliability surfaces:

- `GET /metrics`: Prometheus metrics (API latency/error rate, queue duration/failures, DB latency, subsystem gauges)
- `GET /system/status`: runtime subsystem dashboard (DB, Redis, Queue, Worker)
- `GET /system/metrics-summary`: SLO-oriented reliability summary (API, queue backlog, failure rates, worker state, security signals)
- `GET /health`: health contract for uptime checks

Environment switches for alerting are in `backend/api/.env.example`:

- `RELIABILITY_SLACK_WEBHOOK_URL`
- `RELIABILITY_ALERT_EMAIL_TO`
- `RELIABILITY_ALERT_THROTTLE_MS`
- `RELIABILITY_API_LATENCY_THRESHOLD_MS`
- `RELIABILITY_HIGH_ERROR_RATE_THRESHOLD`
- `RELIABILITY_QUEUE_DELAY_THRESHOLD_MS`
- `RELIABILITY_DB_RESPONSE_THRESHOLD_MS`
- `RELIABILITY_QUEUE_FAILURE_SPIKE_THRESHOLD`

### Pull Request Requirements
Follow the [PR checklist](CONTRIBUTING.md#pull-request-checklist) and provide a complete description for `npm run guard:pr-impact-analysis`.

### Current CI Note

Resolve lint, type-check, test and build failures before merging.

Run workspaces as needed:

```bash
npm run dev -w @esparex/backend-api
npm run dev -w @esparex/apps-web
npm run dev -w @esparex/apps-admin
```

## Deployment & Environment Configuration

The project is deployed using **Vercel** (Frontends) and **Render** (Backends).

### Frontend Deployments (Vercel)
Create **two separate Vercel projects**:

- `@esparex/apps-web`
  - **Root Directory**: `apps/web`
  - **Install Command**: *(Use Vercel default install)*
  - **Build Command**: `cd ../.. && npm run build -w @esparex/apps-web`
- `@esparex/apps-admin`
  - **Root Directory**: `apps/admin`
  - **Install Command**: *(Use Vercel default install)*
  - **Build Command**: `cd ../.. && npm run build -w @esparex/apps-admin`

Use root-workspace builds so shared/core/backend artifacts stay consistent.

### Unified Backend Deployment (Render)
Use the repository root and the service’s build, start and health-check settings from [render.yaml](render.yaml).

Do not use cross-directory commands such as `cd backend` or `cd backend/api`.

### Admin System Configuration (Vercel/Render)

To fix 404/403 errors during login/CSRF discovery, ensure the following environment variables are aligned:

| Workspace | Platform | Variable | Recommended Value |
| :--- | :--- | :--- | :--- |
| `@esparex/apps-web` | Vercel | `NEXT_PUBLIC_API_URL` | `https://api.esparex.in/api/v1` |
| `@esparex/apps-admin` | Vercel | `NEXT_PUBLIC_ADMIN_API_URL` | `https://api.esparex.in/api/v1/admin` |
| `@esparex/apps-admin` | Vercel | `NEXT_PUBLIC_PROD_RISK_OVERRIDE` | `false` |
| `@esparex/apps-admin` | Vercel | `NEXT_PUBLIC_APP_ENV` | `production` |
| `@esparex/backend-api` | Render | `COOKIE_DOMAIN` | `.esparex.in` (required for CSRF) |
| `@esparex/backend-api` | Render | `CORS_ALLOWED_ORIGINS` | `https://admin.esparex.in` |
| `@esparex/backend-api` | Render | `CSRF_SECRET` | *[Random 32-char string]* |

**Note**: Admin routes are served from the unified API under `/api/v1/admin`.
