---
name: esparex-ui-ux
description: Use for Esparex Web, Admin and Expo product design, implementation, screenshot critique and usability testing. Covers marketplace journeys, imagery, hierarchy, shared components, accessibility and physical-device verification.
---

# Design around the marketplace decision

Follow [policy](../../../AGENTS.md) and the [engineering skill](../esparex_engineering_stack/SKILL.md). Name the actor, entry point, decision, success signal and way back. Run the journey before editing. Capture the first viewport and the hardest interaction with realistic isolated data.
- Read the screenshot at phone size. What draws attention first? Can a buyer identify the item, judge fit and price, and act? Can a seller see what remains? Record the specific interruption and its cost in taps, scrolling, lost context or uncertainty.
- Compare with an adjacent Esparex screen. Match its density, brand, light and dark themes and interaction patterns. Choose a scan, comparison, detail or task layout from actual content and frequency of use. Sketch a simpler composition using existing parts. Predict a visible or behavioral improvement and a guard against loss, such as exposing more results while keeping active filters discoverable.

## Choose the owner before styling

Trace public exports, callers and tests in [architecture](../../../ARCHITECTURE.md) and the [registry](../../governance/CANONICAL_OWNERSHIP_REGISTRY.json). Extend the existing owner within [source limits](../../../scripts/policy/source-limits.cjs). Never fork a primitive or theme.
- `packages/design-tokens` owns semantic colors, Plus Jakarta Sans via `--font-primary`, discrete type and leading, 4px spacing, radii and motion. Regenerate Web and Admin CSS from source. Keep native values concrete. Reject raw palettes and token overrides.
- `packages/ui` owns domain-free web and Admin primitives, shells and overlays. New components require two consuming apps. `packages/mobile-ui` owns native primitives and token bindings. Keep routing, queries, listing composition and journey state in their application owners.
- `shared` owns reusable pure formatters and utilities. `packages/contracts` owns DTOs, schemas, constants and permissions. Consume core-computed display fields and eligibility. Preserve INR formatting, trust and sponsorship disclosures, server authorization and seller privacy.
- Follow the typed client through contract validation, core policy and cache updates. Map field errors, permission denial, offline, throttling and stale responses. Preserve idempotency on retry. Reconcile uncertain writes with the server before reporting success or changing balances.
- Use Tailwind in Web and Admin and CSS Modules for custom Web styles. Keep selectors local. Extend generated themes and shared motion, durations and native bindings at source. Animate transform or opacity for state changes, avoid layout shifts and provide reduced-motion equivalents.

## Compose from the smallest screen

- Give PageShell or the route’s existing layout sole control of bounds and safe padding. Start with content order at 320px. Expand into columns when comparison benefits. Render one responsive instance using CSS breakpoints. Keep hidden content inert and reserve viewport JS for runtime geometry or backdrop dismissal.
- Use intrinsic Grid tracks, minmax, flexible wrapping, logical properties and min-width zero where content must shrink. Check zoom, enlarged text, long translations and narrow containers. Fix overflow at its source.
- Let the document scroll vertically. In bounded sheets and workspaces use one active scroll region with min-height zero and overflow-y auto. Budget dynamic viewport height for sticky controls and safe insets. Test the last action, focus visibility, scroll restoration and absence of scroll chaining or horizontal drift.
- Let photography, aligned price and model, and restrained brand color establish identity. Use spacing and type to group related facts, dividers for scanning and surfaces for independent objects. Remove nested panels, ornamental gradients, repeated headings, icon tiles and badges that add no decision information.
- Inventory each control by outcome. Keep one dominant next action per decision, allow browsing without a CTA, and merge duplicate destinations. Make the item link obvious and save independently operable. Never nest controls. Keep labels for unfamiliar actions and accessible names for every icon button.
- In BrowseListingsView and BrowseResultsPanel reuse AdCardGrid or AdCardList. Align comparable fields across items. Show the differentiator early, such as storage and condition, part compatibility or repair coverage. Keep location and trust legible. Test long names, missing facts and large prices together.
- Reserve stable media geometry. Inspect portrait, landscape, square, low-resolution and failed images. Contain parts when cropping hides connectors or damage. Use cover only when the subject survives. Preserve aspect ratio, supply responsive sources, useful alt text and a quiet fallback with identical bounds.
- Compare the thumbnail against the source. Check edges, center and save-button occlusion with representative seller photos. A placeholder tests fallback only. When location is missing, avoid spending scarce space on a clipped fallback label.
- On detail, let buyers inspect the uncropped original, navigate images by controls and swipe, zoom and return to the same image. Keep overlays off evidence. Confirm the eligible contact action stays reachable without obscuring content.
- Keep search, applied constraints, sort and scroll on return. Show the effect of Apply, distinguish pending edits from committed filters and provide a direct way to undo. Empty results should offer a relevant adjustment without discarding the query.
- For example, after setting a budget, verify the range is identifiable without reopening the drawer. Wait for the URL, request and results to agree. Check that pagination resets, the query survives and clearing only the range works. Distinguish loaded results from totals and retry without losing earlier items.
- For selling, reuse ListingModalLayout and useListingImages. Preserve drafts, previews and step errors through Back, failed upload and retry. Confirm destructive resets. For Admin, prioritize dense DataTable rows, aligned numbers, shared filters, visible sort and pagination, and reachable row actions.

## Make interaction dependable

- Test first visits with consent and navigation visible. Check one-handed reach, safe areas, sticky bars, platform gestures, native sheets and keyboard avoidance. Preserve pinch zoom, web input text of at least 16px and hit areas of at least 44×44 CSS px or native dp. Trim surrounding chrome before shrinking targets.
- Reuse the shared useVisualViewport writer and Sheet keyboard offset. On Expo use AppModalSheet, native insets and keyboard avoidance once per surface. Test Android Back, iOS dismissal, focused-field reveal, font scaling and list position after keyboard close.
- Use semantic action tokens for interactive emphasis and success for verified outcomes. Check default, hover, focus-visible, pressed, selected, disabled, pending, empty, denied, failure, retry and confirmed success. Respect reduced motion. Prevent duplicate submissions and retain input on failure.
- Use semantic controls and native roles, labels and state. Associate instructions and errors, focus the first invalid field and announce status. Expose checked, selected and expanded states. Test Tab in both directions, visible unobscured focus, Enter, Space, Escape and applicable arrow, Home and End keys.
- Use shared Dialog, Sheet or Drawer with DialogPortal to document.body, Z_INDEX tokens, accessible title and modal semantics. Trap focus, block background input, dismiss with Escape and restore trigger focus. Test scrolling and dismissal with the keyboard open.

## Prove the improvement

- Repeat the baseline with identical data, viewport and scroll position. Inspect paired screenshots at actual size for scan order, image fidelity, alignment, contrast, clipping, overlap and wasted space. Count visible useful items and actions to completion. Reject gains that hide information or impair recovery.
- Use existing Chromium, WebKit and axe Playwright journeys at 320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440 and 1920 CSS px and the iPhone 13 Mini profile. Exercise touch, mouse and keyboard through completion, Back and failure recovery. Retain an owner test and journey regression for demonstrated defects.
- Repeat on physical iOS and Android where affected. Record device, OS, browser or app build and observed results for touch, keyboard, rotation, gestures and relevant VoiceOver or TalkBack flows. Verify desktop screen readers such as NVDA or JAWS where applicable. Report inaccessible devices as untested. Emulation cannot close that gap.
- Verify WCAG 2.2 AA, reflow, non-color cues, 4.5:1 normal text and 3:1 large text and essential graphics. Require zero serious or critical axe findings. Measure on low-end hardware with stable catalog skeletons, LCP below 2.5s, CLS below 0.1 and suggestions under 500ms.
- Report route, fixture, evidence, observed cause, owner, change, retest, accessibility and remaining gaps. In Regression Rows name each affected check with PASS or SKIP(reason) and surface failures explicitly. Separate measured results from design judgments. Source review alone cannot establish visual quality or usability.
