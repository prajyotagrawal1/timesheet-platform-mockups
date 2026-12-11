import { chromium } from "playwright";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_PATH || path.join(os.homedir(), ".local/bin/google-chrome");
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const products = ["clockify","connecteam","adp","quickbooks-time","timesheet-365"];
for (const p of products) {
  const page = await browser.newPage();
  const errs = [];
  page.on("pageerror", e => errs.push("page: "+e.message));
  page.on("console", m => { if (m.type()==="error") errs.push("console: "+m.text()); });
  const url = "file://" + path.join(ROOT, p, "index.html") + "?now=2026-12-11T09:00";
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(1000);
  } catch (e) {
    errs.push("goto: "+e.message);
  }
  const info = await page.evaluate(() => {
    const app = document.getElementById("app");
    return {
      title: document.title,
      appHtmlLen: app ? app.innerHTML.length : 0,
      appText: app ? app.innerText.slice(0, 220).replace(/\s+/g," ") : "(no #app)",
      hasReview: !!document.getElementById("ts-review"),
      bodyClass: document.body.className,
    };
  }).catch(e => ({ evalErr: e.message }));
  console.log("\n==== " + p + " ====");
  console.log(JSON.stringify(info, null, 2));
  console.log("errors ("+errs.length+"):");
  errs.slice(0, 15).forEach(e => console.log("  - " + e.slice(0, 260)));
  await page.close();
}
await browser.close();
