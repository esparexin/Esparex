# UI and accessibility audit

## P1–P5 results · 16 December 2026

**F-05 closed on 16 December 2026.** All 308 outstanding files now pass. The absolute guard reviewed 3,389 sources and found zero size or complexity violations. The [per-file comparison](evidence/post/size-verification.json) retains the original inventory and records all 382 resolutions. See the [batch ledger](../tracking/engineering-action-register.md) for the checks and repairs.

The extraction retained JSX controls and their keyboard, focus, label and ARIA attributes in the structural comparison across 4,979 tags. Live and cached location results use one renderer with their original ID formats. The two Chromium flows passed 14 checks. These checks cannot establish screen-reader announcements, full focus traversal, touch behavior or WCAG 2.2 AA compliance. Manual assistive-technology and device testing remain open.

## Historical size verification · 15 December 2026

**Scope and impact.** Reviewed the six public information routes, the search and services loaders and the existing listing navigation callback. The page extractions retain the single responsive tree, headings, controls, metadata and static content. No new interactive pattern or viewport branch was introduced.

**Keyboard, focus and ARIA.** The changes preserve control order, link targets, labels, disclosure markup, focus attributes and existing handlers. The search and services loaders leave each page's heading, skeleton and BrowseAds subtree in place. No new focus-management defect was identified by the structural checks.

**Verification and limits.** The production body markup for about, contact, FAQ, privacy, safety tips and terms matched the saved pre-extraction bodies exactly after removing runtime scripts and retaining JSON-LD. Seven Chromium listing tests and seven purchase tests passed. This comparison covers rendered structure only. Physical touch, manual keyboard traversal, focus restoration and screen-reader output on real devices remain unverified. WCAG 2.2 AA acceptance remains open.

## Listing backdrop follow-up · 14 December 2026

Both inert decorative shells had no controls or keyboard handlers. React 18 dropped boolean inert on render, leaving decorative headings and landmarks exposed. The shared owner now sets the DOM property on mount and marks the subtree aria-hidden, while the wizard remains a sibling. Both variants reuse the business listing shell’s semantic color tokens and retain their search text.

[Eight isolated Chromium checks](evidence/post/backdrops.json) verified the inert property, aria-hidden, first Tab reaching an adjacent test button, zero horizontal overflow and zero axe findings at 320, 390, 768 and 1366 px. The fixture did not exercise the full wizard, real assistive technology or device touch. Manual WCAG and screen-reader acceptance remains open.

## Remediation review · 14 December 2026

**F-14 verified in Chromium**. Clear Filters and Notify Me are 44px high at 320 and 390px, and retain 36px desktop height at 768 and 1366px. No horizontal overflow occurred. The settled [component measurements](evidence/post/components.json) show a 16px mobile input, first Tab on Clear Filters, Enter opening the dialog, focus containment during Tab and Shift+Tab and focus restoration on Escape. No axe violations were reported for the tested components. [Mobile browse](evidence/post/browse-390.png) and [dialog](evidence/post/dialog-390.png).

Integrated checks identified low contrast on the footer badge (4.26), search breadcrumb and description (4.46), and admin error dismissal (3.76). The fixes use the existing link and secondary text tokens and inherit the canonical destructive color. [Production render results](evidence/post/render.json) show HTTP 200, zero overflow and zero reported axe violations on home, search and admin login at 320, 390, 768 and 1366px. [Home](evidence/post/home-390.png), [search](evidence/post/search-390.png), [admin](evidence/post/admin-390.png).

These are loopback renders with an unavailable live API. The admin view includes its fallback state. Remaining small controls, authenticated pages, native touch behavior, screen readers, full keyboard coverage and WCAG conformance are not certified. The original captures below remain historical.

## Original audit snapshot

14 December 2026 · 77f9541542dc78e11f262e53e8bf89fdf7db32fc

**Partial verification.** Next.js stopped both workspace development servers on its dependency security check. The original root launch also missed the Web Tailwind config. Its error page captures were discarded. Full Web and Admin pages, real account data, native devices, screen readers and production performance remain unverified.

## Rendered evidence

Chromium loaded the real BrowseEmptyState with a query and one active filter, plus a controlled test of the shared Radix DialogContent and Input. The isolated harness supplied the opener, title, label and callbacks. It used the Web Tailwind config, globals and generated token CSS. The Next font loader, routing, API and production providers were absent. Use these measurements for the tested components only.

| Viewport | Browse state | Dialog | Input | Overflow | Keyboard |
|---|---|---|---|---|---|
| 390 × 700 | [Screenshot](evidence/browse-390.png) | [Screenshot](evidence/dialog-390.png) | 16px | 0px | pass |
| 768 × 700 | [Screenshot](evidence/browse-768.png) | [Screenshot](evidence/dialog-768.png) | 14px | 0px | pass |
| 1366 × 700 | [Screenshot](evidence/browse-1366.png) | [Screenshot](evidence/dialog-1366.png) | 14px | 0px | pass |

[Measurements and axe selectors](evidence/components.json). First Tab reached Clear Filters. Enter on the focused opener moved focus to the input. Two Tabs and Shift+Tab stayed inside the dialog. Escape restored the opener. Shared portal/focus ownership is visible at `packages/ui/src/feedback/Dialog.tsx:151`. The mobile input met 16px. Dialog axe scans returned no violations in this fixture. Axe flagged contrast on the browse heading, description and both actions. Treat this as a candidate pending a settled animation and loaded Geist on the integrated page. The initial scan began during the fade-in defined at `packages/ui/src/feedback/EmptyState.tsx:30`.

**F-20261213-14 · P2 · Web discovery.** `apps/web/src/components/user/BrowseEmptyState.tsx:40` and line 50 set h-9. At 390px, Clear Filters measured 95 × 36 and Notify Me measured 105 × 36. Both miss the internal 44px minimum. This alone does not establish a WCAG failure. Increase the mobile hit area on the existing buttons, preserve desktop density and verify wrapping at 320–390px, keyboard focus and touch activation. The regression risk is action-row wrapping.

## Remaining acceptance

Run the integrated accessibility suite after the framework dependency is cleared. Verify screen-reader names, error announcements, real touch and mouse, orientation, keyboard dismissal, modal stacking, authenticated states, destructive confirmations and empty/loading/error/success flows on Web, Admin and native. Check VoiceOver, TalkBack and supported desktop readers. No WCAG AA certification is issued. The current focus test accepts a focus-removal class at `apps/web/tests/a11y-wcag-suite.spec.ts:50`, and line 67 permits zero accordions. Require a visible indicator and expected fixture controls before treating those tests as acceptance evidence.
