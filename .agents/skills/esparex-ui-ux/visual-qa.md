# Esparex visual verification

Use existing Playwright suites and browser tools. Capture comparable before and after screenshots for affected workflows. Check 320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440 and 1920 CSS pixels and the iPhone 13 Mini profile. Distinguish emulation from physical devices. Record unavailable coverage.

Check overflow, clipping, overlap, hidden actions, scroll, keyboard navigation, touch targets, virtual keyboards, drawers, dialogs, focus restoration, screen reader behavior and performance. Exercise actual workflows. Source inspection alone cannot verify rendering.

## Visual QA Verification Checklist

Before marking any UI task complete, perform this 6-point checklist:

- [ ] **Design Token Verification**: Confirm zero arbitrary hex colors (`text-[#334155]`) or arbitrary pixel margins (`mt-[17px]`).
- [ ] **Geist Typography Verification**: Confirm font family uses `--font-primary` (Geist) with valid discrete font-size tokens.
- [ ] **Single-Instance Responsiveness**: Confirm layout scales smoothly across the full matrix without separate `Desktop*` vs `Mobile*` components.
- [ ] **Interaction States**: Confirm `hover`, `focus-visible`, `disabled`, and `loading` states are visually clear and accessible.
- [ ] **Accessibility Audit**: Confirm text contrast meets WCAG 2.2 AA (4.5:1 text, 3:1 graphic objects) and focus rings are visible on `Tab`.
- [ ] **Native Popup Integration**: Confirm popups use `popupBus` / `notify`. Zero third-party toast containers rendered.
