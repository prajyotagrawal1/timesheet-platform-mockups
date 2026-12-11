// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Timesheet 365 mock-up: drives the real UI and core APIs (pinned clock, full workflows).
import fs from "node:fs";
import path from "node:path";
import { launch, fileUrl, check, summary, watchErrors, ROOT } from "./harness.mjs";

const SHOTS = "/tmp/t365-shots";
fs.mkdirSync(SHOTS, { recursive: true });
const URL = fileUrl("timesheet-365/index.html", "?now=2026-12-11T09:00&nowelcome");

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = watchErrors(page);

async function shot(name) {
  await page.screenshot({ path: path.join(SHOTS, name + ".png") });
}

await page.goto(URL);
await page.waitForTimeout(400);
check("app shell loads", !!(await page.$(".t-shell")));
check("no errors on load", errors.length === 0, errors.join("; "));
await shot("01-weekly-load");

const seedOk = await page.evaluate(() => {
  const T = window.T365;
  return { users: T.s().users.length, ts: T.s().timesheets.length, plan: T.s().plan };
});
check("seed has users", seedOk.users >= 12, String(seedOk.users));
check("seed has timesheets", seedOk.ts >= 50, String(seedOk.ts));
check("enterprise plan", seedOk.plan === "enterprise", seedOk.plan);

const wf = await page.evaluate(() => {
  const T = window.T365;
  const D = TS.d;
  T.store.reset();
  T.session.uid = "u3";
  T.saveSession();
  const ws = "2026-12-07";
  const work = T.W.load("u3", ws);
  const sub = T.W.submit(work, "u3");
  if (!sub.ok) throw new Error(sub.errors.join("; "));
  const approveAll = (actor) => {
    for (let round = 0; round < 24; round++) {
      let acted = false;
      T.s().timesheets.forEach((ts) => {
        Object.keys(ts.flows || {}).forEach((pid) => {
          if (T.A.eligibility(ts, pid, actor).ok) {
            const d = T.A.decide({ tsId: ts.id, projectId: pid, actor, action: "Approved", comment: "Looks good" });
            if (!d.ok) throw new Error(d.error || "decide failed");
            acted = true;
          }
        });
      });
      if (!acted) break;
    }
  };
  ["u2", "u1", "u10"].forEach(approveAll);
  const ts = T.findTs("u3", ws);
  const st1 = T.tsStatus(ts);
  const facts = T.C.facts({ viewer: "u10", from: ws, to: D.addDays(ws, 6) }).filter((f) => f.userId === "u3");
  TS.download("Timesheet365_verify.csv", TS.csv(facts.map((f) => [f.date, T.hm(f.minutes), f.status]), ["Date", "Hours", "Status"]));
  const leave = T.TO.apply({
    userId: "u3",
    typeId: "lt3",
    from: "2026-12-22",
    to: "2026-12-22",
    partial: "Full",
    reason: "Personal errand",
    by: "u3",
  });
  if (!leave.ok) throw new Error(JSON.stringify(leave.errors));
  const ex = T.EX.save(
    {
      id: T.id("ex"),
      userId: "u3",
      typeId: "et6",
      date: "2026-12-05",
      amount: 42.5,
      currency: "USD",
      merchant: "Austin Books",
      description: "Technical book",
      receipt: { name: "receipt.pdf", size: 1200 },
      selfDecl: true,
    },
    "u3",
    true
  );
  if (!ex.ok) throw new Error(JSON.stringify(ex.errors));
  return {
    submitted: sub.status,
    approved: st1,
    flowP1: (ts.flows.p1 || {}).status,
    exportName: TS.lastDownload && TS.lastDownload.filename,
    leaveId: leave.req.id,
    claim: ex.rec.number,
  };
});
check("employee submit timesheet", wf.submitted === "Submitted", wf.submitted);
check("manager/finance approve", wf.approved === "Approved", wf.approved + " p1=" + wf.flowP1);
check("programmatic CSV export", wf.exportName === "Timesheet365_verify.csv", wf.exportName);
check("leave request created", !!wf.leaveId);
check("expense claim submitted", !!wf.claim, wf.claim);

await page.evaluate(() => {
  location.hash = "#/home/weekly?week=2026-12-07";
});
await page.waitForTimeout(350);
await shot("02-weekly-filled");
check("weekly grid visible", !!(await page.$(".t-wk")));

await page.evaluate(() => {
  location.hash = "#/home/approval";
});
await page.waitForTimeout(350);
await shot("03-approval");

await page.selectOption('[data-rv="persona"]', "u2");
await page.waitForTimeout(300);
await page.evaluate(() => (location.hash = "#/dashboard"));
await page.waitForTimeout(350);
await shot("04-dashboard");
check("dashboard tiles", (await page.locator(".t-dash-tile").count()) >= 4);

await page.selectOption('[data-rv="persona"]', "u10");
await page.waitForTimeout(300);
await page.evaluate(() => (location.hash = "#/reports/all"));
await page.waitForTimeout(350);
await page.click('[data-act="rep-export"]');
await page.waitForTimeout(250);
const exported = await page.evaluate(() => !!(window.TS.lastDownload && window.TS.lastDownload.filename && window.TS.lastDownload.filename.endsWith(".csv")));
check("report CSV export", exported);

await page.evaluate(() => (location.hash = "#/leave/home"));
await page.waitForTimeout(250);
await shot("05-leave");
check("leave home", (await page.textContent("body")).includes("Time Off"));

await page.evaluate(() => (location.hash = "#/expense/mine"));
await page.waitForTimeout(250);
await shot("06-expense");

await page.selectOption('[data-rv="surface"]', "teams");
await page.waitForTimeout(400);
await page.evaluate(() => (location.hash = "#/teams/activity"));
await page.waitForTimeout(350);
await shot("07-teams");
check("teams activity", (await page.textContent("body")).includes("Activity"));

await page.selectOption('[data-rv="persona"]', "u10");
await page.waitForTimeout(250);
await page.evaluate(() => (location.hash = "#/admin/clients"));
await page.waitForTimeout(300);
await shot("08-admin-clients");
check("admin grid", (await page.$(".t-grid")) != null);

await page.evaluate(() => (location.hash = "#/settings"));
await page.waitForTimeout(300);
await shot("09-settings");

check("no page errors after workflows", errors.length === 0, errors.join("; "));

await browser.close();
summary("timesheet-365");