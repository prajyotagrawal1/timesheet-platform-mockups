import { launch, fileUrl, watchErrors } from "./harness.mjs";
const b = await launch();
const page = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = watchErrors(page);
await page.goto(fileUrl("timesheet-365/index.html", "?now=2026-12-11T09:00&nowelcome"));
await page.waitForTimeout(500);
const out = await page.evaluate(() => {
  const c = T365.W.cur;
  const a = c.snap, b2 = T365.W.snapshot(c.work);
  let i = 0; while (i < a.length && a[i] === b2[i]) i++;
  return { same: a === b2, at: i, a: a.slice(i - 80, i + 120), b: b2.slice(i - 80, i + 120) };
});
console.log(JSON.stringify(out, null, 1), errs);
await b.close();
