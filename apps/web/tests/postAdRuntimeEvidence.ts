import { expect, type Page, type TestInfo } from "@playwright/test";

type RuntimeIssue = {
  type: "console" | "pageerror" | "requestfailed";
  text: string;
  url?: string;
};

function collectRuntimeEvidence(page: Page) {
  const issues: RuntimeIssue[] = [];

  page.on("console", (message) => {
    if (!["warning", "error"].includes(message.type())) return;
    issues.push({
      type: "console",
      text: `[${message.type()}] ${message.text()}`,
      url: message.location().url,
    });
  });

  page.on("pageerror", (error) => {
    issues.push({ type: "pageerror", text: error.message });
  });

  page.on("requestfailed", (request) => {
    issues.push({
      type: "requestfailed",
      text: request.failure()?.errorText || "request failed",
      url: request.url(),
    });
  });

  return issues;
}

function criticalRuntimeIssues(issues: RuntimeIssue[]) {
  return issues.filter((issue) => {
    if (issue.type === "pageerror") return true;
    if (issue.type === "requestfailed" && /\/api(\/|$)/.test(issue.url || "")) {
      return true;
    }
    if (issue.type === "console" && /hydration|uncaught|runtime error/i.test(issue.text)) {
      return true;
    }
    return false;
  });
}

async function attachRuntimeEvidence(testInfo: TestInfo, issues: RuntimeIssue[]) {
  await testInfo.attach("post-ad-runtime-evidence.json", {
    contentType: "application/json",
    body: Buffer.from(JSON.stringify({ issues }, null, 2)),
  });
}

export async function withRuntimeEvidence(
  page: Page,
  testInfo: TestInfo,
  run: () => Promise<void>
) {
  const issues = collectRuntimeEvidence(page);
  try {
    await run();
  } finally {
    await attachRuntimeEvidence(testInfo, issues);
  }
  expect(criticalRuntimeIssues(issues)).toEqual([]);
}
