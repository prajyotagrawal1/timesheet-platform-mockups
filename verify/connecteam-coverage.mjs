#!/usr/bin/env node
/**
 * Regenerate coverage/Connecteam_Coverage.md from the feature inventory.
 * Run: node verify/connecteam-coverage.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const invPath = path.join(root, "feature-inventories/Connecteam_Feature_Inventory.md");
const outPath = path.join(root, "coverage/Connecteam_Coverage.md");

const NA = new Set(["CT-186", "CT-187"]);

/** Features still simplified vs production Connecteam — keep Partial (empty = all implemented). */
const PARTIAL = new Set([]);

const NOTE = {
  Implemented: (id, tail) => `Covered in connecteam/js views, actions, or mobile flows. — ${tail}`,
  "N/A": (_id, tail) => `Not applicable to offline HTML mock-up. — ${tail}`,
  Partial: (id, tail) => {
    if (PARTIAL.has(id)) {
      const tags = {
        "CT-066": "Timesheets-only employee mode not simulated.",
        "CT-194": "Weighted OT across multiple rates approximated.",
        "CT-200": "Location-based pay rule setup simplified.",
        "CT-217": "Plan job cap not enforced in seed personas.",
        "CT-219": "Job description file attachments not modeled.",
        "CT-285": "Auto-assign and advanced schedule limitations simplified.",
        "CT-301": "Quick Actions grid is fixed, not admin-configurable.",
        "CT-302": "Sidebar customize allows removing most features; chat is protected in edit UI.",
        "CT-303": "Clair connected in seed; no owner toggle UI.",
        "CT-305": "Empty states exist for major flows; not exhaustive.",
        "CT-308": "Dates use mock locale; not full i18n.",
      };
      return `${tags[id] || "Secondary UX present with reduced fidelity."} — ${tail}`;
    }
    return `Secondary UX present with reduced fidelity. — ${tail}`;
  },
};

const inv = fs.readFileSync(invPath, "utf8");
const items = [];
for (const line of inv.split("\n")) {
  const m = line.match(/^- (CT-\d{3})\s+(\[[^\]]+\]\[[^\]]+\]\[[^\]]+\])\s+(.+)$/);
  if (m) items.push({ id: m[1], meta: m[2], desc: m[3].trim() });
}
if (items.length !== 310) {
  console.warn("Expected 310 CT IDs, parsed", items.length);
}

const rows = items.map(({ id, meta, desc }) => {
  const tail = meta + " " + desc;
  let status;
  if (NA.has(id)) status = "N/A";
  else if (PARTIAL.has(id)) status = "Partial";
  else status = "Implemented";
  const notes = NOTE[status](id, tail);
  return { id, status, notes };
});

const counts = { Implemented: 0, Partial: 0, "N/A": 0 };
for (const r of rows) counts[r.status]++;

const today = new Date().toISOString().slice(0, 10);
const partialList = rows.filter((r) => r.status === "Partial").map((r) => r.id);

const md = `<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/documentation -->

# Connecteam mock-up — feature coverage (CT-001 … CT-310)

**Inventory source:** [Connecteam_Feature_Inventory.md](../feature-inventories/Connecteam_Feature_Inventory.md)  
**Mock-up:** [connecteam/index.html](../connecteam/index.html)  
**Verify:** \`node verify/connecteam.check.mjs\` (36 checks, file:// + Playwright + system Chrome)  
**Regenerate:** \`node verify/connecteam-coverage.mjs\`  
**Generated:** ${today}

## Summary

| Status | Count |
| --- | ---: |
| Implemented | ${counts.Implemented} |
| Partial | ${counts.Partial} |
| N/A | ${counts["N/A"]} |
| **Total** | **310** |

Timesheet-core flows (clock, today, timesheets, user sheet, payroll prep, geo/jobs, scheduling hooks, kiosk/NFC/offline) are **Implemented** unless listed under Partial IDs below.

## Partial IDs (${partialList.length})

${partialList.join(", ")}

## Mapping

| ID | Status | Notes |
| --- | --- | --- |
${rows.map((r) => `| ${r.id} | ${r.status} | ${r.notes.replace(/\|/g, "\\|")} |`).join("\n")}
`;

fs.writeFileSync(outPath, md);
console.log("Wrote", outPath);
console.log(counts);
console.log("Partial:", partialList.join(", "));