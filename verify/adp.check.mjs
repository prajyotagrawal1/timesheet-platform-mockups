// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// ADP Workforce Now mock-up: smoke, role workflows, and payroll-close path (pinned clock).
import { launch, fileUrl, check, summary, watchErrors } from "./harness.mjs";
import path from "node:path";
import fs from "node:fs";

const PINNED = "?now=2026-12-11T09:00";
const URL = fileUrl("adp/index.html", PINNED);
const SHOTS = "/tmp/adp-shots";

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = watchErrors(page);

async function shot(name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name + ".png"), fullPage: false });
}

async function persona(id) {
  await page.selectOption('[data-rv="persona"]', id);
  await page.waitForTimeout(450);
}

async function surface(id) {
  await page.selectOption('[data-rv="surface"]', id);
  await page.waitForTimeout(450);
}

async function hash(route) {
  await page.evaluate((r) => { location.hash = r; }, route);
  await page.waitForTimeout(600);
}

async function dismissModals() {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  await page.evaluate(() => {
    document.querySelectorAll(".ts-modal [data-act='cancel'], .ts-modal [data-id='cancel']").forEach(function (b) { b.click(); });
  });
  await page.waitForTimeout(150);
}

async function clickAct(act) {
  await dismissModals();
  await page.locator(`[data-act="${act}"]`).first().click({ timeout: 8000 });
  await page.waitForTimeout(400);
}

async function confirmModal() {
  const ok = page.locator('.ts-modal button[data-modal-action="confirm"]');
  if ((await ok.count()) > 0) await ok.first().click({ timeout: 5000 });
  await page.waitForTimeout(450);
}

async function state() {
  return page.evaluate(() => {
    var E = ADP.eng;
    var A = ADP.act;
    var s = ADP.st();
    var pid = E.curPeriod().id;
    return {
      user: s.session.userId,
      role: s.session.role,
      period: pid,
      periodStatus: E.period(pid).status,
      openMarcus: !!E.openPair("u7"),
      diegoErr: E.timecard("u9", pid).exceptions.filter(function (e) { return e.severity === "Error" && !e.resolved; }).length,
      blocking: A.prepareChecks(pid).blocking,
      batches: s.payroll.batches.filter(function (b) { return b.periodId === pid && b.status !== "Voided"; }).length,
    };
  });
}

await page.goto(URL, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
await page.click('[data-rv="reset"]');
await page.waitForTimeout(800);
check("loads with review bar", !!(await page.$("#ts-review")));
check("renders employee home", (await page.textContent("#app"))?.includes("Your Time"));
await shot("01-employee-home");
check("no boot errors yet", errors.length === 0, errors.join("; "));

await persona("u4");
await hash("#/time/timecard");
await page.waitForTimeout(400);
check("employee timecard route", (await page.title()).includes("Timecard"));
await shot("02-employee-timecard");

await hash("#/home");
await page.waitForTimeout(400);
await clickAct("e-punch");
await page.waitForTimeout(500);
var punched = await page.evaluate(() => !!ADP.eng.openPair("u4"));
check("employee web clock in", punched);
await shot("03-after-clock-in");

await surface("mobile");
await page.waitForTimeout(500);
check("mobile surface renders", (await page.$(".adp-mob")) !== null);
await page.locator(".adp-mob-nav [data-act='mob-tab'][data-tab='clock']").click();
await page.waitForTimeout(400);
check("mobile clock tab", (await page.textContent(".adp-mob-scroll"))?.includes("Recent punches"));
await shot("04-mobile-clock");

await surface("kiosk");
await page.waitForTimeout(500);
check("kiosk surface", (await page.$(".adp-kiosk")) !== null);
await shot("05-kiosk-home");

await surface("web");

await page.evaluate(() => {
  var A = ADP.act;
  var E = ADP.eng;
  var D = TS.d;
  var s = ADP.st();
  var pid = E.curPeriod().id;
  var prev = s.session.userId;
  function as(uid, fn) {
    A.mut(function (st) { st.session.userId = uid; st.session.role = st.users[uid].practitioner ? "Practitioner" : st.users[uid].isSupervisor ? "Manager" : "Employee"; });
    return fn();
  }
  as("u7", function () { var o = E.openPair("u7"); if (o) return A.punch("u7", "out", { source: "Mobile" }); });
  as("u4", function () { var o = E.openPair("u4"); if (o) return A.punch("u4", "out", { source: "Web" }); });
  A.mut(function (st) {
    st.pairs.forEach(function (x) {
      if (x.inAt && !x.outAt && x.date <= TS.clock.today() && !x.adj) x.outAt = x.date + "T17:00";
      if (x.dirty) x.dirty = false;
    });
  });
  as("u13", function () {
    A.mut(function (st) { st.session.role = "Practitioner"; });
    A.processAll(pid);
    s.people.filter(function (p) { return p.status === "Active" && p.entryType !== "view"; }).forEach(function (p) {
      var st = E.status(p.id, pid);
      if (st.missing || st.errors) return;
      if (st.empRequired && !st.empApproved) A.mgrApprove(p.id, pid, { type: "timecard" }, { onBehalf: true });
      if (st.mgrRequired && st.mgr !== "Approved") A.mgrApprove(p.id, pid, { type: "timecard" }, {});
    });
  });
  A.mut(function (st) { st.session.userId = prev; });
});

await persona("u5");
await hash("#/team/totals");
await page.waitForTimeout(600);
await shot("06-manager-totals");
var st1 = await state();
check("manager totals: marcus not open", !st1.openMarcus);
check("manager totals: diego errors cleared", st1.diegoErr === 0);

await persona("u13");
await hash("#/prepare");
await page.waitForTimeout(700);
await shot("07-prepare");
await clickAct("pp-start");
await page.waitForTimeout(400);
var st2 = await state();
check("prepare checks blocking cleared", st2.blocking === 0, String(st2.blocking));

await page.locator('[data-act="pp-report"][data-r="exception"]').click();
await page.waitForTimeout(400);
await hash("#/prepare");
await page.waitForTimeout(400);
await page.locator('[data-act="pp-report"][data-r="detail"]').click();
await page.waitForTimeout(400);
await hash("#/prepare");
await page.waitForTimeout(400);
var reportsOk = await page.evaluate(() => {
  var per = ADP.eng.period(ADP.eng.curPeriod().id);
  return !!(per.prepReports && per.prepReports.exception && per.prepReports.detail);
});
check("prep reports marked viewed", reportsOk);

await clickAct("pp-export");
await page.waitForTimeout(800);
var st3 = await state();
check("payroll export batch created", st3.batches >= 1, String(st3.batches));

await clickAct("pp-finish");
await confirmModal();
var curPid = await page.evaluate(() => ADP.eng.curPeriod().id);
var locked = await page.evaluate((id) => ADP.eng.period(id).status === "Locked", curPid);
check("pay cycle locked after finish", locked);
await shot("08-prepare-locked");

await hash("#/process/payroll?period=" + encodeURIComponent(curPid));
await page.waitForTimeout(600);
await shot("09-payroll-cycle");
await clickAct("cy-start");
await clickAct("cy-import");
await page.evaluate(() => {
  var el = document.getElementById("cy-insp");
  if (el) el.checked = true;
});
await clickAct("cy-verify");
await clickAct("cy-preview");
await clickAct("cy-process");
await confirmModal();
await page.waitForTimeout(1000);
var processed = await page.evaluate(() => {
  var c = ADP.act.cycleFor(ADP.eng.curPeriod().id);
  return c && c.step === "Processed";
});
check("payroll cycle processed", processed);
await shot("10-payroll-processed");

check("no console/page errors", errors.length === 0, errors.slice(0, 5).join("; "));

await browser.close();
summary("ADP mock-up verify");