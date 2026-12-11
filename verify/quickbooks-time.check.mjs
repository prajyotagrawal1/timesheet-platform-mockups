// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// QuickBooks Time mock-up: routes, surfaces, clock → submit → approve → QBO export workflow.
import { launch, fileUrl, check, summary, watchErrors } from "./harness.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NOW = "?now=2026-12-11T09:00";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKEY = "ts.quickbooks-time.session";

async function go(page, hash) {
  await page.evaluate((h) => {
    location.hash = h;
  }, hash);
  await page.waitForTimeout(450);
}

async function loadSurface(page, persona, surface) {
  await page.goto(fileUrl("quickbooks-time/index.html", NOW), { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(
    ([persona, surface, key]) => {
      let s;
      try {
        s = JSON.parse(sessionStorage.getItem(key) || "null");
      } catch {
        s = null;
      }
      if (!s || typeof s !== "object") s = {};
      s.persona = persona;
      s.surface = surface;
      s.signedOut = false;
      if (surface === "kiosk") {
        s.kiosk = s.kiosk || {};
        s.kiosk.screen = "list";
        s.kiosk.userId = null;
      }
      if (surface === "mobile") {
        s.mob = s.mob || {};
        s.mob.screen = null;
        s.mob.tab = s.mob.tab || "overview";
      }
      sessionStorage.setItem(key, JSON.stringify(s));
    },
    [persona, surface, SKEY]
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(650);
}

const browser = await launch();
const page = await browser.newPage();
const errors = watchErrors(page);

await loadSurface(page, "admin", "qbo");

check("review bar", !!(await page.$("#ts-review")));
check("QB namespace", await page.evaluate(() => typeof QB === "object" && typeof QB.render === "function"));
check("QB.qbo.exportApproved", await page.evaluate(() => typeof QB.qbo?.exportApproved === "function"));
check("integrations view", await page.evaluate(() => typeof QB.VIEWS?.integrations?.render === "function"));

const webRoutes = [
  "#/overview",
  "#/time-entries",
  "#/time-entries/weekly",
  "#/approvals",
  "#/schedule",
  "#/assignments",
  "#/team",
  "#/time-off",
  "#/reports",
  "#/reports/payroll",
  "#/reports/wage",
  "#/reports/payroll-summary",
  "#/reports/job-costing",
  "#/reports/hours-by",
  "#/reports/gps",
  "#/reports/mileage",
  "#/reports/punch-export",
  "#/reports/manual-export",
  "#/reports/job-export",
  "#/reports/ale",
  "#/projects",
  "#/settings",
  "#/settings/addons",
  "#/integrations",
  "#/integrations/qbo",
  "#/integrations/qbo/export",
  "#/integrations/qbo/log",
  "#/integrations/gusto",
  "#/integrations/adp",
  "#/integrations/qbd",
  "#/billing",
  "#/invoices",
];

for (const r of webRoutes) {
  await go(page, r);
  const ok = await page.evaluate(() => {
    const app = document.getElementById("app");
    const fatal = app && app.querySelector(".qb-fatal");
    return app && !fatal && app.innerHTML.length > 120;
  });
  check("route " + r, ok, errors.slice(-1).join("; "));
}

await loadSurface(page, "manager", "classic");
check("classic shell", !!(await page.$(".qb-skin-classic")));
check("classic QBO menu", !!(await page.$('[data-act="classicQbo"]')));

await loadSurface(page, "manager", "mobile");
await page.click('[data-act="mobTab"][data-id="more"]');
await page.waitForTimeout(200);
await page.click('[data-act="mobCrewOpen"]');
await page.waitForTimeout(250);
check("mobile crew screen", !!(await page.$(".qm-crewlist")));
await loadSurface(page, "mobile", "mobile");
check("mobile shell", !!(await page.$(".qm-app")));
for (const tab of ["overview", "clock", "schedule", "timeoff", "more"]) {
  await page.click('[data-act="mobTab"][data-id="' + tab + '"]');
  await page.waitForTimeout(200);
  check("mobile tab " + tab, !!(await page.$(".qm-main")));
}

await loadSurface(page, "kiosk", "kiosk");
check("kiosk list", !!(await page.$(".qk-grid")));
const pinUser = await page.evaluate(() => {
  const u = QB.users().filter((x) => QB.hasKiosk(x))[0];
  return u ? { id: u.id, pin: u.kioskPin } : null;
});
if (pinUser) {
  await page.click('[data-act="kioskPick"][data-uid="' + pinUser.id + '"]');
  await page.waitForTimeout(200);
  const digits = String(pinUser.pin).padStart(4, "0").slice(-4);
  for (const d of digits.split("")) {
    await page.click('[data-act="kioskPin"][data-v="' + d + '"]');
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(400);
  check("kiosk punch screen", !!(await page.$(".qk-punch, .qk-actions")));
}

const workflow = await page.evaluate(() => {
  try {
    QB.store.reset();
    QB.resetSession();
    QB.sess.persona = "alex";
    QB.sess.surface = "qbo";
    QB.sess.signedOut = false;
    QB.saveSession();
    const alex = QB.user("u4");
    const payroll = QB.user("u10");
    const maya = QB.user("u1");
    if (!alex || !payroll || !maya) return { ok: false, step: "users" };
    if (!QB.st().qbo.connected) {
      const c = QB.qbo.connect(maya);
      if (!c.ok) return { ok: false, step: "connect", err: c.error };
    }
    const day = "2026-12-10";
    const from = day;
    const to = day;
    const jobId = QB.st().jobcodes.find((j) => !j.archived && j.type === "regular" && j.assignedUserIds.indexOf(alex.id) !== -1)?.id || "p6";
    const cin = QB.clock.in(alex.id, { jobcodeId: jobId, customFields: { cf3: "WF-VERIFY-1" } }, { via: "Website", at: day + "T08:00" });
    if (!cin.ok) return { ok: false, step: "clock-in", err: cin.error };
    const cout = QB.clock.out(alex.id, { via: "Website", at: day + "T16:30", customFields: { cf3: "WF-VERIFY-1" } });
    if (!cout.ok) return { ok: false, step: "clock-out", err: cout.error };
    const sub = QB.appr.submit(alex.id, from, to, "Submitting my week.");
    if (!sub.ok) return { ok: false, step: "submit", err: sub.error };
    const appr = QB.appr.approve(payroll, [alex.id], from, to);
    if (!appr.ok) return { ok: false, step: "approve", err: appr.error };
    const ex = QB.qbo.exportApproved(maya, { from: day, to: day });
    if (!ex.ok) return { ok: false, step: "export", err: ex.error, eligible: QB.qbo.eligible(from, to, alex.id).length };
    const ts = QB.ts.forUser(alex.id).filter((t) => t.date === day && t.exported);
    return { ok: true, exported: ex.count, locked: QB.ts.dateLocked(alex.id, to), activities: QB.st().qbo.timeActivities.length, tsExported: ts.length };
  } catch (e) {
    return { ok: false, step: "exception", err: String(e && e.message) };
  }
});

check("workflow clock→submit→approve→export", workflow.ok, workflow.ok ? "" : JSON.stringify(workflow));
if (workflow.ok) {
  check("workflow exported count", workflow.exported > 0);
  check("workflow locked period", workflow.locked === true);
}

const coveragePath = path.join(ROOT, "coverage", "QuickBooks_Time_Coverage.md");
check("coverage doc exists", fs.existsSync(coveragePath));

const fatalErr = errors.filter((e) => !/favicon/i.test(e));
check("no page/console errors", fatalErr.length === 0, fatalErr.join(" | "));

await browser.close();
summary("quickbooks-time");