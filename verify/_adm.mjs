import { launch, fileUrl, watchErrors } from "./harness.mjs";
import fs from "node:fs";
fs.mkdirSync("/tmp/t365-shots", { recursive: true });
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
const errs = watchErrors(page);
await page.goto(fileUrl("timesheet-365/index.html", "?now=2026-12-11T09:00&nowelcome"));
await page.waitForTimeout(500);
await page.selectOption('[data-rv="persona"]', "u10");
const shot = async (n) => page.screenshot({ path: "/tmp/t365-shots/" + n + ".png" });
for (const r of ["clients", "projects", "tasks", "activities"]) {
  await page.evaluate((r) => (location.hash = "#/admin/" + r), r);
  await page.waitForTimeout(400);
  await shot("adm-" + r);
}
// client panel
await page.evaluate(() => (location.hash = "#/admin/clients"));
await page.waitForTimeout(300);
await page.click('[data-act="cl-add"]');
await page.waitForTimeout(300);
await shot("adm-client-panel");
await page.click('[data-act="cl-next"]');
await page.waitForTimeout(200);
await shot("adm-client-err");
await page.fill('.ts-modal [name="name"]', "Fabrikam Test");
await page.click('[data-act="cl-next"]');
await page.click('[data-act="cl-next"]');
await page.click('[data-act="cl-save"]');
await page.waitForTimeout(300);
console.log("clients rows:", await page.locator(".t-grid tbody tr").count(), (await page.locator(".t-grid tbody").innerText()).includes("Fabrikam Test"));
// project panel
await page.evaluate(() => (location.hash = "#/admin/projects"));
await page.waitForTimeout(300);
await page.click('[data-act="pj-add"]');
await page.waitForTimeout(300);
await shot("adm-project-general");
for (const t of ["people", "tasks", "billing"]) {
  await page.click('.ts-modal [data-act="pf-tab"][data-id="' + t + '"]');
  await page.waitForTimeout(200);
  await shot("adm-project-" + t);
}
await page.click('.ts-modal [data-act="pf-save"]');
await page.waitForTimeout(300);
await shot("adm-project-err");
console.log(errs.join("\n") || "no errors");
await b.close();
