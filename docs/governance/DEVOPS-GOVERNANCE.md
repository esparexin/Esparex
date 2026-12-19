# DevOps Governance Manual (`DEVOPS-GOVERNANCE.md`)

> **Status:** Enforced · **Owner:** SRE/DevOps · Evidence: Vol-2 §28, Vol-4 §40B/§45, Vol-5 §54–56

---

## 1. CI (pipelines)

| Workflow | Purpose |
| --- | --- |
| [CI](../../.github/workflows/ci.yml) | Build, lint, guards and mandatory [test suites](TESTING-GOVERNANCE.md), including web |
| [Playwright](../../.github/workflows/playwright.yml) | Browser checks |
| [CodeQL](../../.github/workflows/codeql.yml) | Security analysis |
| [Governance](../../.github/workflows/governance.yml) | Weekly and manual reporting. Follow the on-call escalation instructions in the workflow. |
| [Release](../../.github/workflows/release.yml) | Release automation on main. Keep [RC certification](RELEASE-GOVERNANCE.md#2-rc-release-candidate-process) mandatory. |

- Require `npm run repo:gate` under the [repository enforcement tiers](REPOSITORY-GOVERNANCE.md#3a-enforcement-tiers-canonical--supersedes-enforcement_hierarchymd).

- PR CI budget: < 10 min; heavy quality in separate jobs.

## 2. Environments & promotion

| Env | Host | Promotion gate |
| --- | --- | --- |
| Local | docker-less local | — |
| Development | Render/Vercel dev | guard set |
| QA / Staging | Render (single service) | full suite §6 |
| UAT | staged snapshot | UAT sign-off |
| Production | Render `esparex-api` + Vercel (web/admin) | RC card + rollback plan |

Promotion rules per `RELEASE-GOVERNANCE.md` (no-skip, evidence bundle per REV-001).

## 3. Deployment & rollback

| Concern | Standard |
| --- | --- |
| Deploy | Prefer explicitly tagged deployments on [Render](../../render.yaml) for the API and Vercel for apps |
| Health | `/health` check on Render; app fails over to maintenance page |
| Rollback | Follow the [rollback gate](RELEASE-GOVERNANCE.md#5-rollback) and verify Render redeployment of the pinned version (R1) |
| Feature flags | deny in prod rollout (flag=false blocks)

## 4. Monitoring & observability

- Logging: Winston JSON → stdout; morgan access.
- Metrics: Prometheus HTTP/queue/custom (`httpTotalRequests`, `httpLatency`, queue gauges, `revenueMetrics`, `reliabilityAlerts`).
- Tracing: **none today (F46)** — Wave 4 adds OTel; correlation via `requestId` + queue `_trace` (already).
- Dashboards: **none committed** — Wave 4 adds Grafana (import-config in repo).
- SLOs: five targets incl. login, checkout, listing create, chat p95, alert delivery — defined with error budgets (Wave 4; F52).

## 5. Infrastructure ownership

- Render starter single web service (scaling: plan bump; autoscale out-of-scope). `render.yaml` is **the** IaC; no Dockerfiles (documented decision).
- Mongo Atlas: connection via env; cluster settings external to repo — quarterly review w/ backend owner.
- Redis: cloud-backed (TLS/rediss); used for cache + BullMQ queues.
- S3 media: preset env (bucket, region); 4 MiB image guard; no retention cron (Wave 3).
- Disaster recovery: use the [recovery targets and quarterly restore drill](#9-disaster-recovery--business-continuity-framework). Verify compliance from drill evidence.

## 6. Scaling

- Queues: concurrency caps (scheduler 1, ad 5, image 2) — memory-guarded.
- API: rate limits; p95 budgets per `baseline-report.md`.
- On-demand growth: plan-based vertical; future: worker service splits.

## 8. Operational Runbooks & Incident Procedures (SSOT)

| Scenario | Incident Level | Immediate Action | Escalation & Verification |
| :--- | :---: | :--- | :--- |
| **Production Deployment** | Standard | Verify clean git tag; run pre-deploy gate (`repo:gate`); check `/health` post-deploy. | If `/health` fails, revert immediately via Render dashboard commit rollback. |
| **P1 Incident Response** | Critical | Declare incident; post status in `#incident-war-room`; engage service CODEOWNER. | Root cause triage within 15 min; hotfix deployed via PR with zero-breakage gate. |
| **Payment DLQ Replay** | High | Inspect `deadLetterQueue`; verify transaction in Razorpay dashboard. | Trigger idempotent DLQ replay via admin tool; verify wallet/plan credit. |
| **Database Failover** | Critical | Monitor MongoDB Atlas automatic replica set election; check connection pool. | If primary election stalls, force election in Atlas console; verify read/write health. |
| **Queue Saturation** | Medium | Check BullMQ queue depth in Prometheus metrics; inspect stuck worker jobs. | Temporarily scale worker concurrency cap; flush poisoned jobs to DLQ. |
| **Third-Party Outage** | High | Detect upstream 5xx/timeouts (MSG91/S3/AI); activate circuit-breaker fallback. | Toggle fallback provider or queue requests asynchronously; notify users. |
| **Auth/OTP Storm** | Critical | Check IP-rate limiter and OTP HMAC failure metrics; inspect abuse signals. | Verify carrier delivery status; enable IP captcha/lockout if under brute-force. |
| **High CPU (>80%)** | High | Identify hot endpoints in Prometheus `httpLatency`; inspect slow database queries. | Scale Render service plan vertically; review unbounded query execution. |
| **Memory Leak / OOM** | High | Trigger heap snapshot via SRE tooling; inspect un-garbage-collected buffers. | Restart service instance; patch leaking listeners/closures in next deployment. |
| **Disk / Storage Saturation** | Medium | Check S3 upload volume and local `/tmp` staging usage. | Clean orphan temporary upload files; verify 4 MiB image upload size guard. |

## 9. Disaster Recovery & Business Continuity Framework

- **Recovery Time Objective (RTO)**: **≤ 4 hours** (Maximum acceptable platform downtime during total regional outage).
- **Recovery Point Objective (RPO)**: **≤ 1 hour** (Maximum acceptable data loss window).
- **Database Backup & Point-in-Time Recovery**:
  - Continuous oplog capture + automated daily snapshots managed via MongoDB Atlas.
  - Quarterly restore drill to verify point-in-time snapshot integrity in isolated staging environment.
- **Cache & Queue State Recovery**:
  - Redis cache data is non-authoritative; cold re-warming occurs automatically on connection restore.
  - BullMQ persistent jobs recover upon Redis reconnect with automatic transaction idempotency guards.

---

*Owner: SRE; gates: ci.yml green, repo:gate, render health; see [release governance](RELEASE-GOVERNANCE.md).*
