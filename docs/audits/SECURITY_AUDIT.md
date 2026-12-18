# Security Audit

## Dependency follow-up · 14 December 2026

The [installed lockfile scan](evidence/post/npm-audit.json) returned zero findings and exit 0 after [61 moderate entries](evidence/post/npm-audit-before-overrides.json). The trial used a clean, isolated install. The root manifest now selects glob 14.0.9, minimatch 11.0.13 for affected ranges and css-what 8.1.0. Older minimatch 3 consumers retain their callable API. No audit exclusions.

The existing postinstall adapts legacy glob callers in read-package-json, rimraf, test-exclude and Jest 29. Keep lifecycle scripts enabled. Recheck those adapters on upgrades. A second invocation, async and sync coverage discovery, callback-style cleanup on unmatched paths, package reading, license reporting, type checks, lint and mobile tests passed. A clean scan describes the installed dependency graph only.

## Earlier remediation review · 14 December 2026

**F-11 and F-15**. npm reports **0 critical, 0 high and 61 moderate** package entries after the dependency changes, down from 5, 12 and 76. [Intermediate audit JSON](evidence/post/npm-audit-before-overrides.json) and [original audit JSON](evidence/npm-audit.json) retain the comparison. The full audit still exits nonzero. Direct packages include Expo, React Native, lint, test, CLI and API documentation dependencies. Compatible npm updates removed 14 more entries from the first remediated scan. Of the 61 remaining entries, 51 suggest major-version changes, nine report no available fix and one reports an available fix for swagger-jsdoc. A targeted npm update left swagger-jsdoc at 6.3.0 with its pinned glob dependency. Review toolchain upgrades with their owners before changing major versions.

Next.js 16.4.6 built both apps. The dependency update also covers Mongoose 9.13.4, MongoDB, transport dependencies and Zod 4.6.7. The Zod migration preserves input defaults with prefault, uses the issues collection and retains form validation messages. A trial of image-size 1.2.1 restored one high advisory and was discarded. The final mobile export used image-size 2.3.0 with the existing postinstall compatibility script. The lockfile check now validates with npm ci dry-run without checking out a different lockfile. The final gate preserved the regenerated lock byte for byte.

**F-07 and F-16**. Wallet failures return generic messages. Structured logging retains operation, error class and correlation ID without copying raw exceptions. Tests inject a private message and check all three handlers. Render now defers the single OTP_PROVIDER key to the dashboard as documented. Staging provider delivery, deployed configuration and production exposure are unverified.

## Original audit snapshot

Snapshot: `77f9541542dc78e11f262e53e8bf89fdf7db32fc` · branch `fix/msg91-whatsapp-otp-auth-integrity` · 13 December 2026 (Asia/Kolkata).

## Verdict

Dependency security gate fails: fresh `npm audit --json --fetch-retries=0` exited 1 and reported **93 affected packages: 5 critical, 12 high and 76 moderate**. These are npm package-level audit counts, not 93 independent proven application exploits. Registry output includes transitive effects and development tooling. Actual exploitability, deployed versions and reachability require per-advisory review. No production exploit was attempted.

Historical August security-remediation claims do not establish current security status. Frozen earlier reports remain untouched. No dependencies were upgraded or audit-fix commands run.

## F-20261213-11 — Vulnerable locked dependency graph

- Classification: verified registry/lockfile finding; **P1 remediation priority**, critical advisory severity for five packages. A production P0 exploit is not established.
- Phase: security / Wave 0; all app/backend build and runtime consumers.
- Evidence: package-lock.json entries and exact line references in the table below; fresh npm audit output preserved at evidence/npm-audit.json.
- Existing behavior: installed locked graph matches affected package entries, including Next, Mongoose and MongoDB. Existing override floors do not guarantee current advisory safety.
- Expected: no unresolved critical/high applicable dependency advisories at release, or explicit reviewed applicability evidence and policy-approved handling.
- Root cause: dependency versions/overrides lag the advisory database; old closure evidence has become stale.
- Impact: potential confidentiality, integrity or availability risk varies by reachable feature, platform and environment. Windows cross-spawn advisories do not automatically apply to the local macOS execution path.
- Correction: triage direct/runtime dependencies first, then transitive/dev tooling; choose compatible patched versions; update the single lockfile only after approval. Do not blindly force a Zod major or platform SDK upgrade.
- Regression risks: Next/React routing and image behavior, Mongo transaction/query semantics, Zod contracts/RHF, native/Expo compatibility and build tooling.
- Acceptance: reproducible clean install, reviewed advisory applicability, no unresolved applicable critical/high findings, green contracts/typecheck/tests/build/E2E on supported Node 22 and native toolchains.
- Verification: fresh audit with full and production-only dependency scopes, package dependency paths, targeted framework/database/schema regressions, provider staging checks and deployment version confirmation.

## Source security review

F-07 verifies raw unexpected-error messages cross authenticated wallet response boundaries. F-06 verifies a null-response middleware failure. Authentication middleware, role ownership guards, CSRF/rate-limit middleware, signature verification and secret-scanning workflows exist; their mere presence does not certify every role/route or live configuration.

paymentVerifyController.ts:39 requires a mock order prefix and MOCK_PAYMENTS before acknowledging mock payment. It does not fulfill that order in this branch. This source is not evidence of a payment authorization bypass. Do not conduct live payment or OTP tests without isolated provider test configuration.

No runtime environment files or secret values were copied into reports. Database permissions, production TLS settings, token rotation, provider configuration and remote CodeQL/Dependabot closure were not verified. A Mongo URI string warning is not proof that a connection lacks TLS.

## Current affected package inventory

Versions and line references come from the lockfile; advisory links come from the fresh npm registry response. A package may have several advisories; the preserved JSON contains every via/effects/node entry. Fix availability is not an approved upgrade plan.

| Package | Severity | Locked versions | Lockfile lines | Direct according to npm | Advisory evidence |
|---|---|---|---|---|---|
| cross-spawn | critical | 7.0.6 | 20615 | False | [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m); [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh); [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) |
| mongodb | critical | 7.5.0, 7.7.0 | 31557, 31647 | True | [GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c); [GHSA-77w5-j825-v4qm](https://github.com/advisories/GHSA-77w5-j825-v4qm); [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) |
| mongoose | critical | 9.9.1 | 31616 | True | [GHSA-gg4r-jv3p-qx3c](https://github.com/advisories/GHSA-gg4r-jv3p-qx3c); [GHSA-pcrw-h46h-c93h](https://github.com/advisories/GHSA-pcrw-h46h-c93h); [GHSA-wr5m-5jph-8m96](https://github.com/advisories/GHSA-wr5m-5jph-8m96); [GHSA-8332-j7wj-wjw4](https://github.com/advisories/GHSA-8332-j7wj-wjw4); [GHSA-6972-9mcm-vhwj](https://github.com/advisories/GHSA-6972-9mcm-vhwj); [GHSA-25v4-hrwm-qj9f](https://github.com/advisories/GHSA-25v4-hrwm-qj9f); [GHSA-xfcm-rmv3-crmq](https://github.com/advisories/GHSA-xfcm-rmv3-crmq); [GHSA-5554-xpxf-j3jr](https://github.com/advisories/GHSA-5554-xpxf-j3jr) |
| next | critical | 16.4.0 | 32224 | True | [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw); [GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r); [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr); [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h); [GHSA-vc7v-qv4w-wrv8](https://github.com/advisories/GHSA-vc7v-qv4w-wrv8); [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2); [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2); [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385); [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj); [GHSA-vvgp-ww4w-46vf](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) |
| websocket-driver | critical | 0.7.5 | 40205 | False | [GHSA-c4gv-fww2-jp3r](https://github.com/advisories/GHSA-c4gv-fww2-jp3r); [GHSA-v36f-rjg3-3v46](https://github.com/advisories/GHSA-v36f-rjg3-3v46); [GHSA-9g4r-f5gq-qjrr](https://github.com/advisories/GHSA-9g4r-f5gq-qjrr); [GHSA-7487-9gcw-9w8w](https://github.com/advisories/GHSA-7487-9gcw-9w8w); [GHSA-v674-7268-hvqh](https://github.com/advisories/GHSA-v674-7268-hvqh); [GHSA-j7r2-xppq-m353](https://github.com/advisories/GHSA-j7r2-xppq-m353); [GHSA-mxfr-rg9v-vp3c](https://github.com/advisories/GHSA-mxfr-rg9v-vp3c); [GHSA-pgmr-8h6h-x8vv](https://github.com/advisories/GHSA-pgmr-8h6h-x8vv) |
| body-parser | high | 2.3.0 | 17966 | False | [GHSA-27r3-jxmh-p828](https://github.com/advisories/GHSA-27r3-jxmh-p828) |
| engine.io | high | 6.6.11 | 21877 | False | [GHSA-v775-f652-7rv6](https://github.com/advisories/GHSA-v775-f652-7rv6); [GHSA-c8pq-854x-25q2](https://github.com/advisories/GHSA-c8pq-854x-25q2) |
| engine.io-client | high | 6.6.7 | 21897 | False | Transitive effect: ws |
| follow-redirects | high | 1.16.1 | 23860 | False | [GHSA-mrwp-f3q8-3g9p](https://github.com/advisories/GHSA-mrwp-f3q8-3g9p) |
| multer | high | 2.4.0 | 31808 | True | [GHSA-q7qp-rjg7-q26m](https://github.com/advisories/GHSA-q7qp-rjg7-q26m) |
| node-forge | high | 1.4.0 | 32425 | False | [GHSA-4642-5mcj-2rqw](https://github.com/advisories/GHSA-4642-5mcj-2rqw); [GHSA-6wvx-3r32-xmcg](https://github.com/advisories/GHSA-6wvx-3r32-xmcg); [GHSA-525v-9gp9-w22h](https://github.com/advisories/GHSA-525v-9gp9-w22h); [GHSA-7wch-p9px-956x](https://github.com/advisories/GHSA-7wch-p9px-956x); [GHSA-h6cr-wjv9-3cpp](https://github.com/advisories/GHSA-h6cr-wjv9-3cpp); [GHSA-4487-j8r4-4g2f](https://github.com/advisories/GHSA-4487-j8r4-4g2f); [GHSA-5cwg-6vw7-rj6p](https://github.com/advisories/GHSA-5cwg-6vw7-rj6p); [GHSA-jc66-7q78-782g](https://github.com/advisories/GHSA-jc66-7q78-782g); [GHSA-8hrf-8g6f-7xwp](https://github.com/advisories/GHSA-8hrf-8g6f-7xwp); [GHSA-hqq3-7jhf-c5jx](https://github.com/advisories/GHSA-hqq3-7jhf-c5jx); [GHSA-5x38-2vff-x55p](https://github.com/advisories/GHSA-5x38-2vff-x55p); [GHSA-9wg5-mj3p-v49q](https://github.com/advisories/GHSA-9wg5-mj3p-v49q); [GHSA-2vgq-wchc-25w7](https://github.com/advisories/GHSA-2vgq-wchc-25w7); [GHSA-h46v-rmh6-fq4f](https://github.com/advisories/GHSA-h46v-rmh6-fq4f); [GHSA-6qrw-m8cv-hcxf](https://github.com/advisories/GHSA-6qrw-m8cv-hcxf); [GHSA-6889-vf6x-f3g5](https://github.com/advisories/GHSA-6889-vf6x-f3g5); [GHSA-w4xr-hqv8-ch44](https://github.com/advisories/GHSA-w4xr-hqv8-ch44); [GHSA-j8rw-jp99-435v](https://github.com/advisories/GHSA-j8rw-jp99-435v); [GHSA-6cv4-p8m7-4r25](https://github.com/advisories/GHSA-6cv4-p8m7-4r25); [GHSA-2g46-22mc-6gwp](https://github.com/advisories/GHSA-2g46-22mc-6gwp); [GHSA-w73w-hhm4-q25p](https://github.com/advisories/GHSA-w73w-hhm4-q25p); [GHSA-rhr8-3pm8-cq29](https://github.com/advisories/GHSA-rhr8-3pm8-cq29) |
| re2js | high | 2.8.6 | 34290 | False | [GHSA-gg6h-894w-4m9c](https://github.com/advisories/GHSA-gg6h-894w-4m9c) |
| socket.io-adapter | high | 2.5.8 | 37123 | False | Transitive effect: ws |
| tar | high | 7.5.22 | 38237 | False | [GHSA-25mm-r35j-6hgm](https://github.com/advisories/GHSA-25mm-r35j-6hgm); [GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4); [GHSA-jmj2-9c5q-vw73](https://github.com/advisories/GHSA-jmj2-9c5q-vw73); [GHSA-hqgx-p3r3-2cfg](https://github.com/advisories/GHSA-hqgx-p3r3-2cfg); [GHSA-gvrf-jx37-rjv5](https://github.com/advisories/GHSA-gvrf-jx37-rjv5); [GHSA-6wwr-g865-f46r](https://github.com/advisories/GHSA-6wwr-g865-f46r); [GHSA-4pf9-5fpx-xmr6](https://github.com/advisories/GHSA-4pf9-5fpx-xmr6); [GHSA-3wwj-8j6r-q339](https://github.com/advisories/GHSA-3wwj-8j6r-q339); [GHSA-98v3-7xjr-fg83](https://github.com/advisories/GHSA-98v3-7xjr-fg83); [GHSA-wpwg-r92p-fjjh](https://github.com/advisories/GHSA-wpwg-r92p-fjjh); [GHSA-rgjp-p5j7-w36x](https://github.com/advisories/GHSA-rgjp-p5j7-w36x); [GHSA-qv2w-fc3h-pm27](https://github.com/advisories/GHSA-qv2w-fc3h-pm27); [GHSA-p96f-8xj2-g85p](https://github.com/advisories/GHSA-p96f-8xj2-g85p); [GHSA-mpg7-vg3p-wc3m](https://github.com/advisories/GHSA-mpg7-vg3p-wc3m); [GHSA-ffhw-4r4q-5cwv](https://github.com/advisories/GHSA-ffhw-4r4q-5cwv); [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp); [GHSA-72fp-85cc-g945](https://github.com/advisories/GHSA-72fp-85cc-g945); [GHSA-ph3c-p786-j4rp](https://github.com/advisories/GHSA-ph3c-p786-j4rp); [GHSA-xm6h-2993-3ch9](https://github.com/advisories/GHSA-xm6h-2993-3ch9); [GHSA-9hmx-4f52-v64x](https://github.com/advisories/GHSA-9hmx-4f52-v64x); [GHSA-9239-v992-p74f](https://github.com/advisories/GHSA-9239-v992-p74f); [GHSA-5qxq-cgm8-6j7r](https://github.com/advisories/GHSA-5qxq-cgm8-6j7r); [GHSA-343g-5v7x-x325](https://github.com/advisories/GHSA-343g-5v7x-x325) |
| undici | high | 6.29.0 | 39353 | False | [GHSA-4qv8-2p9j-2685](https://github.com/advisories/GHSA-4qv8-2p9j-2685); [GHSA-xjj6-f33q-929c](https://github.com/advisories/GHSA-xjj6-f33q-929c); [GHSA-2m5v-pch6-74hx](https://github.com/advisories/GHSA-2m5v-pch6-74hx); [GHSA-qrxm-fqhp-jwvm](https://github.com/advisories/GHSA-qrxm-fqhp-jwvm); [GHSA-9fm3-97px-rjf6](https://github.com/advisories/GHSA-9fm3-97px-rjf6) |
| ws | high | 8.22.0 | 40651 | False | [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) |
| zod | high | 3.25.76, 4.6.5 | 29256, 40847 | True | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) |
| @expo/cli | moderate | 0.22.28 | 6190 | False | Transitive effect: @expo/config, @expo/config-plugins, @expo/metro-config, @expo/prebuild-config, @react-native/dev-middleware, cacache, glob, tempy |
| @expo/config | moderate | 10.0.11 | 6950 | False | Transitive effect: @expo/config-plugins, glob, sucrase |
| @expo/config-plugins | moderate | 9.0.17 | 6971 | False | Transitive effect: glob |
| @expo/metro-config | moderate | 0.19.12 | 7531 | False | Transitive effect: @expo/config, glob |
| @expo/prebuild-config | moderate | 8.2.0 | 8255 | False | Transitive effect: @expo/config, @expo/config-plugins |
| @jest/core | moderate | 29.7.0, 30.5.2 | 10140, 26814 | False | Transitive effect: @jest/reporters, @jest/transform, @jest/transform, jest-config, jest-resolve-dependencies, jest-resolve-dependencies, jest-runner, jest-runtime, jest-snapshot, jest-snapshot |
| @jest/expect | moderate | 29.7.0, 30.5.2 | 10261, 19567, 26893 | False | Transitive effect: jest-snapshot, jest-snapshot |
| @jest/globals | moderate | 29.7.0, 30.5.2 | 10316, 19615, 26938 | False | Transitive effect: @jest/expect, @jest/expect |
| @jest/reporters | moderate | 29.7.0, 30.5.2 | 10362, 26954 | False | Transitive effect: @jest/transform, @jest/transform, glob |
| @jest/transform | moderate | 29.7.0, 30.5.2 | 10482, 19696, 27093, 34843 | False | Transitive effect: babel-plugin-istanbul, babel-plugin-istanbul |
| @react-native/babel-plugin-codegen | moderate | 0.76.9 | 12970 | False | Transitive effect: @react-native/codegen |
| @react-native/babel-preset | moderate | 0.76.9 | 12982 | False | Transitive effect: @react-native/babel-plugin-codegen |
| @react-native/codegen | moderate | 0.76.9 | 13041 | False | Transitive effect: glob, jscodeshift |
| @react-native/community-cli-plugin | moderate | 0.76.9 | 13195 | False | Transitive effect: @react-native/dev-middleware, @react-native/metro-babel-transformer |
| @react-native/dev-middleware | moderate | 0.76.9 | 13234 | False | Transitive effect: chromium-edge-launcher |
| @react-native/metro-babel-transformer | moderate | 0.76.9 | 13365 | False | Transitive effect: @react-native/babel-preset |
| @testing-library/react-native | moderate | 12.5.0 | 593 | True | Transitive effect: jest |
| @typescript-eslint/eslint-plugin | moderate | 8.71.1 | 15889 | True | Transitive effect: @typescript-eslint/type-utils, @typescript-eslint/utils |
| @typescript-eslint/parser | moderate | 8.71.1 | 15917 | True | Transitive effect: @typescript-eslint/typescript-estree |
| @typescript-eslint/type-utils | moderate | 8.71.1 | 15995 | False | Transitive effect: @typescript-eslint/typescript-estree, @typescript-eslint/utils |
| @typescript-eslint/typescript-estree | moderate | 8.71.1 | 16032 | False | Transitive effect: minimatch |
| @typescript-eslint/utils | moderate | 8.71.1 | 16059 | False | Transitive effect: @typescript-eslint/typescript-estree |
| @vitest/mocker | moderate | 4.1.11 | 16480 | False | [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8); [GHSA-xp26-3454-mjgp](https://github.com/advisories/GHSA-xp26-3454-mjgp) |
| babel-jest | moderate | 29.7.0, 30.5.2 | 17613, 19776, 27179, 34922 | False | Transitive effect: @jest/transform, @jest/transform, babel-plugin-istanbul, babel-plugin-istanbul |
| babel-plugin-istanbul | moderate | 6.1.1, 8.0.0 | 17635, 19799, 27201, 34943 | False | Transitive effect: test-exclude, test-exclude |
| babel-preset-expo | moderate | 12.0.12 | 17766 | False | Transitive effect: @react-native/babel-preset |
| cacache | moderate | 18.0.4 | 18234 | False | Transitive effect: glob |
| chromium-edge-launcher | moderate | 0.2.0 | 18671 | False | Transitive effect: rimraf |
| create-jest | moderate | 29.7.0 | 19508 | False | Transitive effect: jest-config |
| css-select | moderate | 5.2.2 | 20654 | False | Transitive effect: css-what |
| css-what | moderate | 6.2.2 | 20750 | False | [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4); [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942); [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) |
| del | moderate | 6.1.1 | 21262 | False | Transitive effect: rimraf |
| eslint | moderate | 8.57.1 | 768 | True | Transitive effect: file-entry-cache |
| expo | moderate | 52.0.49 | 22808 | True | Transitive effect: @expo/cli, @expo/config, @expo/config-plugins, @expo/metro-config, babel-preset-expo, expo-asset, expo-constants |
| expo-asset | moderate | 11.0.5 | 22866 | True | Transitive effect: expo-constants |
| expo-constants | moderate | 17.0.8 | 22883 | False | Transitive effect: @expo/config |
| expo-notifications | moderate | 0.29.14 | 23020 | True | Transitive effect: expo-constants |
| expo-splash-screen | moderate | 0.29.24 | 23049 | True | Transitive effect: @expo/prebuild-config |
| fast-uri | moderate | 3.1.8 | 23258 | False | [GHSA-w74x-v6f9-j3xg](https://github.com/advisories/GHSA-w74x-v6f9-j3xg); [GHSA-xhq7-xmqj-769h](https://github.com/advisories/GHSA-xhq7-xmqj-769h); [GHSA-wjr9-j795-jxcr](https://github.com/advisories/GHSA-wjr9-j795-jxcr); [GHSA-333x-w4r6-6crp](https://github.com/advisories/GHSA-333x-w4r6-6crp) |
| fast-xml-parser | moderate | 5.11.2 | 23291 | False | [GHSA-474x-hrwr-fgx4](https://github.com/advisories/GHSA-474x-hrwr-fgx4); [GHSA-7cfw-w2rf-f3jc](https://github.com/advisories/GHSA-7cfw-w2rf-f3jc) |
| file-entry-cache | moderate | 6.0.1 | 1410 | False | Transitive effect: flat-cache |
| flat-cache | moderate | 3.2.0 | 1436 | False | Transitive effect: rimraf |
| glob | moderate | 10.5.0, 11.1.0, 13.0.6, 7.2.3 | 6457, 7057, 7243, 7639, 13086, 18301, 19909, 24364, 27346, 35037, 35566, 36177, 38030, 38309, 38489 | False | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4); [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c); [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| ip-address | moderate | 10.7.3 | 25363 | False | [GHSA-rxp7-6hxx-x8q5](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5) |
| jest | moderate | 29.7.0, 30.5.2 | 26221, 27411 | True | Transitive effect: @jest/core, jest-cli |
| jest-circus | moderate | 29.7.0, 30.5.2 | 19950, 26263, 27455 | False | Transitive effect: @jest/expect, @jest/expect, jest-runtime, jest-snapshot, jest-snapshot |
| jest-cli | moderate | 29.7.0, 30.5.2 | 26295, 27488 | False | Transitive effect: @jest/core, create-jest, jest-config |
| jest-config | moderate | 29.7.0, 30.5.2 | 19983, 26418, 27523 | False | Transitive effect: babel-jest, babel-jest, glob, jest-circus, jest-runner |
| jest-expo | moderate | 52.0.6 | 26763 | True | Transitive effect: @expo/config, @jest/globals, babel-jest, jest-snapshot, jest-watch-typeahead |
| jest-resolve-dependencies | moderate | 29.7.0, 30.5.2 | 27762, 28446 | False | Transitive effect: jest-snapshot, jest-snapshot |
| jest-runner | moderate | 29.7.0, 30.5.2 | 20228, 27777, 28460 | False | Transitive effect: @jest/transform, @jest/transform, jest-runtime |
| jest-runtime | moderate | 29.7.0, 30.5.2 | 20262, 27811, 28494 | False | Transitive effect: @jest/globals, @jest/globals, @jest/transform, @jest/transform, glob, jest-snapshot, jest-snapshot |
| jest-snapshot | moderate | 29.7.0, 30.5.2 | 20297, 27846, 28536 | False | Transitive effect: @jest/transform, @jest/transform |
| jest-watch-typeahead | moderate | 2.2.1 | 27915 | False | Transitive effect: jest |
| jscodeshift | moderate | 0.14.0 | 28765 | False | Transitive effect: temp |
| license-checker | moderate | 25.0.1 | 29303 | True | Transitive effect: read-installed |
| lucide-react-native | moderate | 1.52.0 | 30111 | True | Transitive effect: react-native-svg |
| minimatch | moderate | 10.2.6, 9.0.9 | 6499, 7099, 7285, 7669, 18343, 31253, 38511 | False | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249); [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |
| nodemailer | moderate | 10.0.15 | 2284, 2392 | True | [GHSA-8c8m-p3m8-cjg8](https://github.com/advisories/GHSA-8c8m-p3m8-cjg8); [GHSA-m943-m63m-w62w](https://github.com/advisories/GHSA-m943-m63m-w62w); [GHSA-85x2-q946-cp5h](https://github.com/advisories/GHSA-85x2-q946-cp5h) |
| nodemon | moderate | 3.1.14 | 32477 | True | Transitive effect: minimatch |
| qs | moderate | 6.16.0 | 34151 | False | [GHSA-6pq8-jhm2-2vcw](https://github.com/advisories/GHSA-6pq8-jhm2-2vcw) |
| react-native | moderate | 0.76.9 | 34374 | True | Transitive effect: @react-native/codegen, @react-native/community-cli-plugin, babel-jest, glob |
| react-native-svg | moderate | 15.15.5, 15.8.0 | 1846, 34784 | True | Transitive effect: css-select |
| read-installed | moderate | 4.0.3 | 35523 | False | Transitive effect: read-package-json |
| read-package-json | moderate | 2.1.2 | 35552 | False | Transitive effect: glob |
| rimraf | moderate | 2.6.3, 3.0.2 | 36161, 38342 | False | Transitive effect: glob |
| sanitize-html | moderate | 2.18.0 | 36451 | True | [GHSA-c9rx-x947-fp3h](https://github.com/advisories/GHSA-c9rx-x947-fp3h) |
| sucrase | moderate | 3.35.0 | 7333 | False | Transitive effect: glob |
| swagger-jsdoc | moderate | 6.3.0 | 37989 | True | Transitive effect: glob |
| temp | moderate | 0.8.4 | 38288 | False | Transitive effect: rimraf |
| tempy | moderate | 0.7.1 | 38355 | False | Transitive effect: del |
| terser | moderate | 5.51.2 | 38402 | False | [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) |
| test-exclude | moderate | 6.0.0, 7.0.2 | 20536, 28199, 35303, 38426 | False | Transitive effect: glob, glob, minimatch |
| ts-jest | moderate | 29.4.14 | 38843 | True | Transitive effect: jest |
| typescript-eslint | moderate | 8.71.1 | 39245 | True | Transitive effect: @typescript-eslint/eslint-plugin, @typescript-eslint/parser, @typescript-eslint/typescript-estree, @typescript-eslint/utils |
| vitest | moderate | 4.1.11 | 39889 | True | Transitive effect: @vitest/mocker |

## F-20261213-15 · P0 · Production build blocked

The locked Next.js 16.4.0 at `package-lock.json:32224` raised SecurityFatalError in the Admin stage of npm run build. Both development servers also stopped on the framework security check. This verifies a release blocker. It does not establish a production compromise. The root build stops before Web. Prioritize the Next.js portion of F-11, retain the security check, review compatibility of the patched framework with React and routing, and require both builds, the full browser suite and a fresh advisory scan before closure. Roll back the candidate dependency changes if compatibility tests fail. Keep release blocked until a safe build passes.
