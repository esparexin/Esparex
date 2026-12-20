# UI and accessibility audit

## Keyboard follow-up · KB-01 through KB-07

Pre-change impact. WebKit at 375 × 812 found the profile action at y=679–748 intercepting taps on GSTIN at y=667–711 even at maximum scroll. Smart Alert location focus issued one delayed scroll. Business GPS success and the location effect both request address focus. Listing errors target hidden file controls. Reuse the viewport hook and web adapter, formHelpers, gallery trigger and contracts TEXT_LIMITS. Extend existing profile, address, location and alert views, validation paths and tests. No new files, dependencies, DTOs, admin or backend changes. Verify focus, selection, pan, close, zoom and tap targets. Keep the default viewport behavior for other consumers.

### Local results · 19 December 2026

- KB-01. Save follows the profile fields in document flow. In the same dark WebKit fixture the GSTIN bottom moved to 633.8px and the action container started at 649.8px. The simulated keyboard test retained the selected range and reached a field bottom of 484.8px within the 485px visible edge. Save passed a trial tap after closing.
- KB-02 to KB-04. One address effect replaces two scheduled scroll paths. A synthetic GPS response in new business registration produced one address focus and one reveal. The address limit comes from TEXT_LIMITS.ADDRESS.MAX. Alert location focus invoked zero scrollIntoView calls, previously one. Changing a selected location makes the control editable during activation.
- KB-05 and KB-06. The existing shared hook uses measured layout and visual viewport geometry with editing and zoom checks for user web. Other consumers keep their existing default. The web adapter respects manual scroll and separates sheet and document scroll. The keyboard inset adds document travel only for an overlay keyboard. Regression tests cover browser toolbar closure, rotation, gesture panning and both keyboard resize models.
- KB-07. Shared field focus now serves listing payload, missing image and API validation. Gallery buttons expose the images field name so focus targets the visible action.

Additional WebKit samples used authenticated fixtures, manual scroll via scrollTop and five simulated viewport offset changes per field. The final scroll matched the starting position for post service and parts (711px title, 734px price), edit service and parts (886px), edit ad (562px), alerts (484px), business edit (638px) and registration with GPS (531px). Focus and selection endpoints persisted, and the keyboard flag cleared on restoration.

Local production build, web and UI types, touched implementation lint, hygiene, repo:gate, 95 web suites (588 tests), 21 WebKit cases and 30 Chromium cases passed. Replaced two standalone keyboard arithmetic tests with assertions on the actual hook. No production writes. Physical Safari keyboard, momentum swipes, WhatsApp suggestions, VoiceOver, Android hardware, full performance metrics and hosted CI remain unverified.

## Mobile input and verification · EA-104

Pre-change impact, 19 December 2026. Existing web routes and shared UI only. Extend OtpInput, ControlledOtp, login focus, viewport and existing tests. No new files, dependencies, delivery channels, DTOs or verification rules. Reuse authOtpSchema, loginFormSchema, shared Input and existing viewport registration. Keep the wrapper ref and native field associations. No admin or server edits.

Static discovery in apps/web/src found 46 page entries, 55 direct input/select/textarea/ControlledOtp sites in 37 files, 7 form tags and 27 overlay sites, 24 focus calls, 13 scrollIntoView sites and six files with touch/pointer handling. These are source matches, not rendered counts. Inspected the shared boundaries for authentication, posting/editing, search, location, catalog, chat, account, filters, reports and business forms. Keep carousel and notification swipe behavior independent.

The device report was a WhatsApp suggestion inserting one digit. Local WebKit insertText of six digits retained one, with two calls focusing the first cell. A 240px simulated viewport and five offset-only changes caused five scrollIntoView calls on OTP. In the edit listing dialog a manual scroll from the title to the end was pulled from 642px to 62px. Phone input alone showed no such reversal in that fixture. No real OTP used.

### Local verification · 19 December 2026

Each old OTP input capped browser insertion at one character. The shared field now accepts one complete numeric code with autocomplete="one-time-code", preserves leading zeroes and supports native selection and formatted paste. ControlledOtp forwards the field ref and error associations. Login has a single focus action per step. The contract schemas and verification flow are unchanged.

Viewport pan used to repeat the focused-field reveal during gestures. The shared viewport owner now updates geometry separately, coalesces focus and height changes and respects manual panel scrolling. Keyboard sheet typography retains the mobile input minimum after rotation. Button color transitions avoid a low-contrast enabled state.

| WebKit fixture | Before | After |
| --- | --- | --- |
| Six-digit insertion | 1 digit | 6 digits |
| OTP focus calls | 2 | 1 |
| Five pan events, OTP scrollIntoView calls | 5 | 0 |
| OTP scroll position (px) | 123 → 118 | 118 → 118 |
| Edit listing scroll position (px) | 642 → 62 | 642 → 642 |
| Phone scroll position (px) | 37 → 37 | 37 → 37 |

Local checks passed for web and UI types, touched-file lint, web production build, repo:gate, 590 tests across 95 suites and 47 Playwright cases (21 WebKit, 13 mobile Chromium, 13 desktop Chromium). Coverage includes login, field associations, axe checks, authenticated Post Ad pan, edit, location and filters using fixtures. The LAN demo also passed WebKit selection and formatted paste after restart.

Remaining checks include physical iPhone 13 Mini Safari with WhatsApp suggestion insertion, phone-only shake, rotation, VoiceOver and Android hardware with TalkBack. Browser simulation cannot establish device keyboard behavior or full WCAG conformance. No live delivery, hosted CI or deployment.

### OTP appearance follow-up

Restored the segmented display in the shared OtpInput. Decorative cells follow the configured length and are hidden from assistive technology. One native field retains the full code, accessible label, selection, error links and autofill hint. A formatted paste can change the value without firing a select event, so the active cell now follows the end of the new value until selection updates. All nine focused tests passed, including cell rendering and paste focus. Physical Safari and VoiceOver confirmation remain open.

## iPhone search keyboard follow-up · EA-103

Repository impact — IMG_3913 shows listing content below the visual viewport edge through Safari chrome. IMG_3914 and the device report identify an unlocked document behind header search. Extend existing location Sheet, header form, web keyboard CSS and browser regression spec. Keep existing viewport owner, input focus and dialog restoration. No new files, dependencies or API changes. Preserve zoom and independent results scrolling.

19 December 2026 — Header editing previously moved a guest seller page by 125 CSS px during a Chromium touch swipe. Replaying the gesture with the keyboard open now moves 0px. After dismissal the same swipe moves 125px. The document lock follows mobile search focus and keyboard state. Escape and submission release focus. Pinch zoom remains available.

In a 375 × 812 fixture with 318px of visual height, the old sheet ended at 318px. Hit testing behind the simulated toolbar missed the sheet. The sheet surface now reaches 812px while its interactive panel ends at the visual edge. The page remained at scrollY 150 during the location swipe. Local keyboard/3154-chromium.png and 3155-chromium.png show the before and after exposed region without native browser controls.

Three scenarios passed on each of mobile Chromium and WebKit, including pan, rotation, query preservation, focus restoration and header lock release. WebKit mobile does not support Playwright wheel input. Physical iOS keyboard, Safari toolbars and VoiceOver require device confirmation. Thirty targeted unit tests passed, along with production build, type check and lint.

## Balanced Modern public profiles · EA-102 · 19 December 2026

WebKit guest production fixture, 320 / 390 / 768px. First article top moved from 438 / 415 / 372 to 247 / 247 / 271px on seller, and from 441 / 436 / 438 to 392 / 365 / 291px on store. No horizontal document overflow. Local profile-audit contains seller and store captures at each width with after- prefix for revisions. The -clean and dark- variants follow consent dismissal. Repeated products are fixture data.

The previous store build moved the first card up 54px from Ads to Services. The final build keeps search available across categories if any category qualifies. First-card delta was 0px in the same touch test. Share and tabs measured 44px tall, search computed 16px. Share payload verified with a stub, no external actions. Arrow keys, Home, End, active tab focus, touch selection and focus after Clear filter passed. Both main regions passed selected axe checks in light and dark mode at 390px. Physical Safari, screen readers, real contact actions, actual cover images and hosted CI remain unverified.

Empty and singleton catalog tests added. Missing address previously produced directions to the normalization fallback. Suppressed that link without changing normalization. Web 598/598, type check, touched-file ESLint, production build, diff check and local repo gate passed. Restored the gate-generated Knip rewrite to its pre-run state. Existing React, keyboard duration and Vite warnings remain.

## Balanced Modern public profiles · implementation scope

Repository impact — Extend SellerIdentityPanel, existing page models, store header and catalog, tests and ledgers. 11 existing frontend components/models and the existing business location fallback, existing regression coverage and documentation only. No new files, dependencies or DTO changes. Public identity and share interaction overlap estimate (UI, rules, validation, API, workflow) 90/90/100/100/95. Share the presentation and Web Share/clipboard handling, retain separate data, contact permissions and listing layouts. Keep listing-detail h3 and interactive semantics. Pre-change review found mobile title clipping, small targets, arrow-only tab handling, single-tab chrome and an unreachable empty state. Check focus, accessible names, keyboard order, zoom-safe search, touch and reflow after changes. Physical VoiceOver remains manual.

## Public seller and store profiles · 19 December 2026

Design review only. Guest WebKit on LAN preview with synthetic identities, repeated fixture listings and listing photos. First visit with consent prompt visible. Local captures in profile-audit/{seller,store}{320,390,768}.png. No horizontal document overflow. First card top in CSS pixels at 320 / 390 / 768 was 438 / 415 / 372 for seller and 441 / 436 / 438 for store.

- High priority — BusinessHeaderCard reserves a cover even when absent. RenderBusinessIntro lifts the whole row with negative margin. At 390 the name crosses the cover edge. Overlap only the logo when an actual cover exists. Keep the title on a solid surface and allow wrapping.
- High priority — BusinessPublicProfile always keeps Ads. The no-tabs branch in BusinessCatalogTabs cannot run through this caller. Empty Ads promotes Post Free Ad to visitors. Show populated categories, omit singleton tabs and give empty stores a visitor-focused state. Preserve posting access through navigation.
- SellerProfilePage stacks decoration, avatar, name and tiny metadata. Use a compact identity row with location, optional membership date and share. Keep listing-specific contact rules and AdCardGrid. Target first card within 300px at 390 with this fixture.
- Keep store contact eligibility and AdCardList. Use shared Input for the local filter, distinguish from global search and enlarge share and tab hit areas. Review verification semantics before changing trust cues. Test long names, empty catalogs, real covers, keyboard and physical Safari before sign-off. No runtime changes.

## Seller WebKit screenshot · EA-101

Repository impact — The parallel review probe saved a transparent PNG despite a visible seller heading and six loaded images. The web Playwright inventory also trusts unchecked PNGs. Extend that existing spec using its installed Sharp dependency and update this ledger and the action register. Three existing files, zero new files, one capture helper. No runtime UI, semantics, focus, API or business changes.

The original and reproduced 375px dark WebKit PNGs were byte-identical (5,488 bytes, all RGBA channels zero). At capture the document was complete with an opaque body, seller heading, three cards and 6/6 loaded images. Failure preceded axe. Three isolated seller captures and four subsequent seller/OTP pairs succeeded. Parallel execution alone does not explain it. The exact WebKit trigger remains unknown. No evidence justifies changing the seller UI.

The inventory now requires the fixture seller heading. All five screenshot sites in auth-screenshots.spec.ts reject transparent or uniform PNGs before writing. The helper rejected the original and accepted the populated control. WebKit 2405 local production fixture with listing photos, one worker and no retries passed at 390 and 1280px. Both returned 200 with no page exceptions or horizontal overflow. Full-page mobile capture shows the fixed nav at the viewport boundary. ESLint passed, 250 lines. Guard applies to this spec only. Physical Safari, hosted CI and full suite were not rerun.

## User web code quality · EA-100

18 December 2026 · Audit only. No runtime, API, contract or dependency changes. Paths below are relative to apps/web/src. Prior visual and keyboard audits were not rerun.

| Priority | Evidence | Recommended change and regression check |
| --- | --- | --- |
| High | Service price rules diverge in components/user/ad-card/primitives/cardMetaValues.ts:30–37 and components/user/listing-detail/AdTitlePriceCard.tsx:55–78. Running resolveCardMeta and server-rendering the detail component with the same synthetic zero-price service returned “Free” and “Contact for Quote”. Equal 1200 bounds returned “₹1,200 – ₹1,200” and “₹1,200”. | Establish the authoritative zero-price meaning before changing copy. Reuse a single shared presentation rule with formatPrice. Compare both surfaces for zero, missing, single, equal and ranged prices. |
| High | components/user/business-registration/StepBasicDetails.tsx:25–35 repeats 100 in the counter, slice and maxLength. schemas/business.schema.shared.ts:31 also caps both flows at 100. Direct name.safeParse checks for registration, edit and BaseBusinessPayloadSchema all accepted 100 and rejected 121. Only contracts accepted 101 and 120. | Use the contracts BUSINESS_NAME bounds and messages from TEXT_LIMITS throughout. Preserve sanitation. Test typing, pasting and reopening a 120-character name. |
| Medium | components/user/RenderListingBody.tsx:38–43 and listing-detail/ListingDetailSidebar.tsx:71–76 mount the same heading and price twice under opposite visibility classes. AdTitlePriceCard ignores both variant and viewCount. | Position one instance through the responsive layout. Check DOM heading count and reading order across lg. Remove unused prop forwarding only after checking remaining consumers. |
| Medium | components/user/post-ad/hooks/usePostAdStepNavigation.ts:43–51 and 76–84 duplicate a document-wide .text-destructive lookup. A decorative error color can match before an invalid control. | Scope lib/formHelpers.ts scrollToFirstError to the active form after checking custom fields expose invalid state. Test both branches with unrelated destructive text before the form. Wrong focus is a risk, not a reproduced device failure. |
| Medium | components/user/auth/useOtpEntryView.ts:34 and RenderOtpForm.tsx:99,105 repeat six while hooks/useOtpFlow.ts:71 consumes lib/otpHelpers.ts OTP_LENGTH. The contract auth.schema.ts:45 currently agrees. | Reuse the existing length for slots, instructions and readiness. Test incomplete and complete input against the contract. |
| Low | BusinessListingGatePage.tsx:39 tests the same business status twice. guards/businessGuards.ts:11–14 repeats active/live checks already covered by shared isBusinessActiveStatus. Camera reset and click logic repeats in useFileUploadCardModel.ts:39, useShopPhotos.ts:65 and shared/useImageField.ts:44. | Retain the separate user-status fallback. Share only the picker action if consolidated. Preserve distinct upload validation and same-file reselection. |

### Phase 1 decision record · EA-100

Impact before coding. Extend the existing shared formatter and web exports, five listing consumers, the existing business field and schema, OTP helper and five login consumers, three tests and existing ledgers. No new files or dependencies. The additive formatter leaves formatPrice, API payloads, fees, validation contracts, other applications and persistence unchanged. Only web opts in. No formatted listing label is present in the current contract. Service quality treats zero as a quote and details already show Contact for Quote. Preserve Free for explicit zero on non-services. Distinguish missing amounts, single prices, minimum-only, maximum-only, equal and distinct bounds. Preserve labels, accessible price text, keyboard controls, error focus and OTP autofill. Verify using schema boundaries, rendering and fixture tests.

### Phase 1 local verification

- Registration and editing reuse BaseBusinessPayloadSchema.shape.name and the existing sanitation check. The input uses TEXT_LIMITS.BUSINESS_NAME.MAX. WebKit accepted 120 of 121 attempted characters. OTP readiness and submission use authOtpSchema. The contract exposes a regex rather than a numeric slot count, so otpHelpers retains one UI length with a parity test.
- Grid, list, details, account listings, alert matches and sharing now use getListingPricePresentation. Zero service with no positive bounds reads Contact for Quote. Explicit free devices retain Free. Equal bounds show one amount. A minimum matching the explicit amount displays as fixed. A standalone lower or upper bound uses From or Up to. Distinct positive bounds show a range. The existing diagnostic fee still appears once on details.
- 74 tests passed across 10 suites including rendered card/detail parity. Web type check, 18-file lint, production build and local repo:gate passed. A 375px dark WebKit fixture displayed ₹1,200 on Home and service detail. OTP showed six labeled inputs with Verify disabled before entry. No horizontal overflow or sub-16px visible fields in the four captures. No live OTP, writes, hosted CI or physical device check.
- Open outside Phase 1. The active listing owner notice in RenderContactActions.tsx:14 measured 3.28:1 in both old and new builds. Existing React 18 and keyboard duration build warnings persist. Responsive duplication, invalid-field focus and unused-code review remain separate.

### Phase 2 decision and impact · EA-100

Before implementation. Two heading/price instances, global color-based error focus, dropped field error IDs, repeated picker controls and the 3.28:1 owner notice affect web only. Extend the existing listing layout, form helper, control adapters, attachment hooks and regression suites. No new files or endpoints. Existing analytics view counts, service rules, step validation, file acceptance and upload callbacks stay with their owners. For picker input activation only, shared UI, business, validation, browser API and workflow behavior are identical across all three consumers. Keep device branching and file policies outside that shared action. Verify heading order, sticky sidebar, mobile focus and accessible descriptions, picker reset, and notice contrast.

### Phase 2 local verification

- Single title and price in RenderListingBody. CSS places the card below the gallery or inside the sticky desktop column. Analytics still receives view counts. Device, service and spare part fixtures each had one h1 and no horizontal overflow in WebKit at 320, 375, 768, 1024 and 1440px. Service title node identity survived resizing. RenderContactActions uses the existing dark success token. The owner notice improved from 3.28:1 to approximately 7.08:1. Local captures in dark-forms include p1-wk-375-service-price.png, wf-wk-375-service-detail.png and wf-desktop.png.
- Both Post Ad validation paths use scrollToFirstError within the visible step. The helper skips hidden controls and resolves invalid groups. Category and brand controls now receive accessible error descriptions. Verified category then brand focus, Escape restoration, keyboard selection and rotation simulation.
- One attachment picker hook owns input refs, opening and reset. File policies remain separate. Verified chooser routing for camera, shop gallery and PDF-capable document input without live uploads. Empty selection previously showed a false maximum error. The existing five-photo web limit is shared across picker, counter and edit validation. The separate creation API limit of 20 is unchanged. Removed the redundant business status check and retained the user fallback.
- WebKit emitted submit with Update Application as submitter during Next when React changed the button type. Cancelled the default activation before advancing and routed implicit intermediate submission through step validation. Tests capture and block submit to detect regressions. No live submission or OTP.
- 64 unit tests, four targeted Playwright cases in each of WebKit and Chromium, web production build, web type check, 25-file lint and local repo:gate passed. Repaired the incomplete Phase 1 service test fixture found during type checking. Home and service LAN preview responded HTTP 200. Physical iPhone, VoiceOver reading order across the responsive columns, full device upload flow and hosted CI remain unverified. No deployment.

### Phase 3 impact before cleanup

Scope limited to private apps/web source. Cross-checked the EA-100 candidate list against production imports, test fixtures, dynamic imports, repository scripts, barrel exports and documented compatibility surfaces. No new files, dependencies, visual or interaction changes. Remove only unused declarations and barrel-only modules. Keep getMe, queryKeys.user.me, list/remove saved searches, real discovery and upload APIs, and the contracts definitions. Keep explicit migration shims in auth, users and smartAlerts. Compare remaining Knip findings and type-check consumers after pruning.

### Phase 3 verification

18 December 2026 · The original scan counted 51 value and 32 type export findings. Two OTP exports were already gone in Phase 1. Phase 3 reduced the remaining 49 value findings to zero and type findings to four. No unused files reported by scoped Knip. Removed 250 lines and added 19 across 43 web source files, including two deletions. Counts compare with the working tree immediately before this pass.

- Removed the barrel-only useUserQuery hook and listingMediaAPI type forwarding module. Neither had a named consumer, dynamic reference or side effect. Keep session bootstrap, active camera/upload methods and contract types. Deleted the eight previously flagged unused functions, three unused ownership/action wrappers and associated private definitions. Localized internal exports, including protected route lists, and removed redundant re-exports without removing their active implementations.
- Standalone Knip exits 1 on four retained type re-exports. API modules explicitly designate AuthPayloadFields, SmartAlertMatchRecord, SellerPublicUser and SellerListingSummary for a separate compatibility migration. Repo gate passed. Its automatic baseline rewrite was reverted to the pre-run working copy to keep the change web-only.
- 594 tests in 95 web suites passed. After localizing the last two route lists, 20 route tests passed again. Final web type-check, lint on 41 remaining touched source files, production build, diff check and eight local fixture Playwright checks passed. WebKit and mobile Chromium covered location search, service detail, multiple service types and alert errors. LAN preview returned HTTP 200 for Home and service detail. No live data changes, hosted CI or device verification. No performance gain inferred from source line counts.

### Phase 4 impact before cleanup

The three API clients defer four temporary type re-exports to Phase 4. Repository searches and scoped Knip agree that no importer uses those paths. The private web workspace has no published entry point. Retire only the four forwarding exports, keep canonical definitions in @esparex/contracts, and preserve the web seller view, auth normalization and smart alert UI responses. Extend the existing web contract tests. Four existing source/test files and the two ledgers, zero new repository files or dependencies. Verify the regression test against both versions and compare emitted JavaScript before switching any preview.

### Phase 4 verification

18 December 2026 · Removed AuthPayloadFields, SellerPublicUser, SellerListingSummary and SmartAlertMatchRecord from the three web clients’ export surfaces. Their definitions remain in @esparex/contracts. Existing AuthResponse, FetchSmartAlertMatchesResponse and SellerProfilePayload entry points remain available. No changes to request, response, authorization or rendering logic. No external consumer beyond the repository was tested.

- Regression evidence in component-contracts.spec.ts. The TypeScript export check failed with all four names before cleanup and passed afterward. Type assertions cover login, verification, normalized seller listings and alert matches. Scoped Knip reported zero findings for files, exports, types and duplicates. No suppressions or dependency changes.
- All 596 web tests across 95 suites passed, as did type checking, lint on the four touched files, the production web build, diff check and local repo:gate. Restored the gate's automatic policy-file rewrite to the pre-run workspace copy. Existing React 18, keyboard duration and Vite configuration warnings remain.
- TypeScript transpilation with comments removed produced identical JavaScript for all three API clients compared with the running preview. Kept that preview running at port 3190 with Home HTTP 200. Tested the separate Phase 4 build with a mocked OTP, empty Smart Alerts and populated seller profile at 375px. The first concurrent WebKit seller capture was blank and its scan stalled. A separate WebKit scan passed and isolated WebKit and Chromium captures showed three listings with no horizontal overflow. Initial capture cause unconfirmed. No live OTP, physical device checks, hosted CI, merge or deployment.

### Original unused code candidates and evidence limits

Knip scoped to apps/web flagged 51 value exports and 32 type exports. Eight candidates have no named web callers after checking references including tests. These are config/navigation.ts:82 isBusinessVerified, guards/businessGuards.ts:5 canEditBusiness, components/user/post-ad/context/hooks.ts:43 usePostAd (barrel only), and lib/api/user methods locations.ts:25 lookupPincode, :72 getStates, categories.ts:30 getCategoryById, savedSearches.ts:56 createSavedSearch and listings/listingDiscoveryAPI.ts:197 getAds. Verify dynamic use and intentional API surface before removal. Keep live implementations such as deriveSmartAlertName and buildSmartTitle even where a re-export is unused.

An independent TypeScript import and re-export traversal from 63 framework entries reached all 797 non-test TS/TSX modules in the scan. Barrel reachability does not prove runtime use. No orphan source file confirmed. Web-only JSCPD reported zero clones at the repository 8-line/100-token threshold across 694 eligible sources. A diagnostic 5-line/55-token scan produced 12 matches including structural similarities. No gate thresholds changed. No asset deletion, full CI, physical device or performance claim.

## Conditional forms in dark mode · EA-099

Impact before implementation. iPhone WebKit with a dark system preference still returned light class and light scheme. The provider, root metadata and CSS forced that result. A diagnostic dark-class override in the fixture exposed 261 repeated low contrast nodes across 17 states plus an empty brand list missing its required child. Reuse next-themes, generated semantic variables, existing option and form components and tests. No new source files, theme listener, API changes, dependencies or admin changes.

18 December 2026 · Local candidate. System preference now drives the existing provider, browser scheme and theme colors. Web semantic overrides distinguish error text from destructive fills and input borders from translucent backgrounds. Using the ring for both made the open spare-part placeholder measure 2.92:1. The final build passed that check. Empty and pending lists expose a disabled option with status text. Desktop lists receive their existing title.

Make Free previously overwrote the draft with zero and only revalidated on reversal. The price section now remembers the amount for the mounted form and restores it on reversal, with validation owned by the existing contracts schema. The disabled control no longer announces a required amount. Fixture edit verified 24500 → 0 → 24500. Automated tests also change the amount and switch system themes while editing.

- WebKit 375px and Chromium 320px each covered 17 fixture states across service selection, empty brands, spare part errors and options, free/paid editing, smart alerts, profile, settings reasons and feedback, business review, business profile, login and home. All 34 reported dark scheme, zero detected axe violations, zero horizontal overflow and no visible input, textarea or select below 16px. Baseline screenshots used a diagnostic dark class with the original light scheme.
- Four additional WebKit captures covered delayed and populated brands, business details and document review. A relative fixture photo produced Invalid file URL. An absolute local URL passed unchanged validation. No uploads, deletion or live submission. Local evidence in dark-forms/comparison.html and per-state PNG, ARIA text and JSON files.
- Touch, Escape focus return, keyboard option selection, invalid field focus and theme changes exercised. Two Playwright cases passed in both engines. Web build, type check, targeted lint, 99 unit tests and local repo:gate passed. Existing React 18 and keyboard duration warnings remain. Physical Safari, assistive technology announcements, live success paths, full-site dark coverage and hosted CI remain unverified. No release approval implied.

## Forms, dropdowns and calls to action · EA-098

18 December 2026 · Original findings before remediation. Reused the local production preview and synthetic session/listing fixtures. Prior keyboard geometry checks remain in EA-096/097.

Scanned 375 non-test web TSX files. The source inventory records 7 native form declarations, 171 Button and 117 button sites, 5 SelectTrigger sites, 6 DropdownMenu roots, 4 entity combobox sites and other controls. These are JSX occurrences, including conditional and mapped components. WebKit opened 47 URL cases at 320 and 375 CSS px, landing on 42 distinct paths after redirects and query variants. No document overflow observed. At 320 the sampled Submit, Save Changes, Next and Continue controls were 44px tall. At 375 axe flagged 20 distinct paths, including contrast on 18. Counts include surrounding page content. Sixteen additional 390px interaction states were evaluated separately.

| Priority and evidence | Cause and recommended change | Regression check |
| --- | --- | --- |
| P1 · Edit Ad. Tapping Description focused Ad Title. WebKit gave the title six labels and description zero. | TitleSection, DescriptionSection and listing information fields use FieldRoot without FormItem. FormContext derives IDs from the missing item. Three nodes shared `undefined-form-item`. Adopt the login FormItem pattern. Place FieldControl directly on the price input, outside decorative wrappers. | Unique IDs, exact accessible names, label taps and valid error references across every mounted step. |
| P1 · Post Service and Spare Part. Apple and Samsung chips imply multiple saved values. | ListingForm passes selectedIds[0] to brandId. useListingFormOrchestration and the service and spare-part contracts carry a single ID. Use the existing single entity selector under this contract. Multiple saved brands require a separate product and contract decision. | Select, replace, clear and reopen. Compare the displayed brand against a captured fixture payload. |
| P1 · Spare Part brand menu. ArrowDown left no active option. Escape closed the entire form and returned to the previous history entry. | MultiBrandSearchSelect uses a textbox and unnamed listbox. Its document key handler competes with the parent modal. Use existing entity keyboard handling. Keep the multi-value service types workflow independent and name its listbox, also flagged in the populated fixture. | First Escape closes only the list, second closes the form. Retain typed data and trigger focus. |
| P1 · Empty price displayed “Invalid input: expected number, received undefined”. Empty service catalog allowed Submit and returned a raw array error. | ListingPriceField clears to undefined, accepts digits but requests a decimal keypad. Use contract-compatible input mode and existing validation messages. When no category can be selected, provide a contextual empty state and recovery before submission. | Exercise blank, zero, pasted input, catalog loading, empty and retry. Do not change pricing rules. |
| P2 · Spare Part Type had no accessible name on create or edit. Invalid submit skipped it and focused Part Title. | CatalogSelectDropdown generates its own ID inside Field. MultiBrandSearchSelect also owns an independent ID. Share the field ID, description and error state with the actual focusable trigger. | Battery selection worked with ArrowDown and Enter. Require a name, error reference and first-invalid focus as well. |
| P2 · Business edit. Name, email, description and address had no associated labels. Invalid Next left focus on the dialog. | Explicit input IDs differ from Field IDs in StepBasicDetails and StepAddress. Connect matching IDs and register actual focus targets for the existing step validation. | Tap each label and submit invalid name and address. Check focus, error and scrolling. |
| P2 · Smart Alert. Unnamed slider, keyword error disconnected and brand error while brand is disabled. Profile name error focused correctly but had no invalid or description attribute. | LocationRadiusSlider names the root instead of the focusable thumb. Use the existing Slider API with opt-in thumb naming. Link errors to their controls in RenderSmartAlertForm and PersonalTab. Prioritize actionable errors before disabled dependents. | ArrowRight moved radius from 25 to 30. Require announced name and km value, focus and linked validation. |
| P2 · Contrast and target review. Active detail tab measured 4.48 to 1 and owner hint 3.22 to 1. Business CTA text, account tabs, timestamps, wallet, purchases and post hints also flagged. | Use existing contrasting semantic tokens and underline legal text links. Check effective hit areas before changing inline links or Make Cover (23px element height). | Rerun scoped contrast and touch checks. A small bounding rectangle alone does not establish a WCAG violation. |

Coverage limits. Synthetic data, no live writes. The base catalog excluded service categories. A separate populated service fixture was used. Approved business status bypassed first-time registration. OTP delivery, final submission, purchases, destructive confirmations, every conditional category and device-specific screen reader behavior remain unverified. No accessibility sign-off. Local evidence includes controls.csv, per-state JSON, accessibility snapshots and screenshots in the forms folder.

Implementation impact before changes. Reuse web BrandSearchSelect, FormItem, scrollToFirstError, catalog queries, and shared Slider. Extend existing consumers and tests only, no new source files. Remove the isolated multi-brand component and model after migration of their sole caller and type test. Single-brand contract stays intact. Multi-select service types remain separate. No API or admin changes.

Remediation · 18 December 2026

- Reused BrandSearchSelect and its EntitySearchCombobox. The Apple → Samsung fixture showed a single Samsung choice. Removed the unused multi-brand component, model, parallel selected IDs and grid option after a repository reference check. Service types still support multiple choices via useListKeyboardNavigation. Home, Enter, End, Enter and Escape retained both Battery and Screen.
- Edit Ad had three nodes with the same invalid ID. FormItem now scopes the IDs, and FieldControl targets the price input. WebKit measured zero undefined-form-item nodes and a Description tap focused the textarea. The first invalid controls in Spare Part, Business, Profile and Smart Alert received focus. Spare Part Type announced its error. Price now uses a numeric keyboard and a readable invalid-type message. Empty category lists show a retry action with submission disabled.
- Fixed missing catalog and category labels, disabled-brand clearing, stale active-option IDs and smart alert error associations. The opt-in Slider thumb label names the control in km. ArrowRight changed 25 to 30 in the fixture. A regression check caught the first category being announced as Category. Explicit category names preserve the actual action.
- Ad photo UI previously advertised 10 while useImageUploads enforced MAX_AD_IMAGES (5). The counter and add control now match the upload hook. Service and spare-part limits come from their respective contracts (10 each). Pre-upload service validation omits only remote URLs. Existing useListingSubmission still checks local images and validates the complete contract after upload. No new DTO, mutation route, notification package, backend or admin changes.
- The shared alert error map omitted brand and model. Missing keys now fail type checking. Both validation phases use one handler and defer disabled-field messages. The shared Button contrast variant preserves the same foreground and background on touch and hover. Default button variants are unchanged. Lower CSS specificity lets styled telephone links keep their explicit color.
- Verification across focused local builds. 99 tests in 10 unit suites passed. Web type check, changed-source ESLint, production build, git diff check and repo gate passed (100% gate score). Five new listing and form tests plus the brand keyboard and rotation regression passed in WebKit and mobile Chrome after targeted reruns. Desktop Chromium completed the mocked Post Ad upload and submit. No live transaction. LAN read-only preview returned 200.
- The retained evidence includes 20 route cases at 320 and 375px plus 13 interactions at 390px. No horizontal document overflow in 53 captures. All 24 sampled axe scans were clear after corrections. These are the latest results per state from targeted reruns. The local forms-comparison.html pairs seven before and after views with their accessibility trees. Existing React 18 and ambiguous Sheet duration build warnings remain.
- The scoped results apply to local fixtures. Live submission, uploads, real iPhone Safari, VoiceOver, dark theme, all conditional states, hosted CI and full WCAG sign-off remain unverified. Small inline link targets still need physical touch review.

## Rotation and dialog accessibility · EA-097

Impact before implementation. At 390→844 CSS px, WebKit lost the location dialog, query and focus. The brand picker switched to the underlying form. With 194px visible the login input occupied y=220–266. On rotation without a keyboard, the portrait height baseline falsely reported an open keyboard. Extend existing picker routing, auth layout, shared viewport hook and tests. Opt in only from web, preserving the admin default. Keep native dialog names, close actions, listbox navigation and the same focused node. No new files or data changes.

Additional findings before dialog fixes. Rotation hid the original launch buttons. The existing restore hook will accept an optional visible fallback supplied only by web triggers. Radio group naming was missing on Sold. Promotion choices were click-only divs absent from the keyboard order. Use the existing UI radio controls for the two exclusive choices and retain the selection setters. Contrast failures included the navigation subtitle, location results caption, selected category, AI draft buttons and promotion text. No transaction tests or changes to payment rules.

Results on 18 December 2026

- The responsive picker changed presentation at the breakpoint and unmounted the active field. Keep the selected presentation until close. On width changes web now discards the stale portrait height and positions authentication within the visible area. No new viewport listeners, payment changes or DTO changes.
- Playwright WebKit, 390×844 → 844×390 → portrait, synthetic keyboard heights leaving 420 and 194 CSS px visible. Location retained Hyd with input y=40–84 and Hyderabad result y=103–142. Brand retained App with input y=77–121 and option y=142–186. Login moved from y=220–266 to y=95–141. All three measured 16px in landscape. Keyboard status cleared on dismissal.
- Checked accessible names, focus and Escape in Location, Brand, Login, Navigation, Notifications, Promote Listing, Add Photos and Mark as Sold. Nested pickers returned to their parent. Rotated launchers restored focus to the visible counterpart or Home for navigation. Named radio groups expose checked state. Scoped axe scans reported no violations in the eight sampled states after contrast corrections.
- Evidence in the local card-designs/routes directory includes beforeturnlocation.png, finalturnlocation.png, beforeturnlogin.png, finalturnlogin.png and finalturn accessibility snapshots. SSR listing and signed-in session fixtures only. No purchase, upload, login submission or listing mutation.
- The touch test switching back to Spotlight exposed a 3.01:1 expiry date in the scrolled view. Dark semantic text gives approximately 4.76:1 on the sampled background. Final keyboard, touch, settled contrast and focus-return checks passed in both engines. No payment submitted.
- Across focused runs, five rotation and keyboard cases plus one promotion case passed per engine (mobile Chrome and WebKit). 66 unit tests, scoped lint, web type check, production build, repository gate (100%) and diff check passed. Read-only LAN preview returned HTTP 200. Build warnings remain for React 18 and ambiguous Sheet keyboard duration. No shared motion default changed.
- Real-device gate remains open. With iPhone rotation unlocked, type Hyd, rotate both ways with the keyboard open and dismiss it. Check for a gap, zoom, lost focus or page motion. In VoiceOver verify dialog title, search field, result, clear, close and focus return. The accessibility tree cannot confirm speech, swipe order or actual Safari keyboard animation. No iOS simulator was available. Full WCAG and hosted CI sign-off pending.

## Mobile keyboard alignment · EA-096

Impact before implementation. The reported background strip is outside the sheet. With a synthetic 54px difference between innerHeight and the fixed containing block, WebKit placed the location sheet bottom at 431 instead of the visible edge 485. EA-095 checked containment only. Entity search still runs a second focus after 150ms. Review web consumers of Sheet, DialogContent and inline searches. Extend existing web viewport exports and global styles, opt in editable overlays, retain the shared root listener, Radix restoration, named inputs and active descendants. No new files, shared package changes or contract changes.

Results on 18 December 2026

- One web root subscribes to the existing shared viewport hook. Keyboard-open styles position opted-in panels against the visible edge within their fixed containing block. With the same WebKit simulation the sheet bottom now meets y=485, reducing the gap from 54px to 0. Scale remained 1 and page scroll remained 0. Compare local card-designs/routes/gap-3132.png and gap-3135.png. The regression allows 1px for rounding.
- Login, location and entity search share scoped open focus with preventScroll. WebKit tap followed by Escape restored the location trigger. Brand keyboard navigation, active option and restoration passed. Filters passed keyboard traversal, scoped axe and restoration at 320, 390 and 768px. Failed login checks exposed automatic GPS denial stealing focus. Automatic denial now retains error state without a second dialog. Manual denial still opens the warning. Tested both.
- The visible range in the simulated pan was 125–485. WebKit measured header search 179–223, business search 388–424, chat search 126–170, smart alert location 241–285, price 354–398, ad report 300–400 and chat report 359–463. Checked the account deletion form without submitting. Focused text controls measured 16px. The fixture gateway supplies a posting balance and a populated business catalog. Post Ad tests exercised brand, model and spare part selection through step two without publishing.
- Mobile Chrome and WebKit each passed nine focused regressions and the 375px post flow. 69 unit checks, component lint, web type check, build and repo gate passed. The final catalog fixture adjustment was type checked and exercised on WebKit. No hosted CI or production changes. This covers the tested flows and source review of other search and dialog consumers. Physical keyboard animation, rotation, VoiceOver, live data and every dialog variant remain unverified.

## Location keyboard · EA-095

Impact before implementation. WebKit at 16px input size, scale 1 and scrollY 0 showed two close buttons and delayed focus during slide-in. With simulated visual viewport height 360 and top 125, input y=80.8 was above the visible area. Unlike login, the location sheet ignores the shared viewport pan. The existing browser test can pass without opening the picker. Extend the two existing location components and two regression suites, with no new files or duplicate viewport listeners. Keep Sheet focus restoration, Input combobox semantics, Location contracts and shared search unchanged.

Follow-up and verification on 18 December 2026

- Reused the existing Sheet, Input and root useVisualViewport CSS variables. The sheet follows the same vertical pan as login, without the inherited slide or a 150ms focus timer. Scoped focus to the opening sheet. One 44px close control remains. No changes to shared components, login, API contracts or server behavior.
- Corrected the test fixture to follow the shared locations route. The old browser check could silently skip an unknown city. The replacement waits for the seeded location, checks focus, bounds, a populated option, ArrowDown, scroll position, Escape and keyboard focus restoration.
- WebKit touch at simulated visible y=125–485 moved the search field from y=80.8 to 209. Document scroll stayed 0 and scale stayed 1. See local card-designs/routes/location-3130.png and location-3132.png. This demonstrates clipping, not physical device zoom. Touch-open followed by hardware Escape did not confirm return to the trigger in either capture. Keyboard-only restoration passed.
- WebKit and mobile Chromium each passed two browser tests. 36 unit checks, web build, web type check and repo gate passed. Production component lint passed. Test files are excluded by the lint configuration. Physical Safari keyboard, pinch zoom and VoiceOver still require device confirmation.

## Detail breadcrumbs and card consumers · EA-094

Impact before implementation. All three details wrapped five items into 95px at 320px and 71px at 390px. The location repeats in listing metadata. Three 17px navigation buttons lack a named breadcrumb landmark. The fixed header border reaches one pixel into the nav. Seller uses a 17px Home link. Search has a separate horizontal trail. Consolidate navigation markup using Breadcrumbs and canonical hrefs. Shared UI, navigation, link validation, href contract and workflow match across trails, with page-specific labels and visibility. Retain keyboard access, the full accessible current name, focus indicators, and a single stable line.

At 768px a background spinner moved the footer 84px in each direction. Desktop Clear changed the filter heading height by 4px. The active owner notice increased the fixed control bar by 30px. Seller was the only compact grid user. Saved duplicated public card content with a 32px heart and single-line title. Use AdCardGrid and shared geometry while preserving saved removal and the separate account management controls. No new files, API or backend changes.

Follow-up evidence. In both engines after a successful mocked removal focus went to Dismiss notification in a modal, instead of the next heart. Announce the result inline and retain failure feedback. Authenticated cold traces also showed horizontal movement in HeaderTopBar when a persisted location replaced the fallback and BottomNavChrome when guest navigation changed to account controls. Use stable location space and the existing auth status for the pending mobile row.

Results on 18 December 2026

- Shared Breadcrumbs uses native links and a named navigation list. The full current title remains accessible on mobile via aria-current. The title and location are visible in listing content. Detail trails now occupy 45px including border clearance at 320 and 390px. Links start at y=105 below the header, with 44px targets. Loading geometry matches. Search keeps its existing viewport visibility.
- Seller and Saved use the shared grid. Account management retains its actions and business listings retain list mode. Background refresh no longer inserts another loading row. Filter heading, header location and pending account navigation reserve their space.
- With a 750ms session delay, shorter owner content pulled the detail footer into the first viewport at y=806 on 320×844 (shift score 0.01624). The loaded detail shell now reserves the viewport minus the header. Footer starts at y=844 on both 320 and 390px for the device fixture. It remains reachable by scrolling. One 390px spare-part run recorded a 0.00021 list-item shift. Nine follow-up captures across the three detail types reported no shifts. Cause of that isolated sample remains unconfirmed.
- Local production build with three photo fixtures and simulated sessions. Checked 17 surfaces at 320/390px across iterations including device, service and part details, search, category, services, parts redirect, seller, brand, model, business, account ads/services/parts, Saved, post and edit. Sampled 768/1280px. Post reached the slot limit and edit was read-only. No live writes. Home evidence remains in EA-093.
- Mobile Chromium and WebKit passed the fixture regression for detail link bounds, current title, footer and Saved focus. Keyboard forward/reverse traversal and touch category navigation worked. Scoped axe checks returned no violations. Enter on removal focused the next heart or Explore Marketplace. The regression requires UI_UX_EVIDENCE_DIR and local SSR fixtures. Local evidence in card-designs/routes includes initial-service-320.png, proof-service-320.png, auth-saved-320.png, proof-saved-320.png, cold.log, fixed.log and source.log.
- Local build, web type check, targeted lint, 31 unit tests and repo gate passed. Physical Safari, VoiceOver, live account journeys, full WCAG sign-off and hosted CI remain unverified.

## Balanced Modern grid cards · EA-093

Impact before implementation. At 390px the current photo fixture occupies 256px per card. Type overlays, a power icon and metadata divider compete with the photo. A short title can also remove a line of height. The prior mobile WebKit and Chromium check found a working title link → 44px favorite → reverse link sequence with visible focus and accessible names. Keep these native controls and the existing seller, promotion, price, condition and route owners. Apply approved C to AdCardGrid and align its shared skeleton. No changes to list mode, data contracts, swipe handling or other applications. Extend existing regression checks. No new files or dependencies.

Action review before follow-up. The authenticated fixture returned one saved device, but both first and second cards said Add to favorites. An implicit false overrides the hook. The shared action and hook both request tap feedback. WebKit also lost focus after tapping the heart and closing login. Let the existing hook own uncontrolled saves and their feedback, and establish the trigger before opening a dialog without moving the page.

Local verification. At 390px cards went from 256px to 245px, with a 32px visible heart and 44×44px target. Grid type sits beside the price. Power Off remains a visible warning and Power On stays available to assistive technology. The mixed one/two-line fixture failed by 12px before and passed the 1px tolerance after in Chromium desktop/mobile and WebKit. At 390px the delayed Devices grid held 2102px document height across load. No reverse frames in six 12/1/0 traces with Chromium emulated touch and WebKit scripted scrolling. A rapid viewport resize run recorded three recent-input shifts. Separate fixed-width Chromium loads at 320/390/430/768/1280 with a 750ms image delay recorded zero shifts, stable card positions and decoded images.

Native keyboard forward/reverse traversal, visible focus, Enter navigation, tap to guest login and Escape focus return passed in both engines (WebKit Option+Tab). Zero scoped card axe violations. The authenticated fixture now distinguishes saved and unsaved cards with one saved-items request. Web build, scoped source lint, type-check, 38 tests and repo gate passed. Local evidence in card-designs (oldwebkit390.png, modernwebkit390.png and modern logs) and ux18/raster/home/webkit/swipe (oldbalanced.log and modern traces). These are photo fixtures. Very long prices can wrap. Physical Safari swipe after redesign, VoiceOver, live save persistence and remote CI remain unverified. No deploy.

## Home scroll range during tab changes · EA-092

Impact before implementation. EA-091 masked the footer while leaving a 263px scroll limit for a pending page whose loaded limit was 1322px. Remove the mask and changing overscroll policy. Reuse the Home grid, shared card skeleton, native status, Home viewport minimum and fixture suite. Keep links operable, no stale cards, no gesture interception, no focus or scroll resets. Preserve short results without permanent extra rows. No new files or contracts.

Supersedes EA-091. A static grid now uses the Home page size, columns, card image ratio, typography and two title lines. Home uses a stable large viewport height so browser chrome changes do not continuously resize its minimum. No request-specific footer or overscroll CSS remains. When the grid unmounts after scrolling, reserve the visible extent through the last scrolled position. Short content can stay below the fixed header. A passive listener reduces this reserve on return, clearing it at the top, on width change or tab change. No forced scroll. The first short-page trial preserved scrollY but placed the only card above the viewport. The regression now checks visible content too.

Local 390×844, 720 ms synthetic delay. Devices pending → 12 cards changed from 1107 → 2166px to 2166 → 2166px document height. No backwards scroll frames across six traces (Chromium touch emulation and WebKit scripted smooth scroll, 12/1/0 cards). WebKit held 340px on all three. The 633px controlled offset test passed for both mobile engines, including footer opacity and pointer events, short-state visibility and clearing the reserve. Desktop Chromium also passed. Keyboard traversal and return worked with Tab in Chromium and Option+Tab in WebKit. Simulated HTTP 400 exposed Retry. Web build, targeted lint, type-check, 13 feed tests and repo gate passed. Local evidence under ux18/raster/home/webkit/swipe includes end.log, rangebefore.log, swipefix.log, swipefixfocus.log, swipefix*pending.png and swipefix*.json.

Limits. Different content lengths can change row heights. Short results temporarily retain extra scroll space until scrolling back. The shared grid skeleton also affects loading on browse, search and services. Those routes were not visually retested. The tester confirmed on a physical iPhone in Safari that the vibration during a swipe while a tab loads is gone. Toolbar behavior and VoiceOver were not independently verified. No remote CI, merge or deployment.

## Swipe during uncached Home tab changes · EA-091

Impact before implementation. The prior test withheld a one-card response, so it missed the reverse transition. With a swipe during the delayed Devices request the footer entered view under the short spinner. Twelve cards then pushed its top from 581px to 1640px in one frame at 390×844 in both engines. Chromium marked this shift as recent input. The previous observer excluded it. Preserve the existing Home feed, page scroll, tab focus, status announcement, footer footprint and cached paths. Extend the existing feed loading state, scoped Web styles and UI governance check. No new files or dependencies.

Local mitigation. On coarse pointers during an uncached Home tab request with no displayed cards, suppress vertical overscroll and temporarily hide the footer visually without collapsing its box. Normal scrolling continues. Focus reveals links. The first trial with visibility hidden skipped keyboard links, so the current CSS preserves the accessibility tree and prevents invisible pointer taps. The native loading status, Retry action, footer metrics and data contracts are unchanged.

Verification. Local production build, web type-check, 13 feed tests, repo gate and the focused Playwright regression passed in Chromium and WebKit. Web lint passed for the component, with tests excluded by ESLint configuration. At 390×844 the 720 ms fixture returned 12, one and zero cards. Chromium used emulated touch and WebKit used a tap plus smooth scripted scrolling. At the 12-card transition scrollY held at 263px. Footer geometry still moves offscreen. Chromium recorded a 0.3116 recent-input shift before and no entry in the final sample. This is a single trace. See local ux18/raster/home/webkit/swipe (before.log, initialwebkitadpending.png, endwebkitadpending.png, end.log, kbd.log, alt.log). Discard the separate initial Chromium screenshot run due to a backend error dialog.

Chromium Tab and WebKit Option+Tab revealed links during loading and reverse traversal returned to Devices. WebKit plain Tab retained its native link-skipping behavior. Eight links remained in the WebKit accessibility snapshot. A simulated 400 restored the footer and Retry. Touch links and pull-to-refresh may be unavailable during the pending interval. Physical Safari momentum, vibration, VoiceOver activation and full WCAG verification remain open. No deployment or remote CI run.

## Native category keyboard navigation · EA-090

Impact before implementation. A standalone link between two native buttons and the existing Home link both get skipped by plain reverse Tab in the local WebKit profile. Both get focus with Shift+Option+Tab. Chromium includes both with plain Shift+Tab. The category anchor has a valid href, native tab index zero, a visible ring and no inert ancestor. Extend the existing accessibility suite to calibrate against native link navigation. Preserve the user’s browser preferences, semantic navigation and unchanged footer touch targets. No runtime change or new files.

Verification. The new category reverse-navigation test passed in WebKit 26.6 and Chromium 153. Both engines exposed Browse Smartphones as a link to /category/mobiles. ArrowRight, End and Home updated focus and selection. The footer navigation snapshot exposed all eight named links. This is accessibility-tree evidence only. VoiceOver was inactive and no physical iPhone speech or gestures were verified. [Apple’s keyboard reference](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac) documents the macOS Safari Advanced switch for including links in Tab traversal. No keyboard override was added. Web type-check and diff check passed.

Footer measurements. At 320px and 390px both engines reported 13px text, 21.125px line height and three 44px touch rows. The 263px total comprises a 1px top border, 16px top padding, 132px of links, 42px for copyright and spacing, and 72px bottom clearance including the 64px bottom bar. The simulated safe area was zero. At 768px and 1280px the total was 197px with 12px text and 16.8px line height. Reducing line height alone would not shrink the mobile rows. Evidence is in ux18/raster/home/webkit/keys/compare.log.

## Mobile WebKit check · EA-089

Pre-change impact. Local Playwright WebKit 26.6 with an iPhone profile reproduced a stranded final letter in Smartphones on rotation. The 96px category link loses 8px of label width at md because its horizontal padding increases. Remove the override from CategoryBrowser, retaining the existing base spacing, link dimensions, accessible name, focus ring, icon and wrapping for long labels. No new repository files or dependencies.

Local results. The installed Playwright WebKit 26.6 binary ran with an iPhone 13 profile. This is emulation, not on-device Safari. The 844×390 label changed from 76×34 to 84×17px, matching portrait width and line height. The new rotation case failed before and passed after with the synthetic SSR catalog. A fixture outage caused a separate timeout. Restarted the local fixture server and verified the category, three listings and JPEG delivery. Tap and Enter both opened the category. Its target measured 96×79px and the scoped axe scan returned zero violations. Plain Shift+Tab skipped the link in this WebKit session. Shift+Option+Tab returned visible focus. Native keyboard behavior remains to be checked.

The iPhone profile retained scrollY 96 through delayed 12 → 1 → 0 → 12 results. Login and search fields measured 16px. Search submitted, Escape restored login focus, and gallery dismissal and Back returned to Home. Initial landscape capture showed blank thumbnails briefly. Follow-up captures showed loaded images at 400ms and 2200ms. Web production build, scoped lint, type-check and repo:gate passed. Evidence under `ux18/raster/home/webkit` includes check8441800.png, after8441800.png, webkit.log, final.log and keys.log.

Outstanding on physical iPhone Safari. Check the keyboard, auto-zoom, browser bar collapse, cutouts, bottom safe area, VoiceOver and hardware keyboard link navigation. The local read-only HTTP demo cannot validate production authentication or device permissions. No deploy.

## Short Home results · focused follow-up

Impact before implementation. With one or zero results the previous minimum started after categories and added outer padding. This put the footer 123px past the first mobile screen and 212px past the tablet screen. Three link groups occupied two rows of groups. In a 320px trial a three-column footer retained all eight links, each at least 44px in both dimensions, without page overflow. Reuse the primary Home section, HomeFeedClient, common Footer and existing regression suite. Keep native links, navigation order, visible focus, accessible names, bottom safe area, tab query behavior and the scrolled feed safeguard. No new repository files or dependencies.

### EA-088 verification

- At the top, categories and feed now share one viewport minimum. On a filter action after scrolling beyond the categories, the existing feed minimum is retained when the footer is below the viewport. No scroll listener or forced reset. The common mobile footer places its three groups side by side across user routes. It retains eight destinations, their DOM order, focus indicators and bottom navigation clearance.
- On Chromium with 300ms latency, 120 KB/s down, 50 KB/s up and a 720ms fixture delay, total scroll distance for both one and zero results dropped from 482 to 263px at 320×568 and 390×844. At 768×844 and 1280×844 it dropped from 409 to 197px. The footer started at the first screen boundary in all four cases. At 390px the gap after the single card fell from 427 to 304px and the gap below the empty description from 306 to 245px. Some space remains to keep the footer out of changing results.
- No unexpected layout shifts were recorded in the top or scrolled samples. Switching 12 → 1 → 0 → 12 preserved the 109px mobile and 182px tablet offsets. At 320 and 390px all eight footer links measured at least 44×44px. Tab and Shift+Tab restored visible link focus, the footer axe scans returned no violations and page width matched the viewport. The 320px Terms of Service label wrapped onto two lines.
- The new first-screen assertion failed at 1056px on the old 844px-high preview. Both Playwright cases passed after the fix. Production Web build, affected lint, Web type-check, 17 related unit tests and repo:gate (100%) passed. Captures and measurements are under `ux18/raster/home/type/rows/scroll/compact` in local evidence. These tests used synthetic data and Chromium touch emulation. Physical Safari, screen readers, live ads and hosted CI remain unverified.

## Scrolled Home filters · focused follow-up

Impact before implementation. After scrolling 109px on mobile, the old page-level viewport minimum let the footer move into view by 109px. While the request was pending the previous tab still exposed 12 links. Swiping through those links could leave the next tab scrolled to the footer. Extend the existing Home layout, feed model, feed client and UI governance test. Anchor the minimum at the feed, reset tab pagination in the selection event, keep the same location and pagination behavior and use native loading feedback. No new files, dependencies, controls or keyboard handlers.

### EA-087 results

- Playwright Chromium with touch, 300ms network latency, 120 KB/s download, 50 KB/s upload, plus a 720ms fixture delay. After scrolling to the filters, individual 12-to-one footer shifts fell from 0.19190 to zero at 320×568, 0.12915 to zero at 390×844 and 0.19638 to zero at 768×844. Scroll offsets remained 109, 109 and 182px through one, empty and cached 12-card results. No forced page reset or scroll lock.
- With the Services response withheld until after two swipes, both 390 and 430px stayed at scrollY 482 when the single result arrived. Footer links remained scrollable while pending. Rapid Services → Spare Parts → Devices ended on 12 device fixtures. End kept the last tab focused and the empty view passed scoped axe at 320 and 390px.
- Four focused Chromium checks passed, including the expanded governance test that failed on the previous build. Web production build, scoped lint, Web type-check, 13 feed tests and repo:gate (100%) passed. Local evidence under `ux18/raster/home/type/rows/scroll` includes before, after, held and rapid logs and screenshots. The UI suite uses the existing local userExperience fixture, which must accompany the test changes.
- The feed now reserves a viewport below the header from the feed itself, so short results can require more scrolling to reach footer links. Results describe the measured scenarios, not field CLS. Physical Safari, screen readers, live data, arbitrary deep scrolling into a growing result set and remote CI remain unverified.

## Home multi-row transitions · focused follow-up

Impact before implementation. At 720ms response delay, twelve cards replacing three and then shrinking to one moved the footer through the visible viewport. The previous desktop row minimum did not cover multiple rows or mobile. Reuse the Home primary section and page header offset to size the first screen, then let results grow in normal flow. Replace the fixed desktop reservation and boxed message with the existing simple EmptyState in the available space. Preserve one document scroll, tab roles, keyboard focus, updates and accessible footer links. Extend existing Web checks and fixtures only. No new repository files or dependencies.

### EA-086 verification

- Populated Home with three photo fixtures and an authenticated session. Delayed filter responses by 720ms, then tapped through 12 devices, one service, zero parts and back to devices. The 12-to-one footer shift at 390, 768 and 1280px (844px tall) went from 0.32227, 0.10427 and 0.06774 respectively to zero. At 390px the one-to-empty shift also fell from 0.04382 to zero. No unexpected shift entries or horizontal page overflow on the measured sequence at scroll origin. These are individual Chromium observations, not production CLS percentiles.
- Replaced the fixed desktop result minimum with a Home minimum based on the viewport minus the existing header offset. Results grow normally. The short and empty views now put footer links a scroll away. The empty message uses a compact shared title and suggestion with space distributed above and below. Short landscape screens can require scrolling to see the full message.
- The expanded UI governance case failed on the old build and passed on the new one. Mobile preview fixture checks confirmed 12 / 1 / 0 only on the demo URL and 1 / 1 / 1 on the normal preview. Touch switching, Home key focus return and scrolling to the footer worked. Main-region axe scans returned no violations at 320×568, 430×932 and 844×390. Production Web build, scoped lint, Web type-check, 13 unit tests and local repo:gate passed.
- Local evidence in `ux18/raster/home/type/rows` includes before/after frame logs, screenshots and regression outputs. The demo repeats a photo fixture with distinct IDs. It is for filter transitions only. WebKit was unavailable. Physical devices, screen readers, scrolled refreshes, live ads and remote CI remain unverified.

## Home footer and tablet search · focused follow-up

Impact before implementation. Authenticated SSR rendered three photos, then a catch-all listings mock intercepted Home and returned items instead of ads. Feed height dropped from 490 to 266px at 1280px. Footer y moved from 706 to 647px. Matching the existing SSR data stopped the shift under the same session. Reuse the existing authenticated fixture, HomeAdsPayload, UI governance tests and Home feed. Reserve one desktop result row for a valid populated-to-empty transition. Compact the existing tablet location control and shorten the search hint. Preserve location, GPS, menu and search keyboard handlers, accessible names, visible focus and the single responsive toolbar. No new files, endpoints or dependencies.

### EA-085 results

- The broad Playwright route won because it was registered last. The specific mock also used obsolete keys. Both test paths now use the same typed empty Home response. The corrected fixture still moved the old 768px footer from 659 to 647px. The regression case failed on that build and passed with the desktop row reservation.
- Chromium at 100ms latency and 350 KB/s, 844px high, three photo fixtures. Observed shift at 768px fell from 0.00323 to 0 and at 1280px from 0.01072 to 0. Footer y held at 739px in the matching-data and populated-to-empty runs. This addresses the one-row transition. Short feeds leave extra room under the results. Multi-row replacement, live ads and real-device behavior are outside the measurement.
- Guest and authenticated 768px search width increased from 180 to 212px. The hint measured 95px in 154px of text space. Page width stayed 768px. Location dropdown touch, Escape, search input, Shift+Tab, Tab and Enter navigation passed for both sessions. Both tablet axe scans returned no violations. No OS screen reader or hosted CI sign-off.
- Web production build, type-check, affected runtime lint, repo:gate (100%), five focused Playwright checks and 31 unit checks passed locally. Local evidence under `ux18/raster/home/type/footer` contains `auth-before`, `auth-after` and `auth-same` screenshots and frame logs. These findings supersede the footer and tablet limitations below.

## Desktop header stability · focused follow-up

Repository impact before implementation. Frame sampling at 1280px shows the desktop action row shrinking from 259px to 148px on guest hydration. Restoring the existing test session expands it to 345px and adds a 44px More trigger plus an 8px gap, moving Post Ad left 52px. At 768 and 1024px search also resizes. Extend Header and HeaderActions using existing responsive spacing and the CI UI governance suite. Reserve the shortcut track and align actions to the end of a stable region. Keep mobile chrome, authentication, keyboard order, accessible names, focus rings and callbacks unchanged. No new files or dependencies.

### Header verification

Chromium, 844px height, 100ms latency and 350 KB/s down. Held JavaScript through the initial screenshot, then sampled geometry across hydration with the existing guest and authenticated fixtures. At 768 / 1024 / 1280 / 1440px the guest shifts were 0.00033 / 0.00143 / 0.00091 / 0.00072 before and zero after. No header sources remained in the authenticated run either. At 1280px Post Ad held x=1145px in both states. The reserved space reduces guest search width from 576 to 426px at 1280px and from 315 to 180px at 768px, where the hint is cropped. No mobile layout branch or authentication change.

The two CI UI governance tests failed on the previous build and passed after the change. Five focused Playwright checks and 18 dropdown navigation checks passed, as did Web production build, type-check, affected runtime lint and repo:gate (100%). Guest Login and authenticated More actions passed Tab, Enter, Escape and focus restoration. Both 1280px scoped header axe scans had no violations. Captures and frame logs are in the local evidence folder `ux18/raster/home/type/header` with before, after and auth prefixes.

The authenticated fixture also produced separate footer movement (0.01072 at 1280px). That remains outside the header finding. No physical device, screen reader or hosted CI sign-off.

## Mobile font stability · focused follow-up

Impact before implementation. With the font request held in mobile Chromium, the first Home title painted in Arial then changed to Geist, causing shifts on buttons and metadata at 320, 390 and 430px. At 390px the feed heading widened from 113 to 121px. The grid title and price were both 14px with tight tracking. Extend the existing Web layout, viewport regression, feed heading and shared card metadata using existing tokens. Keep the same font variable, input sizes, links, semantics, navigation, focus rings and image layout. No new runtime files, fonts or dependencies.

Follow-up impact. Frame sampling at 320px showed the main area shrinking from 932 to 682px with fixed card heights. The only consumer of BelowFoldAdSlot is Home. Its hidden, noninteractive 250px placeholder disappears when AdPlacementSlot renders null. Use the default empty loading state in that wrapper. Keep dynamic loading, focus order, ad selection and tracking intact.

Contrast impact. The 390px populated Home axe scan identified one low-contrast ON label. Reuse foreground for the text of the existing power condition badge while preserving its state icon, tint, accessible name and noninteractive behavior.

### Measurements and tradeoffs

- With preload already disabled, late `swap` replaced visible fallback glyphs. Holding the WOFF2 beyond first paint reproduced a width change in five labels in the old Playwright run. With `optional`, the same delayed response produced no observed shift at 320, 390 or 430px. This supersedes the earlier swap decision below. Fast or cached loads can use Geist immediately. A slow first visit may keep the platform fallback until navigation.
- Mobile feed heading 16/700 → 18/600, grid price 14/700 → 16/700, title 14/400 tight → 14/500 normal tracking. Metadata remains 12px. The visible mobile search input measured 16px. All sizes use existing tokens.
- Local Chromium, 844px tall, 100ms latency, 350 KB/s down, three fixture listings with real photographs, consent and location prompts dismissed. Before the spacer change the cold 320/390/430px shifts were 0.02036 / 0.00211 / 0. Removing the spacer eliminated observed mobile shifts and page overflow on both cold and warm visits. At 1280px a cold header shift of 0.00091 remained. These are short lab observations, not production percentiles. The read-only preview rejects POSTs. Filled ad insertion remains untested.
- Local captures under `ux18/raster/home/type` include `3112.json` and `3113.json` with paired delayed screenshots, `cache.json` before the spacer fix and `final/cache.json` after. The latter runs recorded actual Arial on cold load and Geist on reload via Chromium platform font inspection.

### Focused verification

Web production build, Web type-check, repo:gate, affected runtime lint, 41 viewport, typography, hydration and navigation checks, 24 card checks and four Playwright Home cases passed locally. The new delayed-font test failed against the original swap build and passed after the loading change. The 390px populated Home axe scan went from one contrast violation to zero after the badge change. The final 390px cold and warm captures under `contrast/` showed no shifts. Tab and Enter reached main via the skip link. Tab, Shift+Tab and Tab restored visible listing title focus and Enter opened the listing. Touch emulation opened the gallery, Escape dismissed it and Back returned to Home. No new controls, ARIA or focus handling.

Real-device Safari and Android, OS screen readers, live ads, full authenticated journeys and remote CI were not verified in this focused pass. Automated checks do not establish full WCAG compliance. No merge or deployment.

## CSS delivery · Home follow-up

Repository impact. The Web root layout owns the Geist request and the existing viewport test already mocks that font. Extend these two files. Preserve the shared font variable, fallback metrics, swap behavior, styles, focus order and markup. No new runtime files or dependencies.

The optimized Home page requested four blocking stylesheets (21.3 KB encoded) alongside a preloaded 29.3 KB Latin font. The font was nonblocking but competed for bandwidth. The dominant cost was waiting for CSS downloads. Median style recalculation was 3 ms. Combining sheets reduced their count to two but did not improve constrained LCP (428 → 432 ms). Inlining reduced LCP to 280 ms but inflated HTML from 17.7 to 82 KB and lost stylesheet reuse on full navigations. Both experiments were discarded.

**Selected change and evidence**
Disable only the forced Geist preload in the user Web layout. CSS requests the same local font on demand. The mobile preview confirmed both font requests were CSS initiated. The comparison used 390×844 at 2×, Chromium, 50 ms latency, 500,000 bytes/s down, browser cache disabled, alternating runs and one warm-up followed by seven samples per build. The median elapsed time from first CSS request to last CSS response fell from 231 to 195 ms. Median FCP and LCP each fell from 392 to 376 ms. Median document TTFB differed (28 vs 77 ms) and navigation-to-CSS completion rose from 330 to 345 ms. Results are local diagnostics, not a field guarantee.

A later three-repeat check waited for fonts to settle. Maximum observed shift sum with the change was 0.00017. Brief fallback text can appear during font loading. Home, Search and Messages at 390 and 1280px retained Geist and viewport width. Five screenshot pairs matched exactly and mobile Home differed by three pixels. Local evidence in `ux18/raster/home/css` uses 3105 for the original, 3110 for combined, 3111 for inline and 3112 for the selected build. See `fonts-summary.json`, `settled.json` and `css-checks.json`. The mobile preview passed Home → listing → gallery → Back. Web build, five viewport tests, type-check and repo gate passed. ESLint checked the layout and excludes the test file by configuration. No deployment or physical device sign-off.

## Home LCP · targeted investigation

Scope before changes. The same first listing image won the previous Home samples. In Chromium all three SSR preloads began at Low priority. Test a single high-priority first photo using HomeFeedClient, AdCardGrid, AdCardCover and existing SafeImage. Preserve the same sizes, markup geometry, alternative text, focus order and other routes' defaults. No new runtime files, dependencies or API changes. Compare optimized builds under fixed transport profiles before accepting.

### Home-only results · 18 December 2026

The 56 → 92 ms observation was a median of three local repeats per build. The first photo won all six. Median document first byte moved from 10.9 to 21.6 ms and the photo request duration from 15 to 29 ms despite the smaller response. Those stages can overlap. The old trace did not record CSS readiness, so attributing the full difference to a specific code change would be speculative.

The local evidence folder `ux18/raster/home` contains the raw runs and medians. The initial comparisons used different build environments. The final comparison used three isolated optimized builds with identical API settings, synthetic data and photos. Chromium at 390×844, 2× density, disabled browser cache, rotated build order. Each profile used one warm-up plus nine measured loads per build. The constrained profile used 50 ms latency and 500,000 bytes/s down. These guest samples differ from the earlier authenticated captures.

| Home configuration | Normal median LCP | Constrained median LCP |
|---|---:|---:|
| Existing first group eager, retained | 52 ms | 392 ms |
| Only first eager, high priority | 44 ms | 420 ms |
| Only first eager, default priority | 48 ms | 416 ms |

In 58 of 60 samples the last CSS response finished after the LCP photo. First contentful paint and LCP coincided in 59. This identifies rendering readiness as a constraint and does not isolate CSS as the sole cause. A separate same-HTML scheduling experiment measured 360 ms for the old 640w choice and 324 ms for current 384w at the baseline scheduling policy. The original slowdown was not consistently reproducible. Neither scheduling experiment justified a runtime change on slower networks. Keep the prior responsive sizing fix. The new Home SSR test protects early photos, the responsive candidate and lazy later rows. Future inventory runs record the LCP tag, image completion, first paint and CSS completion alongside TTFB.

Local preview verified with touch emulation through Home → listing → gallery → Escape → Back. The LAN gateway accepts reads from the local subnet, blocks mutations including telemetry and monetization POSTs, and serves synthetic data. No real login, payments, deployment or physical device results. Six Home tests, Web type-check and the Home-only diagnostic passed. The separate authenticated diagnostic is a single sample per width and is excluded from the medians.

## UX18 performance follow-up · impact

The development samples mix first compilation and already built routes. The SVG fixture interceptor also bypasses real candidate selection and encoding. Extend the existing Web experience fixtures and screenshot inventory for optional local raster sources, decode checks and navigation/resource timing. Inspect the actual response widths before changing the Web image sizing owner. No new runtime files, DTOs, primitive changes or backend changes. Preserve image alternatives, geometry, gallery controls and tab order.

The first photo pass found 14 original JPEG references across 11 captures of six routes. Extend existing ListingItem, ListingImageTile, ConversationCard and ConversationHeader with SafeImage optimization. Keep native preview URLs, dimensions, current text alternatives, focus and actions. No changes to messages or upload processing.

### Photo measurements and remaining device checks

Final local checks passed for Web build, type-check, edited runtime ESLint, 19 targeted tests, the photo inventory and the thumbnail replay. Repository gate scored 100%. Temporary photo files were removed from the public directory and the test servers stopped.

Public Esparex home, generic listings and device, service and spare-part feeds returned zero items. The local evidence directory `ux18/raster/index.html` credits the three Wikimedia Commons phone photographs used with synthetic users and listings. The SVG interceptor was bypassed by local JPEG paths. The route inventory covers 46 requested paths at 390 and 1280px. Of 92 viewport captures, 43 showed at least one fixture photo (96 image elements). The other 49 had no visible fixture photo. The report substitutes 12 updated captures after fixing six routes. All 92 passed the content, status, overflow, visible intrinsic image width and uncaught error checks. It does not cover every scroll depth or production storage.

- The old development log shows /account/ads at 2.7s including 2.6s Next preparation and 54ms application code, then 145ms including 57ms preparation. Comparing first compilation with warm routes inflated the apparent slowdown. The earlier SVGs could not have measured JPEG overfetch. For future performance comparisons use optimized builds, equivalent fixture data, browser settings and cache conditions. Keep initial requests separate and wait for image decoding. The new inventory records navigation and image resource timing.
- Previously 50vw ignored phone gutters and gaps, while 33vw ignored the desktop sidebar. Search at 390px and 2× displayed a 176px card but selected 640w. The corrected sizes select 384w. Home at 2× and desktop Search also went from 47,565 to 21,274 encoded bytes across the three photos. At 3× the browser retained 640w. The three repeat runs per page after one warm-up gave median 2× Search LCP 88 → 72ms and Home 56 → 92ms. Unthrottled loopback samples are noisy. Home timing and earlier long-task increases remain open, with no proven field speedup.
- Account previews used unoptimized originals and chat used raw images. At 390px the part thumbnail now transfers 719 bytes versus a 6,482,629-byte source. The two edit previews total 7,390 bytes versus 4,811,349 source bytes. The installed Next image handler bypasses optimization for local blob and data previews. No upload or payment workflow change.
- For replay use the existing isolated fixture server and an optimized Web build with the same loopback API origin at build and runtime. Temporarily provide approved local photos in an isolated public directory. Set UI_REVIEW_PHOTOS to their comma-separated root-relative paths on both the fixture server and screenshot test, with UI_UX_EVIDENCE_DIR set and the Chromium desktop project. The optional photo checks reject direct originals and compare selected grid candidates with rendered width and pixel density. Remove the temporary sources and isolate the fixture cache afterward. The normal component suite also checks the account image optimizer URL.
- On an approved preview record phone, OS, browser, connection, route, cold and repeat load, screen recording and observed failures. Check portrait and landscape, touch scrolling, sort position, filters, full photo zoom, Back, virtual keyboard, VoiceOver and TalkBack. Check saved and edited previews without submitting. No live device, remote S3, hosted CI or release acceptance is implied.

## UX18 browser verification · 18 December 2026

This entry supersedes earlier browser-pending notes. Local Chromium used synthetic listing, authenticated seller, business, chat and wallet data. No payment, live account or production write was used. The local evidence folder `01a28778-2716-7461-afb3-eb872dab8516/ux18` contains `index.html`, `summary.json`, per-pass inventories, screenshots and contact sheets. The gallery links 92 route comparisons and eight journey comparisons. Five of the 46 paths redirect at each width. Public, account, posting, edit, help, offline and access-denied layouts were reviewed using screenshots. Coverage of every possible state on every page remains open.

| Finding | Latest browser evidence |
|---|---|
| UX18-12 | More actions opens by tap or Enter. Escape returns focus. End then Enter opens Create Smart Alert with focus inside. Escape restores the shortcut. The shared trigger exposes expanded state. |
| UX18-13 | Captured held response, empty result, simulated 503, manual Retry and populated results. The old recovery required navigation. Retry now preserves the query. |
| UX18-14 | Verified a two-column phone grid and a single-column list with the same fixtures. Visible images had nonzero intrinsic width in the inventory. SVG fixtures cannot establish real raster transfer savings. |
| UX18-15 | Touch gallery, keyboard zoom, Escape and restored focus passed. The reduced-motion sample reported zero motion. Swipe suppression also has a DOM regression test. |
| Sorting | The shared reset effect overrode the router's scroll option on query changes. Price sorting reproduced 24px → 0px at 390×520. Reset on pathname changes only. The regression test now retains 24px and focus on the updated sort control. |

**Rendering evidence**
All 92 first-pass captures returned 200 after redirects, with content, no uncaught page errors and no horizontal document overflow. Four mobile captures showed provisional location text. The capture now waits for the authenticated toolbar when present. A separate pass sampled those four routes plus Home, Search, Wallet and Plans at both widths. The gallery uses these 16 settled captures where available. The initial measurements remain intact.

| Development diagnostic | Baseline | First pass after changes | Repeat on eight matched routes |
|---|---|---|---|
| 390px median LCP | 344 ms | 1,840 ms | 286 ms baseline → 444 ms repeat |
| 1280px median LCP | 166 ms | 392 ms | 168 ms baseline → 282 ms repeat |
| Samples with summed shifts above 0.1, mobile / desktop | 8 / 1 | 0 / 0 | 0 / 0 after |
| Total observed long tasks, mobile / desktop | 13 / 8 | 27 / 30 | 2 / 4 after |

Thirty scroll frame intervals per width at 320, 360, 390, 430 and 768px gave p95 of 16.7–16.8 ms with no interval over 50 ms. This brief emulation does not measure sustained device performance. Compilation, caching and capture timing varied. The shift sum excludes recent input and is not session-window CLS. LCP and long-task increases remain unresolved. Compare identical production builds, caches, CPU and network settings with representative photos before accepting performance. Manual VoiceOver, TalkBack, NVDA, physical keyboard, device rotation and real virtual-keyboard checks remain open. No full WCAG or release sign-off.

**Separate production-build sample**
The local optimized build used synthetic responses, unthrottled Chromium and no live payments or sockets. Two initial server-rendered requests returned 500 because the compiled server expected the fixture at port 5001. After supplying the same loopback fixture there, all 16 captures passed. In `production/route-inventory.json` the eight-route median early LCP sample was 66 ms at 390px and 74 ms at 1280px. No long tasks were observed during that short capture window. Five scroll samples gave p95 of 16.7–16.8 ms. These values cannot establish a production improvement without a comparable optimized baseline. The synthetic fetch-cache entries were isolated after testing.

**Local verification**
Changed runtime ESLint, Web type-check, 580 unit tests, optimized Web build and repository gate passed. Chromium passed 11 accessibility journeys, seven listing edit tests and seven wallet checks. The 12 UI governance tests passed against the optimized build with CI mode enabled after the sorting fix. Added that suite to the existing Web Chromium CI job. Workflow YAML parsed locally. Hosted CI, deployment and merge were not run. The build reported existing React 18 and keyboard utility warnings and could not fetch dynamic sitemap data offline. A separate governance run without the fixture server logged missing synthetic SVG requests, so image evidence comes from the fixture-enabled captures only.

### UX18 visual follow-up · implementation scope

After browser approval, the first local touch replay passed menu dismissal, gallery keyboard zoom, focus restoration, failure and retry. At 390px the captured search term appeared in the sticky field, breadcrumb and heading. The count wrapped beside two view controls. Grid used the same one-column mobile structure as List. A secondary floating menu covered a promotional card advertising the existing persistent Post Ad action. The desktop toolbar and mobile navigation both already use the gated posting hook. Repository impact is limited to existing Web navigation, category, card, search and test owners. Retire the single-consumer duplicate promo after verifying both navigation paths. Keep existing seller compact cards and shared category, listing and navigation data. No new runtime files or contracts.

**Reference review and adaptation**

These are published design studies and screenshots from different versions. No native competitor account or proprietary assets were used.

| Reference | Pattern considered | Esparex decision |
|---|---|---|
| [Zepto design process](https://www.brucira.com/case-studies/zepto) and [comparative search screenshots](https://www.linkedin.com/posts/shivangishrivastava_swiggy-blinkit-zepto-activity-7257029936786354176-siyO) | Search-led discovery and contextual categories | Keep the existing location-aware search, horizontally reachable category names and a compact type selector. No sale or delivery badges. |
| [Zomato dining search flow](https://assets.nextleap.app/submissions/ZomatoTeardown2-2bda97f3-edf4-437b-befe-54cfb5659ece.pdf#page=4) | Location, search and narrow filter row | Show the active sort in the toolbar, move count to heading and retain one filter sheet with fixed actions. Hide the repeated breadcrumb on narrow screens. |
| [Flipkart grocery navigation coverage](https://beebom.com/flipkart-app-design-revamped/) | Quick access to primary destinations and discovery below search | Keep marketplace routes and the existing gated posting flow. Place secondary actions beside bottom navigation on phones and in the header on larger screens. |
| [Blinkit search loading screen](https://uiland.design/screens/blinkit/screens/79166ec5-0896-4c3b-864b-78034f8b73ca/screen/b09951a1-bdc9-4f50-865c-0a5789f82b16) | Card-shaped loading placeholders | One layout map drives both populated and loading grids. Use the existing card skeleton and announce loading. |
| [Instamart design exploration](https://medium.com/design-bootcamp/swiggy-sense-revolutionizing-instamart-search-with-artificial-intelligence-0879923e48b3) | Low-distraction feedback while looking up products | Keep existing query behavior, show contextual feedback and remove image hover zoom and tab scaling. No new recommendation service. |

**Root causes and fixes**

- The former Grid choice explicitly requested compact rows under 640px. Browse Grid now renders two columns on phones and tablets and three from the desktop breakpoint. List stays single-column. One button names the destination view and uses the existing persisted preference. Compact seller rows still advertise 96px images. The earlier UX18-14 note describes the intermediate layout.
- Listing titles, prices, condition and location take priority. The two dense discovery grids omit secondary seller badges. Normal card consumers retain the existing badge option. Home no longer inserts a separate posting tile. The action menu no longer floats over the last card or footer.
- Tablet sample at 768px showed a roughly 75px search field with two visible letters. Fixed location width, toolbar gaps and decorative CTA icon competed for space. Adjusted these existing controls, reserved a full touch target and added a minimum usable search-width check.
- At 390px the first search card moved from y=246 to y=204. Both recovery samples use the same three listings. The original sample navigated to a new query and the revised sample retried the failed query in place.

## UX18 continuation · scope recorded before changes

Continue UX18-12–15 without repeating UX18-01–11/16. Review every user Web route family, including authenticated account, messages, posting/editing and business journeys, using clearly identified fixtures wherever live data is unavailable. Preserve the previous uncommitted changes. No merge, deployment, backend or admin changes are authorized.

Repository Impact Statement: extend existing `BusinessPostFAB`, listing discovery/query state, `imageSizes`, card primitives and Web motion ownership. Reuse authenticated session, catalog, edit-listing and plans/wallet test fixtures. New runtime files: 0 planned. New test fixture file is justified because existing fixture owners separately cover authentication, catalog, editing and wallet; none composes populated discovery/detail/business/chat data consistently for both browser requests and server-rendered public routes. Extend the existing screenshot test owner for route/state capture. Evidence will retain before/after images and measurements rather than treating axe or passing tests as visual approval.

Continuation discovery: Browse uses `responsiveCompactList`, so its mobile image is actually 96px, not a full-width card. UX18-14's original mobile undersizing hypothesis is superseded by this source/runtime evidence: the shared 50vw hint overstates the compact thumbnail; tablet and full-grid sizing also need contextual hints. Populated mobile captures show the optional business badge clipping beside the listing-type badge, excess space between Home tabs/cards, truncated category names, duplicated mobile account headings, 28px chat filters, 32px posting actions and a full public footer inside focused account journeys. Extend those existing consumers; no new product features or business rules.

NEW FILE JUSTIFICATION (test infrastructure only): searched `packages/ui`, Web shared components, hooks/core/contracts and existing Playwright fixtures. Existing runtime owners cover every requested behavior. Two test-only files compose existing fixtures and host the same synthetic responses over loopback for SSR; browser interception alone cannot populate server-rendered detail/catalog pages. Product images are clearly marked synthetic vectors. Fixture setup defects (CommonJS import, a malformed synthetic ID and an invalid chat shape) are corrected in test infrastructure; discarded loading-shell captures are not acceptance evidence. No production auth bypass, data writes or dummy data is added to application code.

## UX18 continuation results · 18 December 2026

**Local implementation, pending visual acceptance.** This entry supersedes the original follow-up statuses below. Git fetch confirmed production branch `main` at `336c4076b` and local base `6e8bb07c3` share tree `ab92930e5`. This proves source parity before local edits. No deployed instance was inspected. No browser was opened after the owner requested source-only work.

### Evidence and decisions

The retained fixture baseline covers 46 requested route patterns at 390×844 and 1280×844. All 92 captures reported HTTP 200 after navigation, readiness, zero uncaught page errors and no document overflow. Five requests per width changed path, including the two browse aliases, business index, category canonicalization and old spare-parts path. These counts describe requests, not distinct final screens. Review used the first viewport sheets and selected full screenshots, including authenticated pages.

| Finding | Evidence before changes | Local implementation | Remaining acceptance |
|---|---|---|---|
| UX18-12 | Touch fixture opened the shortcut menu. Escape left it open. The custom panel had no keyboard dismissal handler. | Reused the shared DropdownMenu, native links and 44px actions. Replaced the competing plus with a secondary menu control. The existing chrome policy controls visibility. | jsdom reproduced lost focus when the trigger wrapped Button. Using DropdownMenuTrigger directly passed Enter, Escape, focus return and no unintended selection. Verify arrow navigation and menu-to-dialog focus on device. |
| UX18-13 | A synthetic 503 produced empty copy with no Retry. Both discovery helpers discarded failures. | Derived client views retain failure separately from empty success and cancellation. Home retains earlier cards on failure and clears them on confirmed empty success. Browse ignores late responses and retries the failed page. Brand/model pages distinguish failure and keep one browse link. | Rejections, successful empty responses and cancellation covered by unit tests. Replay loading → empty → error → Retry → populated in Web. Malformed HTTP 200 responses outside the expected envelope remain untested. |
| UX18-14 | Browse and seller cards showed a clipped second badge at 96px. The old 50vw hint overestimated that width. Desktop preview retained the 96px height. Detail rendered a second blurred copy of the same photo. | Central hints for compact, grid, list and detail. Breakpoint height reset also applies to skeletons. Compact-list cards omit the extra seller badge. Detail uses one uncropped stage image. | Static markup checks width hints, stage image count and compact badge. Synthetic SVGs bypassed raster optimization. Measure real srcset selection and bytes on devices. |
| UX18-15 | The photo zoom area was a div. Gallery controls were nested in a keyboard-activated parent. JS always requested smooth scrolling and CSS covered one entrance effect. | Native sibling buttons, pressed zoom state, common swipe handler, explicit focus return. CSS handles reduced motion and Web scroll callers use one preference helper. | jsdom exercised swipe, synthesized click suppression, zoom, Escape and restored focus. Both scroll preferences are tested. The original motion sample measured only the wrapper. The updated capture checks descendants too. |

**Visual review by journey**

- Home, browse, seller, brand, model and detail pages had crowding or empty space around photos, tabs and calls to action. Category labels now wrap inside a local scroll row, the refresh status shares the heading row and the duplicated catalog invitation is gone. Business contact and gallery controls use larger targets.
- Account, profile, messages, saved items, listings, business, alerts, settings, wallet, purchases and plans shared an unnecessary public footer. One account heading now follows the selected section. Removed duplicate hover photo controls and the wallet header's guessed plan badge. Kept visible upload and removal actions. Chat search and filters have larger touch areas.
- Plan cards retain price, duration, included features and purchase state. Category filters wrap and expose pressed state. The wallet skeleton could render above already visible packages. Only show it while those packages are unavailable. Baseline mobile cumulative shift diagnostics peaked on Plans (0.614), Wallet (0.276) and Ads/Services (0.174 each). These development sums are diagnostic, not production Web Vitals. Attribution and any reduction require new traces.
- Reviewed posting, editing and business forms, help, policy, sitemap, offline and unauthorized screens in the retained samples. No change to submission, verification, payment or entitlement rules. Service and parts fixtures have incomplete catalog coverage. A populated inbox and empty conversation are represented. No successful message write, profile save, checkout or posting is inferred from these screenshots.

**Accessibility and verification boundary**

Reviewed accessible names, landmarks, native controls, pressed states, focus order and restoration. The gallery and shortcut DOM tests use synthetic events without a browser. The menu test substitutes the authenticated action list and mounts the real menu primitive. Real touch, screen readers, keyboard traversal, menu-to-dialog focus, visual contrast, zoom/reflow and production frame timing remain open. No WCAG 2.2 AA certification. The before captures cover populated, loading, empty, error and recovered results across journeys, not every state for every route. Recovery used a separate populated navigation because Retry was absent. No after screenshots or browser regression claims for this continuation.

**Evidence location and replay**

A local index.md links all 92 inventory screenshots and the journey samples. The local evidence directory ends in `01a28778-2716-7461-afb3-eb872dab8516/ux18/before`. Use only PNGs indexed by `route-inventory.json`, the four mobile and four desktop sheets, and `journey-*.png` with `journey-results.json`. Images contain synthetic account and product data. No screenshot binaries are committed.

For local replay, use the loopback fixture only. From the repository root start `SMOKE_FRONTEND_URL=http://127.0.0.1:3100 ./node_modules/.bin/tsx apps/web/tests/fixtures/userExperienceServer.ts`. In a separate shell under `apps/web`, run `NEXT_PUBLIC_API_URL=http://127.0.0.1:3101/api/v1 BACKEND_INTERNAL_URL=http://127.0.0.1:3101 ../../node_modules/.bin/next dev -H 127.0.0.1 -p 3100`. From that same directory run `WEB_FRONTEND_PORT=3100 UI_CAPTURE_PHASE=after UI_UX_EVIDENCE_DIR=/private/tmp/ux18 ../../node_modules/.bin/playwright test tests/auth-screenshots.spec.ts --project=chromium --workers=1`. Compare by requested path and width. Verify focus, no overflow, readable 320px and tablet layouts, realistic images and authenticated success states before release.

**Verification history**

The first run exposed obsolete assertions about hardcoded scroll behavior, inline route lists and duplicate headings. Updated tests exercise the centralized preference, chrome rules and the single account header. The compact image test initially used a rejected remote URL and rendered the fallback. An allowed local image now exercises actual sizes markup. The first repository gate caught a type-only dependency cycle between BuyPlansSection and DynamicPlanCard. The shared profile types file now owns the plan view and category list. A fresh repository audit then found zero blocking violations.

Final repo:gate passed with a 100% repository score. Changed runtime TypeScript files passed ESLint with zero warnings. Web type-check passed. All 580 tests in 95 Web suites passed in single-worker mode. The Web production build exited zero. It logged a React 18 deprecation, ambiguous keyboard duration utility and unavailable listing/business sitemap fetches. Build success does not verify dynamic sitemap contents. The fixture host was stopped before the build. Browser suites, including plans-purchase, were not rerun after the source-only instruction.

## User frontend audit · 18 December 2026

Scope: user Web routes and mobile Web; backend, admin and business rules excluded. This is a source audit plus a live Chromium review of home and search with the API unavailable. Existing location-picker changes were present before the audit and are preserved. Historical screenshots below are not new evidence. Native iOS/Android, authenticated account/payment/chat journeys, physical touch and assistive technology remain unverified.

### Findings and before/after recommendations

| ID / priority | Evidence and root cause | Before → recommended after | Verification scope |
|---|---|---|---|
| UX18-01 / P1 | Live search drawer at 390px: x=74.5, width=331.5, right=406. `BrowseFiltersBar.tsx` adds negative margins and a 380px height to a fixed Sheet. | Clipped options and Apply action → bounded full-height sheet, visible heading, independently scrolling content and fixed action row. | Live reproduced, all breakpoint bounds need recheck. |
| UX18-02 / P1 | `RenderBrowseDrawerFilters.tsx` numeric fields have placeholders but no associated labels. Live AX exposes unnamed steppers. | Unnamed min/max → explicit labels while retaining 16px mobile inputs. | Source and AX verified. |
| UX18-03 / P2 | Live search: filter 42×36, view controls 36×36, sort 62×40. `ListingTypeTabs.tsx` uses 30–34px heights; filter options and action row use 36–40px. | Small touch controls → at least 44px on mobile, preserve desktop density. | Internal target-size rule; these measurements alone do not establish a WCAG failure. |
| UX18-04 / P2 | `FilterTabs.tsx` communicates selection only through color/classes. `BrowseFiltersDrawerPanels.tsx` does likewise for category/type buttons. | Visual selection only → native buttons with pressed state, visible focus, meaningful section label. | Keyboard stays native; do not add tab semantics without tab keyboard behavior. |
| UX18-05 / P1 | Live home and Search each opened a blocking “Backend service unavailable” dialog while the status banner was also present. Discovery fetch helper and category client use default global feedback despite owning empty/fallback UI. | Passive fetch steals focus → use existing silent request policy and retain centralized service status. | Reproduce navigation after change; mutations must retain feedback. |
| UX18-06 / P2 | `StatusBannerHost.tsx` renders the API URL inside a long product message. At 390px this occupies four lines. | Implementation detail in browsing flow → short actionable service status; keep endpoint in diagnostics context. | Source and live screenshot verified. |
| UX18-07 / P2 | `Footer.tsx` renders the same eight links in separate mobile/desktop trees and adds decorative separators, “Verified Safe Marketplace” badge and tagline. Links measured 20px high. | Duplicate trees and unsupported trust claim → one responsive link tree, 44px mobile targets, simple copyright. | Keep all legal/support destinations. |
| UX18-08 / P2 | `HomePromoAdCard.tsx` has decorative glows, badge, plus icon, arrow, buyer-count/free/two-minute claims and a 32px CTA. These claims are static, not contract-derived. | Dense promotional tile → concise neutral invitation and one 44px posting CTA; preserve route. | Source verified; data-loaded feed runtime remains unverified. |
| UX18-09 / P2 | Home displays a Categories heading with no links when API returns an empty category array. `CategoryBrowser.tsx` always renders the section. | Empty heading → omit empty section; retain data-backed categories. | Live failure state verified. |
| UX18-10 / P2 | `HomeFeedClient.tsx` conditionally inserts “Updating listings…” above the grid, displacing it during refresh. | Content jumps down → reserve one status line without remounting cards. | Source verified; no measured CLS claim. |
| UX18-11 / P2 | `a11y-wcag-suite.spec.ts` accepts `focus:outline-none` as evidence of focus, permits zero accordions on `/browse`, and asserts dialog count ≥0 after Escape. | False-positive acceptance → real visible indicator, real search route, expected accordion, actual dismissal and restored trigger focus. | Source verified; authenticated fixtures need runtime check. |
| UX18-12 / P2 | `QuickReplies.tsx` renders short buttons without explicit focus styling; `BusinessPostFAB.tsx` trigger lacks Escape handling and visible-focus utility. | Incomplete keyboard affordances → visible focus and 44px quick replies; audit FAB dismissal separately with authenticated fixture. | Source only; FAB follow-up remains open. |
| UX18-13 / P2 | `getHomeAds` and `getAdsPage` catch failures and return empty successes; live API outage says “No listings”. | Error indistinguishable from empty → follow-up: preserve failure state through existing query/API result owners. | Requires separate data-state review; no business/data semantics changed in this pass. |
| UX18-14 / P2 | Home grid is two columns at mobile; browse grid is one. `AdCardCover.tsx` uses the same 50vw mobile sizes regardless of grid context. | Potential undersized browse image source → measure populated feeds before changing responsive image contract. | Opportunity, not a measured LCP defect. |
| UX18-15 / P2 | `AdImageLightbox.tsx` image zoom is attached to a non-focusable div. `globals.css` reduces only fade-in-up while many feature transforms/transitions remain. | Pointer-only zoom and incomplete reduced motion → preserve explicit zoom button; audit motion across populated/authenticated routes. | Zoom button exists, so full zoom is not pointer-only. No unmeasured conformance claim. |
| UX18-16 / P1 | Authenticated search fixture exposed 4.46:1 contrast on the location suffix beside the title (`BrowseBreadcrumb.tsx`, muted text over the browse surface). | Insufficient contrast → existing secondary foreground token. | Axe reproduced the failure; corrected search scan passes. |

### Ownership and impact before implementation

Repository Impact Statement: existing `Sheet`, `Button`, `Input`, `Label`, `SheetTitle`, `SheetDescription`, native popup policy, navigation link configuration and semantic tokens remain canonical. Extend their user-Web consumers. New runtime files: 0. No new dependencies, DTOs, formatters, primitive variants, viewport JS branches or notification libraries. Existing audit/register/release documents are reused. Duplicate cleanup is limited to the verified footer trees and decorative promo markup; no file is classified as orphaned merely because of its name. Shared package changes would also affect admin, so fixes stay in `apps/web`.

Accessibility pre-check: native buttons/links, shared portalled Sheet and focus restore remain in use; preserve Escape and focus trapping. Add missing field names and selection state. Test keyboard, bounds, input font size, touch target dimensions and axe in the available browser. VoiceOver/NVDA/TalkBack/JAWS, physical touch, tablet hardware, real mobile keyboards and complete WCAG 2.2 AA acceptance cannot be certified by this audit.

Performance baseline: API-unavailable development render only. Home/search at 390px had document width 390px; this did not reveal the clipped fixed drawer. No production LCP/INP/CLS, frame-rate, bundle, network or React Profiler measurements were collected. Optimized `SafeImage`, stable listing keys, memoized cards, cancellable home query and pagination already exist; preserve them. Do not add blanket memoization or delete fallback code without consumer evidence.

### Implemented results and accessibility report

- UX18-01–11 and UX18-16: targeted changes implemented. UX18-12: quick replies improved; authenticated floating-action menu remains a follow-up. UX18-13–15 remain open for data-state, populated-image and motion verification. No claim of a complete frontend redesign or release acceptance.
- Before/after geometry: drawer right edge 406px on a 390px screen before; after, drawer spans 0–320px at 320px. Playwright also checks complete bounds at 390 and 768px. Filter/view/sort actions and drawer buttons now meet the internal 44px mobile target. Price inputs retain 16px font size. Footer destinations each occur once; all eight destinations are preserved.
- Accessibility/ARIA: price fields have associated labels; selection is exposed with pressed state on native buttons. Visible filter heading and description use shared Sheet semantics. Duplicate footer link trees, separators, decorative promo icons/glows, unsupported marketing claims and the trust badge are removed. No third-party feedback library was introduced. Passive category/home discovery uses the existing silent request option; centralized service status remains visible.
- Keyboard/focus: browser tests cover Tab and Shift+Tab containment, Escape dismissal and focus return to Filters, login focus restoration, navigation bypass, desktop accordion expansion and OTP heading hierarchy. Source-reviewed quick replies receive explicit focus rings. These checks are bounded to the tested fixtures.
- Screen readers: accessible names, roles and associations checked through DOM/AX and axe. No VoiceOver, NVDA, TalkBack or JAWS session was run; screen-reader compatibility remains unverified on real assistive technology.
- WCAG 2.2 AA: tested scans pass, including corrected search contrast and filter-dialog labels. This is automated evidence for the tested states, not certification of every page, reader, color theme or device. Physical touch and mouse-only journeys remain open.
- Test quality: removed zero-control/always-true assertions, replaced the old browse test route with Search, and isolated guest authentication with existing API fixtures. The first footer assertion incorrectly included a desktop-only logo in the mobile accessibility tree; it now asserts the eight footer navigation destinations. Initial guest tests depended on unavailable live health/CSRF endpoints; mocks correct their setup without changing authentication implementation.
- Code health: no new runtime files, dependencies, DTOs, primitive copies, suppressions or backend/admin changes. Fresh duplicate scan reports zero clones. Knip reports zero unused files; existing export/type/duplicate baselines are retained, so no speculative file deletion is justified.
- Verification so far: 95 Web suites / 568 tests pass; Web type-check passes; all 21 Chromium accessibility/UI governance tests pass, including axe, 320/390/768px drawer, default desktop, 375px navigation and 760×340px auth height checks. Browser tests use fixtures; live outage checks used the real unavailable API. Production build and final repository gate are recorded below.
- Final verification: Web production build exits 0; final `repo:gate` passes all checks (100% repository health). Source budgets, typography, design-token adoption and fresh JSCPD checks pass. The earlier IPC failures were sandbox execution restrictions; approved reruns passed without changing tooling or baselines. Build warnings remain for existing React 18 deprecation, ambiguous keyboard-duration utility and unavailable sitemap API data; none is evidence of a new UI regression. Changes stay local; no merge/deployment or blanket WCAG/performance sign-off.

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

### EA-105 — Post Ad loading and initial JavaScript

Compared 19bce04b0 with the deferred Post Ad modal in isolated Next production builds. The shared provider previously imported the wizard on every page. It now loads the wizard on demand. The direct route keeps its existing import. The shared loading dialog can be dismissed while the import is pending.

| Chromium mobile fixture | Before | After |
| --- | ---: | ---: |
| Home initial JavaScript, bytes | 1,711,013 | 1,571,636 |
| Home gzip estimate, bytes | 537,071 | 492,902 |
| About gzip estimate, bytes | 507,633 | 463,463 |
| Home median LCP, ms | 296 | 296 |
| Home CLS / horizontal overflow, px | 0 / 0 | 0 / 0 |

Five cold browser contexts per Home build at 375×812 with 80 ms latency, 500,000 bytes/s down and three synthetic listing images. About had one sample per build. Summed unique Next static scripts observed through 1.8 seconds after load, with gzip applied per file. Excluded runs with missing images. Home's first observation rose from 488 to 660 ms. The sample does not establish a latency improvement. Local responses and stubbed API calls limit comparison to the same setup.

Desktop and mobile Chromium exercised cancellation by Escape, focus restoration, reopening, authenticated direct entry, keyboard scroll, breadcrumbs, saved controls and owner promotions. The owner test now uses mouse input in the desktop project and touch in the mobile project. Physical iOS and VoiceOver remain pending.

The table measures the lazy-loading change before the React upgrade. With React 19 in web, admin and shared UI, isolated webpack production builds completed without the React 18 or ambiguous keyboard duration warnings. The same ten Chromium checks passed. Expo keeps its React 18 renderer. Web SSR tests bundle Next image, link and icon imports to avoid loading Expo's React. Production CSP excludes development origins, blocks objects and inline event attributes and retains inline script and style allowances pending a nonce and caching review. The isolated builds had no live sitemap API. Fixture tests do not verify live payments or external integrations.
