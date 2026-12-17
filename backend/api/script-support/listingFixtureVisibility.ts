import { MOBILE_VISIBILITY } from "@esparex/contracts";

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */
export type RevealExpectation = "mobile" | "masked" | "request_only" | "hidden";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */
export function resolveRevealExpect(raw: string | undefined): RevealExpectation {
    const supported: RevealExpectation[] = ["mobile", "masked", "request_only", "hidden"];
    const trimmed = (raw ?? "mobile").trim().toLowerCase();
    // Tolerate the older phone_request_required label used in some CI runs
    const normalized = trimmed === "phone_request_required" ? "request_only" : trimmed;
    if (supported.includes(normalized as RevealExpectation)) return normalized as RevealExpectation;
    console.warn(`[smoke-fixtures] Unknown SMOKE_FIXTURE_REVEAL_EXPECT "${raw}". Defaulting to "mobile".`);
    return "mobile";
}

/**
 * Map reveal expectation → User.mobileVisibility value.
 * "masked" uses SHOW but the seller has no phone number, so the API
 * returns a masked placeholder — the test expects the masked UI.
 */
export function revealExpectToMobileVisibility(expect: RevealExpectation): string {
    switch (expect) {
        case "mobile":       return MOBILE_VISIBILITY.SHOW;
        case "masked":       return MOBILE_VISIBILITY.SHOW; // no phone → masked UI
        case "request_only": return MOBILE_VISIBILITY.ON_REQUEST;
        case "hidden":       return MOBILE_VISIBILITY.HIDE;
    }
}
