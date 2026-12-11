// Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
// Crawls every hash route of every mock-up and fails when markup/escape leaks show up as visible text
// (e.g. `<span class="ck-dot" ...>`, `&lt;`, `[object Object]`, `undefined`, `NaN`).
// Run: node documents/other/timesheet-platform-mockups/verify/leak-scan.mjs [product ...]
// Flags: --deep (also click safe controls), --clicks=N (controls per route, default 10),
//        --samples=N (routes sampled per id-pattern in the deep pass, default 2).
// With several products each one runs in its own process, in parallel.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { launch, fileUrl } from "./harness.mjs";

const ALL = ["clockify", "connecteam", "adp", "quickbooks-time", "timesheet-365"];
const args = process.argv.slice(2);
const DEEP = args.includes("--deep");
const CLICKS = Number((args.find((a) => a.startsWith("--clicks=")) || "--clicks=10").split("=")[1]);
const flagValue = (name, dflt) => Number((args.find((a) => a.startsWith(`--${name}=`)) || `--${name}=${dflt}`).split("=")[1]);
const SAMPLES = flagValue("samples", 2);
const names = args.filter((a) => !a.startsWith("--"));
const products = names.length ? names : ALL;
const UNSAFE = /delete|remove|reset|sign.?out|log.?out|clear|archive|reject|deny|terminate|void|discard|wipe/i;
const MAX_PAGES = 400;

const LEAK = /<\/?[a-z][a-z0-9-]*(\s[^<>]*)?\/?>|\b(class|style|data-[a-z-]+)="|&lt;|&gt;|&amp;|&quot;|&#39;|\[object Object\]|\bundefined\b|\bNaN\b|\bnull\b/i;

if (products.length > 1 && !args.includes("--child")) {
  const flags = args.filter((a) => a.startsWith("--"));
  const codes = await Promise.all(
    products.map(
      (product) =>
        new Promise((resolve) => {
          const child = spawn(process.execPath, [fileURLToPath(import.meta.url), product, "--child", ...flags], { stdio: ["ignore", "pipe", "pipe"] });
          const relay = (stream, out) => {
            let buf = "";
            stream.on("data", (d) => {
              buf += d;
              const lines = buf.split("\n");
              buf = lines.pop();
              lines.forEach((l) => out.write(`[${product}] ${l}\n`));
            });
            stream.on("end", () => buf && out.write(`[${product}] ${buf}\n`));
          };
          relay(child.stdout, process.stdout);
          relay(child.stderr, process.stderr);
          child.on("close", (c) => resolve(c ?? 1));
        }),
    ),
  );
  process.exit(codes.some((c) => c !== 0) ? 1 : 0);
}

const browser = await launch();
let total = 0;

for (const product of products) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(fileUrl(product + "/index.html", "?now=2026-12-11T09:00"), { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(800);

  const seen = new Set();
  const queue = [await page.evaluate(() => location.hash || "#/")];
  const leaks = [];

  const scan = (route) =>
    page.evaluate(() => {
      const out = [];
      const re = /<\/?[a-z][a-z0-9-]*(\s[^<>]*)?\/?>|\b(class|style|data-[a-z-]+)="|&lt;|&gt;|&amp;|&quot;|&#39;|\[object Object\]|\bundefined\b|\bNaN\b|\bnull\b/i;
      const skip = (el) => el.closest("script,style,template,#ts-review,textarea[data-code],pre.ts-code");
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const t = n.nodeValue || "";
        if (!t.trim() || !n.parentElement || skip(n.parentElement)) continue;
        const m = t.match(re);
        if (m) out.push({ kind: "text", sample: t.trim().slice(0, 120), match: m[0] });
      }
      document.querySelectorAll("[title],[placeholder],[aria-label],[alt],option,input[value]").forEach((el) => {
        if (skip(el)) return;
        ["title", "placeholder", "aria-label", "alt", "value"].forEach((a) => {
          const v = el.getAttribute(a);
          if (v && re.test(v)) out.push({ kind: "attr:" + a, sample: v.slice(0, 120), match: (v.match(re) || [""])[0] });
        });
      });
      return out;
    });

  while (queue.length && seen.size < MAX_PAGES) {
    const hash = queue.shift();
    if (seen.has(hash)) continue;
    seen.add(hash);
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForTimeout(150);
    const found = await scan(hash);
    found.forEach((f) => leaks.push({ route: hash, ...f }));
    const links = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href^="#/"]')).map((a) => a.getAttribute("href")),
    );
    links.forEach((l) => {
      // Skip links that carry ids of single records beyond the first few to keep the crawl bounded.
      if (!seen.has(l) && !queue.includes(l)) queue.push(l);
    });
  }

  if (DEEP) {
    // Click safe controls so menus, dialogs, drawers and tabs get scanned too. Routes that only differ by a
    // record id are sampled (SAMPLES per pattern) because they render the same template.
    const patternCount = new Map();
    const routes = Array.from(seen).filter((r) => {
      const key = r.split("/").map((seg) => (/\d|^[a-f0-9-]{8,}$/i.test(seg) ? ":id" : seg)).join("/");
      const n = (patternCount.get(key) || 0) + 1;
      patternCount.set(key, n);
      return n <= SAMPLES;
    });
    const sel = 'button, [role="tab"], [data-act], summary, [role="menuitem"]';
    const modalSel = '[role="dialog"], dialog[open], [aria-modal="true"]';
    const bounce = async (route) => {
      // Re-render the route without a full reload by leaving it and coming back.
      await page.evaluate((h) => { location.hash = h === "#/" ? "#/__reset" : "#/"; }, route);
      await page.waitForTimeout(40);
      await page.evaluate((h) => { location.hash = h; }, route);
      await page.waitForTimeout(80);
    };
    let ri = 0;
    for (const route of routes) {
      ri += 1;
      console.error(`  deep ${ri}/${routes.length} ${route}`);
      await page.evaluate((h) => { location.hash = h; }, route);
      await page.waitForTimeout(100);
      const count = Math.min(CLICKS, await page.locator(sel).count());
      for (let i = 0; i < count; i++) {
        const el = page.locator(sel).nth(i);
        const info = await el.evaluate((n) => ({ t: (n.innerText || n.getAttribute("aria-label") || n.getAttribute("title") || n.getAttribute("data-act") || "") + " " + (n.getAttribute("data-act") || ""), ok: !!(n.offsetWidth || n.offsetHeight) && !n.disabled && n.getAttribute("aria-disabled") !== "true", inReview: !!n.closest("#ts-review"), len: (document.getElementById("app") || document.body).innerHTML.length })).catch(() => null);
        if (!info || !info.ok || info.inReview || UNSAFE.test(info.t)) continue;
        await el.click({ timeout: 300, noWaitAfter: true }).catch(() => {});
        await page.waitForTimeout(60);
        (await scan(route)).forEach((f) => leaks.push({ route: route + " ⇢ click[" + i + "] " + info.t.trim().slice(0, 30), ...f }));
        await page.keyboard.press("Escape").catch(() => {});
        const after = await page.evaluate(([ms, len]) => ({ hash: location.hash, modal: !!document.querySelector(ms), changed: (document.getElementById("app") || document.body).innerHTML.length !== len }), [modalSel, info.len]);
        if (after.hash !== route || after.modal) {
          // Only navigation or a stuck modal needs a hard reset; everything else is a cheap re-render.
          if (after.modal) {
            await page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
            await page.waitForTimeout(200);
          }
          await page.evaluate((h) => { location.hash = h; }, route);
          await page.waitForTimeout(100);
        } else if (after.changed) {
          await bounce(route);
        }
      }
    }
  }

  const uniq = new Map();
  leaks.forEach((l) => uniq.set(l.sample + "|" + l.match, l));
  console.log(`== ${product}: ${seen.size} routes crawled, ${uniq.size} leaks, ${errors.length} page errors`);
  Array.from(new Set(errors)).slice(0, 10).forEach((m) => console.log("  PAGEERR " + m.slice(0, 200)));
  uniq.forEach((l) => console.log(`  LEAK ${l.route} [${l.kind}] "${l.match}" :: ${l.sample}`));
  total += uniq.size;
  await page.close();
}

await browser.close();
console.log(`\nleak-scan: ${total} leak(s)`);
if (total) process.exitCode = 1;
