// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Connecteam mock-up: load file://, walk key routes, assert no console errors and core UI.
import { launch, fileUrl, check, summary, watchErrors } from "./harness.mjs";

const NOW = "?now=2026-12-11T09:00";

async function go(page, hash) {
  await page.evaluate((h) => {
    location.hash = h;
  }, hash);
  await page.waitForTimeout(450);
}

async function loadSurface(page, persona, surface) {
  await page.goto(fileUrl("connecteam/index.html", NOW), { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(
    ([persona, surface]) => {
      sessionStorage.setItem("ct.persona", persona);
      sessionStorage.setItem("ct.surface", surface);
    },
    [persona, surface]
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(600);
}

const browser = await launch();
const page = await browser.newPage();
const errors = watchErrors(page);

await loadSurface(page, "owner", "web");

check("review bar", !!(await page.$("#ts-review")));
check("CT.pages.overview", await page.evaluate(() => typeof CT.pages.overview === "function"));
check("overview tiles", !!(await page.$('[data-testid="overview-tiles"]')));

const webRoutes = [
  "#/overview",
  "#/timeclock",
  "#/timeclock/tc2/today",
  "#/timeclock/tc2/timesheets",
  "#/timeclock/tc2/payroll",
  "#/users/users",
  "#/jobs",
  "#/scheduling",
  "#/timeoff/requests",
  "#/forms",
  "#/tasks",
  "#/updates",
  "#/chat",
  "#/directory",
  "#/docs",
  "#/automations",
  "#/settings/general",
  "#/settings/audit",
];

for (const r of webRoutes) {
  await go(page, r);
  const ok = await page.evaluate(() => {
    const root = document.getElementById("ct-root");
    const fatal = root && root.querySelector(".ct-fatal");
    if (fatal || window.__ctRenderError) return false;
    return root && root.innerHTML.length > 80;
  });
  check("route " + r, ok, errors.slice(-1).join("; "));
}

const clockId = await page.evaluate(() => (CT.S().clocks.filter((c) => !c.archived)[0] || {}).id);
if (clockId) {
  await go(page, "#/timeclock/" + clockId + "/today");
  check("today table", !!(await page.$('[data-testid="today-table"]')));
  await go(page, "#/timeclock/" + clockId + "/timesheets");
  check("ts table", !!(await page.$('[data-testid="ts-table"]')));
  check("approval progress", !!(await page.$('[data-testid="approval-progress"]')));
  await go(page, "#/timeclock/" + clockId + "/payroll");
  check("payroll prep", !!(await page.$('[data-testid="prep-missing"], [data-testid="progression"], .ct-prepcard')));
}

await loadSurface(page, "alex", "mobile");
check("mobile home", !!(await page.$(".ct-m-home, .ct-m")));
for (const r of ["#/m/home", "#/m/clock", "#/m/timesheets", "#/m/schedule", "#/m/timeoff", "#/m/more"]) {
  await go(page, r);
  check("mobile " + r, await page.evaluate(() => document.getElementById("ct-m-screen") && document.getElementById("ct-m-screen").innerHTML.length > 40));
}

await loadSurface(page, "kiosk", "kiosk");
check("kiosk pin", !!(await page.$('[data-testid="kiosk-pin"]')));
const code = await page.evaluate(() => {
  const u = CT.S().users.filter((x) => !x.archived && x.kioskCode)[0];
  return u ? u.kioskCode : null;
});
if (code) {
  for (const d of String(code).split("")) {
    await page.click('[data-a="kDigit"][data-d="' + d + '"]');
  }
  await page.click('[data-a="kSubmit"]');
  await page.waitForTimeout(500);
  check("kiosk identified", !!(await page.$('[data-testid="kiosk-app"], [data-testid="kiosk-selfie"], [data-testid="kiosk-idle"]')));
}

await loadSurface(page, "alex", "web");
check("employee web clock", !!(await page.$('[data-testid="me-clock"]')));

const fatalErr = errors.filter((e) => !/favicon/i.test(e));
check("no page/console errors", fatalErr.length === 0, fatalErr.join(" | "));

await browser.close();
summary("connecteam");