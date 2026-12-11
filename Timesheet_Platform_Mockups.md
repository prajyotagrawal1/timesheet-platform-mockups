<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality @/analysis-process -->

# Timesheet platform mockups

Unofficial, offline, clickable reconstructions of five timesheet products, built to review against the Timesheet page proposed in `documents/research/timesheet_research_competitive_report.md`. Open [index.html](./index.html) in a browser, or use the hosted hub:

**https://prajyotagrawal1.github.io/timesheet-platform-mockups/**

Nothing here is wired to Tinker HR, and the local copies need no network.

| Product         | Entry point                                                | Coverage (Impl / Partial / N/A) | Coverage checklist                                                          | Research inventory                                                                                     |
| --------------- | ---------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Clockify        | [clockify/index.html](./clockify/index.html)               | 297 / 0 / 3                     | [Clockify_Coverage.md](./coverage/Clockify_Coverage.md)                     | [Clockify_Feature_Inventory.md](./feature-inventories/Clockify_Feature_Inventory.md)                   |
| Connecteam      | [connecteam/index.html](./connecteam/index.html)           | 308 / 0 / 2                     | [Connecteam_Coverage.md](./coverage/Connecteam_Coverage.md)                 | [Connecteam_Feature_Inventory.md](./feature-inventories/Connecteam_Feature_Inventory.md)               |
| ADP             | [adp/index.html](./adp/index.html)                         | 266 / 1 / 3                     | [ADP_Coverage.md](./coverage/ADP_Coverage.md)                               | [ADP_Feature_Inventory.md](./feature-inventories/ADP_Feature_Inventory.md)                             |
| QuickBooks Time | [quickbooks-time/index.html](./quickbooks-time/index.html) | 285 / 2 / 3                     | [QuickBooks_Time_Coverage.md](./coverage/QuickBooks_Time_Coverage.md)       | [QuickBooks_Time_Feature_Inventory.md](./feature-inventories/QuickBooks_Time_Feature_Inventory.md)     |
| Timesheet 365   | [timesheet-365/index.html](./timesheet-365/index.html)     | 260 / 0 / 0                     | [Timesheet365_Coverage.md](./coverage/Timesheet365_Coverage.md)             | [Timesheet_365_Feature_Inventory.md](./feature-inventories/Timesheet_365_Feature_Inventory.md)         |

These are original layouts inspired by publicly documented product structure. They are not affiliated with Clockify, Connecteam, ADP, Intuit QuickBooks, or Apps365 / Microsoft.

### Remaining Partial / N/A (honest limits)

- **ADP Partial:** A-088 physical ADP time-clock hardware (kiosk/Clock700 UIs are labeled simulations).
- **QuickBooks Time Partial:** Q-221 kiosk facial recognition (simulated), Q-251 AI timesheet upload (simulated).
- **N/A rows** are live cloud/API-only inventory items (REST, pay stubs, dark mode, Assist AI, etc.) called out in each coverage file.

## How to use them

- Every product opens on the same fictional company, **Northwind Labs** (12 people, 8 projects, six weeks of history). Switch **Signed in as** in the amber review bar to walk a workflow as each role. The bar is not part of the product.
- **Simulated clock.** The bar shows a clock you can advance by 15 minutes, an hour, 8 hours, or a day, so clock-in, break, overtime, auto clock-out, lock and cut-off behaviour can be tried without waiting. Add `?now=2026-12-11T09:00` to any URL to pin it. **now** returns to real time.
- **Device at.** Moves a simulated phone between the office, two client sites, home, out of town, or "permission denied", so geofences, GPS stamps and location rules can be tried.
- **Surface.** Products with a phone app or kiosk offer a Surface switch that renders it in a device frame.
- **Reset sample data** restores the sample. Data lives in `sessionStorage` per product: a reload keeps it, a new tab starts fresh.
- Exports (CSV, Excel-shaped CSV, PDF-shaped print view, payroll files) produce real files with the product's column headers.

## Structure and conventions

```
timesheet-platform-mockups/
  index.html                  hub
  shared/core.js, base.css    dates, simulated clock, store, sample company, pay engine, UI primitives, charts, review bar
  <product>/index.html        shell; loads shared/ then the product's scripts
  <product>/js/*.js           data, logic, views (plain ES2020, no build step, no dependencies)
  <product>/app.css           product theme
  feature-inventories/        researched feature lists with numbered checklists (the acceptance criteria)
  coverage/                   per-feature status against each inventory (Implemented / Partial / Not applicable, with where)
  verify/                     Playwright checks that walk each workflow in headless Chrome
```

- No network, CDN, fonts, frameworks or build step. Opens from `file://`.
- Product code extends the shared sample (`TS.seed.build`) with its own records (rates, jobcodes, pay codes, approval status, schedules) and keeps its own store (`TS.store.create("<product>", seedFn)`).
- Every visible control does something real: it changes state, validates, opens a working dialog, or downloads a file. Features that depend on an outside service (GPS fix, QuickBooks Online sync, payroll hand-off, SSO, Power BI) are simulated with stateful flows and generated files.
- Permissions are enforced in the action, not only hidden in the menu.
- The files under `shared/` are shared by all five products. Change them only for a defect that affects every product.

## Running the checks

```bash
export PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH"
node documents/other/timesheet-platform-mockups/verify/core.check.mjs
node documents/other/timesheet-platform-mockups/verify/<product>.check.mjs
```

The checks use the system Chrome (set `CHROME_PATH` to override) and the repository's `playwright` package. They are not part of CI.
