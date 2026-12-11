// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Self-test of shared/core.js: dates, durations, pay engine, seed data, store, templating.
import { launch, ROOT, check, summary, watchErrors } from "./harness.mjs";
import path from "node:path";

const browser = await launch();
const page = await browser.newPage();
const errors = watchErrors(page);
await page.goto("file://" + path.join(ROOT, "shared/selftest.html") + "?now=2026-12-11T10:00");

const r = await page.evaluate(() => {
  const D = TS.d;
  const out = {};
  out.fmt = D.fmt("2026-12-11T14:05:09", "dddd, MMMM D YYYY [at] h:mm:ss a");
  out.addDays = D.addDays("2026-12-30", 3);
  out.addMonths = D.addMonths("2026-01-31", 1);
  out.weekStartMon = D.weekStart("2026-12-13", 1);
  out.weekStartSun = D.weekStart("2026-12-13", 0);
  out.diffMin = D.diffMin("2026-03-08T01:00", "2026-03-08T04:00");
  out.range = D.range("2026-12-28", "2027-01-02").length;
  out.parse = ["1.5", "1,5", "1:30", "1h30", "1h 30m", "90m", "2h", ".5", "abc", ""].map((s) => TS.dur.parse(s));
  out.time = ["9", "9a", "930", "9:30 pm", "21:15", "0930", "noon", "13pm", "25:00", "12am", "12pm"].map((s) => TS.dur.parseTime(s));
  out.hm = [TS.dur.hm(450), TS.dur.dec(450), TS.dur.long(450), TS.dur.hms(27015)];
  out.pay = TS.pay.week(
    [450, 540, 600, 780, 480, 0, 0].map((m, i) => ({ date: "2026-12-0" + (i + 7), minutes: m })),
    { dailyOT: { after: 480, mult: 1.5 }, dailyDT: { after: 720, mult: 2 }, weeklyOT: { after: 2400, mult: 1.5 } }
  ).totals;
  out.pay7 = TS.pay.week(
    [1, 2, 3, 4, 5, 6, 7].map((i) => ({ date: "2026-12-0" + i, minutes: 600 })),
    { dailyOT: { after: 480 }, seventhDay: true }
  ).totals;
  const weekly = TS.pay.week(
    [480, 480, 480, 480, 480, 480, 0].map((m, i) => ({ date: "d" + i, minutes: m })),
    { weeklyOT: { after: 2400 } }
  ).totals;
  out.weekly = weekly;
  const data = TS.seed.build("2026-12-11");
  out.people = data.people.length;
  out.entries = data.entries.length;
  out.hasRunning = data.entries.some((e) => !e.end);
  out.weekendEntries = data.entries.filter((e) => TS.d.isWeekend(TS.d.date(e.start))).length;
  out.badDur = data.entries.filter((e) => TS.entry.minutes(e) <= 0).length;
  out.overlaps = data.entries.filter((e) => TS.entry.overlaps(data.entries, e)).length;
  out.future = data.entries.filter((e) => TS.d.date(e.start) >= "2026-12-11").length;
  out.maxDay = Math.max(...Object.values(TS.entry.dailyMinutes(data.entries, "u7", "2026-10-01", "2026-12-11")));
  const again = TS.seed.build("2026-12-11");
  out.deterministic = JSON.stringify(again.entries) === JSON.stringify(data.entries);
  out.holidays = TS.holidays(2026).map((h) => h.date + " " + h.name);
  out.esc = TS.html`<b>${"<script>"}</b>${[TS.raw("<i>"), "<"]}`.toString();
  const st = TS.store.create("selftest", () => ({ n: 1 }));
  st.set((s) => { s.n = 2; });
  out.store = st.get().n;
  st.reset();
  out.storeReset = st.get().n;
  out.today = TS.clock.today();
  const t0 = TS.clock.isoMin();
  TS.clock.advance(3600 * 1000);
  out.advanced = TS.d.diffMin(t0, TS.clock.isoMin());
  return out;
});

check("date formatter", r.fmt === "Friday, December 11 2026 at 2:05:09 pm", r.fmt);
check("addDays across year", r.addDays === "2027-01-02", r.addDays);
check("addMonths clamps to month end", r.addMonths === "2026-02-28", r.addMonths);
check("weekStart monday/sunday", r.weekStartMon === "2026-12-07" && r.weekStartSun === "2026-12-13", r.weekStartMon + " " + r.weekStartSun);
check("diffMin is DST safe (wall clock)", r.diffMin === 180, String(r.diffMin));
check("range crosses year end", r.range === 6, String(r.range));
check("duration parser", JSON.stringify(r.parse) === JSON.stringify([90, 90, 90, 90, 90, 90, 120, 30, null, null]), JSON.stringify(r.parse));
check("time parser", JSON.stringify(r.time) === JSON.stringify(["09:00", "09:00", "09:30", "21:30", "21:15", "09:30", "12:00", null, null, "00:00", "12:00"]), JSON.stringify(r.time));
check("duration formats", JSON.stringify(r.hm) === JSON.stringify(["7:30", "7.50", "7h 30m", "7:30:15"]), JSON.stringify(r.hm));
check("pay: daily OT and DT", r.pay.worked === 2850 && r.pay.dt === 60 && r.pay.ot === 420 && r.pay.regular === 2370, JSON.stringify(r.pay));
check("pay: totals reconcile", r.pay.regular + r.pay.ot + r.pay.dt === r.pay.worked, JSON.stringify(r.pay));
check("pay: seventh day rule", r.pay7.worked === 4200 && r.pay7.dt === 120 && r.pay7.ot >= 480, JSON.stringify(r.pay7));
check("pay: weekly OT after 40h", r.weekly.ot === 480 && r.weekly.regular === 2400, JSON.stringify(r.weekly));
check("seed: 12 people", r.people === 12);
check("seed: several hundred entries", r.entries > 900, String(r.entries));
check("seed: no weekend entries", r.weekendEntries === 0, String(r.weekendEntries));
check("seed: no zero or negative entries", r.badDur === 0, String(r.badDur));
check("seed: no overlapping entries", r.overlaps === 0, String(r.overlaps));
check("seed: nothing dated today or later", r.future === 0, String(r.future));
check("seed: deterministic", r.deterministic);
check("seed: field worker has an 8h+ day", r.maxDay >= 540, String(r.maxDay));
check("holidays computed", r.holidays.includes("2026-11-26 Thanksgiving Day") && r.holidays.includes("2026-12-25 Christmas Day"), r.holidays.join("|"));
check("html template escapes", r.esc === "<b>&lt;script&gt;</b><i>&lt;", r.esc);
check("store set/reset", r.store === 2 && r.storeReset === 1);
check("clock pinned by ?now", r.today === "2026-12-11", r.today);
check("clock advance", r.advanced === 60, String(r.advanced));
check("no page errors", errors.length === 0, errors.join("; "));
await browser.close();
summary("core");
