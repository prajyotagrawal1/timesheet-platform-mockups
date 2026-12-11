// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Playwright harness for the Clockify mock-up: load, key routes, timer, approval, CSV export.
import { launch, ROOT, check, summary, watchErrors, fileUrl } from "./harness.mjs";
import path from "node:path";

const browser = await launch();
const page = await browser.newPage();
const errors = watchErrors(page);
const url = fileUrl("clockify/index.html", "?now=2026-12-11T09:00");
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(800);

const boot = await page.evaluate(() => {
  const app = document.getElementById("app");
  return {
    hasReview: !!document.getElementById("ts-review"),
    appLen: app ? app.innerHTML.length : 0,
    title: document.title,
    hash: location.hash,
  };
});
check("review bar present", boot.hasReview);
check("app rendered", boot.appLen > 50000, String(boot.appLen));
check("title mentions Clockify", /Clockify/.test(boot.title), boot.title);

const routes = [
  "#/tracker",
  "#/timesheet",
  "#/calendar",
  "#/dashboard",
  "#/reports/summary",
  "#/reports/detailed",
  "#/approvals",
  "#/projects",
  "#/time-off",
  "#/expenses",
  "#/invoices",
  "#/scheduling",
  "#/settings/general",
  "#/subscription",
];
for (const hash of routes) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(350);
  const ok = await page.evaluate(() => {
    const main = document.querySelector("#ck-main");
    const t = main ? main.innerText : "";
    return !!(main && main.innerHTML.length > 80 && !/This page is not available/.test(t));
  });
  check("route " + hash, ok);
}

// Timer start/stop as regular user (Priya)
await page.selectOption("#ts-review-persona", { label: /Regular user: Priya/ }).catch(() => {});
await page.evaluate(() => {
  const sel = document.querySelector("#ts-review-persona");
  if (sel) {
    for (const o of sel.options) {
      if (o.textContent.indexOf("Priya") !== -1) { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); break; }
    }
  }
});
await page.waitForTimeout(600);
await page.evaluate(() => { location.hash = "#/tracker"; });
await page.waitForTimeout(400);

const timer = await page.evaluate(async () => {
  if (typeof CK === "undefined" || !CK.api) return { err: "CK missing" };
  const uid = CK.me().id;
  const stop0 = CK.api.running(uid);
  if (stop0) CK.api.stopTimer(uid, { force: true });
  const st = CK.api.startTimer(uid, { note: "Verify timer run", projectId: "p1", taskId: "t2" });
  if (!st.ok) return { err: st.error };
  CK.refresh();
  await new Promise((r) => setTimeout(r, 1500));
  const run = CK.api.running(uid);
  const live = document.querySelector("[data-ck-live]");
  const sp = CK.api.stopTimer(uid, { force: true });
  return { started: true, live: live ? live.textContent : "", stopped: sp.ok, entries: CK.S().entries.filter((e) => e.note === "Verify timer run" && e.end).length };
});
check("timer start/stop API", timer.started && timer.stopped, JSON.stringify(timer));
check("live timer ticked", !!(timer.live && /[1-9]/.test(timer.live)), timer.live);

// Approval path: submit current week as Priya, approve as manager
await page.evaluate(() => {
  const sel = document.querySelector("#ts-review-persona");
  if (sel) {
    for (const o of sel.options) {
      if (o.textContent.indexOf("Priya") !== -1) { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); break;
      }
    }
  }
});
await page.waitForTimeout(400);
const sub = await page.evaluate(() => {
  const u = CK.user("u3");
  const wk = TS.d.weekStart(TS.clock.today(), 1);
  return CK.api.submit(CK.user("u3"), "u3", wk, "TIMESHEET");
});
check("timesheet submit", sub.ok || (sub.error && sub.error.indexOf("already") !== -1), sub.error || "ok");

await page.evaluate(() => {
  const sel = document.querySelector("#ts-review-persona");
  if (sel) {
    for (const o of sel.options) {
      if (o.textContent.indexOf("Jordan") !== -1) { sel.value = o.value; sel.dispatchEvent(new Event("change", { bubbles: true })); break; }
    }
  }
});
await page.waitForTimeout(500);
const appr = await page.evaluate(() => {
  const wk = TS.d.weekStart(TS.clock.today(), 1);
  const req = CK.S().approvals.filter((r) => r.userId === "u3" && r.start === wk && r.kind === "TIMESHEET" && r.state === "PENDING")[0];
  if (!req) return { ok: false, err: "no pending" };
  const r = CK.api.approve(CK.user("u2"), req.id);
  return { ok: r.ok, err: r.error };
});
check("approval approve", appr.ok, appr.err || "");

// CSV export from summary report
await page.evaluate(() => { location.hash = "#/reports/summary"; CK.runtime.ui = CK.runtime.ui || {}; });
await page.waitForTimeout(500);
const csv = await page.evaluate(() => {
  try {
    if (!CK.eng || !CK.rep || !CK.rep.exportData) return { ok: false, err: "no export" };
    const ds = CK.rep.dataset("summary");
    CK.rep.exportData(ds, "csv");
    const f = CK.runtime.lastFile;
    return { ok: f && f.kind === "csv" && f.headers && f.headers.length > 0 && f.rows && f.rows.length > 0, name: f && f.name };
  } catch (e) {
    return { ok: false, err: String(e.message) };
  }
});
check("summary CSV export", csv.ok, JSON.stringify(csv));

check("no page errors", errors.length === 0, errors.join("; "));
await browser.close();
summary("clockify");