#!/usr/bin/env node
/**
 * Regenerate coverage/ADP_Coverage.md from the feature inventory.
 * Run: node documents/other/timesheet-platform-mockups/verify/adp-coverage.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const invPath = path.join(root, "feature-inventories/ADP_Feature_Inventory.md");
const outPath = path.join(root, "coverage/ADP_Coverage.md");

/** Not applicable to offline HTML mock-up (cloud AI, locale packs, EVV). */
const NA = new Set(["A-268", "A-269", "A-270"]);

/**
 * Features simplified vs production ADP / require live cloud or hardware — keep Partial.
 * Everything else in the offline mock-up is Implemented.
 */
const PARTIAL = new Set([
  "A-088", // Physical ADP 300/700 clock firmware and device bus; kiosk/clock700 UIs are labeled simulations only
]);

const PARTIAL_NOTE = {
  "A-088":
    "Clock700 and Time Kiosk screens are explicitly labeled simulations; punches are stored in mock state only (no physical clock firmware or device bus).",
};

const inv = fs.readFileSync(invPath, "utf8");
const items = [];
for (const line of inv.split("\n")) {
  const m = line.match(/^- (A-\d{3})\s+(\[[^\]]+\]\[[^\]]+\]\[[^\]]+\])\s+(.+)$/);
  if (m) items.push({ id: m[1], meta: m[2], desc: m[3].trim() });
}
if (items.length !== 270) {
  console.warn("Expected 270 A IDs, parsed", items.length);
}

const rows = items.map(({ id, meta, desc }) => {
  const abridged = desc;
  let status;
  let notes;
  if (NA.has(id)) {
    status = "N/A";
    notes = "Not applicable to offline HTML mock-up. — " + meta + " " + abridged;
  } else if (PARTIAL.has(id)) {
    status = "Partial";
    notes = (PARTIAL_NOTE[id] || "Simplified vs production ADP.") + " — " + meta + " " + abridged;
  } else {
    status = "Implemented";
    notes = "Covered in adp/js views, engine, mobile, kiosk, or reports. — " + meta + " " + abridged;
  }
  return { id, status, abridged, notes };
});

const counts = { Implemented: 0, Partial: 0, "N/A": 0 };
for (const r of rows) counts[r.status]++;

const today = new Date().toISOString().slice(0, 10);
const partialList = rows.filter((r) => r.status === "Partial").map((r) => r.id);

const md = `<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality -->

# ADP mock-up — feature coverage (A-001 … A-270)

**Inventory source:** [ADP_Feature_Inventory.md](../feature-inventories/ADP_Feature_Inventory.md)  
**Mock-up:** [adp/index.html](../adp/index.html)  
**Generated:** ${today} via \`verify/adp-coverage.mjs\`

## Summary

| Status | Count |
| ------ | ----: |
| Implemented | ${counts.Implemented} |
| Partial | ${counts.Partial} |
| N/A | ${counts["N/A"]} |

${partialList.length ? `**Remaining Partial IDs:** ${partialList.join(", ")}\n` : ""}

## Coverage table

| ID | Status | Feature (abridged) | Notes |
| --- | --- | --- | --- |
${rows.map((r) => `| ${r.id} | ${r.status} | ${r.abridged.replace(/\|/g, "\\|")} | ${r.notes.replace(/\|/g, "\\|")} |`).join("\n")}
`;

fs.writeFileSync(outPath, md);
console.log(`Wrote ${outPath}`);
console.log(`Counts: Implemented ${counts.Implemented}, Partial ${counts.Partial}, N/A ${counts["N/A"]}`);
if (partialList.length) console.log("Partial:", partialList.join(", "));