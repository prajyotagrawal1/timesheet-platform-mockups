# ADP Time & Attendance — Feature Inventory (Acceptance Checklist for the Timesheet Mock-up)

> Research date: 2026-12-11. Researcher: product-research agent (no authenticated access to any ADP tenant; all
> findings come from public ADP pages, ADP-authored job aids republished by clients, ADP Marketplace, ADP developer
> portal, ADP help-site search snippets and third-party reviews).
> Legend: **(verified)** = seen in an ADP-authored or ADP-hosted source; **(inferred)** = deduced from adjacent ADP
> products / marketing / pattern-matching and NOT directly confirmed. Anything unmarked inside a "verified" section
> was found in at least one source listed in §14.
> Tags used in this file: `[WFN]` Workforce Now T&A (legacy "Essential Time"/ezLaborManager-derived), `[NG]` Next
> Generation Time & Attendance (the product on apps.adp.com/406528 and adp.com), `[MYADP]` MyADP "Time" tab,
> `[RUN]` Run Powered by ADP Timekeeping, `[WFM]` ADP Workforce Management (Kronos-derived: "ADP Workforce
> Management", WFM/eTIME/Vantage T&L engine), `[KIOSK]`, `[MOBILE]`, `[PAY]` payroll integration.

---

## Table of contents

1. Identity & editions
2. Visual design
3. Information architecture (navigation trees)
4. Per-screen detail
5. Core workflows (step by step)
6. Settings catalogue with defaults
7. Roles & permissions
8. Reports catalogue
9. Business rules & edge cases
10. Integrations, API, devices, mobile, offline
11. Terminology glossary & exact status wording
12. Numbered feature checklist (A-001 …)
13. Sample data & iconic UI strings
14. Sources consulted

---

## 1. Identity & editions

### 1.1 The ADP time landscape in 2026 (what is "ADP timesheet"?)

ADP does not have one "timesheet" product. It has several time engines wrapped in several shells:

| Product | Who buys it | Time engine | Shell / UI | Notes |
|---|---|---|---|---|
| **ADP Workforce Now (WFN) – Time & Attendance** (a.k.a. "Essential Time", legacy ezLaborManager-derived; menu "Time & Attendance") | Mid-market 50–1,000 EEs | ezLaborManager heritage: Pay Class → time calc program; time pairs; Timecard Manager | WFN top horizontal nav + Role Selector (Employee / Manager / Practitioner) (verified) | Requires WFN Premium tier for T&A (verified in marketing: Select/Plus/Premium). Terms: Timecard, Individual Timecard, Totals Summary, Time Pair → "Transaction Details" after terminology refresh (verified). |
| **ADP Workforce Now – "Next Generation Time and Attendance"** (apps.adp.com listing 406528) | Same buyers; new customers since ~2020 | Kronos-derived "ADP Workforce Management" engine (Work Rules, Pay Codes, Punch Round rules, Zones, Overtimes, Timecard approval + Sign-off, Genies) (verified through ADP-hosted `*.mykronos.com/help/ADP/...` pages) | Embedded in WFN / MyADP; left-nav "Time" tab; Timecard / Schedule toggle; Dashboard tiles (verified for MyADP; inferred for exact Next-Gen rail) | The product the marketing pages call "Time & Attendance". Reports through WFN "Reports & Analytics" plus WFM Dataviews. |
| **Run Powered by ADP – Timekeeping / Timekeeping Plus Scheduling** | Small business 1–49 EEs | "ADP Time & Attendance (standalone)" = ezLaborManager/TLM ("Time & Labor Management support site" sbshrs.adpinfo.com/tlmsupport) | Run web app: **Time** menu with dashboard tiles; separate Time Kiosk; ADP Mobile Solutions | Timekeeping Plus Scheduling listed at **$10/user/month** (verified from sbshrs pricing snippet); OT policies auto-assigned by work state (verified). |
| **ADP Vantage HCM – Time & Labor** | Enterprise | Kronos-derived (Workforce Management) | Vantage UI | **Discontinued / being replaced by ADP Lyric HCM** (verified); only referenced for historic Addus guide ("paid out in ADP Vantage"). Out of scope. |
| **ADP Enterprise eTIME / Workforce Management** | Large | Kronos-derived; "Pay Period Close Genie", "Genies", Dataviews | Genie-based UI (Houston Supervisor Manual) | Source of the deepest public documentation of Approve/Sign-off, work rules, rounding, zones, overtimes. |
| **ADP WorkForce Suite** (former WorkForce Software, acquired Nov 2025) | Large/complex | Rules-engine for complex pay (inferred beyond press) | New inside WFN/Lyric (verified: announced) | Not mocked. |
| **ADP Time & Attendance for TotalSource** (PEO) | PEO clients | Same T&A engine delivered to PEO worksite employees through the TotalSource portal | TotalSource "ADP TotalSource" portal (inferred beyond marketing page) | Same workflow; mock-up can skin it. |
| **ADP Mobile Solutions app** | All | Front-end for any of the above | iOS/Android | Clock, timecard, schedule, time off, shift swap, Team Manager Actions (verified). |
| **ADP Kiosk** (hardware) / **ADP Time Kiosk app** (tablet) / ADP 300 / ADP 700 clocks | Hourly shops | Punch capture | Touch UI, face/finger/PIN/badge/QR | Verified from ADP pages. |
| **ADP Assist / Digital Assistant** (AI) | All | Anomaly detection for missing punches & excess overtime (verified from marketing snippet); chat-style Q&A | Panel in WFN/MyADP | Secondary. |

### 1.2 Editions, modules, bundles, pricing signals

- WFN tiers: **Select / Plus / Premium**; Time & Attendance requires **Premium** (verified from marketing; "contact for quote").
- Time-related modules that can be added: **Time & Attendance**, **Scheduling**, **Time Off (accruals)**, **Attendance** (points / infractions) (verified in WFN Help: "Attendance exception tracking is an optional feature"), **Labor Management**, **Time Kiosk**, **Biometrics**, **Predictive Scheduling** (verified in WFM help), **Projected Payroll & Reconciliation** (verified in WFN help).
- Run Timekeeping: priced per user per month; **Timekeeping Plus Scheduling $10/user/mo** (verified); Timekeeping alone cheaper (exact figure not found; inferred ≈ $4–6).
- Hardware: ADP 300 (PIN/badge), ADP 700 (7" touch, finger, badge, PIN, Wi-Fi/Ethernet/serial), ADP Kiosk (face with liveness; optional finger), Time Kiosk app (iPad/Android; voice commands on iOS) (verified).
- Typical third-party signal (G2/Capterra): functionality strong, interface "dated / clunky" — the mock-up should therefore look *clean but recognisably ADP*, not a re-imagined UI.

### 1.3 Which product should the mock-up depict, and why

**Recommendation: ADP Workforce Now – Time & Attendance, presented as a hybrid of three verified screen vocabularies:**

1. **Employee** — MyADP "Time" experience: **Your Time** tile (CLOCK IN / CLOCK OUT, green recorded-punch row), left rail "Time" tab, **Timecard | Schedule** toggle, **Total Time** green circle, **Week Summary**, **Pay Code Summary**, **Weekly Calendar** with yellow under/over-worked flags, **Approve Timecard** → confirmation → **Remove Timecard Approval**; Time Off tile with **REQUEST TIME OFF** (verified, Addus/MyADP guide).
2. **Manager** — WFN supervisor vocabulary: **Team Dashboard / Things To Do**, **Individual Timecard**, **Totals Summary** (approval by time pair / row / week / whole timecard / multiple), **Timecard Exceptions**, **Show Pay Class** link, **Time Off Requests**, **Schedules** (verified: daemen.edu, atlaref, otcdc1 Help).
3. **Practitioner/Payroll** — **Prepare for Payroll → create export → import to payroll → verify → Move to Next Period** (verified), then **Process > Payroll > Payroll Cycle** (Verify Input → Preview Payroll → Process) (verified).

*Why:* (a) this is the only combination for which exact labels, columns and flows are publicly documented end-to-end; (b) it covers the entire requested loop (punch/enter → exceptions → approve → payroll); (c) it is what ADP's marketing page and Marketplace listing sell. Next-Gen specific chrome (exact left-rail icons, card shadows) is not publicly documented and is therefore **(inferred)** below.

### 1.4 Naming glossary at the edition level

| Term | Meaning |
|---|---|
| Pay Class | WFN T&A object that bundles time calculation program, holiday program, benefit program, attendance program, time generation program, wage rate program (verified) |
| Work Rule | WFM object (building blocks: Punch Round, Zones, Overtimes, Schedule Deviations, Meal deduction, Paycode Distribution, Combination rule) (verified) |
| Pay Cycle | Payroll cycle for which T&A is closed/moved (verified) |
| Time Pair | In/Out pair; since terminology refresh "Transaction" (Transaction Details) (verified) |
| Practitioner | Admin-level user (payroll/HR/T&A administrator) (verified) |
| Role Selector | Left-most dropdown on WFN menu bar: Employee / Manager / Practitioner (verified) |

---

## 2. Visual design

### 2.1 Brand tokens (verified from adp.com CSS unless noted)

| Token | Value | Use |
|---|---|---|
| ADP Red | `#D0271D` | Logo, primary marketing CTAs, key emphasis |
| Dark red | `#AE2019` | Hover/pressed red |
| Pale red / pink wash | `#FFE5E7` | Error/alert tint backgrounds |
| Midnight / Navy | `#010035` | Headline/ink on marketing; dark navy surfaces |
| Indigo | `#25246F` | Secondary headings/accents |
| Mid gray | `#949494` | Secondary text/icons |
| Light gray | `#D9D9D9` | Borders/dividers |
| White | `#FFFFFF` | Surfaces |
| Button radius | 5px | Marketing buttons (verified) |
| Marketing font | **TaubSans_variable** (marketing site); in-app falls back to system sans (Arial/Helvetica/Roboto) **(inferred)** |

In-product palette (MyADP/WFN, **(inferred)** from screenshots described in guides):
- Primary action buttons **blue** (e.g., "blue CLOCK OUT button", "blue action for each item" — verified in guide text); links blue.
- Success = **green** (recorded clock-in indicator + check; Total Time green circle — verified).
- Warning = **yellow flag** on calendar day when shift under/over worked (verified).
- Error/missing punch = **solid red cell** in timecard grid (verified, WFM timecard).
- Unsaved edits = **orange Save icon** (verified, WFM).
- Signed-off period = **gray crosshatch background** (verified, WFM).
- Locked pay cycle = lock icon; Unlock icon indicates editable (verified, WFN "Unlock icon").
- Palette suggestion for mock-up: primary `#0B5CAB`-like blue (inferred), success `#2E8B57`, warning `#F2B600`, error `#D0271D`, neutral gray `#F4F4F4` surfaces, text `#1B1B1B`.

### 2.2 WFN application shell (verified structure, inferred pixel details)

- **Top bar:** ADP logo (red wordmark with "Workforce Now" product label), **Role Selector** at left of menu bar (Employee/Manager/Practitioner) — verified; horizontal main menus; right side: **Myself** menu (profile, user options, sign out), search, help `?`, notifications bell/inbox **(inferred)**.
- **Main menu (new-style WFN):** Home, My Team, People, Process, Time, Talent, Reports, Setup, Resources; **Myself** menu for personal items (verified from task brief & WFN docs). Time-specific path in docs: **My Team > Time & Attendance > Individual Timecard** (verified, daemen.edu).
- **Legacy ezLaborManager menu (older WFN T&A iframe):** Time & Attendance menu with items: Home, Timecards, Time Off, Schedules, Reports, Maintenance, My Attendance, etc., depending on role (verified: "From the Time & Attendance menu, select Home / Timecards / Maintenance / My Attendance").
- **Page chrome:** white content area, light-gray page background, page title (H1) top-left, breadcrumb-like "Starting Point:" convention in training docs; action buttons top-right of cards (Submit, Cancel, Save).
- **Pay date range fields** at the top of the Individual Timecard; **Unlock icon**, **Show Pay Class** link, timecard **tabs** (Totals, Schedule, Supplemental Pay Codes, Time Off Balances), **exception indicators** with tooltips, **Legend** link (verified, daemen.edu).

### 2.3 MyADP / Next-Gen look (verified text, inferred visuals)

- Left vertical rail with tabs: Home, Profile, Pay, **Time**, Benefits, Talent…; new "Time" tab appears at left (verified).
- Dashboard is **card/tile based**: "Your Time" tile, "Time Off" tile, "Things to Do" (verified), "Your Benefits" tile, "Your Pay" (verified names in guide).
- **Your Time tile:** large primary **CLOCK IN**; after clocking: recorded punch row with green dot + time + check mark; button turns blue **CLOCK OUT** (verified).
- **Timecard page:** page header with pay-period dropdown; "Timecard | Schedule" link-toggle at top; four areas — Total Time (green circle with hours), Week Summary, Pay Code Summary, Weekly Calendar (verified).
- **Day cell:** "+" to add (open day) or pencil **edit** button (day already has data) (verified: "click on the + sign or edit button depending on the status of that day").
- **Dialog:** pop-up with Pay code dropdown, HOURS field, **Save and Close** (verified).
- **Confirmation dialogs:** "OK" confirmation for Approve Timecard; "YES, CANCEL THIS" for PTO cancel (verified).

### 2.4 Run Powered by ADP look (verified labels)

- Dashboard of **tiles**: Timecards, Time Off, Schedules, Employees on the clock ("Who's In"/"Who's Working" **(inferred label)**), Approvals/To-Do, Reports (verified categories from sbshrs support guide).
- Left or top nav with **Time** → Timecards, Schedule, Time Off, Reports, Settings (inferred exact order).

### 2.5 Mobile look (verified labels)

- **Mobile Dashboard** → **Clock** → icons: **Start Work**, **End Work**, **Start Meal**, **Change Work (Transfer)**, **Recent Punches**, **View all Clock Options** (verified).
- **More** → **Team Manager Actions** (managers) → employee card 3-dot menu → **Timecard**, **Time Off** (verified).
- **Things to Do** list (shift swap approvals, etc.) (verified).
- Add Entry screen: Earnings Code Type, Start/End via clock dial **SET**, keyboard icon toggle, **Out Type**, **Department**, **Save Entry**, "Updating Timecard" pop-up **OK** (verified).
- Biometric sign-on toggle (Enable Biometric → "Log In with Ease" → Enable & Login) (verified).

### 2.6 Kiosk look (verified)

- Full-screen touch; oval face-capture guide that turns **green**; menu button bottom-right; supervisor icon → Employee Management → Enroll Biometrics → Enroll Face; auto-logout after **30 seconds** of inactivity (verified).

### 2.7 Typography & density suggestions for the mock-up (inferred)

- Base 14px sans; table row height 36–40px (WFN grids are dense); H1 22–24px; timecard grid uses small 12–13px headers in gray band; totals row in bold with top border.
- Iconography: simple line icons; exception indicators as small colored squares/triangles.

---

## 3. Information architecture (nav trees with exact labels)

### 3.1 Employee — MyADP / Next-Gen (verified unless noted)

```
MyADP (left rail)
├─ Home (dashboard tiles)
│   ├─ Your Time        [CLOCK IN / CLOCK OUT, recorded punches, Total Time]
│   ├─ Time Off         [balances, REQUEST TIME OFF, VIEW TIME OFF REQUESTS]
│   ├─ Things to Do     [e.g., Approve Timecard reminder; onboarding tasks]
│   └─ (Pay, Benefits tiles)
├─ Time
│   ├─ Timecard (default)   — period dropdown, Total Time, Week Summary, Pay Code Summary, Weekly Calendar, Approve Timecard, Remove Timecard Approval
│   └─ Schedule             — read-only; employee cannot change
├─ Pay / Profile / Benefits (non-time)
└─ Myself menu → Profile, Settings, Sign out (inferred)
```

### 3.2 Employee — WFN Time & Attendance (legacy menu; verified)

Role Selector = **Employee** → menu **Time & Attendance**:
- **Home** (Inbox, **Late Arrival** and **Absence** buttons, clock widget)
- **My Timecard** / Timecard (time-pair grid, totals)
- **Time Off** (Request Time Off, balances)
- **My Schedule**
- **My Attendance** → Attendance Notifications | Attendance Exceptions (filter **Specify Type**: ALL / Absence / Late Arrival; **Specify Date Range**; **Find**)
- **Preferences / User Options** (default edit reason, etc.)

### 3.3 Supervisor / Manager (verified)

WFN (new style): **My Team > Time & Attendance >**
- **Team Dashboard** ("Things To Do": timecards to approve, exceptions, time off requests) — label "Team Dashboard" (verified, atlaref/daemen)
- **Individual Timecard** (formerly Timecard Manager)
- **Totals Summary** (formerly "Supervisor Approval Editor")
- **Timecard Exceptions** / **Exceptions By Employee** (links **Employees in Current Pay Period**, **Employees in Next Pay Period**)
- **Time Off** → Requests (Pending / Approved / Denied / Cancelled), Calendar, Balances
- **Schedules** → Schedule Templates (formerly "Recurring Schedules"), Assign, Publish, Shift swaps, Open shifts
- **Group Labor / Group Timecard** (multiple-employee Timecard Manager view)
- **Reports** (run T&A reports for assigned employees)
- **Attendance** (notifications read/unread, exceptions, infractions, corrective actions)

Legacy: Role Selector = **Manager** → Time & Attendance menu: **Home**, **Timecards**, **Time Off**, **Schedules**, **Reports**.

Mobile: Dashboard → **More** → **Team Manager Actions** → 3-dot → **Timecard** / **Time Off**; **Things to Do**.

### 3.4 Practitioner / Administrator / Payroll Admin (verified)

- Role Selector = **Practitioner** → **Time & Attendance** menu: **Maintenance** (Employees, Employee Positions, Security Groups, Users, Pay Classes, Pay Cycles/End of Period, Payroll Reconciliation, Time Clocks, Import/Export, Edit Reasons, Earnings Codes, Holidays, Labor categories), **Reports**, **Prepare for Payroll**, **Timecards**, **Home** with Prepare for Payroll icon and reminders.
- WFN Setup: **Setup > Time & Attendance**, **Setup > System Options** (balance display), **People > Access & Security > Product Profiles** (assign Time & Attendance profile), **Process > Payroll > Payroll Cycle / Paydata** (verified).
- Next-Gen/WFM admin tree: **Administration > Time application setup >** Pay Policies (Work Rules, Work Rule Building Blocks: Punch Round Rules, Zones, Overtimes, Schedule Deviations, Paycode Distribution, Combination Rules), Paycodes, Scheduler Setup (Shift Templates, Predictive Scheduling), Access profiles (FAPs, ACPs — e.g., "Manager – Department Manager" ACPs), Attestation (verified from `mykronos.com/help/ADP`).

### 3.5 Run Powered by ADP (verified from sbshrs TLM support)

- Run dashboard → **Time** tab → tiles for **Timecards**, **Time Off**, **Schedule**, **Employee Setup**, **Reports**, **Settings**; Setup has **Overtime** (auto by state), **Rounding**, **Meal/Break**, **Pay Periods**, **Time Off Plans** (PTO plan wizard: accrual "Each hour worked: portion of PTO for every hour worked", calendar-year option, carry-over max/unlimited).

### 3.6 Kiosk / Time clock (verified)

Welcome (face/badge/PIN/QR) → Action menu: **Clock In / Clock Out / Start Meal / End Meal / Transfer (Change Work) / View Timecard / View Schedule / Request Time Off** (list partly inferred) → auto-logout after action or 30s.
Supervisor icon (bottom-right menu) → ADP login → **Employee Management** → **Enroll Biometrics** → **Enroll Face**.
Phone (IVR) clocking: Enter ID → transfer by category (press 1 to confirm, 2 to repeat, * cancel) (verified in sbshrs mobile page).

---

## 4. Per-screen detail

Convention: **Layout**, **Columns/fields**, **Filters**, **Buttons/actions**, **Dropdown values**, **Validation**, **Empty state**, **Statuses**.

### 4.1 Employee — Dashboard "Your Time" tile [MYADP/NG]

- **Layout:** card, title "Your Time". Before clock-in: big **CLOCK IN** button. After: recorded punch row: green dot, "In 8:02 AM", check mark; **CLOCK OUT** (blue) (verified).
- **Secondary:** current pay-period hours, "Total Time" (inferred on tile), link to Timecard.
- **Errors:** if timesheet already approved, clock-in returns error "cannot make changes in an approved time frame" → fix with **Remove Timecard Approval** (verified).
- **Geo:** mobile punches record location; Addus saw "Kansas" server location for mobile vs. office (anecdotal).
- **Empty state:** salaried employees may see no Your Time clock if not required (verified FAQ: salaried not required to clock).

### 4.2 Employee — Timecard (MyADP Time tab) [MYADP/NG]

- **Header:** period dropdown ("Current Pay Period", prior periods), **Timecard | Schedule** link toggle.
- **Total Time:** green circle showing total hours recorded.
- **Week Summary:** per-week hour totals (Week 1/Week 2).
- **Pay Code Summary:** hours by pay code (e.g., Regular, Overtime, PTO, Holiday, Mileage).
- **Weekly Calendar:** 7-column week; each day shows hours; **yellow flag** if under/over-worked vs schedule; **+** add on open day; **pencil** edit if data exists.
- **Add/Edit dialog:** Pay Code dropdown (e.g., PTO, Sick, Mileage "enter hours not miles"), **HOURS** box, **Save and Close**.
- **Approve:** banner message on Time tab homepage when timecard needs submission; **Approve Timecard** button; confirmation pop-up with **OK**; then confirmation message; **Remove Timecard Approval** under Time > Timecard (verified).
- **Rules:** Employees cannot manually add/edit clock-in/out punches (Addus config: "Employees will NOT be able to manually adjust a clock in or clock out"); employee can add non-worked pay code hours; salaried employees see only non-regular lines (PTO, holiday, mileage) (verified).
- **Statuses:** Pending approval message; Approved confirmation; approved-by-manager blocks employee remove until manager removes first (verified).

### 4.3 Employee — Individual Timecard (WFN T&A legacy "Timecard") [WFN]

- **Header:** employee name/ID, pay date range fields, **Show Pay Class** link, **Unlock icon**.
- **Grid columns (clocking/time-based):** Date, **Time In**, **Time Out**, **Out Type** (blank = regular out; "Lunch Punch"; "No Lunch" when auto-lunch deduction suppressed), **Hours**, **Earnings Code / Pay Code**, **Labor Charge columns** (Department, Job, Location — names are company-specific), **Rate Modifier** (optional), **Shift Override** (optional), **Edit Reason** (optional visibility but always required on edit), **Status icon** (validation error / unprocessed / processed / warning / error / payroll adjustment by practitioner) (verified).
- **Hours-based entry:** no Time In/Out; employee types **Hours** per day with Earnings Code.
- **Rows:** one row per time pair; **add-row icon** to add second pair for same date; scheduled in/out shown in **light gray** text for scheduled days without actual times; default labor codes shown in light gray (verified).
- **Totals:** **Weekly totals row** after each week; **Pay period totals row** fixed at bottom (verified).
- **Tabs:** Totals, Schedule, Supplemental Pay Codes, Time Off Balances (verified).
- **Exception indicators:** icon per entry; hover tooltip gives description; **Legend** link lists all indicators (verified).
- **Buttons:** **Submit** (save), **Save & Calculate** (manager view; processes unprocessed time pairs immediately), **Approve** (employee approval/attestation), **Cancel**.
- **Validation:** Time Out must follow Time In (cross-midnight handled as overnight pair **(inferred)**); edit reason required for every manager change (verified); employee entries beyond current/next pay period blocked (managers can edit "any day in the current or next pay period", verified).
- **Status:** Time Pair statuses as above; "Approved" shows approver and timestamp (verified).

### 4.4 Punch In/Out [all platforms]

**Web (WFN/MyADP):** Your Time → CLOCK IN → green recorded punch → CLOCK OUT. Transfers: **Transfer** dropdown (Department/Job/Location) before punching **(inferred label; mobile "Change Work (Transfer)" verified)**. Meals: unpaid meal = clock out/in (Addus rule); WFN **Out Type = Lunch Punch** (verified).
**Mobile:** Dashboard → **Clock** → **Start Work** / **End Work** / **Start Meal** / **Change Work (Transfer)** (Expansion arrow to choose Department) / **Recent Punches** (verified). GPS/location capture on mobile **(verified at policy level in Addus; geofence setting names inferred)**.
**Kiosk:** badge ID / PIN / face (oval turns green; head tilt depending on security level) / QR / optional finger; after authentication, action buttons; auto-logout after action or 30s (verified).
**Phone:** IVR with ID entry, transfer by category (verified).
**Meal attestation:** WFM "Attestation" templates prompt at meal punches ("Did you take your meal break?") **(inferred behavior; Attestation templates verified in WFM docs)**.
**Double-punch prevention:** ADP 700 stops double punches (verified).

### 4.5 Manager — Team Dashboard / "Things To Do" [WFN/NG]

- **Layout:** top row summary cards; "Things To Do" list; **Exceptions By Employee** section near bottom with links **Employees in Current Pay Period** and **Employees in Next Pay Period** (links hidden if no exceptions) (verified).
- **Cards (Run, verified categories):** Timecards to approve, Missed punches, Time Off requests, Employees currently clocked in, Overtime approaching (inferred).
- **Date/period selector**: Current / Next pay period.
- **Time pair exceptions column**: count linking to Timecard for Employee with Exceptions.

### 4.6 Manager — Employees with Exceptions list [WFN]

- Columns: Employee name, ID, **Time Pair Exceptions** (count, link), (plus Attendance exceptions) (verified).
- Click count → **Timecard for Employee with Exceptions**: all time pairs for the period; **Status** icon → Time Pair Detail popup; per exception a **Solution** dropdown: **Note** (irreversible, acknowledges; keeps stored; disappears from Home list), **Approve** (marks time pair approved; clears exception), **Use Schedule** (apply scheduled times; only if schedule exists; scheduled times shown in parentheses) (verified).
- Radio buttons **Current / Next** pay period; **Submit** applies solutions.
- Caveat: resolving may produce new exceptions after reprocessing; processed icon check recommended (verified).

### 4.7 Manager — Individual Timecard (edit) [WFN]

- Same grid as employee plus: ability to add/edit/delete time pairs for any day in current or next pay period; **Edit Reason** requirement; **Save** vs **Save & Calculate**; editing after approval **removes both manager and employee approvals** and both must re-approve (verified).
- **Preferences:** dropdown Preferences menu (quick) and Preferences window: **Default View** (Single / Multiple), **Multiple Employee – Default Date**, **Additional Fields to Display** (Rate Modifier, Shift Override, Edit Reason, labor columns) (verified).
- **Multiple Employee view** (Group Labor / Group Timecards) shows one row per employee/day; successfully processed time pairs marked with a check icon on the Group Labor page (verified).

### 4.8 Manager — Totals Summary / Approval [WFN]

- Approve by **time pair, row, week, whole timecard, or multiple employees** (verified); approval displays **timestamp and approver name**.
- Practitioner can **lock/unlock** a timecard (verified).
- Columns: Employee, ID, Pay Class, Reg Hrs, OT Hrs, Total Hrs, Employee Approved (✓), Manager Approved (✓), Exceptions count (columns inferred).
- Report "Supervisor Approval Status": employee "Approved" only when **all** time pairs approved, otherwise "Unapproved" (verified).

### 4.9 Manager — WFM timecard (Next-Gen engine) [NG/WFM]

- **Action bar:** Approve / Remove Approval, **Sign Off / Remove Sign-Off**, Move/Reset Accruals, Rule Analysis Report, Add new project, **Calculate Totals**, **Save**, **Refresh**, **GoTo** (Schedule, People Information, Attendance Details, Reports) (verified).
- **Table view / list view** toggles; more actions "…" (verified).
- **Timecard header**, **workspace grid** (Date, In-Punch, Out-Punch, Transfer, Pay Code, Amount, Shift Total, Daily Total, Cumulative), **tabs**: Totals (+ Schedule), Accruals, Audits, Approvals & Sign Offs (appears after approval), Historical Corrections, Target Hours (verified).
- **Tooltips:** date cell shows exceptions; punch cell shows punch time/exceptions/edited; pay code cell full name; amount cell shows edit flags.
- **Indicators:** red cell = missed punch; orange Save icon = unsaved edits; gray crosshatch = signed-off; Refresh prompts "The current page has unsaved changes. Are you sure you want to proceed?" Yes/No (verified).
- **Permissions:** "Hours Worked amount in Timecard Editor", "Pay codes in Timecard Editor (Edit/View)" controlled by access profile (verified).
- **Approval transactions:** per-day rows; Employee Approved Indicator / Manager Approved Indicator; **Approval Status** Full / Partial / None (verified).
- **Sign-off:** signs off previous pay period: all dates from previous signed-off period through previous pay period; background goes gray crosshatch; cannot remove approval after sign-off unless sign-off removed first (verified).
- **Pending changes** from employee requests must be resolved before sign-off unless permission (verified).

### 4.10 Pay Period Close (Genie) [WFM/eTIME]

- **Pay Period Close Genie**: Time Period dropdown (Previous Pay Period), columns include **Manager Approval** (1 = approved), exceptions; select employee → open timecard → **Approve Timecard > Approve Timecard**; **Remove Timecard Approval**; Group Edit results page with **Details** link for failures (verified).
- Final **Sign-Off** by Payroll.

### 4.11 Schedules [WFN/NG/Run/Mobile]

- **Employee:** Time > Schedule view (read-only); mobile shift swap: **Request a Shift Swap** → pick coworker/date → comment → date/time for acceptance/approval → submit; recipient **Accept**; **supervisor Approve/Reject** via Things to Do (verified). "Approve By" defaults to day prior (verified).
- **Manager:** Schedule Templates (formerly "Recurring Schedules"); define pattern ("Define Pattern for … days or weeks, number it repeats"), click cells for days (verified); assign to employees; publish **(inferred)**; open shifts **(inferred)**.
- **Shift Template segments (WFM):** Type = Regular / Transfer / Break; Day = 1 or 2 (past midnight); Start Time; End Day; (verified).
- **Predictive scheduling tags** appear on late changes (verified).
- **Availability** (employee availability) **(inferred; Run Scheduling lists availability)**.

### 4.12 Time Off [WFN/NG/MYADP/Run]

- **Employee:** Time Off tile → balances → **REQUEST TIME OFF** → popup: request type dropdown, start/end date via calendar, optional comment, **REVIEW** → summary → **SEND FOR APPROVAL**; "pending with manager" confirmation; email on approve/reject; **VIEW TIME OFF REQUESTS** → Pending/Approved → dropdown **CANCEL REQUEST** → "YES, CANCEL THIS" (verified).
- **Rules:** cannot request beyond accrued, but future-dated requests use projected accruals; any hour increment allowed; approved PTO auto-populates timecard if timecard still open; default 24-hour advance approval for posting (mobile doc) (verified).
- **Manager:** **Employee Time Off** page: view balance; **Requests** tab; Approve / Deny; partial approval of multi-day requests (employee must accept notification) (verified).
- **Balance formula display:** Carry Over, Earned/Adjusted, Taken, Scheduled, Future Projections, Balance (up to six fields) and "Balance Details" link; message "Scheduled requests are not included in the balance." (verified).

### 4.13 Attendance [WFN]

- **My Attendance:** Attendance Notifications (Late Arrival / Absence) and Attendance Exceptions (tracking code, hours, points, occurrences, excused) (verified).
- **Infraction level** top-right ("None" default); message "You are currently not assigned to an Attendance Program." (verified).
- **Home buttons:** **Late Arrival**, **Absence** (verified) → notification with confirmation number; manager sees on Home until marked **Read** (verified).

### 4.14 Prepare for Payroll / End of Period [WFN/Run]

- **Home** → **Prepare for Payroll** icon → **Start Preparation** → checks for missing time pairs, supervisor approvals, payroll reconciliation errors → on-screen fix instructions → create **payroll export file** → **Finished** (verified).
- Before starting: create **Timecard Exception Report** and **Payroll Detail Report** (verified).
- After payroll: **Move to Next Period** (pay cycle status Open / Locked / Move Pending / Move Failed) (verified).
- Reminder notification (warning on Home + email) per pay cycle (verified).
- Projected Payroll alternative with reconciliation (Accept All / Reject All) (verified).

### 4.15 Payroll Cycle (WFN Payroll) [PAY]

- **Process > Payroll > Payroll Cycle:** Start a new payroll cycle → Add new hires → Enter changes → **Paydata** → **Verify Input** (mark Inspected) → **Preview Payroll** (repeatable) → Review preview reports → Accept/correct → **Process Payroll** (verified).
- **Paydata** grid: Code (01 – Regular, O = Overtime…), Value (hours), Rate, Temp Rate, Special Action; hourly employees' hours arrive from T&A at **Verify Payroll**; salaried and exception-hourly get **Automatic Pay** (verified).
- **Locked cycle:** payroll locks timecards; practitioner can grant access to locked cycles; after roll, only **payroll adjustments** (verified).

### 4.16 Setup screens (see §6 for settings and defaults) [WFN/NG/Run]

Pay Class editor, Pay Code (Earnings Code) list, Holiday calendars, Time Off policies, Work Rules, Punch Round Rules (In-punch tab / Out-punch tab), Zones, Overtimes, Shift Templates, Predictive Scheduling, Security groups, Users, Time clocks, Edit reasons, Attestation templates, Access profiles.

### 4.17 Reports UI [WFN]

**Reports & Analytics > Standard Reports > Time & Attendance** (verified), plus T&A module Reports page; each report: parameters (date range, pay cycle, security group, supervisor, employee, department), Output (HTML/PDF/Excel/CSV), **Submit** and **Run**; saved report favorites **(inferred)**.

### 4.18 Empty / error / edge states (collected)

- "You are currently not assigned to an Attendance Program." (verified)
- "Scheduled requests are not included in the balance." (verified)
- "The current page has unsaved changes. Are you sure you want to proceed?" (verified)
- "cannot make changes in an approved time frame" (paraphrase; verified as concept)
- Exceptions links hidden when none exist (verified)
- Salaried employee empty regular hours: only PTO/holiday/mileage show (verified)
- No schedule → **Use Schedule** solution unavailable (verified)

---

## 5. Core workflows (step by step)

Pay period assumed bi-weekly, Sunday–Saturday FLSA workweek, pay date Friday after period end (sample; inferred typical). "Verified" step wording is from ADP-authored guides.

### 5.1 One-time setup (practitioner) — hourly and exception/hours-only

1. **Assign product profile:** People > Access & Security > Product Profiles → select user → assign **Time & Attendance** profile → Save Changes → "Click here NOW to register for ezLaborManager" (verified).
2. **Switch Role Selector to Practitioner** → Time & Attendance menu → **Maintenance**.
3. **Create Pay Classes** (time calc program, rounding in Time Settings: none/5/6/15-minute; enable state overtime policies; weekly OT >40; CA daily OT >8, DT >12, 7th consecutive day) (verified: ADP recommends no rounding; ADP will not set up rounding in California).
4. **Define Earnings/Pay Codes** (Regular, Overtime, Double Time, PTO, Sick, Holiday, Bereavement, Jury Duty; supplemental pay codes e.g., Mileage in units/dollars).
5. **Create Pay Cycles** (frequency, period start/end, check date) and link to pay class/payroll.
6. **Holiday calendar** & benefit/time-off program.
7. **Labor categories** (Department / Job / Location) with codes and defaults.
8. **Security groups** → assign employees as members; assign supervisors **User access** to groups (verified).
9. **Users:** Maintenance > Employees → Login Status = **Access Granted**, Report Group, Access Role (Practitioner only), **Is Supervisor** checkbox (managers), **Administrator** checkbox (requires Admin access role), Culture (verified).
10. **Employees:** time-entry type — **Clocking**, **Time-Based**, **Hours-Based**, **View Only** (verified). Hours-only (salaried-exception) employees use Hours-Based with approved non-worked pay codes only.
11. **Time clocks/devices**: register ADP 300/700 (Cloud Connect or Direct), Kiosk, Time Kiosk app; enroll biometrics.
12. **Edit reasons** list and company default edit reason.
13. **Notifications:** Prepare-for-Payroll reminder, timecard reminders (reddit: possible via pay-period-ending workflow notification; implementation reps may claim otherwise).
14. **Time Off policies:** Setup > Time Off — policy, eligibility, accrual engine (Based on Settings in This Policy / External System Accruals / per pay period / hours worked / annual grant), waiting period, cap, carry-over (unlimited / max / zero), reset date, tenure tiers (verified from IgniteHCM 2026 + Run PTO wizard).

### 5.2 Hourly employee — daily punch cycle [MYADP/NG/WFN]

1. Employee logs in to MyADP (or app, kiosk, phone).
2. **Your Time** → **CLOCK IN**. System records punch with source (Web / Mobile / Time Clock / Phone — "Punch Source" report lists mechanism) (verified).
3. Optional **transfer** to another Department/Job/Location (Change Work).
4. Unpaid meal: **Start Meal** (or clock out as "Lunch Punch"); return **Start Work** (verified). Paid breaks: no punch (verified rule).
5. **CLOCK OUT** (End Work).
6. System applies rounding (if configured), automatic meal deduction (if configured), calculates regular/OT/DT/premium, raises exceptions (missed punch, late in, early out, unscheduled, over-daily-limit, etc.).
7. Employee can see **Total Time**, **Week Summary**, **Pay Code Summary**, yellow-flag days.

### 5.3 Salaried / exception (hours-only) employee [MYADP/WFN]

1. Not required to punch (verified: "salaried employees do not have to record hours").
2. Regular 80 hours are **paid automatically** by payroll **Automatic Pay** and not shown on the timecard; the timecard shows only PTO, holiday, mileage (verified).
3. If non-worked time exists: employee reviews timecard and must **Approve Timecard**; otherwise optional (verified).
4. PTO via **Time Off** request: manager approves → auto-populates timecard (if open) (verified).
5. Sick without time to request: employee adds **Sick** pay code hours manually on timecard before submit (verified).

### 5.4 Missed punch → correction → approval (employee/manager) [WFN]

1. Employee forgets to clock out. System raises **Missed Punch** exception (red cell in WFM; exception indicator in WFN).
2. Employee **cannot edit** punches (company setting; verified at Addus) → informs manager; some tenants permit employee *request* ("Time card correction request" → Pending Changes **(inferred)**; WFM "Pending Changes" verified).
3. Manager opens **Exceptions By Employee** → **Employees in Current Pay Period** → clicks count → picks **Solution** (Note / Approve / **Use Schedule**) or opens **Individual Timecard** → edits Time Out → **Edit Reason** → **Save & Calculate**.
4. Editing an already-approved timecard clears manager and employee approvals; both re-approve (verified).
5. Audit trail row written (user, time, old/new, reason) (verified: "Each edit … recorded in an edit audit trail"; WFM Audits tab).

### 5.5 Employee approval (attestation) [MYADP/WFN]

1. After last shift of period, banner on Time tab: "You have timecards that need to be submitted" (verified paraphrase).
2. **Approve Timecard** → confirmation pop-up **OK** → confirmation message.
3. Employee approval is final unless **Remove Timecard Approval**; if manager already approved, manager removes first (verified).
4. Salaried with no non-worked time: no approval required (verified).
5. If employee is on leave, manager can approve on employee's behalf (verified).

### 5.6 Supervisor review & approval [WFN/NG]

1. Manager lands on **Team Dashboard**/Things To Do; sees counts for timecards to approve, exceptions, time off requests.
2. Reviews **Exceptions By Employee**; resolves each (Note / Approve / Use Schedule / edit).
3. Opens **Individual Timecard** (or **Totals Summary**) → verifies Reg/OT/DT/PTO totals.
4. Approves by time pair / row / week / timecard / multiple employees (Totals Summary). Approval timestamps + approver recorded (verified).
5. Optionally **Remove Approval** to edit; sign-off later removes ability.
6. Practitioners can **lock** timecards at period end (verified).
7. WFM: approve → later **Sign Off** by payroll; status Full/Partial/None (verified).

### 5.7 Payroll administrator close [WFN]

1. Run **Timecard Exception Report** and **Payroll Detail Report** (verified).
2. Home → **Prepare for Payroll** → **Start Preparation**.
3. System checks for missing time pairs, supervisor approvals, reconciliation errors → fix list with deep links.
4. Create **payroll export file** (ADP Payroll users) → **Finished**.
5. Exit T&A; **Process > Payroll > Payroll Cycle**: Start cycle → **Paydata** (hours import) → **Verify Input** (Inspected) → **Preview Payroll** (reports: Preview Payroll Register, Payroll Hours, Variance etc.) → Accept → **Process Payroll** (verified).
6. Verify results/pay statements.
7. Back in T&A: **Move to Next Period** (current → previous; no edits) (verified). Pay cycle statuses: Open / Locked / Move Pending / Move Failed (verified from TLM notes).
8. WFM variant: **Pay Period Close Genie** → confirm all Approved → **Sign Off** (gray crosshatch).
9. Run variant: **Resolve Exceptions → Preview Payroll → Approve → Close period** (verified summary).

### 5.8 Time-off request flow [MYADP/WFN]

Steps in §4.12. Key mechanics: balance check with future accrual projection; request status Pending → Approved/Denied; cancel allowed even if approved (employee-initiated) (verified); approved hours post to timecard at/after approval if open and ≥24h notice rule (mobile doc) (verified); email notifications at request and decision.

### 5.9 Retroactive edit after close [WFN]

- **Before roll / before lock:** manager edits normally.
- **Locked by payroll (pay cycle locked, not rolled):** only practitioners granted **access to locked pay cycles** may edit (verified).
- **After Move to Next Period (closed):** no timecard edits; create a **payroll adjustment** (practitioner) — shows on timecard as "payroll adjustment" status icon (verified). Adjustment flows into next payroll as additional earnings.
- **WFM:** Historical Corrections tab; after sign-off, remove sign-off (if permitted) then re-sign off (verified).
- Reddit (r/ADP, 2025-01): "once payroll is approved time cards cannot be edited by anyone" (verified user report).

### 5.10 Shift swap / schedule change [MOBILE]

Employee A: Schedule → shift → **Request a Shift Swap** → select shift/coworker → comment, acceptance deadline → ✓ submit. Employee B: **Things to Do** → **Accept**. Supervisor: **Things to Do** → **Approve/Reject**; only then schedules change (verified).

### 5.11 Predictive scheduling event [WFM]

Manager changes a shift inside the notice window → system auto-creates **tag** in schedule → eligible for predictive compensation (Predictive Penalty pay code) → payroll pays bonus; tag deletable/restorable by privileged managers; tags in signed-off periods are frozen (verified).

---

## 6. Settings catalogue with defaults

"Default" = ADP default or recommendation if documented; otherwise "(inferred)" or "tenant-specific".

### 6.1 Pay Class / Time Settings [WFN]

| Setting | Options | Default / ADP guidance |
|---|---|---|
| Pay class name & description | text | — |
| Time entry type | Clocking / Time-Based / Hours-Based / View Only | Per employee; Clocking for hourly |
| Time calculation program | Pay-class bound program | ADP implementation sets |
| Rounding | None / Nearest 5 / 6 (tenth) / 15 minutes | **None** (ADP strongly recommends against rounding; no rounding set up in California) (verified) |
| Overtime — Federal weekly | >40 hrs/workweek at 1.5× | On |
| State overtime policies | CA daily >8 (1.5×), >12 (2×), 7th consecutive day first 8 @1.5×, >8 @2×; plus other state policies | Auto by work location in Run; configurable in WFN (verified) |
| Regular-rate method | Weighted average (default) vs "rate in effect" | Weighted average; rate-in-effect not permitted in CA, DC, IL, MA, MD, ME, MN, MT, NJ, NM, NV, NY (hospitality), NC, ND, OR, RI, VT, WA, WI (verified) |
| Automatic meal deduction | enable, minutes (30), after N hours | Off by default; Addus: not used (verified rule: "system does not automatically deduct") |
| Holiday program | Calendar + pay code (HOL) + eligibility | Company-specific |
| Benefit program | Accrual tie-in | — |
| Attendance program | Tracking codes, points, infractions | Optional |
| Time generation program | Auto-generate hours from schedule for salaried/exception | Optional |
| Wage rate program | Rate source | — |

### 6.2 Work Rule building blocks [WFM/NG]

| Block | Fields |
|---|---|
| **Punch Round Rule** | Tabs In-punch / Out-punch; Early/Late: **Change Point**, **Inside Round**, **Inside Grace**, **Outside Round**, **Outside Grace**; rule: round must exceed its grace; if change point = 0:00, inside round/grace disabled; typical multiples e.g., 6 → 12,18,24,30 (verified) |
| **Zone** | Types: Holiday, Day of Week, Consecutive Days Worked (Number of Days, Minimum Hours, Last Day Minimum Hours, Consecutive Type: days in a row / days in a week), Weekend, Shift Differential (Evening, Night…); Pay As: **Add to Default Pay Code / Replace Only Default Pay Code / Pay Only this Pay Code** (verified) |
| **Overtime** | Reset options: **New Shift, New Day, New Week, New Week at Specified Time, New Pay Period, Date Pattern**; thresholds; pay code; Pay As option (verified) |
| **Schedule Deviation** | Early-in/late-out vs. schedule → pay code |
| **Default Pay Code** | Selected at Work Rule creation only; list not editable after save (verified) |
| **Work Rule** | Default Pay Code, up to **8** zones/overtimes/schedule deviations; auto-creates Combination Rule and Paycode Distribution named like the work rule (verified) |
| **Precedence** | Zones → Schedule Deviations → Overtimes; Zone types: Holiday > Day of Week > Consecutive Day OT > Weekend > Shift Differential; Overtime reset precedence: New Shift > New Day > New Week > New Week at Specified Time > New Pay Period > Date Pattern; ties choose higher pay (verified) |
| **Shift Template** | Segments: Type (Regular/Transfer/Break), Day (1/2), Start Time, End Day, End Time; tags (verified) |

### 6.3 Pay codes (Earnings Codes) [all]

- Fields: Code, Name/Description, Type (Hours / Money / Units), Include in OT calc?, Counts toward hours worked?, Paid?, Payroll earning code mapping, Rate (multiplier or rate code), Visible to employee?, Employee-enterable?, Manager-enterable?, Auto-generated?, Effective dates.
- Examples: Regular (REG / "01 – Regular" / R), Overtime (OT / "O"), Double Time (DT), PTO, Sick (SICK), Holiday (HOL), Bereavement (BRV), Jury Duty (JURY), Meal Break Penalty (**MEAL BK PNLTY**), Rest Break Penalty, Predictive Penalty, Evening/Night differential, Mileage (supplemental).
- **Pay-code-to-payroll mapping:** each earnings code defines a *rate calculation method* (how gross is computed) ("Configuring When Rates Are Used") (verified); out-of-box payroll codes **R = Regular Earning, O = Overtime Earning** (verified, ADP Payroll Data Input API). Other codes map through the earnings code table.

### 6.4 Time-Off settings [WFN/Run]

Policy name; Eligible groups; Accrual engine; accrual frequency (per pay period / each hour worked / annual); rate (e.g., 80 hrs/yr → 3.08 per biweekly check); waiting period (accrue vs use); balance cap; carry-over (unlimited / max / none); reset date (calendar, anniversary, fiscal); tenure tiers; negative balance allowed (mobile doc: ADP allows request into negative; admin review) (verified); **System Options** setting "Include Future Transactions when calculating balances" (default selected for new clients) (verified).

### 6.5 Timecard / approval settings [WFN/WFM]

- Employee approval required (attestation) per pay class; manager approval required before payroll; **Approve by** granularity; **Lock timecards at period end**; **Sign-off preparation** mode (temporarily disallows edits by employees and managers) (verified).
- **Pending Changes** approvals (employee-requested edits) (verified).
- **Edit reasons** + default edit reason (user-level override, company default) (verified).
- Employee can/can't edit punches (per access profile) (verified policy variance).
- **Manager access to locked pay cycles** (practitioner grant) (verified).
- **Payroll lock through date** (verified field).

### 6.6 Devices & punch controls [WFN/Run/Kiosk]

- Punch sources enabled: Web, Mobile, Phone, Time clock, Kiosk, Time Kiosk app.
- **Biometric**: face (liveness; security level affects head tilt), finger; consent (BIPA etc., see §9).
- **Geofencing / location capture** on mobile **(inferred setting name "Location Settings")**, IP restriction **(inferred)**.
- **Double-punch prevention window** (clock-level, verified feature).
- Time-clock connection: **Cloud Connect** vs **Direct** (verified).
- Kiosk auto-logout 30 s (verified).

### 6.7 Notifications [all]

- Pay-cycle reminder (Home warning + email) for Move to Next Period (verified).
- Employee timecard approval reminders & manager approval reminders (possible via pay-period-ending workflow notification; verified user report).
- Time-off request email to manager; decision email to employee (verified).
- Attendance notifications to manager (Home until "Read") (verified).
- WFM: alerts/notifications **(inferred)**.

### 6.8 Attestation [WFM]

Attestation templates (questions, Yes/No, text prompts) attached to punch events (e.g., meal break, clock out); response stored; non-compliance can trigger penalty pay code (verified templates exist; trigger mapping inferred).

### 6.9 System options [WFN]

Balance display (include future transactions), pay-schedule calendar settings, language/culture, default report group.

---

## 7. Roles & permissions

| Role | How granted | Can do |
|---|---|---|
| **Employee** | All users | Clock (if clocking), view own timecard/schedule/balances, enter allowed pay-code hours, request time off, shift swap, attendance notification, **Approve Timecard** (if required), remove own approval until manager approves |
| **Supervisor / Manager** | **Is Supervisor** checkbox; security-group access | View/edit timecards of assigned groups (current + next pay period), resolve exceptions (Note/Approve/Use Schedule), approve, approve time off, assign schedules, run reports for group, record attendance corrective actions, excuse attendance exceptions; on behalf approval; mobile Team Manager Actions |
| **Time administrator / Practitioner (limited)** | **Access Role** = limited | Maintain employees/users, run reports, manage clocks; not all admin |
| **Payroll administrator / Practitioner (Admin)** | Access Role = Admin + **Administrator** checkbox | Prepare for Payroll, create export, Move to Next Period, payroll reconciliation accept/reject, grant locked-cycle access, payroll adjustments, setup pay classes/codes |
| **Super User / Security Master** | Security master with EL_ALL profile | All setup + user/security group management (verified: "EL_ALL user profile") |
| **WFM roles** | Function Access Profiles (FAPs) / Access Control Points (ACPs) | e.g., "Manager – Department Manager ACPs": allow/deny "Hours Worked amount in Timecard Editor", "Pay codes in Timecard Editor Edit/View", Approve, Sign-off, Remove sign-off, Historical Corrections, etc. (verified) |

**Security model nuance:** employees are *members* of security groups; users are *given access* to groups; membership ≠ access (verified). Reports gated by **Report Group** (verified).

---

## 8. Reports catalogue

### 8.1 WFN Standard Reports — Time & Attendance (Reports & Analytics > Standard Reports > Time & Attendance) (verified names + descriptions from ADP Standard Reports Guide)

Actual vs Scheduled Hours – Employee Detail / Employee Summary / Worked-Non-Worked Summary; Approaching Weekly Overtime (employee name, ID, timecard errors, total days worked to date, total weekly hours to date); Attendance (Attendance Date, Pay Code, Exception, Hours); Attendance with Notes; Company Profile – Administrator; Daily Schedule; Department Detail; Department Summary; **Edit Audit**; Employee Badge; Employee Daily Totals; Employee Dates; Employee List; Employee Rates; Employee Time Position Status; Employee Total Hours; Payroll Detail with Dept; Payroll Details with Supplemental Earnings; Payroll Summary; **Posting Transaction Audit** (all punch times, punch code, source, department); **Punch Source** (in/out, hours, pay code, clock IDs, mechanism: time clock/time sheet/web clocking/phone clocking); Reconciliation; **Supervisor Approval Status**; Supervisor Assigned Employees List; **Timecard**; Timecard Detail with Signature; **Timecard Exception**; Timecard with Adjusted Date; Timecard with Notes; Timecard with Notes with Loc and Dept; Timecard with Payroll; **Timecard with Supervisor Approval**; Total Paid Hours Detail; Total Paid Hours Summary; User List; User Profile; Weekly Schedule.

Time Off reports: Time Off Balance Detail; Time Off Balance Summary; Time Off Policy Assignment; Time Off Request. Additional payroll-side: Labor Distribution Hours; Pay Statement Hours; Employees in Specified Range of Hours; Salaried Employees With Hours.

### 8.2 Columns (best-known) for mock-up exports

| Report | Columns |
|---|---|
| **Timecard** | Employee Name, Employee ID, Date, In, Out, Out Type, Hours, Pay Code, Department, Job, Location, Status |
| **Timecard Exception** | Employee, ID, Date, Exception Type, Severity (Error/Warning/Message), Time Pair, Noted? (noted still listed) |
| **Timecard with Supervisor Approval** | Employee, Date, In/Out, Hours, Supervisor, Approval Status |
| **Supervisor Approval Status** | Supervisor, Employee, Status (Approved/Unapproved) |
| **Edit Audit** | Date/Time of edit, User, Employee, Field, Old value, New value, Edit Reason |
| **Punch Source** | Employee, In, Out, Hours, Pay Code, Clock In ID, Clock Out ID, Mechanism |
| **Posting Transaction Audit** | Employee, Punch time, Punch code, Source, Department |
| **Payroll Detail with Dept** | Dept, Employee, Pay Code, Rate, Hours, Earnings |
| **Payroll Summary** | Company Code, Earnings Code, Hours, Dollars |
| **Approaching Weekly Overtime** | Employee Name, ID, Timecard Errors, Total Days Worked, Weekly Hours To Date |
| **Actual vs Scheduled** | Employee, Pay Date, Scheduled Hrs, Actual Hrs, Variance, Pay Code |
| **Time Off Balance Detail** | Employee, Policy, Carry Over, Earned/Adjusted, Taken, Scheduled, Balance |
(WFN column lists for named fields are from descriptions; remaining columns **(inferred)**.)

### 8.3 WFM Dataview entities (verified keys)

- **Approval Summary:** All Time Approved, Approving Managers, Approving Managers Count, Assigned Manager, Employee Approval Status (TK_APPROVAL_STATUS_EMP), Manager Approval Status (TK_APPROVAL_STATUS_MAN), On Premise, Pay Period Locked Indicator, Payroll Lock Through Date, Totals Up To Date Indicator.
- **Approval Transactions:** Timecard Approval Date, Approving Manager Name, Employee Approval Entered Date, Employee Approved Indicator, Manager Approved Indicator, Manager Approval Entered Date (one row per employee per approved day).
- **Sign Off:** Payroll Locked Through Date Time, Previous Period Signed Off Indicator, Sign-Off Preparation Indicator, Sign Off Date, Sign Off Locked Through Date, Sign Off Pending Indicator, Signed Off By, Signed Off Indicator, Signed Off Through Date.

### 8.4 Mock-up reports to build (priority)

Timecard Exception, Timecard with Supervisor Approval, Supervisor Approval Status, Edit Audit, Payroll Summary, Approaching Weekly Overtime, Punch Source, Time Off Request.

### 8.5 Output / export

Formats: Online (HTML), PDF, Excel/CSV **(inferred)**; payroll **export file** (ADP Payroll import) (verified); Pay Data Input API.

---

## 9. Business rules & edge cases

### 9.1 Rounding
- ADP recommends no rounding; DOL permits neutral rounding (5/6/15). If rounding is on, **all** time entries round including meal punches; **no rounding in CA** (verified).
- Addus example: DOL 7-minute rule — clock 8:05 for 8:00 start → pays 8:00; 8:08 → pays 8:15; actual punch still shown (verified).
- Punch Round: round must exceed grace; early/late inside vs outside rounds; change points (verified).

### 9.2 Overtime
- Federal: >40 hrs/workweek 1.5×. State law applied if more generous (verified).
- CA: >8/day 1.5×, >12/day 2×, 7th consecutive day first 8 @1.5×, beyond 8 @2× (verified).
- Weighted-average regular rate default (verified). Rate-in-effect restricted in many states.
- Precedence (WFM): Zones before Overtimes; within overtimes New Shift > New Day > New Week ... (verified).
- Overtime reset options (Kronos cached doc, verified).

### 9.3 Meal & rest
- Unpaid breaks require clock out/in; paid breaks no punch (verified Addus).
- Auto meal deduction optional; "No Lunch" out type suppresses deduction on a pair (verified).
- CA: failure to provide meal/rest periods → premium pay (one hour at regular rate); pay code MEAL BK PNLTY (verified).
- Attestation prompts support compliance (verified existence).

### 9.4 Shift differentials & premiums
Zones: evening, night, weekend, holiday; Add to Default / Replace / Pay Only options; precedence Holiday > Day-of-Week > Consecutive-Day OT > Weekend > Shift Differential; ties pick higher (verified).

### 9.5 Pay code → payroll earnings code
Each earnings code carries rate calc; **R** and **O** reserved; export file maps hours per earnings code per day; payroll multiplies by employee rate; temp rate overrides (verified). Exception-hourly/salaried: Automatic Pay (verified).

### 9.6 Accruals
Per pay period, hours worked ("1 hr per 30 worked"), annual grant; waiting period; caps; carry-over; tenure tiers; negative balance permitted in request flow with admin review; future requests use projected accrual (verified).

### 9.7 Approvals
- Employee approval first (hourly), then manager (verified order: "after your employees approve their timecards, you also review and approve").
- Edit after approval clears approvals (WFN verified); WFM allows manager edit w/o removing approval if permitted (verified).
- Multiple approvers (WFM): approvals per location/job; manager can remove only their totals (verified).
- Sign-off blocks removal of approval (verified).

### 9.8 Pay period close & locking
- Prepare for Payroll blocks on: missing time pairs, missing supervisor approvals, reconciliation errors (verified).
- Cannot move period until payroll verified; moving makes previous period non-editable (verified).
- Projected payroll: payroll paid early on projected hours; reconcile next period; adjustments need practitioner accept (verified).
- Salaried data-driven "Pay Cycle" statuses (verified TLM notes).

### 9.9 Compliance laws
- **Biometric privacy** (IL BIPA, TX, WA): consent required; ADP FAQ highlights law considerations (verified TLM FAQ).
- **FLSA**: record keeping; rounding neutrality.
- **Predictive scheduling / Fair Workweek** (14 days notice; 1 hour premium for qualifying late changes; no premium for employee-initiated/mutual swaps) (verified Littler 2026) and WFM Predictive Scheduling configuration: Schedule Change Criteria (Shift Added/Deleted/Extended/Shortened/Moved), Bonus (Fixed / % of total work time / % of modified time) with wage rate (% of regular / other rate), Rules with effective dates, "Exclude employee initiated Self-Service requests" (verified).
- **State sick leave** accrual via hours-worked method (verified IgniteHCM).

### 9.10 Edge cases for mock-up
1. Overnight shift crossing midnight/pay period boundary; Shift Template Day=2.
2. Two time pairs same day (split shift).
3. Employee clocks in while timecard approved → error; fix via Remove Timecard Approval.
4. Manager approved first; employee tries to remove approval → blocked until manager removes.
5. PTO approved after timecard approved → hours do not populate (verified).
6. Time-off <24 h notice does not post to timecard though shows in schedule (verified).
7. Multi-day time-off request partly approved → employee notification must be accepted (verified).
8. Mileage entered in HOURS box (verified quirk).
9. Employee cannot punch after approval; manager edit after approval resets approvals.
10. Missed punch with schedule → Use Schedule solution.
11. Resolving one exception creates new exception on reprocess (verified).
12. Locked cycle, edit by practitioner with locked access (verified).
13. Projected payroll with reconciliation adjustments (verified).
14. CA: no rounding; double time; 7th day (verified).
15. EVV (electronic visit verification) dual clocking in home-care (Addus anecdote).
16. Exception severities: **Error / Warning / Message** (verified) — only Errors block payroll.

### 9.11 Audit
- Edit audit trail (user, time, reason); WFM **Audits** tab includes comments, corrections, requests, sign-offs and approvals (verified).
- **Posting Transaction Audit** & **Edit Audit** reports (verified).
- Approval timestamps + approver name (verified).

---

## 10. Integrations, API, devices, mobile, offline

### 10.1 ADP APIs (developers.adp.com; verified)

| API | Purpose | Notes |
|---|---|---|
| **Team Time Cards (GET)** | Read employee timecards (manager scope) | Returns periods, entries, pay codes |
| **Time Entries Modify (POST `time-entries.modify`)** | Create/modify/delete time entries | Needs employee identifier, entry date, in/out, pay code, comment |
| **Time Off Requests / Balances / Summaries** | Request + balance data | — |
| **Pay Data Input (practitioner)** | Send hours/earnings into payroll | Fields: `earningCode.codeValue`, `numberOfHours`, `rateCode`, `rate.rateValue` (Temp Rate), `earningsAmount`, `earnedPayPeriodWeekNumber` (**FLSA WorkWeek** 1/2). Code **R** → Reg Hours, **O** → O/T Hours (verified). |
| **Worker / Organization APIs** | Employee master data | — |
| ADP Marketplace partners | Third-party apps (e.g., InTouch Proximity Reader listing) | verified |

### 10.2 Payroll integration behavior
- Hours flow: approved timecards → **Prepare for Payroll** → export → **Paydata** → **Verify Payroll** → Preview → Process (verified).
- Salaried/Exception: Automatic Pay (verified).
- Run: T&A hours flow to Run payroll after **Approve** and period close **(inferred from summary)**.
- Third-party: IDI Time Bank FLSA solution; weighted-average OT interface (extra fee) for semi-monthly/monthly/bi-weekly (verified).

### 10.3 Devices
| Device | Capabilities (verified) |
|---|---|
| ADP 300 Timeclock | PIN, badge swipe, double-punch prevention, Cloud Connect or Direct |
| ADP 700 Timeclock | 7" touch (800×400), finger (Suprema, 508 dpi), prox (HID 125 kHz, 26-bit), barcode, PIN, Wi-Fi optional, Ethernet/serial, battery backup 1.5–4 h, function keys (transfers, lunch, tips, last punch), 25 badges, automatic DST |
| ADP Kiosk | Wall-mounted; face (liveness), PIN, QR, optional finger; offline operation; always powered |
| ADP Time Kiosk app | Tablet (iPad/Android); face/finger; voice commands on iOS |
| ADP InTouch Proximity Reader | Badge formats; Marketplace |
| IVR phone | ID entry; labor transfer by category |

### 10.4 Mobile specifics (ADP Mobile Solutions)
Registration (code or SSN/DOB), biometric sign-on, Clock (Start Work/End Work/Start Meal/Change Work/Recent Punches), Add entry (Earnings Code Type Worked/Non-Worked, Start/End, Out Type, Department, Save Entry), non-worked time (hours as hh.mm), supplemental pay (Mileage amount + green check), shift swap, time off requests (Requests tab: Approved/Pending/Cancelled), Things to Do, Team Manager Actions (timecard edit/add/delete, time off approve) (verified). Push notifications **(inferred)**.

### 10.5 Offline
Kiosk operates offline and syncs; Mobile offline queue **(inferred, not documented)**; ADP 700 battery backup.

### 10.6 SSO/access
MyADP login; MyAccess user ID; Security checkpoint codes via SMS/email for sensitive changes (verified); WFN security profiles; `time.adp.com` shortcuts **(inferred)**.

### 10.7 AI
ADP Assist surfaces anomalies (missing punches, excess overtime) and answers questions (marketing; verified).

---

## 11. Terminology glossary & exact status wording

| Term | Meaning / exact wording |
|---|---|
| Timecard (was Timesheet) | Pay-period record of time |
| Individual Timecard (was Timecard Manager) | Single-employee editor |
| Totals Summary (was Supervisor Approval Editor) | Approval grid |
| Transaction Details (was Time Pair Details) | Punch details |
| Schedule Templates (was Recurring Schedules) | Reusable patterns |
| Time pair | In + Out |
| Out Type | blank / Lunch Punch / No Lunch |
| Pay code / Earnings code | Category of time |
| Labor charge / Labor category | Dept / Job / Location |
| Exception severity | **Error** (must fix), **Warning**, **Message** |
| Solutions | **Note**, **Approve**, **Use Schedule** |
| Time pair status | validation error / unprocessed / processed / warning / error / payroll adjustment |
| Approval status | **Approved**, **Unapproved** (WFN); **Full / Partial / None** (WFM) |
| Timecard state | Open / Locked (Unlock icon) / Signed Off (gray crosshatch) / Closed (previous period) |
| Pay cycle status | **Open / Locked / Move Pending / Move Failed** |
| Time-off request status | Pending / Approved / Denied / Cancelled |
| Buttons | CLOCK IN, CLOCK OUT, Approve Timecard, Remove Timecard Approval, REQUEST TIME OFF, REVIEW, SEND FOR APPROVAL, CANCEL REQUEST, YES, CANCEL THIS, Save and Close, Submit, Save & Calculate, Prepare for Payroll, Start Preparation, Finished, Move to Next Period, Accept All, Reject All, Late Arrival, Absence, Save Entry, Start Work, End Work, Start Meal, Change Work |
| Role Selector | Employee / Manager / Practitioner |
| Points / Infraction | Attendance program concepts |
| Payroll adjustment | Post-close correction entry |
| Projected Payroll | Pay before period end based on projected hours; reconciled later |
| Sign off | Locks previous period |
| Genie | WFM list page (e.g., Pay Period Close Genie) |

---

## 12. Numbered feature checklist

Format: `A-### [product][platform][priority] description`. Priority: **core** (must be in mock-up), **secondary**, **edge**.

### 12.1 Shell, identity, navigation
- A-001 [WFN][Web][core] Top horizontal nav: Home, My Team, People, Process, Time, Talent, Reports, Setup, Resources
- A-002 [WFN][Web][core] Role Selector (Employee / Manager / Practitioner) at left of menu; switching changes menu items
- A-003 [WFN][Web][core] Warn when switching roles with unsaved changes
- A-004 [WFN][Web][secondary] Myself menu (profile, sign out) (inferred)
- A-005 [MYADP][Web][core] Left rail with Home, Profile, Pay, Time, Benefits tabs
- A-006 [MYADP][Web][core] Dashboard tiles: Your Time, Time Off, Things to Do
- A-007 [WFN][Web][secondary] Starting-point breadcrumb convention (My Team > Time & Attendance > Individual Timecard)
- A-008 [WFN][Web][secondary] Global search / help icon (inferred)
- A-009 [WFN][Web][secondary] Notification / inbox bell with unread count (inferred)
- A-010 [All][Web][core] ADP brand: red wordmark, navy/gray palette, blue primary buttons

### 12.2 Employee dashboard & clock
- A-011 [MYADP][Web][core] "Your Time" tile with CLOCK IN button
- A-012 [MYADP][Web][core] After clock-in show green indicator, time, check mark
- A-013 [MYADP][Web][core] CLOCK OUT becomes blue button
- A-014 [MYADP][Web][core] Multiple clock in/out cycles per day for unpaid breaks
- A-015 [MYADP][Web][core] Error message when clocking into an approved timecard
- A-016 [MYADP][Web][secondary] Live elapsed-time display on tile (inferred)
- A-017 [WFN][Web][secondary] Home buttons Late Arrival and Absence
- A-018 [WFN][Web][secondary] Inbox on employee Home with attendance and time-off items
- A-019 [MYADP][Web][secondary] Salaried employees see no punch requirement
- A-020 [MYADP][Web][core] Time Off tile with balances and REQUEST TIME OFF

### 12.3 Employee timecard (MyADP)
- A-021 [MYADP][Web][core] Time tab with Timecard | Schedule toggle, Timecard default
- A-022 [MYADP][Web][core] Pay-period dropdown (current and prior periods)
- A-023 [MYADP][Web][core] Total Time green circle
- A-024 [MYADP][Web][core] Week Summary (per-week hours)
- A-025 [MYADP][Web][core] Pay Code Summary (hours by code)
- A-026 [MYADP][Web][core] Weekly Calendar with per-day hours
- A-027 [MYADP][Web][core] Yellow flag on days under/over scheduled hours
- A-028 [MYADP][Web][core] "+" add control on open day
- A-029 [MYADP][Web][core] Edit (pencil) control on day with data
- A-030 [MYADP][Web][core] Add/edit dialog with Pay Code dropdown, HOURS box, Save and Close
- A-031 [MYADP][Web][core] Non-worked pay codes selectable (PTO, Sick, Mileage, Holiday)
- A-032 [MYADP][Web][secondary] Mileage entered via HOURS box quirk
- A-033 [MYADP][Web][core] Approve Timecard button and message on Time homepage
- A-034 [MYADP][Web][core] Confirmation dialog with OK
- A-035 [MYADP][Web][core] Post-approval confirmation message
- A-036 [MYADP][Web][core] Remove Timecard Approval button
- A-037 [MYADP][Web][edge] Manager approval must be removed before employee can remove
- A-038 [MYADP][Web][core] Employees cannot edit/add clock punches (policy flag)
- A-039 [MYADP][Web][secondary] Salaried timecard hides regular 80 hours
- A-040 [MYADP][Web][core] Schedule view read-only for employees
- A-041 [MYADP][Web][secondary] Employee comments on entries (inferred)

### 12.4 Individual timecard grid (WFN)
- A-042 [WFN][Web][core] Pay date range fields to change period
- A-043 [WFN][Web][core] Show Pay Class link summarizing rounding and OT rules
- A-044 [WFN][Web][core] Unlock/lock icon for editability
- A-045 [WFN][Web][core] Grid columns: Date, Time In, Time Out, Out Type, Hours, Earnings Code
- A-046 [WFN][Web][core] Labor charge columns (Department/Job/Location)
- A-047 [WFN][Web][secondary] Rate Modifier column (optional)
- A-048 [WFN][Web][secondary] Shift Override column (optional)
- A-049 [WFN][Web][core] Edit Reason column / mandatory edit reason
- A-050 [WFN][Web][core] Status icon per row with click-through Time Pair Detail
- A-051 [WFN][Web][core] Status types: validation error, unprocessed, processed, warning, error, payroll adjustment
- A-052 [WFN][Web][core] Scheduled times shown light gray on unrecorded days
- A-053 [WFN][Web][secondary] Default labor codes shown light gray
- A-054 [WFN][Web][core] Add-row icon for second time pair on a date
- A-055 [WFN][Web][core] Weekly totals row
- A-056 [WFN][Web][core] Pay period totals fixed row
- A-057 [WFN][Web][core] Tabs: Totals, Schedule, Supplemental Pay Codes, Time Off Balances
- A-058 [WFN][Web][core] Exception indicators with hover tooltip
- A-059 [WFN][Web][core] Legend link listing indicators
- A-060 [WFN][Web][core] Out Type: Lunch Punch / blank / No Lunch
- A-061 [WFN][Web][core] Hours-Based entry mode (hours per day, no in/out)
- A-062 [WFN][Web][secondary] View Only employees
- A-063 [WFN][Web][core] Save and Save & Calculate buttons
- A-064 [WFN][Web][core] Edits recorded in audit trail
- A-065 [WFN][Web][core] Editing approved timecard clears manager and employee approvals
- A-066 [WFN][Web][core] Edit window limited to current and next pay period
- A-067 [WFN][Web][secondary] Timecard Manager Preferences (default view, default date, additional fields)
- A-068 [WFN][Web][secondary] Multiple-employee (group) timecard view
- A-069 [WFN][Web][secondary] Processed-check icon on group labor view
- A-070 [WFN][Web][secondary] Unsaved-edit indicator (orange Save icon in WFM)

### 12.5 Punching
- A-071 [MOBILE][Mobile][core] Mobile dashboard Clock entry
- A-072 [MOBILE][Mobile][core] Start Work / End Work icons
- A-073 [MOBILE][Mobile][core] Start Meal icon and return Start Work
- A-074 [MOBILE][Mobile][core] Change Work (Transfer) with department expansion list
- A-075 [MOBILE][Mobile][core] Recent Punches list
- A-076 [MOBILE][Mobile][secondary] View all Clock Options
- A-077 [MOBILE][Mobile][secondary] Biometric sign-on enable
- A-078 [MOBILE][Mobile][secondary] GPS/location stamp on punch (setting names inferred)
- A-079 [KIOSK][Kiosk][core] Badge ID keypad entry
- A-080 [KIOSK][Kiosk][core] Face recognition oval turning green
- A-081 [KIOSK][Kiosk][secondary] Head-tilt prompts by security level
- A-082 [KIOSK][Kiosk][secondary] QR code login
- A-083 [KIOSK][Kiosk][secondary] Optional fingerprint reader
- A-084 [KIOSK][Kiosk][core] Auto logout after action or 30 seconds
- A-085 [KIOSK][Kiosk][secondary] Supervisor menu → Employee Management → Enroll Biometrics → Enroll Face
- A-086 [KIOSK][Kiosk][edge] Offline operation and later sync
- A-087 [WFN][Phone][edge] IVR phone punch with labor transfer prompts
- A-088 [Clock][Hardware][secondary] ADP 700 function keys: transfer, lunch, tips, last punch
- A-089 [Clock][Hardware][edge] Double-punch prevention
- A-090 [WFN][Web][core] Punch source recorded (Web/Mobile/Clock/Phone)
- A-091 [WFM][All][secondary] Meal attestation prompt on meal punch (inferred behavior)
- A-092 [All][All][edge] Unpaid break requires clock-out/in; paid break does not

### 12.6 Exceptions
- A-093 [WFN][Web][core] Manager Home Exceptions By Employee section
- A-094 [WFN][Web][core] Links Employees in Current Pay Period / Next Pay Period (hidden if none)
- A-095 [WFN][Web][core] Employees with Exceptions table with Time Pair Exceptions count link
- A-096 [WFN][Web][core] Timecard for Employee with Exceptions page
- A-097 [WFN][Web][core] Per-exception Solution dropdown: Note, Approve, Use Schedule
- A-098 [WFN][Web][core] Note is irreversible and removes from Home list
- A-099 [WFN][Web][core] Use Schedule shows scheduled times in parentheses; disabled when no schedule
- A-100 [WFN][Web][core] Current/Next pay period radio toggle
- A-101 [WFN][Web][core] Submit applies solutions
- A-102 [WFN][Web][secondary] Exception severity Error/Warning/Message; only Errors block payroll
- A-103 [WFN][Web][secondary] Exception types: Missed Punch, Clocked Out Early, Late In, Unscheduled Shift, Excess Hours (inferred names beyond Clocked Out Early)
- A-104 [WFN][Web][secondary] Reprocessing after fix may create new exceptions
- A-105 [WFM][Web][core] Red cell for missed punch
- A-106 [WFM][Web][secondary] Tooltip on cells with exception detail
- A-107 [WFN][Web][secondary] Timecard Exception Report lists noted exceptions

### 12.7 Manager approvals
- A-108 [WFN][Web][core] Team Dashboard with Things To Do
- A-109 [WFN][Web][core] Totals Summary approval grid
- A-110 [WFN][Web][core] Approve by time pair, row, week, whole timecard, multiple
- A-111 [WFN][Web][core] Approval stamp with approver name and timestamp
- A-112 [WFN][Web][core] Lock/unlock timecard by practitioner
- A-113 [WFN][Web][core] Approval order: employee then manager
- A-114 [WFN][Web][secondary] Manager approves on behalf of absent employee
- A-115 [WFM][Web][core] Approve / Remove Approval actions
- A-116 [WFM][Web][core] Approvals & Sign Offs tab appears after approval
- A-117 [WFM][Web][core] Sign Off / Remove Sign-Off action
- A-118 [WFM][Web][core] Sign-off turns timecard gray crosshatch
- A-119 [WFM][Web][core] Cannot remove approval after sign-off
- A-120 [WFM][Web][secondary] Approval status Full / Partial / None
- A-121 [WFM][Web][secondary] Remove all manager approvals option
- A-122 [WFM][Web][edge] Multiple approvers per timecard
- A-123 [WFM][Web][secondary] Pending Changes approve/deny queue
- A-124 [WFM][Web][secondary] Pay Period Close Genie with Manager Approval column
- A-125 [WFM][Web][secondary] Group Edit results with Details link on failures
- A-126 [WFN][Web][core] Approve with confirmation toast

### 12.8 Manager editing
- A-127 [WFN][Web][core] Add time pair (Time In/Out, Out Type, Hours, Earnings Code, Labor, Edit Reason)
- A-128 [WFN][Web][core] Edit and delete time pairs
- A-129 [WFN][Web][core] Edit reason list and defaults
- A-130 [WFN][Web][secondary] Add non-worked time via earnings code
- A-131 [MOBILE][Mobile][core] Manager mobile add entry with Earnings Code Type Worked
- A-132 [MOBILE][Mobile][secondary] Manager mobile edit/delete entry
- A-133 [WFM][Web][core] Calculate Totals action
- A-134 [WFM][Web][core] Refresh with unsaved-changes confirm
- A-135 [WFM][Web][core] GoTo menu: Schedule, People Information, Attendance Details, Reports
- A-136 [WFM][Web][secondary] Accruals tab with move/reset accruals
- A-137 [WFM][Web][secondary] Audits tab
- A-138 [WFM][Web][secondary] Historical Corrections tab
- A-139 [WFM][Web][secondary] Target Hours tab
- A-140 [WFM][Web][secondary] Rule Analysis Report
- A-141 [WFM][Web][secondary] Table vs list timecard views
- A-142 [WFM][Web][secondary] Totals columns: Shift Total, Daily Total, Cumulative, All

### 12.9 Time off
- A-143 [MYADP][Web][core] Request type dropdown
- A-144 [MYADP][Web][core] Calendar start/end date selection
- A-145 [MYADP][Web][core] Optional comment
- A-146 [MYADP][Web][core] REVIEW summary then SEND FOR APPROVAL
- A-147 [MYADP][Web][core] Pending confirmation and manager email
- A-148 [MYADP][Web][core] Email on approve/reject
- A-149 [MYADP][Web][core] VIEW TIME OFF REQUESTS with Pending/Approved
- A-150 [MYADP][Web][core] CANCEL REQUEST → YES, CANCEL THIS
- A-151 [MYADP][Web][core] Cannot request more than accrued, projected accrual for future dates
- A-152 [MYADP][Web][secondary] Any hour increment allowed
- A-153 [MYADP][Web][core] Approved PTO auto-populates timecard when open
- A-154 [MYADP][Web][edge] PTO approved after timecard approved does not populate
- A-155 [MYADP][Web][secondary] Balance formula fields Carry Over, Earned/Adjusted, Taken, Scheduled, Future Projections, Balance
- A-156 [WFN][Web][secondary] "Scheduled requests are not included in the balance" message
- A-157 [WFN][Web][core] Manager Time Off page with Requests tab and Approve/Deny
- A-158 [MOBILE][Mobile][secondary] Partial approval of multi-day request
- A-159 [WFN][Web][edge] Negative balance allowed with admin review
- A-160 [WFN][Web][edge] 24-hour posting rule for time off
- A-161 [WFN][Web][secondary] Team time-off calendar (inferred)

### 12.10 Scheduling
- A-162 [WFN][Web][core] Employee schedule view
- A-163 [WFN][Web][secondary] Schedule Templates and patterns
- A-164 [WFN][Web][secondary] Assign schedule to employees
- A-165 [WFN][Web][secondary] Shift templates with Regular/Transfer/Break segments
- A-166 [MOBILE][Mobile][secondary] Request a Shift Swap flow
- A-167 [MOBILE][Mobile][secondary] Swap acceptance by coworker
- A-168 [MOBILE][Mobile][secondary] Supervisor approve/reject swap in Things to Do
- A-169 [WFM][Web][edge] Predictive scheduling tags on late changes
- A-170 [WFM][Web][edge] Predictive penalty pay code
- A-171 [RUN][Web][secondary] Timekeeping Plus Scheduling add-on
- A-172 [WFN][Web][secondary] Open shifts and availability (inferred)
- A-173 [WFN][Web][secondary] Publish schedule (inferred)

### 12.11 Attendance
- A-174 [WFN][Web][secondary] My Attendance page
- A-175 [WFN][Web][secondary] Attendance Notifications list with Specify Type filter
- A-176 [WFN][Web][secondary] Attendance Exceptions table with tracking code, hours, points, occurrences, excused
- A-177 [WFN][Web][edge] Infraction level indicator
- A-178 [WFN][Web][edge] Manager excuse exception
- A-179 [WFN][Web][edge] Corrective actions record
- A-180 [WFN][Web][secondary] Read/unread status for manager notifications

### 12.12 Payroll close
- A-181 [WFN][Web][core] Prepare for Payroll icon on practitioner Home
- A-182 [WFN][Web][core] Start Preparation checks missing time pairs / approvals / reconciliation errors
- A-183 [WFN][Web][core] On-screen fix instructions
- A-184 [WFN][Web][core] Create payroll export file
- A-185 [WFN][Web][core] Finished confirmation
- A-186 [WFN][Web][core] Timecard Exception Report and Payroll Detail Report before closing
- A-187 [WFN][Web][core] Move to Next Period
- A-188 [WFN][Web][secondary] Pay cycle status Open/Locked/Move Pending/Move Failed
- A-189 [WFN][Web][secondary] End-of-period reminder notification
- A-190 [WFN][Web][secondary] Projected Payroll and Reconciliation (Accept All/Reject All)
- A-191 [PAY][Web][core] Payroll Cycle: Start, Paydata, Verify Input, Preview, Process
- A-192 [PAY][Web][core] Paydata codes (01 Regular, Overtime) and hours column
- A-193 [PAY][Web][core] Preview payroll shows regular/OT/DT/PTO hours and gross
- A-194 [PAY][Web][secondary] Automatic Pay for salaried/exception-hourly
- A-195 [PAY][Web][edge] Locked cycle: access to locked pay cycles permission
- A-196 [PAY][Web][edge] Payroll adjustment for closed period
- A-197 [RUN][Web][core] Run flow: Resolve Exceptions → Preview Payroll → Approve → Close period
- A-198 [PAY][Web][secondary] FLSA work week number in pay data input

### 12.13 Setup
- A-199 [WFN][Web][core] Pay Class editor (rounding, OT policies)
- A-200 [WFN][Web][core] Earnings/Pay Code list
- A-201 [WFN][Web][secondary] Supplemental pay codes (units/money)
- A-202 [WFN][Web][core] Pay Cycle definitions
- A-203 [WFN][Web][secondary] Holiday calendar
- A-204 [WFN][Web][secondary] Labor categories & defaults
- A-205 [WFN][Web][core] Security groups, users, Is Supervisor, Administrator, Access Role
- A-206 [WFN][Web][secondary] Time-entry type (Clocking/Time-Based/Hours-Based/View Only)
- A-207 [WFN][Web][secondary] Edit reasons
- A-208 [WFN][Web][secondary] Time clocks management
- A-209 [WFM][Web][secondary] Punch Round Rules (In/Out, change point, inside/outside round & grace)
- A-210 [WFM][Web][secondary] Zones (shift diff, weekend, holiday, consecutive day OT)
- A-211 [WFM][Web][secondary] Overtimes with reset options
- A-212 [WFM][Web][secondary] Work Rules with default pay code and Pay As options
- A-213 [WFM][Web][secondary] Paycode distribution & combination rule auto-generation
- A-214 [WFM][Web][secondary] Access profiles (FAP/ACP)
- A-215 [WFM][Web][secondary] Attestation templates
- A-216 [WFN][Web][secondary] Time Off policies (accrual, cap, carry-over, tiers)
- A-217 [WFN][Web][secondary] System Options balance display
- A-218 [WFN][Web][edge] Notification setup (reminders)
- A-219 [WFM][Web][edge] Predictive scheduling criteria/bonus/rule setup
- A-220 [RUN][Web][secondary] Auto state overtime by work location
- A-221 [RUN][Web][secondary] PTO plan wizard with carry-over options

### 12.14 Reports
- A-222 [WFN][Web][core] Reports > Standard Reports > Time & Attendance
- A-223 [WFN][Web][core] Timecard Exception Report
- A-224 [WFN][Web][core] Timecard report with supervisor approval
- A-225 [WFN][Web][core] Supervisor Approval Status report
- A-226 [WFN][Web][core] Payroll Summary / Payroll Detail with Dept
- A-227 [WFN][Web][secondary] Edit Audit report
- A-228 [WFN][Web][secondary] Punch Source report
- A-229 [WFN][Web][secondary] Approaching Weekly Overtime report
- A-230 [WFN][Web][secondary] Actual vs Scheduled Hours variants
- A-231 [WFN][Web][secondary] Time Off Request / Balance reports
- A-232 [WFN][Web][secondary] Posting Transaction Audit report
- A-233 [WFN][Web][secondary] Timecard with Notes, with Payroll, with Signature
- A-234 [WFN][Web][secondary] Report parameters (date range, pay cycle, supervisor, department)
- A-235 [WFN][Web][secondary] Export formats (PDF/Excel)

### 12.15 Roles & permissions
- A-236 [WFN][Web][core] Employee role menu
- A-237 [WFN][Web][core] Manager role menu
- A-238 [WFN][Web][core] Practitioner role menu
- A-239 [WFN][Web][secondary] Security group membership vs access distinction
- A-240 [WFN][Web][secondary] Report Group gating
- A-241 [WFM][Web][secondary] Per-capability permissions (edit pay codes, hours worked)
- A-242 [WFN][Web][secondary] Super User (EL_ALL) role
- A-243 [WFN][Web][edge] Practitioner grant for locked pay cycles

### 12.16 Business rules (engine)
- A-244 [Engine][All][core] Weekly OT >40 at 1.5×
- A-245 [Engine][All][core] CA daily OT >8 / DT >12 / 7th day
- A-246 [Engine][All][secondary] Optional rounding (5/6/15) with CA exclusion
- A-247 [Engine][All][secondary] DOL 7-minute rule example
- A-248 [Engine][All][secondary] Automatic meal deduction with No Lunch override
- A-249 [Engine][All][secondary] Meal break penalty pay code
- A-250 [Engine][All][secondary] Zone precedence (Holiday > Day of Week > Consecutive Day OT > Weekend > Shift Differential)
- A-251 [Engine][All][secondary] Overtime reset precedence
- A-252 [Engine][All][secondary] Weighted-average regular rate
- A-253 [Engine][All][secondary] Accrual engines (per pay / hours worked / annual)
- A-254 [Engine][All][secondary] Waiting period and caps
- A-255 [Engine][All][edge] Rate-in-effect restriction states
- A-256 [Engine][All][edge] Biometric consent compliance
- A-257 [Engine][All][edge] Predictive scheduling premium

### 12.17 Cross-cutting UX details
- A-258 [All][Web][core] Confirmation dialogs with OK / YES for destructive actions
- A-259 [All][Web][core] Success toast/banner after approval
- A-260 [All][Web][core] Empty state for no exceptions ("no timecards need attention")
- A-261 [All][Web][secondary] Salaried-employee empty-regular-hours state
- A-262 [All][Web][core] Security checkpoint for sensitive changes (SMS/email code)
- A-263 [All][Web][secondary] Inline field validation with red text (inferred)
- A-264 [All][Web][secondary] Light-gray ghost values for defaults
- A-265 [All][Web][secondary] Pay-period selector with Previous/Next arrows (inferred)
- A-266 [All][Web][core] Totals footers bold
- A-267 [All][Web][secondary] Printable timecard / Timecard Detail with Signature
- A-268 [All][Web][secondary] ADP Assist anomaly callouts for missing punches / excess OT
- A-269 [All][Web][edge] Language/culture setting
- A-270 [All][Web][edge] EVV dual clocking note (home care)

---

## 13. Sample data & iconic UI strings

### 13.1 Pay codes
| Code | Name | Notes |
|---|---|---|
| REG | Regular | Payroll code 01 / R |
| OT | Overtime | O |
| DT | Double Time | CA |
| PTO | Paid Time Off | |
| SICK | Sick | |
| HOL | Holiday | |
| BRV | Bereavement | |
| JURY | Jury Duty | |
| PREM | Premium / Meal Break Penalty (MEAL BK PNLTY) | |
| MILE | Mileage (supplemental, units) | |
| EVE / NITE | Shift differentials | |

### 13.2 Organization
Departments: 100 Operations, 200 Warehouse, 300 Customer Support, 400 Finance, 500 Sales. Cost centers/Locations: 01 HQ-Chicago, 02 Dallas DC, 03 San Diego (CA rules). Jobs: Associate, Lead, Supervisor, Driver. Pay classes: HOURLY-FED, HOURLY-CA, EXC-HOURLY, SALARIED-EXEMPT. Pay cycle: Bi-Weekly (Sun–Sat), Check date Friday.

### 13.3 Employees (ADP-style, realistic)
Maria Gonzalez (Hourly, Warehouse, $22.50), David Kim (Hourly CA, Customer Support), Aisha Patel (Salaried, Finance), Tom Becker (Supervisor, Operations), Linda Okafor (Practitioner/Payroll Admin), Jamal Reed (Exception hourly, 20 hrs/wk). Include one missed punch, one 11-hour CA day (DT), one PTO request pending, one approved timecard.

### 13.4 Iconic UI strings
- "Your Time", "CLOCK IN", "CLOCK OUT", "Total Time", "Week Summary", "Pay Code Summary", "Approve Timecard", "Remove Timecard Approval", "REQUEST TIME OFF", "SEND FOR APPROVAL", "VIEW TIME OFF REQUESTS", "CANCEL REQUEST", "YES, CANCEL THIS", "Save and Close", "Save Entry", "Things to Do", "Team Manager Actions", "Prepare for Payroll", "Start Preparation", "Move to Next Period", "Show Pay Class", "Employees in Current Pay Period", "Time Pair Exceptions", "Use Schedule", "Late Arrival", "Absence", "Start Work", "End Work", "Start Meal", "Change Work".
- Error: "The current page has unsaved changes. Are you sure you want to proceed?"; "You are currently not assigned to an Attendance Program."; "Scheduled requests are not included in the balance."

---

## 14. Sources consulted (what each yielded)

1. adp.com/what-we-offer/time-and-attendance — product overview, marketing claims.
2. adp.com/what-we-offer/time-and-attendance/employee-time-clocks — Kiosk, Time Kiosk app, Mobile; biometrics, offline.
3. apps.adp.com/en-US/apps/406528 — Next Generation Time and Attendance listing.
4. apps.adp.com/en-US/apps/225733 — InTouch proximity reader.
5. sbshrs.adpinfo.com/timekeeping-support-guides — RUN settings, tiles, schedules, PTO wizard, kiosk.
6. sbshrs.adpinfo.com/tlmsupport/{administration,employeeguides,faq,mobile,payroll,pdf} — admin guide, FAQ (biometric laws, FLSA, CA), mobile guides (Start Work, shift swap, Team Manager Actions).
7. sbshrs.adpinfo.com/ezlabormanager-time-and-attendance-best-practices — rounding, overtime, weighted average.
8. sbshrs.adpinfo.com/adp-kiosk, /timeclock-upgrade, 700 Timeclock Brochure PDF — device specs.
9. sbshrs payroll guide PDF — Prepare for Payroll steps.
10. daemen.edu ADP-SupervisorTimeCardBasicsManual.pdf — WFN supervisor timecard stages, elements, paths.
11. Atlaref Manager Basics (cached) — Team Dashboard, approvals.
12. otcdc1.adp.com/ezlmhelp/v18_30/... (via search snippets; direct fetch failed): exceptions by employee, time pair editing, Timecard Manager, preferences, attendance, locked cycles, payroll adjustments, Prepare for Payroll, projected payroll, user access, security groups, role selector.
13. hlp03/sso-hlp02/hlp02/hlp04.gss.mykronos.com/help/ADP/... — approve/sign-off, timecard indicators, work rules, punch rounds, zones, overtimes, shift templates, predictive scheduling, Dataview entities (Approval Summary, Approval Transactions, Sign Off), FAPs/ACPs.
14. customer2.kronos.com Work Rule building blocks — punch round, zones, consecutive day OT.
15. houstontx.gov CoH Supervisor Manual — Pay Period Close Genie, approve timecards, red cell missed punch, orange Save.
16. hrss.hfhs.org Kronos WTK training guide — timecard areas, tabs, refresh/save.
17. communityfiles.ukg.com timecard indicators — Approve/Remove Approval/Calculate Totals/GoTo.
18. Addus MyADP Employee Self Service User Guide — Your Time tile, Time tab, approval, PTO, FAQs.
19. developers.adp.com Payroll Data Input guide; Time Entries Modify / Team Time Cards (cached).
20. ADP Standard Reports guide (courts.ca.gov cache) and WFN reports book — T&A report names/descriptions.
21. doczz Payroll Basics for ADP Workforce Now; slideplayer Payroll Part 2; manuals.plus Payroll Cycle Quick Reference — payroll cycle steps.
22. ignitehcm.com blog (2026-08-17) — WFN PTO/accrual best practices.
23. slideplayer What's New in Time Off for WFN — balance display options.
24. sbshrs Adding a PTO plan PDF — Run PTO wizard.
25. Littler (2026-02-06), Humanforce (2026-10), Workforce.com — fair workweek rules.
26. reddit.com/r/ADP/comments/1i8a6s5 — approval/reminders practitioner experience.
27. portal.adp.com SecurityGuide (WFN security) — product profiles, EL_ALL, security groups.
28. G2/Capterra reviews — UI described as dated (signal only).
29. ADP WFM Oct 2025 release notes PDF, ADP pricing pages, ADP Assist pages — secondary.

### 14.1 Gaps & uncertainties
- No authenticated product access; Next-Gen screen visuals are inferred.
- otcdc1.adp.com Help site not directly fetchable (connection dropped); content gleaned from search snippets.
- WFN-specific overtime/rounding/accrual config screens partly inferred from Kronos-based WFM help.
- Exact status color tokens and pixel layouts are not public.
- Pricing: only Timekeeping Plus Scheduling ($10/user/mo) found.
