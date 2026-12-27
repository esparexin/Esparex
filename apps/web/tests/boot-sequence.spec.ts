import { test } from "@playwright/test";
import { checkPublicBoot } from "./helpers/reviewPerformance";

test.describe("🚀 BOOT SEQUENCE & PERFORMANCE", () => {
  test("Boot: Should not fire duplicate API calls on public home page", ({ page }) =>
    checkPublicBoot(page, "live"));
});
