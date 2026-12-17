# Regression and verification results

## విడుదల తనిఖీల ఫలితాలు · 16 డిసెంబర్ 2026

అడ్మిన్ CRUD 1, వెబ్ 10 మరియు 38 పరీక్షలు (మూడింటికి రెండు రన్లలో ప్రాతినిధ్యం ఉంది), పేమెంట్ క్యూ 5, API 8 పాసయ్యాయి. స్థానిక బిల్డ్‌లు, మాక్ డేటాతో Chromiumలో 16 ప్రవాహాలు, 3 కీబోర్డ్ పరిమాణాల పరీక్షలు పాసయ్యాయి. రెండు Expo ఎక్స్‌పోర్టులు విజయవంతమయ్యాయి. లోకల్ MongoDB రీకనెక్ట్, నమూనా బ్యాకప్ పునరుద్ధరణ, Redisలో డూప్లికేట్ నియంత్రణ, క్యూ వైఫల్యం తర్వాత రీట్రై పాసయ్యాయి. పాత వెర్షన్‌లో విఫలమైన ఈవెంట్లకు ప్రొవైడర్ రికార్డులతో సరిచూడటం అవసరం. [పరీక్షల ఆధారాలు](evidence/post/verification.json) · [తదుపరి పనులు](../tracking/engineering-action-register.md#release-checkpoint-20261216)

## Historical P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

The passing workspace runs covered 434 API, 556 core, 530 web, 111 admin and 307 mobile tests. Four additional web contract tests bring the total to 1,942. Focused reruns of 203 core, 101 API and 30 mobile tests are excluded from that total. Chromium passed seven edit-listing and seven plan-purchase scenarios against local production output with mocked data.

The first aggregate test run stopped at 15 web assertions that read only entry files. The checks now follow extracted modules. The first aggregate build stopped at the web listing image setter. After repairs, web tests and the web production build passed separately. The other build stages had passed. Migration checks compared 12 and 29 mocked operations. No live migration was run.

The repository gate, type-check, changed-file guard (1,147 sources) and lint passed. JSCPD found zero clones. Two mobile fixtures now live in Jest mock directories. Seven hook warnings remain around admin filter synchronization and web cleanup refs. The gate also warns about HTTP client creation in `ApiTransport.ts`. No release approval is implied.

## Historical size verification · 15 December 2026

**Local checks passed except the absolute size limit.** The [current evidence](evidence/post/size-verification.json) covers the working tree. The absolute guard exited 1 twice with identical output. The remaining 308 size findings keep release acceptance open. Complexity is at zero.

| Check | Observed result |
|---|---|
| Workspace tests | 1,938 passed in 351 suites and test files. API 434, core 556, web 530, admin 111 and mobile 307. The API phase preceded the wallet extraction. A final repeat of the credit and wallet boundary suites passed all 20 cases against the rebuilt core. |
| Build and static checks | Root type check, lint, production build, repository gate, changed-file guard on 273 files, ObjectId validation and Git whitespace checks passed. JSCPD reported zero clones in 1,606 sources. |
| Web regression | Final Chromium run passed seven listing edits and seven purchase cases against the production web build with mocked data. An earlier edit run exceeded 30 seconds during overlapping jobs. Two subsequent runs passed without raising timeouts. The six static body comparisons matched after removing runtime scripts. |
| Catalog and discovery | All seven ordered importer calls matched pre-refactor payloads, including 1,194 models and 184 devices. No live seed ran. Four ID error inputs returned 400 and a valid ID passed through. Adapter tests cover escaped names, lowercase slugs and missing results. Home and trending tests cover both name resolution and direct IDs. |
| Browse | Seven filter and loader cases passed. Four new cases assert the category lookup order, request arguments, service restriction and missing-location behavior. |
| Wallet | 362 pre/post dashboard projections matched under a fixed clock. Six consistency tests passed, including the expiry instant, missing versus empty ledgers, internal adjustments and the fifteen-minute cutoff. |
| Limitations | Local endpoints and skipped environment validation permitted the build without production services. Sitemap requests for listings and businesses could not reach a live backend. Next reported a utility-class ambiguity and React 18 deprecation. Jest reported transform warnings, Mongoose deprecations and forced mobile exit. Real devices, assistive technologies, production data and payment providers were outside these checks. |

## Remediation review · 14 December 2026

**Local verification passed for the changed workflows. Release certification remains open.** See [machine-readable results](evidence/post/verification.json). The original failing runs are retained below. Checks used the working tree based on 77f954154. No production database or live payment provider was used.

| Check | Observed result |
|---|---|
| npm test | **1,925 passed**, zero failed. Backend 434 in 79 suites, core 547 in 89, web 526 in 94, admin 111 in 15, mobile 307 in 72. Test runs disabled external Redis and app database connections. The mobile script still uses forceExit. Three additional wallet tests cover grant order, transaction recording, FEFO and balance checks. |
| npm run build | Passed for API, admin and web on Next.js 16.4.6. Web rebuilt again after the checkout message fix. Configured local API endpoints, skipped environment validation for the build and observed sitemap fetch warnings. No deployed environment certification. |
| npm run type-check, npm run lint | Nine workspace checks and root ESLint passed. Final web build repeated TypeScript verification. |
| Listing edit Playwright | **7 of 7 passed** in Chromium against the production web build with mocked data. Covered locked fields, edits with and without re-review, image changes, validation, network recovery and navigation. |
| Wallet Playwright | **7 of 7 passed**, Chromium, one worker on production web. Mocked user, chat, credits, catalog and payment routes. Free and paid variants, one retry then manual recovery, history, upgrade, invoices and a 429 after Confirm & Pay. No money moved. |
| Native exports | Expo offline production exports passed after clearing caches on iOS (3,738 modules, 7.51 MB) and Android (3,743 modules, 7.53 MB). Both used one Metro worker. No signed builds or real-device testing. |
| Browser and accessibility | [12 integrated renders](evidence/post/render.json) and [four component widths](evidence/post/components.json). Zero reported axe violations in those states. [Both listing backdrops](evidence/post/backdrops.json) passed eight additional isolated checks. Full accessibility acceptance is open. |
| MongoDB | [Isolated database checks](DATABASE_AUDIT.md) passed on both connections and a local invoice replica set. No production reads. |
| npm run repo:gate | Passed in CI mode. The CI diff checks compare committed history. A separate disposable index covered current workspace package changes with repo:contracts and the staged guard. No real staging changes. |
| Governance | Five policy cases and local Danger passed. Zero JSCPD clones across 1,510 sources. The changed-file guard passed 80 sources. The absolute run failed with 382 size and 12 complexity findings. The [absolute debt comparison](evidence/post/budget-comparison.json) still blocks a zero lock. |
| npm audit | [Zero findings at all severities](evidence/post/npm-audit.json). Audit exited 0. npm ls verified the three updated dependency families. The [lock integrity check](SECURITY_AUDIT.md) passed. |

The sandbox initially blocked the architecture validator’s local IPC pipe. The rerun with IPC enabled passed. The invoice HTML template and stylesheet recombined exactly match the source at the base commit.

Warnings include Next.js React 18 deprecation, an ambiguous Tailwind duration, Mongoose return-document option deprecation, and test tooling warnings. Required GitHub checks exist but neither protected branch requires a positive review count. See [remote evidence](evidence/post/branch-protection.json). Remaining work includes staging delivery, full browser/device and assistive technology coverage, production resilience and debt removal.

## Original audit snapshot

13–14 December 2026 · `fix/msg91-whatsapp-otp-auth-integrity` · `77f9541542dc78e11f262e53e8bf89fdf7db32fc`

**Release blocked.** The following results cover the checked-out implementation. Only audit documentation, evidence, the inventory generator and its npm command changed. No functional remediation has been approved or tested.

| Command or scope | Result | Interpretation |
|---|---|---|
| npm ci --ignore-scripts --no-audit --no-fund | Pass | 2,684 packages installed. Lifecycle scripts were omitted. |
| npm run type-check | Pass | Nine workspaces after permission for tsx IPC |
| npm run lint | Pass | ESLint exited 0 |
| npm test, backend | 417 passed in 78 suites | Database connections and Redis disabled |
| npm test, core | 538 passed, 4 failed in 87 suites | One failing suite. Root command stopped. |
| npm test -w @esparex/apps-web | 525 passed in 94 files | Separate run |
| npm test -w @esparex/apps-admin | 111 passed in 15 files | Separate run |
| npm test -w @esparex/apps-mobile | 307 passed in 72 suites | Script uses forceExit. Open handles unverified. |
| Workspace total | 1,898 passed, 4 failed | Excludes Playwright |
| npm run build | Failed | Next.js 16.4.0 SecurityFatalError in Admin after library and API stages. Web build did not run. |
| Playwright tests/plans-purchase.spec.ts --project=chromium --workers=1 | Five failed attempts | Initial server used wrong Tailwind working directory. Correct workspace launch blocked by Next security check. Checkout behavior remains unverified. |
| Chromium isolated browse and dialog | Partial | [Six screenshots and measurements](UI_UX_AUDIT.md) |
| npm audit --json --fetch-retries=0 | Failed | 5 critical, 12 high, 76 moderate package entries |
| npm run guard:duplicate-code | Passed threshold | Three clones, 35 duplicated lines |
| node scripts/guard-pr-quality.js --absolute | Failed | 101 files exceed existing limits |
| npm run docs:inventory | Generated | 379 of 2,720 rows over requested budgets, including tests and tooling |
| CI=true npm run repo:gate | 100% final score | Initial run failed IPC, unregistered generator and context-list format. Registered docs:inventory and restored machine-readable list. CI mode skips branch protection and scopes some checks to branch changes. |

The host used Node 26.10.0 and npm 11.19.1. The installed Node 22 executable failed to load libsimdutf.34.dylib. The initial default-heap Jest attempt exhausted memory. Results above use NODE_OPTIONS=--max-old-space-size=6144, NODE_ENV=test, ALLOW_DB_CONNECT=false, ALLOW_REDIS=false and CI=true for the root retry. No assertions were relaxed. Re-run on a functioning Node 22 environment before release.

## F-20261213-12 · P1 · C-15 balance regression suite

`core/src/__tests__/domains/entitlements/postingBalance.contract.spec.ts:13` fixes the cycle at October 2026. Its wallet double at line 17 lacks updateOne. The live UTC month from `core/src/domains/entitlements/application/EntitlementWalletWriter.ts:64` made the fixture stale. `core/src/domains/boosts/application/services/AdSlotService.ts:107` requested a reset, then EntitlementWalletWriter.ts:150 threw “UserWallet_1.default.updateOne is not a function”. All four assertions were blocked. This demonstrates test nondeterminism. The actual posting balance calculation remains unconfirmed.

Freeze the clock for the current-cycle cases and exercise stale-cycle resets separately with a realistic writer double. Preserve exact agreement between payments and boosts, the zero clamp and no-write requirement. Verify at month/year boundaries and against an isolated database. A mock that simply accepts every write could conceal accidental credit resets.

## Checks and remaining evidence

The isolated 500/null response probe reproduced F-06. The actual shared schema rejected the dashboard fixture at 15 paths (F-13). Fresh guard exit codes follow.

- `npm run guard:form-input-zoom` exited 0
- `npm run guard:ui-architecture` exited 0
- `npm run guard:mapper-ownership` exited 0
- `npm run guard:validation-ssot` exited 0
- `npm run guard:shared-ssot` exited 0
- `npm run guard:auth-ssot` exited 0
- `npm run guard:typography-ssot` exited 0
- `npm run guard:design-token-adoption` exited 0
- `npm run guard:repository-ports` exited 0
- `npm run guard:env-contracts` exited 0
- `npm run contract:api` exited 0
- `npm run repo:contracts` exited 0

Live MongoDB integrity, production configuration, backups, provider delivery, role-by-role sessions, remote rulesets, native exports, screen readers, full browser journeys and load measurements remain unverified. Existing results do not support production certification or the zero-baseline lock.
