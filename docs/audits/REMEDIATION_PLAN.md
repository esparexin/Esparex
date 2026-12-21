# Prioritized Remediation Plan and Finding Register

## 20261216 · Render Worker Service — స్థానిక కాన్ఫిగరేషన్ సిద్ధం

render.yamlలో esparex-api మరియు esparex-worker ఉన్నాయి. Workerకు ఒక instance, auto deploy మరియు preview creation ఆఫ్. Redis అనుమతి workerకు విడిగా ఇవ్వాలి. ఒకే backend buildను వాడుతుంది. [Render Blueprint సూచన](https://render.com/docs/blueprint-spec) ప్రకారం fromService విలువలు Blueprint sync సమయంలో నవీకరించబడతాయి. Credentials మారిన తర్వాత ప్రభావిత సేవల అమరికలు తిరిగి సరిపోల్చాలి.

**రిమోట్ విడుదల పెండింగ్.** అందుబాటులో ఉన్న Render workspaceలో Esparex staging సేవలు నిర్ధారణ కాలేదు. staging అని పేరు ఉన్న GitHub deployment రికార్డు కూడా కనిపించలేదు. ఇతర workspaceలో ఉండవచ్చు. [తనిఖీల ఫలితాలు](evidence/post/verification.json)లో renderWorkerBlueprint20261216 చూడండి. ఆమోదిత staging లక్ష్యంలో రెండు సేవల revision, 22 references, test provider, MongoDB జత, Redis namespace, queue స్థితి, heartbeat నిర్ధారించాలి. నిజమైన queueను ఈ తనిఖీ కోసం ప్రారంభించకూడదు. సేవలు సృష్టించలేదు.

## 20261216 · Render మార్పుకు ముందు Payment Worker P0 — స్థానిక పరిష్కారం

API మరియు scheduler పాత్రల్లో payment consumer సంఖ్య 0. ఖాళీ స్థానిక Redisలో backend worker entryతో 1 consumer, heartbeat up. SIGTERM shutdown పాసైంది. [నమోదైన ఫలితాలు](evidence/post/verification.json)లో paymentWorkerIsolation20261216 చూడండి.

**విడుదల ఇంకా పెండింగ్.** ఈ దశలో render.yamlలో API సేవ మాత్రమే ఉండేది. ఈ బిల్డ్‌ను APIకి మార్చే ముందు అదే స్టేజింగ్ DBలు, Redis queue వాడే ప్రత్యేక PROCESS_ROLE=worker సేవ, దాని PaymentWorker heartbeat, consumer సంఖ్య నిర్ధారించాలి. ఇప్పటికే ఉన్న consumerలతో సమన్వయం అవసరం. క్యూలో పెండింగ్ చెల్లింపులు ఉంటే మానవ సమీక్షకు పంపాలి. ఈ తనిఖీ కోసం వాస్తవ క్యూకి కనెక్ట్ చేయవద్దు. ఇతర queue workerల import ప్రవర్తన ఈ పరిష్కారం పరిధిలో లేదు.

## 20261216 · పరిష్కారానికి ముందు చెల్లింపుల సరిపోలిక, స్టేజింగ్

**విడుదల పెండింగ్.** ఆమోదిత స్టేజింగ్ గుర్తింపు, కాలపరిధి, సరిపోలే రికార్డులు లేవు. వాస్తవ వ్యత్యాసాల సంఖ్య తెలియదు. [నమూనా ఫలితాలు](evidence/post/verification.json)లో paymentAndStagingReadiness20261216 చూడండి.

- **నేపథ్య ప్రాసెసింగ్** — backend/api/src/index.ts పాత్రను తనిఖీ చేసే ముందు core ప్యాకేజీని దిగుమతి చేస్తుంది. core/src/index.ts → workers/index.ts → paymentWorker.ts మార్గంలో Redis అందుబాటులో ఉంటే మాడ్యూల్ లోడ్ అయినప్పుడే Worker సృష్టిస్తుంది. ప్రస్తుత BullMQలో autorun డిఫాల్ట్ true. API పాత్రతో మాక్ పరీక్షలో Redis ఆఫ్ అయితే 0, ఆన్ అయితే 1 worker సృష్టించారు. ఏ జాబ్ నడపలేదు. render.yamlలో API సేవ మాత్రమే కనిపించింది. వాస్తవ worker, scheduler పాత్రలు, heartbeat, Redis వేరుచేయడం నిర్ధారించాలి. ప్రత్యామ్నాయ consumer సిద్ధం కాకుండా ప్రస్తుత consumerను నిలిపివేయకూడదు.
- **రికార్డుల పోలిక** — ఒకే టెస్ట్ ఖాతా, ఒకే UTC వ్యవధిలో captured చెల్లింపులు, transaction స్థితి, payment.captured మరియు order.paid ఈవెంట్లు, రెండు రకాల job IDలు, reservation TTLలను పోల్చాలి. వ్యవధి రెండు చివర్లలో ఆలస్యంగా అందిన ఈవెంట్లను గుర్తించాలి. ఖాతాదారుల వ్యక్తిగత వివరాలు, సంతకాలు, సీక్రెట్లు అవసరం లేదు. IDsకి ఒకే విధంగా మారుపేర్లు ఇవ్వవచ్చు. చెల్లింపు లేదా ఆర్డర్ ID లేకపోతే వేరుగా నమోదు చేయాలి.
- **మానవ సమీక్ష** — provider captureకు స్థానిక లావాదేవీ లేకపోవడం, IDలు లేదా మొత్తాలు సరిపోకపోవడం, SUCCESS అయినా applied కాకపోవడం, పది నిమిషాలు దాటిన INITIATED రికార్డులు వేర్వేరుగా పరిశీలించాలి. రిజర్వేషన్ ఉన్నా జాబ్ లేనప్పుడు పూర్తయిన జాబ్‌ల తొలగింపు, TTL, ఖాతాలో మార్పు ఆధారాలు చూడాలి. reconcilePayments() డేటా మారుస్తుంది. ఈ తనిఖీకి దాన్ని వాడకూడదు.

## విడుదల తనిఖీల ఫలితాలు · 16 డిసెంబర్ 2026

ఏడు React హెచ్చరికలు, ఒక API హెచ్చరిక పరిష్కారమయ్యాయి. BullMQ తిరస్కరించిన చెల్లింపు జాబ్ ID, వైఫల్యం తర్వాత రిజర్వేషన్ విడుదల సరిచేశాం. విడుదల పెండింగ్. స్టేజింగ్ ఆధారాలు, పాత చెల్లింపు ఈవెంట్ల సరిపోలిక, పరికరాలు, సహాయక సాంకేతికతలు, రిమోట్ CI అవసరం. [పరీక్షల ఆధారాలు](evidence/post/verification.json) · [తదుపరి పనులు](../tracking/engineering-action-register.md#release-checkpoint-20261216)

## Historical P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

The size queue is empty. Release remains open for production-like provider and database checks, remote governance evidence and manual platform verification.

## Historical remediation review · 15 December 2026

Approved implementation on the working tree based on `77f954154`. The original register below records the conditions before remediation. [Regression results](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md) supersede the historical verdicts. No deployment, remote settings change, production query or data migration was performed.

| Wave | Findings | Current evidence and remaining acceptance |
|---|---|---|
| S | 11, 15 | Both Next applications and the API built. The fresh [registry report](evidence/post/npm-audit.json) shows zero entries at all severities after resolving the 61 remaining moderate entries. Retain the [compatibility checks](SECURITY_AUDIT.md) for legacy glob consumers. |
| A | 06, 07, 08, 12 | Null bodies, wallet error redaction, one automatic retry and manual recovery tested. The clock fixture covers the UTC year boundary. |
| B | 01, 02, 13, 16 | Wallet schema enforced at cache, controller, query and fixture. Both local MongoDB connections passed omission tests. Render retains one dashboard-managed provider entry. Verify staging snapshots, existing data and provider delivery. |
| C | 03 | Invoice queries and session-aware writes moved to MongoInvoiceRepositoryAdapter. Mocked payment tests cover duplicate delivery, invoice creation and rollback. A local replica set confirmed rollback and commit visibility. Other domain persistence debt remains. |
| D | 04, 09 | Shared classifier, read-only size and lockfile checks, policy tests and text-only Danger review wired into CI. Independent guard retained. Both branches require the containing CI job but allow zero approving reviews. Human review enforcement remains open. |
| E | 05, 10, 14 | The [15 December comparison](evidence/post/size-verification.json) closes 74 of 382 size findings and all 12 complexity findings. 308 files still exceed their budgets. All three JSCPD clones resolved. Ledger aliases, skill guidance and mobile action sizes corrected. See [UI evidence](UI_UX_AUDIT.md). |
| F | Release | **Open**. Keep the permanent lock off. Require zero debt, production-like DB and provider evidence, remote governance checks, native device and assistive-technology tests before certification. |

The F-05 queue from this review was completed on 16 December.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict and scope

Audit deliverables only; functional and architectural corrections await explicit approval under the user request, execution order step 12. No production data was read or changed. No zero-baseline lock is activated. Whole-tree inventory and mechanical scans are complete; manual source review is risk-based, not a claim that every function or user journey is certified. Runtime and external checks are recorded separately in REGRESSION_REPORT.md and UI_UX_AUDIT.md.

## Repository impact and reuse

Existing owners: root ARCHITECTURE.md, docs/audits, canonical source packages and existing guards. Application/API/DB behavior changes: zero. New documentation reports cover the requested cross-project snapshot; earlier domain reports and explicitly frozen security audits remain historical evidence. New generator is justified because scripts/repository-auditor.js reports structural/debt findings, while docs/USER_FACING_FRONTEND_CATALOG covers only frontend; neither emits the requested complete source/import/consumer/line inventory. No new TS/TSX files or dependencies. The generator uses the installed TypeScript AST parser.

Skills applied: skill-orchestrator (audit classification), code-quality (ownership and quality), esparex_engineering_stack (boundaries), esparex-ui-ux (tokens/responsive/accessibility). Artifact/browser skills are unnecessary for repository Markdown. User instructions override conflicting legacy skill examples.

## Prioritized sequence

| Wave | Work | Dependencies | Acceptance / rollback |
|---|---|---|---|
| S | F-11 dependency advisory triage and compatible patches | Approval; applicability and platform review | Fresh audit + complete regressions; revert lockfile/version changes |
| A | F-06 error predicate; F-07 error redaction; F-08 wallet error state | Approval; baseline tests | Edge-case and UI state tests; revert isolated commits |
| B | F-01 outgoing schema enforcement; F-02 null/undefined policy | A; staging data profile; contract ownership review | API compatibility + isolated Mongo fixtures; staged rollout and revert |
| C | F-03 port migration at payment seams | B; transaction matrix | Invoice/payment/idempotency tests; revert per seam |
| D | F-04 strict read-only size ratchet; F-09 Danger adapter | Agreed classification and protected baseline ownership | Guard adversarial fixtures + required CI check evidence; revert tooling only |
| E | F-05 responsibility-based debt reduction; F-10 ledger/guidance repair | C/D; per-feature verification | Declining debt without renames/formatting bypass; revert each extraction |
| F | Full acceptance recertification and permanent lock | A–E plus external evidence | Zero findings and zero debt proven; lock never enabled speculatively |

No deletions are approved by an empty inventory consumer field. Before removal, inspect framework discovery, computed imports, exports, migrations, external consumers and runtime references.

## Finding register

### F-20261213-01 — Backend response schemas are not enforced

- Classification: verified source/config issue; P1; affected phase: Shared contracts / Wave 2.
- Evidence: `backend/api/src/controllers/payment/paymentQueryController.ts:182`; `backend/api/src/utils/respond.ts:9`; `packages/contracts/src/v1/dashboard/schema/plansWallet.schema.ts:78`; `apps/web/src/hooks/usePlansWalletDashboard.ts:14`.
- Existing: Dashboard snapshot goes through serializeDoc and res.json; schema name appears only in its declaration across source. The frontend uses a generic DTO assertion.
- Expected: Parse outgoing dashboard data against the authoritative schema before sending; infer DTOs from schemas where compatible.
- Root cause: Serialization and compile-time typing are treated as runtime contract enforcement.
- Workflows, dependencies and impact: Plans/wallet rendering, cache snapshots and financial history can receive incompatible fields. No production malformed payload was observed.
- Correction: Extend the existing response boundary with explicit schemas; cover cached and uncached snapshots. Preserve declared nullable fields and centralized 500 handling.
- Regression risk: Previously tolerated data may begin failing; profile staging data before rollout.
- Acceptance criteria: Invalid optional/null/type/extra-field fixtures cannot leave the API; valid DTOs and intentional nulls pass.
- Verification: Route integration tests injecting invalid service results plus corresponding web/mobile consumers.

### F-20261213-02 — Mongo connection policy omits ignoreUndefined

- Classification: verified source/config issue; P1; affected phase: Data integrity / Wave 3.
- Evidence: `core/src/config/db.ts:76`; `core/src/config/db.ts:116`; `core/src/config/db.ts:143`.
- Existing: Both createConnection calls share options without ignoreUndefined.
- Expected: Explicit ignoreUndefined: true, verified on the effective driver client.
- Root cause: Connection policy has pooling/retry settings but no undefined-write policy.
- Workflows, dependencies and impact: All persistence adapters; BSON behavior and actual affected documents remain unverified.
- Correction: Add the option centrally after driver/Mongoose compatibility verification; test create, update, bulk and aggregation boundaries in isolated databases.
- Regression risk: Changing omission behavior must not silently convert requested field removal into an unchanged field.
- Acceptance criteria: Effective client options true; omitted values remain missing; explicit removal uses $unset; 0/false/permitted empty string survive.
- Verification: Real Mongo integration fixtures, effective option assertion and read-only legacy-null census.

### F-20261213-03 — Domain application layer still directly queries models

- Classification: verified source/config issue; P1; affected phase: Architecture / Wave 2.
- Evidence: `core/src/domains/payments/application/InvoiceService.ts:1`; `core/src/domains/payments/application/InvoiceService.ts:171`; `scripts/policy/domain-boundary-baseline.json:15`.
- Existing: Invoice service imports Mongoose/User/Business models and performs findById/session/lean. Baseline permits 61 Mongoose value-import files.
- Expected: Domain services use existing repository/transaction ports and mapper ownership.
- Root cause: Migration debt is ratcheted, but documentation presented the architecture as fully migrated.
- Workflows, dependencies and impact: Invoice generation, payment transactions, domain testing and adapter substitution.
- Correction: Extend canonical payment/identity repository ports at transactional seams; move persistence to adapters without parallel services.
- Regression risk: Session propagation, invoice amounts and identity projection can regress during extraction.
- Acceptance criteria: No model query in migrated service; unchanged invoice output and rollback behavior.
- Verification: Dependency/architecture gates plus invoice and payment idempotency integration tests.

### F-20261213-04 — Size ratchet differs from the requested limits and permits growth

- Classification: verified source/config issue; P1; affected phase: Governance / all phases.
- Evidence: `scripts/guard-pr-quality.js:32`; `scripts/guard-pr-quality.js:432`; `scripts/guard-pr-quality.js:306`.
- Existing: Component 250, hook 200, service 300; no catch-all/page-shell rule. Modified files may grow by five lines. Missing census baseline is initialized automatically.
- Expected: Page 100, hook/component 150, handler 200, global source 250; existing debt never grows and missing baseline fails closed.
- Root cause: Legacy policy and partial filename classification; baseline mutation is mixed with verification.
- Workflows, dependencies and impact: New oversized unclassified files and repeated small growth can evade the requested strict ratchet.
- Correction: Extend this guard rather than introduce a competing check-line-budget owner. Separate explicit baseline writes from read-only checks; enforce protected baseline diffs.
- Regression risk: Unreviewed mass splitting would damage cohesion and imports.
- Acceptance criteria: All maintained source classified; no increases; no new violations; absent/corrupt baseline fails; CI uses same policy.
- Verification: Guard fixtures for new/renamed/grown/shrunk/unclassified files, altered baselines and missing merge base.

### F-20261213-05 — 379 source files exceed requested size budgets

- Classification: verified source/config issue; P2; affected phase: Code quality / all phases.
- Evidence: `docs/audits/FILE_INVENTORY.md:1`; `scripts/generate-source-inventory.cjs:55`; `core/src/models/Ad.ts:1`; `apps/web/src/styles/chat.css:1`.
- Existing: Physical-line census: 36 page shells, 156 UI components, 33 hooks, 18 handlers, 31 tests and 105 other files exceed their classified limit.
- Expected: Maintain every non-excluded file within its applicable budget.
- Root cause: Accumulated responsibilities and historical looser limits; generated declarations are excluded explicitly.
- Workflows, dependencies and impact: Reviewability and change isolation across apps/core/tooling. Size alone does not establish a functional defect.
- Correction: Use inventory to prioritize responsibility-based extraction at existing owners, starting with corrected functional boundaries.
- Regression risk: Artificial micro-files or duplicated helpers can worsen architecture.
- Acceptance criteria: Debt count decreases without baseline expansion; tests and imports remain valid.
- Verification: Regenerate inventory; strict size guard, targeted tests and dependency graph checks.

### F-20261213-06 — Error contract middleware treats null as a record

- Classification: verified source/config issue; P1; affected phase: Error handling / Wave 0.
- Evidence: `backend/api/src/middleware/errorResponseContract.ts:5`; `backend/api/src/middleware/errorResponseContract.ts:29`.
- Existing: typeof null is object and null !== undefined; 500 json(null) enters body.success access and throws TypeError. Reproduced with transpiled current source in an isolated VM.
- Expected: Null/non-record error bodies must normalize or pass through without throwing.
- Root cause: Predicate excludes undefined but omits a null check.
- Workflows, dependencies and impact: Any error route returning null can fail while preparing its error response. No reachable production trigger was established.
- Correction: Repair the existing predicate and add middleware edge-case tests.
- Regression risk: Error-envelope compatibility for primitive/array bodies needs explicit preservation.
- Acceptance criteria: null, undefined, arrays and strings never throw; object error envelopes preserve expected metadata.
- Verification: Middleware test for each body category at success and error status codes.

### F-20261213-07 — Wallet 500 responses expose underlying exception messages

- Classification: verified source/config issue; P2; affected phase: Security / error handling.
- Evidence: `backend/api/src/controllers/wallet/walletQueryController.ts:20`; `backend/api/src/controllers/wallet/walletQueryController.ts:35`; `backend/api/src/routes/userRoutes.ts:75`; `backend/api/src/utils/apiResponse.ts:51`.
- Existing: Authenticated wallet endpoints return getErrorMessage(error), and sendError puts it in the public error field.
- Expected: Generic public 500 message with detailed structured server logging and correlation ID.
- Root cause: Local catch blocks bypass central unexpected-error redaction.
- Workflows, dependencies and impact: Potential internal query/infrastructure detail disclosure to authenticated callers; no secret disclosure observed.
- Correction: Use canonical error handling and safe messages in these catches.
- Regression risk: Clients relying on raw error wording must be checked.
- Acceptance criteria: A synthetic sensitive exception appears only in logs, never HTTP JSON.
- Verification: Route tests with mocked repository exceptions in production mode.

### F-20261213-08 — Wallet hook swallows transport errors as successful null data

- Classification: verified source/config issue; P2; affected phase: UI / wallet.
- Evidence: `apps/web/src/hooks/usePlansWalletDashboard.ts:19`; `apps/web/src/hooks/usePlansWalletDashboard.ts:36`.
- Existing: queryFn catches any failure and resolves null although retry: 1 is configured.
- Expected: Transport failures reach query error/retry handling; legitimate empty data remains distinguishable.
- Root cause: Error-to-empty conversion at the fetch boundary.
- Workflows, dependencies and impact: Wallet errors cannot drive TanStack Query isError/retry through this function.
- Correction: Rethrow using the existing API error normalization and render the established error state.
- Regression risk: Consumers treating null as empty will need state-matrix review.
- Acceptance criteria: Network failure retries once then exposes error; empty success stays empty; loading and success unchanged.
- Verification: Hook/query tests and rendered wallet loading/empty/error/success checks.

### F-20261213-09 — DangerJS is absent and remote merge protection is unverified

- Classification: verified source/config issue; P2; affected phase: Governance / deployment.
- Evidence: `package.json:1`; `.github/workflows/ci.yml:1`.
- Existing: No Danger dependency/config/workflow invocation found. CI contains many custom mandatory-looking checks; remote branch rules were not inspected.
- Expected: Requested centralized Danger PR governance plus required branch checks, with human evidence for non-mechanical rules.
- Root cause: Current governance is custom scripts rather than the requested Danger integration.
- Workflows, dependencies and impact: Cannot demonstrate that all requested PR rules prevent merging.
- Correction: Design a thin Danger adapter over existing guards; verify repository rulesets separately with read-only GitHub access.
- Regression risk: Duplicating rules in Danger could create policy drift; do not replace existing blocking checks.
- Acceptance criteria: Danger check exercises existing rules and protected branches require successful checks and reviews.
- Verification: PR fixtures for each enforceable rule; GitHub ruleset evidence; manual checklist for semantic UX/security review.

### F-20261213-10 — Completion and skill guidance conflict with current evidence

- Classification: verified source/config issue; P2; affected phase: Documentation / phase certification.
- Evidence: `TODO.md:200`; `docs/tracking/engineering-action-register.md:1451`; `docs/tracking/engineering-action-register.md:1963`; `.agents/skills/esparex_engineering_stack/references/patterns.md:40`.
- Existing: TODO contains blanket completed claims; EA-042 through EA-051 are reused. Engineering patterns still recommend separate desktop/mobile headers and shared-owned schemas.
- Expected: Unique traceable action IDs, evidence-backed completion and guidance consistent with AGENTS/contracts/single-instance UI.
- Root cause: Historical material and skill references have not been synchronized with the authoritative policy.
- Workflows, dependencies and impact: Agents and reviewers can infer incorrect ownership or phase closure.
- Correction: Retain historical evidence, qualify current status, repair duplicate ledger references and skill guidance after approval. Root architecture updated in this audit.
- Regression risk: Renumbering historical IDs can break references; use explicit disambiguation/mapping.
- Acceptance criteria: Each action uniquely addressable; current claims tied to commit/tests; no contradictory skill instructions.
- Verification: Documentation link/reference audit and policy conformance review.

## Unverified requirements and blocked evidence

Production collection health, actual indexes/query plans, backup restoration, least-privilege grants, deployed environment isolation, remote CI/rulesets, full screen-reader/device matrix, payment-provider staging callbacks, SMS/WhatsApp delivery and load/SLO measurements require separate evidence. Absence of evidence is not proof of a production failure or security vulnerability. No P0 exploit has been verified by this audit.

## F-20261213-11 — Dependency advisory finding

P1 remediation priority, with 5 critical/12 high package advisories reported by the fresh registry scan. See SECURITY_AUDIT.md for the complete evidence, root cause, affected packages, acceptance and verification. Prioritize this before structural cleanup; exploitability is unverified, not a claimed production compromise.

## Release evidence update · 14 December 2026

1. **F-15 · P0** blocks the production build. Start with the Next.js portion of F-11. [Security evidence and acceptance](SECURITY_AUDIT.md) cover both workspaces. The five critical npm package entries overlap with this blocker.
2. **F-12 · P1** fixes deterministic wallet-cycle coverage. [Test failure and acceptance](https://github.com/esparexin/Esparex/blob/fa4a32a92a3d1e369ed309fdbbcab943d4607f3f/docs/audits/REGRESSION_REPORT.md) describe the fixture and reset path.
3. **F-13 · P1** addresses 15 checkout fixture schema errors before wallet E2E acceptance. [Contract evidence](SHARED_CONTRACTS_AUDIT.md) documents the affected paths. Pair with F-01.
4. **F-14 · P2** covers the undersized browse actions. [Screenshots and acceptance](UI_UX_AUDIT.md) describe the measurements and layout risk.
5. **F-16 · P2 · deployment**. `render.yaml:33` specifies OTP_PROVIDER and `render.yaml:118` delegates the same key to the dashboard. Two configuration owners make future OTP deployment behavior ambiguous. The effective value is unverified. Reconcile with the deployment owner, retain one declaration, validate unique keys and verify staging provider delivery before rollout. An incorrect choice can interrupt login.

These findings extend the earlier register. Approval under step 12 is required before changing application behavior, dependencies, deployment or enforcement. No production changes or baseline updates were made.

## Approved implementation impact · 14 December 2026

Use the existing guards and quarterly caps. A shared source classifier prevents inventory and enforcement drift. The new Danger entry point calls the same guard in text-only mode. Tests need isolated policy fixtures because no PR quality suite exists. The stricter comparison found prior branch growth in the MSG91 dispatcher and OTP suite. Extract provider verification and shared transport definitions, keep delivery and resend together, and separate verification from retry tests using one shared mock setup. Do not alter provider decisions or delivery behavior. Move DB cache lifecycle into one owner and reuse the health module for pings. No parallel policy or new production dependency for those extractions. A reusable purchase fixture separates the existing checkout mocks from the journey assertions. See PDR-004 for the wallet and invoice decisions.


### Additional regressions addressed during verification

- **F-17 · Checkout feedback**. The old test stopped before confirming the order. Once it exercised the mocked 429 response, the UI displayed the transport message. Order creation now propagates the normalized result error, the dialog owns feedback, and the mapper handles rate limits before trusting transport text. The browser test waits for the failing order response and checks both user guidance and absence of the raw status.
- **F-18 · Lockfile integrity**. The validation script checked out the tracked lockfile over unstaged dependency changes. Reconstructed the lock, repeated the registry scan, replaced mutation with npm ci dry-run and compared bytes across the gate. Reverting this guard risks losing in-progress lockfile changes.
- **F-19 · Contrast**. Settled page scans found low contrast on search, footer and admin dismissal controls. Corrected the existing token usage and reran all 12 web and admin renders. See [UI evidence](UI_UX_AUDIT.md).
- **F-20 · Native production export**. The mobile resolver hardcoded a local safe-area package that npm hoisted. Resolve the installed package roots from the mobile workspace. Metro 0.81.5 also expected a callable image-size module. Retain the fixed 2.x dependency and adapt the Metro reader in the existing postinstall script. It converts file inputs to bytes and uses the named API. Both clean exports passed. Run npm ci with lifecycle scripts enabled for native builds. Remove the adapter once the installed Metro supports that API.
