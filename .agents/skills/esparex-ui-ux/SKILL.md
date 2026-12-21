---
name: esparex-ui-ux
description: Use for Esparex Web, Admin and native UI implementation or review. Covers product workflows, design tokens, accessible interactions, responsiveness and browser verification.
---

# Esparex UI and experience review

Use [AGENTS.md](../../../AGENTS.md) for policy and the [engineering skill](../esparex_engineering_stack/SKILL.md) for data flow. Before editing, trace the user's primary task, existing components and success criteria. Audit keyboard, focus, semantics, screen reader and mobile behavior on the affected screen.

## Component and layout checklist

- Shape hierarchy around the marketplace task. Avoid generic card grids, decorative icons and repeated controls.
- Extend `@esparex/ui` or `@esparex/mobile-ui`. Consume semantic or component tokens from the shared design system. Use primary and action tokens for actions and success tokens for verification. Avoid raw colors, local palettes, arbitrary spacing and inline overrides.
- Use Geist through `--font-primary`, the discrete typography and line-height scale and the 4px spacing grid. Give one shell ownership of width and safe padding. Remove redundant labels, nested cards and competing primary actions.
- Render one responsive instance. Use CSS breakpoints for layout. Reserve viewport JS for dynamic canvas sizing or backdrop dismissal. Keep hidden subtrees inert. Preserve pinch zoom and mobile input sizes of at least 16px, for example `text-base md:text-sm`.
- Web listings use existing cards and canonical display fields, trust badges and a clear action. Preserve wizard state and visible step errors. Admin tables use shared filters, clear sorting, pagination, aligned numeric columns and compact desktop density. Keep controls reachable on touch devices.
- In Expo respect safe areas, platform gestures, native sheets and keyboard avoidance. Use native accessibility roles, labels and state. Provide at least 44×44 touch targets in CSS pixels on web and dp on native.

## Interaction and accessibility checklist

- Check default, hover, focus-visible, active, disabled, loading, empty, success, error, retry and permission states. Respect reduced motion. Use `hover:text-primary` for interactive text, `group-hover:text-primary transition-colors` on listing titles and `hover:bg-muted hover:text-primary` on surface controls.
- Use native semantics and meaningful names. Associate labels, instructions and errors. Focus the first invalid field. Announce status changes and expose expanded, selected and checked states where appropriate.
- Use shared Dialog, Sheet or Drawer primitives with DialogPortal to document.body, Z_INDEX tokens, an accessible title and modal semantics. Trap focus while open, block background interaction, support Escape and restore trigger focus. Avoid raw fixed overlays.
- Check logical Tab and Shift+Tab order, visible unobscured focus, Enter, Space, Escape, arrows, Home and End as applicable. Test with keyboard, mouse, touch and relevant screen readers (VoiceOver, NVDA, TalkBack, JAWS). Verify WCAG 2.2 AA, including reflow, non-color cues and contrast of 4.5:1 for normal text and 3:1 for large text and essential graphics.

## Performance

Use stable skeletons for asynchronous catalog selection. Check reflow at 320px and avoid layout shifts.
Target LCP below 2.5s, CLS below 0.1 and catalog suggestions under 500ms. Measure on low-end devices.

## Verification

Use existing Playwright suites and browser tools. Capture comparable before and after screenshots for affected workflows. Check 320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440 and 1920 CSS pixels and the iPhone 13 Mini profile. Distinguish emulation from physical devices. Record unavailable coverage.

Check overflow, clipping, overlap, hidden actions, scroll, keyboard navigation, touch targets, virtual keyboards, drawers, dialogs, focus restoration, screen reader behavior and performance. Exercise actions through completion, including image gestures and recovery after failures. Source inspection alone cannot verify rendering.

Require zero critical or serious axe findings. Report workflow, device, keyboard, focus, ARIA, screen reader and WCAG results, issues, causes, fixes, retest outcomes and gaps.
