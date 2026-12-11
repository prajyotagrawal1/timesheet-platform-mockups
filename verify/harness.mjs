// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Shared Playwright harness for the timesheet platform mockup checks.
// Run any check with:  node documents/other/timesheet-platform-mockups/verify/<name>.mjs
// Uses the system Chrome (CHROME_PATH or ~/.local/bin/google-chrome) so no browser download is needed.
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export async function launch() {
  const executablePath = process.env.CHROME_PATH || path.join(os.homedir(), ".local/bin/google-chrome");
  return chromium.launch({ executablePath, headless: true });
}

export function fileUrl(rel, query = "") {
  return "file://" + path.join(ROOT, rel) + query;
}

/** Collects console errors and page errors so a check can fail on them. */
export function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console.error: " + m.text());
  });
  return errors;
}

let passed = 0;
let failed = 0;
export function check(name, cond, detail = "") {
  if (cond) {
    passed += 1;
    console.log("  ok   " + name);
  } else {
    failed += 1;
    console.log("  FAIL " + name + (detail ? " -> " + detail : ""));
  }
}
export function summary(label) {
  console.log(`\n${label}: ${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}
