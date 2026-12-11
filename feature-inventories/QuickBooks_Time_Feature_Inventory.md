<!-- Project tags (PROJECT_TAGS.md): @/documentation @modhr/documentation @/development-process -->

# QuickBooks Time (Intuit; formerly TSheets) — Feature Inventory & Mock-up Acceptance Checklist

- **Research date:** 2026-12-11 (all "current" statements refer to this date).
- **Purpose:** acceptance checklist for a high-fidelity, fully interactive HTML mock-up of the complete timesheet workflow (clock in/out or manual entry → manager review/edit → Approvals → lock → payroll/invoice/export).
- **Method:** public web research only (no sign-in, no account). Primary sources: Intuit pricing/product pages, Intuit Learn & Support help articles (most "Updated 8/2026 – 12/2026"), the TSheets/QuickBooks Time API docs, App Store listing, and 2026 third-party hands-on reviews. See §14 for every URL.
- **Verification convention:** statements without a tag are taken from a cited source. **(inferred)** = reasoned from sources/UI conventions but not directly stated. **(secondary)** = from a third-party article, not Intuit. Exact pixel-level styling could not be verified without logging in; all such values are marked.

> **Most important finding for the mock-up scope (2026):** QuickBooks Time currently exists in **two parallel web experiences plus two mobile/kiosk surfaces**:
> 1. **Classic QuickBooks Time web** (`tsheets.intuit.com`, a.k.a. "classic QuickBooks Time"/TSheets) — floating-window dashboard with a left menu. Intuit says it will be **retired "in a few months"** (Intuit post of 2026-08-20; help article updated 2026-11-02). Time-off for non-Workforce users, timesheet *submission* and DCAA still live only here.
> 2. **The new "Time" app inside QuickBooks Online** (`All apps → Time`) — tabs *Overview, Time entries, Approvals, Schedule, Assignments, Time team, Time off, Time reports*. Customer groups are being migrated in phases; first groups lost the "Go to classic QuickBooks Time" link in fall 2026.
> 3. **QuickBooks Workforce mobile app** (renamed from "QuickBooks Time" app in June/July 2023) and **Workforce web** (`workforce.intuit.com`) for employees.
> 4. **Time Kiosk** (tablet/computer punch clock).
>
> **Recommendation:** build the mock-up primarily as the **QBO-embedded Time app** (the forward-looking UI, simple page-per-tab layout), with the classic floating-window dashboard offered as an optional "Classic" skin only where classic-exclusive features (Approvals-add-on submit flow, Time Off codes/accruals, Feature Add-ons, Pay Rate Engine) are needed. Both vocabularies are captured below so either can be used.

---

## 1. Identity, editions & plan matrix

### 1.1 Identity

| Item | Value |
|---|---|
| Product names (all current) | **QuickBooks Time** (web + billing name), **QuickBooks Workforce** (employee/manager mobile app + Workforce web portal), **Time Kiosk / Time Clock Kiosk** (punch-clock app), **classic QuickBooks Time** / **TSheets** (legacy web at tsheets.intuit.com) |
| History | TSheets founded in Eagle, Idaho; acquired by Intuit January 2018; rebranded **QuickBooks Time** February 2021; mobile app renamed **QuickBooks Workforce** late June/July 2023 (new name + icon; adds pay stubs/W-2s for payroll customers); Aug 2026 Intuit announces Time rebuilt inside QuickBooks Online |
| Owner | Intuit Inc. |
| Marketing URL | `https://quickbooks.intuit.com/time-tracking/` |
| Web app URLs | `tsheets.intuit.com` (classic), `qbo.intuit.com` → *All apps → Time* (new), `workforce.intuit.com` (employee portal/web) |
| Marketing tag-lines | "Time tracking software built for your business"; "We save you both."; "Simple timesheets, faster payroll"; "Track on-site attendance" (kiosk); "Stay on track with simple scheduling"; "Keep your team on task with automatic alerts" |
| Claims on pages (marketing, not features) | "#1 time tracking app for small businesses"; "save up to 4.6% on payroll"; "save up to 2 hours on every payroll run"; "increase billable time by over 10%"; "100,000+ five-star reviews"; "integrates with more than 50 accounting and payroll apps" |
| Support | Unlimited phone + chat on paid Premium/Elite; sales 1-888-836-2720, Mon–Fri 5 AM–6 PM PT; "30-day free trial: no credit card, contract or signature" |
| Ratings (secondary, Aug 2026) | Capterra 4.7 (7,020), G2 4.5 (1,448), iOS App Store 4.6 (192,701 per Workyard; 201K ratings on App Store page), Google Play 4.2 (65,600) |

### 1.2 Standalone Time plans (US list prices, monthly, verified on pricing page + 2026 trade press)

| | **Time Premium** | **Time Elite** |
|---|---|---|
| Base fee (includes **1 admin**) | **$20 / mo** | **$40 / mo** |
| Per user (team member with access ON) | **$10 / user / mo** | **$12 / user / mo** |
| Intro offer shown on page | "$10/mo – Save 50% for 3 months" (base only; per-user not discounted) | "$20/mo – Save 50% for 3 months" |
| 30-day free trial | Yes (new customers, monthly plan) | Yes |
| Tag-line | "Easily track time and attendance for your team, no matter where they work." | "Meet deadlines with real-time project collaboration and time tracking." |
| Bullets on pricing card | Workforce app; Streamline payroll & invoicing; Manage time off (appeared in one snapshot); Alerts & notifications; Time kiosk; Unlimited customer support | Workforce app; Streamlined payroll & invoicing; **Project estimates vs. actuals**; **Project activity feed** (inherits all Premium) |
| Volume (secondary, Intuit customer notice of July 2026 via On the Clock) | 0–50 users $10; 51–100 $8; 101+ $6 | 0–50 users $12; 51–101 $9; 101–99,999 $7 |
| Price change | Per-user rate rose **$2 effective July 1, 2026** (from $8 / $10); base fees unchanged | |
| Over 50 employees | "call our sales team … discounted pricing" | |
| Prerequisite | **A QuickBooks Online account is required** to use QuickBooks Time ("New to QuickBooks? See plans & pricing"). Time Premium/Elite are billed in addition to QBO. | |
| Billing rule | Team members with **access turned ON** are billed; access ON by default for newly added members unless integrated with accounting/payroll; turning access OFF stops billing. | |
| Upgrade/downgrade | Profile → *Billing and Subscription* → **Upgrade your plan** → **Choose plan** on Elite tile (QBO: Settings → Subscriptions and billing). Downgrade keeps all time; projects/geofencing/signatures stop working but historical signatures remain as attachments. | |

### 1.3 Bundled "Workforce" plans (time + payroll)

| Plan | Base | Per employee | Notes |
|---|---|---|---|
| **QuickBooks Workforce Premium** | $88/mo (secondary) | $13/employee/mo (secondary) | "Hire, track time, manage, and pay your team with expert support." Includes Time Premium-level tracking ("Time Tracking: Available in QuickBooks Workforce Premium and Elite only"), full-service payroll, auto payroll, 1099 e-file, same-day direct deposit, document upload, hiring & onboarding, automated HR workflows (5), health benefits, 401(k) |
| **QuickBooks Workforce Elite** | $134/mo (page shows "$134 → $1/mo – Save 99% for 3 months") | **+$17/employee/mo** | "Complete HRIS with time-tracking, HR, benefits, & payroll." Includes **Time Elite** ("Is QuickBooks Time Elite included with QuickBooks Workforce? Yes … Workforce Elite"). Adds expert setup, tax penalty protection (up to $25,000/yr), employee portal, company documents center, time off management, unlimited HR workflows, **Manager role**, Mineral HR resources, automated I-9, performance management, workers' comp admin |
| Older names | "QuickBooks Online Payroll Core/Premium/Elite" → now "QuickBooks Workforce"; time tracking inside the QBO Payroll Premium/Elite subscription at no extra cost | |
| Intuit Enterprise Suite | Cross-sell tile ("Grow with enterprise-level time, HR, and benefits in one place") | |

### 1.4 Which QBO plans can use Time inside QBO

Per Intuit help footers: **QuickBooks Online Essentials, Plus, Advanced, Intuit Accountant Suite, QuickBooks Workforce Premium, QuickBooks Workforce Elite**. QBO Simple Start is not listed. "Time tracking isn't available if you use QuickBooks Workforce Payroll [core]; the Weekly timesheet won't work properly if Payroll Core is attached." *Payroll cost allocation by class or project* needs Workforce Premium/Elite **and** QBO Plus/Advanced/Intuit Enterprise Suite. QBO Advanced adds Custom Report Builder and (recommended upgrade) *estimates vs. actuals* for projects.

### 1.5 Feature gating matrix

| Feature | Premium | Elite | Workforce Prem. | Workforce Elite | Notes |
|---|---|---|---|---|---|
| Web timesheets, clock in/out, manual entry | ✔ | ✔ | ✔ | ✔ | |
| Workforce mobile app (offline clocking) | ✔ | ✔ | ✔ | ✔ | included at no extra cost |
| Time Kiosk (PIN, photo capture, facial recognition) | ✔ | ✔ | ✔ | ✔ | software only; device not included |
| Scheduling (shifts/jobs, publish, templates) | ✔ | ✔ | ✔ | ✔ | "All QuickBooks Time plans include scheduling." |
| Approvals / submissions / locking | ✔ | ✔ | ✔ | ✔ | |
| Overtime rules, Pay Rate Engine, overtime alerts | ✔ | ✔ | ✔ | ✔ | |
| Breaks (manual/auto) | ✔ | ✔ | ✔ | ✔ | auto-installed on new accounts |
| Time off (codes, accruals, requests) | ✔ | ✔ | ✔ (unified in new QBO "Time off") | ✔ | unified time-off experience needs Workforce Premium/Elite |
| Custom fields | ✔ (max 6 active classic / 12 in QBO) | ✔ | ✔ | ✔ | |
| GPS tracking (while on clock), Who's Working map | ✔ | ✔ | ✔ | ✔ | |
| Payroll/accounting integrations & exports | ✔ | ✔ | ✔ | ✔ | |
| **Projects** (time by project, activity feed/posts, estimates vs actuals) | ✘ | **✔** | ✘ | **✔** | |
| **Geofencing** (+ flags, geofence exceptions report) | ✘ | **✔** | ✘ | **✔** | "enforced through the Workforce mobile app" |
| **Timesheet signatures** | ✘ | **✔** | ✘ | **✔** | signature capture only on mobile |
| **Mileage tracking** | ✘ | **✔** | ✘ | **✔** | |
| AI timesheet upload (new, Aug 2026) | ✔ (in new QBO Time; plan gating not stated) | ✔ | ✔ | ✔ | (inferred: not Elite-gated) |
| Payroll cost allocation by class/project | — | — | ✔ (+QBO Plus/Adv) | ✔ | |
| DCAA add-on | free | free | free | free | contact support to enable |

---

## 2. Visual design

### 2.1 Brand & colour tokens

| Token | Hex | Source / confidence |
|---|---|---|
| QuickBooks Green (logo / "Clock In") | **#2CA01C** (RGB 44,160,28; Pantone 3529 C) | Verified – Intuit co-branding guideline PDF ("QuickBooks green in the logo (HEX: #2CA01C) is not accessible on all backgrounds") |
| Intuit/QB product action blue | **#0077C5** (hover **#0265AC**, active **#055393**) | Intuit design-system tokens (secondary: brands.md) – used for links/primary buttons in QBO |
| Destructive | **#D52B1E** | design-system token (secondary) |
| Passive / pipe / muted text | **#6B6C72** | Intuit guideline PDF (pipe colour) |
| Dark teal/navy used on public QB pages | **#0D333F** | public brand surfaces (secondary) — the user brief's "dark navy/teal" ≈ this; Intuit-level navy "Blueberry" is #00254A |
| Page / container backgrounds | white #FFFFFF; secondary #F4F5F8; tertiary #ECEEF1; neutral badge #EEEEEF | design tokens (secondary) |
| Info / Positive / Attention / Negative banner bgs | #D9EFFB / #E5F4D9 / #FFECD9 / #FAD7D6 | design tokens (secondary) |
| Divider | #D4D7DC (light), #BABEC5 | design tokens (secondary) |
| Inverse container | #393A3D | design tokens (secondary) |
| Classic TSheets web UI blue | ≈ **#155E85** | **(inferred / weak)** – appears as an SVG fill on a third-party article about Elite; do not treat as verified |
| QuickBooks accent teal (third-party palette) | #00BFA5 | **(secondary, unverified)** |
| Status dots (Who's Working / kiosk / schedule) | **Green = on the clock; Orange = on a break; none = off** | Verified (kiosk article, Who's Working article, schedule view settings) |
| Overtime hours in Approvals report | rendered **red** | Verified (fitsmallbusiness tutorial) |
| Locked time | **lock icon** next to approved/exported timesheets | Verified |
| GPS map points | **Green** = first point at clock-in; **Red** = first point at clock-out; **Blue** = point while on clock; (4th colour truncated in source — **gray/other** (inferred)) | Verified (Intuit GPS article) |
| Schedule shift: Draft vs Published | **Draft = white (outlined in chosen colour)**; **Published = solid assigned colour** | Verified |
| Schedule shift colour palette (24 swatches, API) | Light Red #FAB3AE, Red #F44336, Light Orange #F8C499, Beet #BF1959, Pink #E91E63, Crimson #8A2731, Grey #888888, Light Green #B3D9B5, Green #43A047, Teal #009688, Slate #486B7A, Blue Grey #78909C, Light Blue #A6D5FA, Blue #2196F3, Indigo #3F51B5, Deep Purple #673AB7, Light Purple #D7A8DF, Purple #9C27B0, Black #010101, Brown #785548, Orange #EF6C00, Light Olive #CDC8A2, Olive #827717, Bloomy Plum #6A5E72 | Verified (API docs) |
| Manager-edit emphasis | **User name displayed in red** in the timesheet log for manager edits; badge text "**Edited by Manager**" | Verified |

### 2.2 Typography

- Intuit/QuickBooks primary font: **"Avenir Next for Intuit"** (a.k.a. `AvenirNext forINTUIT`), weights 400/500/600/700; QuickBooks Design System (QBDS, a subset of Intuit Design System) replaced Geogrotesque with Avenir Next in the 2018 refresh; 4px design grid. Newer Intuit marketing uses "Tally/Tally Display" (marketing only). Fallback stack: `"AvenirNext forINTUIT","Avenir Next",Avenir,"Nunito Sans",Helvetica,Arial,sans-serif`. (The brief mentions "Intuit Sans" — **not verified** for QuickBooks product UI; Avenir Next for Intuit is.)
- Public hierarchy measured by a third party: H2 40/52 px weight 600; body 16/24 px weight 400.
- Classic TSheets-era UI used a more generic sans-serif (not verified).

### 2.3 Layout language

**Classic QuickBooks Time web (tsheets.intuit.com)** — verified by Connecteam, Buddy Punch, Workyard reviews (2024–2026):
- **Left vertical menu** with icons + labels; clicking an item opens a **floating, draggable window/overlay** on a grey desktop-like canvas (reviewers: "feels like Windows 98", "layered, multi-window design closer to a desktop operating system"). Multiple windows can be open and **cannot be resized**; they stack and clutter.
- **Top-right** of canvas: user/profile avatar menu, notifications bell/queue (dashboard-method notifications), and (when integrated) a **"QuickBooks ▼"** (or "QuickBooks Payroll"/"Intuit QuickBooks Workforce"/"Gusto"/etc.) dropdown: *Launch QuickBooks, Import, Export Approved Time, Preferences, View Sync Log, Unlock Exported Time*.
- Windows have a title bar with minimise/close; sub-tabs within windows (e.g., Time Entries → *Timesheets | Manual Time Card | Time Slider*).
- **Time Clock** is a small pop-up window: big green **Clock In** button bottom-right; once clocked in the whole pop-up turns **green** and the button becomes red **Clock Out**; header totals **Current / Day / Week**; fields Job/Customer (picker with "Switch"), Notes, "Options" menu (breaks).
- Company logo upload: transparent PNG, recommended **150 × 50 px**.

**New Time in QuickBooks Online** — conventional QBO layout (inferred from help text + QBO conventions):
- QBO global left navigation ("All apps" launcher) and "+ Create" button; **Time** app shows a horizontal sub-nav/tabs: **Overview · Time entries · Approvals · Schedule · Assignments · Time team · Time off · Time reports**.
- Page-per-tab (no floating windows), data tables with **Display by ▼** and **Date range ▼** selectors, **Actions ▼** menu per row, settings ⚙ column chooser, green-outlined avatar for "on the clock" (orange outline when selected on map).
- Settings live in **Settings ⚙ → Account and settings → Time** (sections with ✎ Edit icons: Time tracking, Timesheet fields, Rounding, Overtime, Break, Custom fields, Geolocation, Kiosk, Notifications).

**Workforce mobile app (iOS/Android)** — "modern interface and is easy to use" (Buddy Punch 2026):
- Bottom tabs (reported): **Overview, Track Time, Schedule, Time Off, More** (plus **Pay/Money** for QuickBooks Payroll/Workforce customers). Time Clock screen has a **big green "Clock In"** button; running state is green with red "Clock Out"; secondary actions **Switch**, **Break**; job/customer picker with ⭐ favourites, **Favorites (#)** chip, **Nearby** section (jobs by location); required-field prompts "Save and clock out".
- Overview cards (re-orderable): Time Clock, Hours by Team Member (managers), Schedule (with **Clock In** button on shift), Time Off (balances).
- Offline mode banner and "Sync" (data stored on device, syncs on reconnect).
- iPhone app listing: 231.8 MB, Free, 4+, Intuit Inc., 201K ratings 4.6; "Only for iPhone" (iPad uses iPhone app).

**Time Kiosk** — tablet landscape ≥ 1024×768; employee list tiles with profile photos; **coloured status dot (green = clocked in, orange = on break, none = off)**; 4-digit PIN pad; optional camera capture; large Clock In/Out, Take a Break, Switch buttons; language selector; inactivity timer auto sign-out. (Layout details inferred except dots/PIN/photo.)

### 2.4 Iconography & glyph conventions (verified from help text)

Edit Time ✎ · View Log 📄 · Delete Time 🗑 · Add time ＋ · Settings ⚙ (gear: column chooser) · Map pin "display map" · paperclip (attachments) · lock icon · star ★ (favourite job) · "More options ⋮" (Workforce) · printer icon (reports) · calendar icon.

---

## 3. Information architecture

### 3.1 Classic QuickBooks Time — admin/manager left menu (labels as shown in help/review text)

1. **Time Clock** (pop-up)
2. **Schedule** (add-on "Schedule"; always present on new accounts)
3. **Projects** (Elite)
4. **Who's Working**
5. **Time Entries** → tabs **Timesheets · Manual Time Card · Time Slider**
6. **Time Off** (tabs: *My Time Off / requests list · Accruals and Balances*; buttons **Add Time Off**, **View my balances**)
7. **Approvals** (opens "Approvals Report"; requires Approvals add-on) — in some tenants it also sits under Reports
8. **Reports** → *Payroll Report; Approvals; Itemized Total Time / Project Report; Payroll → Wage Report / Payroll Hrs Summary by Team Member; Logging and Auditing; Exports; Tracking; Exceptions; DCAA report; Report Exports; Custom (Punch Time Export / Manual Time Export)*
9. **My Team** → *Add team members; Groups and Managers; Share Company Code (QR)*; team member detail tabs **General · Permissions · Customers (Jobs) · Custom Fields · Time Off · Overtime · Location · Notifications**
10. **Jobs** *(label becomes **Customers** when integrated with QBO/Workforce/Reckon/Xero; "More ▸ Rename Customers Label")*
11. **Invoice** (only when Invoicing add-on installed; unavailable if QuickBooks/ADP Run/Xero/Gusto integrated)
12. **Feature Add-ons** → *Manage Add-ons*, installed add-on shortcuts (Breaks, Custom Fields, Time Off Codes, Pay Rate Engine, Overtime Alerts, Time Kiosk, Timesheet Rounding, Approvals preferences, Mileage Tracking, Punch Time Import, Manual Time Import, …)
13. **Company Settings** (admin only)
14. Profile/avatar menu → *Profile, Billing and Subscription / Account & Billing, Notifications, Help & Support, Sign out*
15. Top-right integration dropdown (**QuickBooks ▼**: *Launch QuickBooks, Import, Export All Approved Time, Preferences (incl. Payroll Item Mapping Tool), View Sync Log, Unlock Exported Time*)

Employee (Worker) classic left menu is a subset: **Time Clock, Time Entries (Manual Time Card/Timesheets per permission), Time Off, Schedule, Who's Working (if permitted), Reports (if permitted), Projects (if assigned)**. Admin-only items (Company Settings, Feature Add-ons, My Team full) hidden.

### 3.2 New Time in QuickBooks Online — navigation tree

`All apps → Time` →
- **Overview** — SET UP TASKS (Start/Edit), **Run Report** (Time by worker, Time by customer, Unbilled time), **Manage kiosks**, QuickBooks Time vs basic time choice; link **Go to classic QuickBooks Time** (until migrated)
- **Time entries** — *Display by ▼* (**Date / Customer / All Team members / Employees / Contractors**), *Date range ▼* (predefined / Custom), *Team member* search, **Add time ▼** (**Single time entry · Weekly time entry · Break · Time clock**), **Approve**/**Approvals** button, ⚙ (*Show columns*: Details, Flags, Status, Attachments…; hours format **1h 30 mins · 1:30 · 1.50**), row **Actions** (Edit; ▼ **Delete Record**, **View Timesheet History**), tab **Timesheets** (with *display map*)
- **Approvals** — Date range ▼, Status ▼ (**Unapproved / Approved** (+ Submitted in classic)), search team member, **Approve**/**Unapprove** per row, **Approve and lock time**, **Unapprove and unlock time**, drill-in by name → **Approve time**, **Add time**, Edit/Delete
- **Schedule** — calendar (Day/Week/Month; Team member vs Job/Customer *View by*), **Full** + Day/Week/Month ▼ + **Publish**, **Actions** (Add Shift, **Copy Previous Week**, **Save Week as Template…**, **Subscribe to Calendar**), **Print**, ⚙ (*Edit view settings*, *Schedule Preferences*)
- **Assignments** — **Workers** tab (View settings → Overtime: *Use company level settings / Use custom rules for this worker*; assign group leads), customers & projects visibility per worker, show/hide service items & custom fields per customer/project, **Break preferences** (paid/unpaid, manual/auto)
- **Time team** — team list, **Add team members** (Add employee / Add contractor), invites, **Who's working** (list + map), groups/leads, kiosk PIN
- **Time off** — requests list (Pending/Approved/Denied/Canceled), approve/deny, balances (unified with Workforce for Premium/Elite)
- **Time reports** — **Payroll** and **Itemized total time** (plus Project report for Elite); *Report Exports*; **Open as PDF**; **Download**
- Also **+ Create → Team → Review time** opens the **Approve Time** window; QBO **Reports** page contains *Recent/Edited Time Activities*; **Settings ⚙ → Account and settings → Time** for all configuration; **Settings → Manage users → Add user → Track time only** role.

### 3.3 Workforce web (employee) — `workforce.intuit.com`

Home (shows time-off balances, **Add request**), Time off (**View history**, Actions ⋮ → **Cancel**), Track time (clock in/out, timesheets), Schedule, Pay (stubs/W-2/YTD) for payroll customers, **Profile** (click name top-right) → **Notifications** (Schedule section), Pay preferences.

### 3.4 Workforce mobile app tree

- **Overview**: Time Clock card · Hours by Team Member (mgr; "View Report" opens Payroll report) · Schedule card (today's shift, **Clock In**) · Time Off card (balances).
- **Track Time**: **Time clock** (Clock In/Out, Switch, Break/End Break, Notes, Attach a photo, Add signature (Elite), location/map) · **Timesheets** (*My timesheets* / *All timesheets*; daily timesheet → specific timesheet → Location map; ⋮ **More** → **Add timesheet**, **Approve time**; **More filters**).
- **Schedule**: *My schedule* agenda · **Full Schedule** · **Add +** (shift editor) · search.
- **Time Off**: list, **Add +** → type → **Add Day** → note → **Save / Send Request**; ⋮ → **Delete time off / Cancel Request**.
- **Pay / Money** (payroll customers only): pay stubs, W-2s, YTD gross/net, withholdings.
- **Projects** (Elite): project list, posts (view/add), **Add a Project Post** from Time Clock. (Activity feed **not** on mobile.)
- **More**: **Crew** (mgrs), **Who's Working**, Customers (mgr), Hours by team member, **Settings** (General → **Show Admin Crew**; Notifications; Help & Support), profile (tap photo: account info, make profile changes, **Sync**, Sign out).

### 3.5 Kiosk navigation

Splash/team list → select name (or type name if list hidden) → **PIN pad** (first time: set PIN; **Text Me a Code**/password fallback) → [optional camera capture] → action screen: **Clock In / Switch / Take a Break / Clock Out / Submit timesheet** → auto sign-out after **Inactivity timer duration (seconds)**.

### 3.6 QuickBooks Online integration entry points

1. Classic: **Feature Add-ons → Manage Add-ons → QuickBooks Online Integration → Install → Connect to QuickBooks** (Intuit sign-in → pick company → **Authorize** → "You are now connected" → Preferences).
2. Intuit App Center ("Apps.com" in help text): *QuickBooks Time Time Tracking → Learn more → Set up QuickBooks Time Tracking*.
3. QBO: **Time** menu → "choose basic time tracking in QBO **or** QuickBooks Time account" → SET UP TASKS.
4. QBO **Weekly timesheet / Time Activity** (basic) and **Reports → Recent/Edited Time Activities**.
5. QBO Payroll/Workforce: **Employees → [employee] → Pay types**; **Payroll → Time** app.

---

## 4. Per-screen detail

Legend: **[C]** classic QuickBooks Time web, **[Q]** new Time in QuickBooks Online, **[M]** Workforce mobile, **[K]** kiosk. Where Intuit text does not describe layout, structure is **(inferred)** from standard QBO/classic conventions.

### 4.1 Home / Dashboard / Overview

**[C] Classic has no home dashboard widgets.** After login the canvas is empty (desktop-like) and the user opens windows from the left menu. Reviewers: "the web app is dated and clunky", "layered desktop OS windows". Mock-up equivalent: left menu + empty canvas + auto-opened **Who's Working** / **Time Clock** pop-up (inferred). The old DCAA marketing says an "intuitive dashboard shows who has submitted time and which timesheets await approval" — treat as **Approvals report** rather than a dashboard.

**[Q] Time → Overview** (verified text only; layout inferred):
- **SET UP TASKS** card list (each with **Start** / **Edit**): choose why you track time (billing customers / payroll / both); choose *basic QuickBooks Online time tracking* vs *QuickBooks Time account*; add team members; set pay/overtime; install kiosk; connect payroll.
- **Run Report** menu: **Time by worker**, **Time by customer**, **Unbilled time**.
- **Manage kiosks** link.
- Banner(s): "Go to classic QuickBooks Time" (migration), trial days remaining (inferred).
- (Inferred widgets for a richer mock-up: *Hours this week* total with bar chart by day; *Who's working now* (count + avatars with green/orange dot); *Timesheets awaiting approval* count with **Review**; *Upcoming shifts*; *Pending time-off requests*; *Overtime alerts*. These mirror the mobile Overview cards below.)

**[M] Overview screen** (verified by Buddy Punch): reorderable sections — **Time Clock**, **Hours by Team Member** (managers only; tap → report), **Schedule**, **Time Off**. Top: total hours worked today (tap for details: customers, projects, billable rate); date/pay-period toggle (Day/Week/Pay period); **View Report** (opens the Payroll report with same filters as desktop).

**[Q] Home banner states (inferred):** Trial ("30 days left"), Elite upsell tile ("Projects, geofencing, signatures"), Payroll Premium/Workforce tile.

### 4.2 Time Clock (the clock-in surface)

**[C] Time Clock pop-up window** (verified: Fit Small Business, MoHA wiki, Workyard):
- Header totals: **Current** (time on current job), **Day**, **Week**.
- **Job/Customer selector** (hierarchical; sub-jobs/service items and custom fields appear after job is picked; required fields enforced). "(no customer)"/"(no job)" placeholders.
- **Clock In** (green button, bottom-right) → pop-up turns green; button becomes red **Clock Out**.
- **Switch** button: after choosing a different job in the list click **Switch** — closes current timesheet and opens new one at same instant (no manual clock out).
- **Notes** text area ("Allow team members to enter notes on Time Clock and mobile app"); red triangle marker when notes present on manual card.
- **Options** ▾ menu: **Take a Break / Start Break**, **Add Attachment/Photo** (if enabled), **Add Equipment/Custom Fields** (custom field pickers), **Add Signature** (Elite, mobile only).
- Required-field validation; geolocation prompt on web (browser asks "Allow location"; location is captured only on mobile for GPS points; web shows **Location = Website**).
- Option "Sign out after clock in/out" (web only) signs the user out after each punch.
- **Remote punch**: manager can clock someone in; employee must **Confirm/Reject** on mobile (location withheld until confirm).

**[M] Time Clock screen:** large **Clock In** button, green running state, elapsed timer, current job card, **Switch**, **Break**, **Notes**, **Attach photos**, map/location line, list of today's timesheets; **Nearby** jobs when geofencing on; Favorites; "Add timesheet +" for past time (if permitted). If location services OFF while clocked in and "Require location" is on, user is **clocked out automatically** and prompted to turn on location.

**[Q] Time → Time entries → Add time ▼ → Time clock** opens the same clock in QBO (inferred).

### 4.3 Timesheets (daily / weekly / Time Entries)

**[C] Time Entries → Timesheets tab** (verified):
- Toolbar: **My / All** toggle (All = you and your team), **Team member search**, date selector **Today** and **Day / Week / Month / Year / Pay Period** ▼, **Calendar** picker (prev/next arrows), **+ Add Time**, **Actions** ▼, ⚙ (*Show columns* — **max 6 columns at a time** including custom fields, photo attachments and geofencing flags; **Wrap text**).
- Columns: **Name · Time (in–out) · Hours · Billable · Customer · Service · Class · Location · Billable Rate · Status · Notes · Attachments · Flags · Miles · custom fields**.
- **Location** column shows how the punch was made: **Website** (computer browser), **iOS or Android** (Workforce app), **Kiosk**, **Automated** (e.g., auto clock-in after an auto-ended break); map icon → *display map*.
- Row actions on **unlocked** timesheets: **Edit Time ✎**, **View Log**, **Delete Time**. Locked timesheets show a lock icon and hide Edit/Delete.
- Badges: **Edited by Manager** (red user name in log), paperclip for attachments, geofence flag, "On the clock" green dot (inferred).
- Daily/weekly total rows with Regular/Overtime/Time off breakdown at footer (inferred).
- Mobile equivalent: **Track Time → Timesheets**.

**[Q] Time → Time entries** (verified):
- **Display by ▼**: *Date*, *Customer*, *All Team members*, *Employees*, *Contractors*. Customer view lists customers with total time in range; click → time entries rolled up. All-team-members view lists each worker with totals; click row → individual entries.
- **Date range ▼** (predefined) or **Custom**; **Team member** picker.
- Row opens the timesheet: **approved → view mode; unapproved → edit mode**. Row **Actions**: **Edit** button + ▼ → **Delete Record** (unapproved only) / **View Timesheet History**.
- ⚙ **Action**: **Show columns**; hour format choices **1h 30 mins / 1:30 / 1.50**.
- Columns (selectable): **Name, Time, Hours, Billable, Customer, Service, Class, Location, Billable Rate, Status**, In/Out via (**Website / Automated / iOS or Android**), Attachments (paperclip) .
- **Add time ▼**: **Single time entry** (clock times or duration), **Weekly time entry** (grid), **Break**, **Time clock**.
- **Manual Time Card (weekly grid) [C]** — Time Entries → *Manual Time Card* tab: week navigator; rows = job/customer ("(no job)"/"(no customer)" dropdown) × columns Mon–Sun cells; type `8.5` or `8:30`; **Notes** box per day below grid (red triangle indicator); **Actions** → **Copy Previous Week's Jobs / Copy Previous Week's Timesheet**; **Options → Display time in HH:MM**; **Switch User** (admins/managers only) ; **Save** before leaving week. Requires permission **Manage my timesheets**.
- **Time Slider [C]** — drag-handle "slider" day bar for entering in/out visually (add-on tool; enabled via Time Card Selector).
- **Time Card Selector add-on [C]** — admin chooses which entry tools (**Time Clock, Manual Time Card, Time Slider, Timesheets**) are visible and which opens at sign-in.

#### 4.3.1 Add Time / Edit Time modal (the "Timesheet Editor")

**Fields (classic web, merged from help + API):**

| Field | Control | Notes / validation |
|---|---|---|
| Team member (username) | autocomplete; defaults to self for workers | Admin/manager only for others; **Switch User** |
| Entry type | Time In/Out vs **Duration** (Manual) | API `type`: `regular` (start+end) vs `manual` (date+duration seconds) |
| **Currently working** | checkbox | creates an open (on-the-clock) timesheet; a user can have only **one** active timesheet; creation of a second fails |
| Date | date picker | |
| Time in / Time out | time pickers (12h/24h per company) | end must be after start; **no future end** (inferred); overlapping punches rejected (import error text) |
| Hours | calculated read-only (decimal or HH:MM) | |
| Job / Customer | hierarchical picker | parent+child; honours per-user assignments; 64-char names |
| Service Item | picker (QBO) | shown if integrated |
| Class | picker (QBO) | shown if class tracking on |
| **Billable** | checkbox/toggle | + **Billable rate** (QBO) |
| Custom fields | text / number / dropdown (≤100 options) / date / multi-select (up to 12 active in QBO, 6 classic) | required flag enforced on save |
| Equipment, Work Type, Task (examples of custom fields) | dropdown | |
| Notes | textarea | company may **require notes** (API `timesheet_notes_required`) |
| Attachments | file/photo (up to **8** per timesheet/post, ≤ file size limit) | requires Attachments add-on; thumbnails |
| Miles (Mileage Tracking add-on) | numeric; **Auto calculate** checkbox (uses GPS) | Elite |
| **Apply break rule on save** | checkbox (Breaks add-on) | deducts configured auto-break |
| Signature | pad | Elite, mobile only |
| Location (read-only) | Website / iOS / Android / Kiosk + map | |
| Buttons | **Save** (or **Save Timesheet**), **Cancel**, **Save and add another** (inferred), **Delete** | |

Validation/error strings (verified/typical): "Time can't be added/edited — period is locked"; "Overlapping timesheets"; "First and Last name required" (import); "You can't edit time that has been approved/exported".

**View Log / Timesheet History modal:** table *Date/Time of change · User (red if manager) · Action (Clocked in / Switched job / Clocked out / Edited / Break auto-applied by "Customer Support") · Details (before → after) · Source (Website/Mobile/Kiosk/Automated) · Location*.

### 4.4 Timesheet Totals / Hours summary

- **[C] Payroll Report** (see §8) shows per team member: Regular · Overtime · Double-time · Time off · Total hours · (Pay) with expand "+" for daily/individual timesheets.
- **[Q] Time by worker** / **Time reports → Payroll**: *Show hour totals in* **Decimal | HH:MM**; Run Report; **Expand All**; print; **Open as PDF**; **Download** ▾ (Payroll Totals, Payroll by Day (CSV), Individual Timesheets (CSV)).
- Footer rows of Time entries: **Total hours**, **Billable hours**, **Overtime** (inferred).

### 4.5 Review & Approve / Unapprove / Lock / Reject

**[C] Approvals report (Approvals add-on)** — verified from Intuit + Fit Small Business:
- Left/top **Report Filters**: **Report dates** (weekly / pay-period / custom, default = current pay period), **Groups/Team members** filter, **Show hour totals in** (Decimal | HH:MM), **Status filter** (Submitted / Unapproved / Approved), **Run Report**.
- Table: checkbox · team member · **Status badge** (Not submitted / **Submitted** / **Approved** with lock icon / **Rejected** (inferred)) · hours by type (regular, **overtime in red**, time off) · **View Timesheets** link.
- Buttons: **Approve** (per member), **Approve Selected / Approve All**, **Unapprove** (per member), **Reject** (only for submitted or previously approved-then-unapproved time; opens modal "Reason (required)" + **Send**), **Export Approved Time** (if integrated), expand "+" shows daily breakdown & timesheets with ✎ edit.
- **Approve** locks **all time up to and including the report end date** (so earlier unapproved time is also locked); confirm dialog warns about "approving all time up to [date]". **Unapprove** unlocks time from *present back to the selected date range start*.
- After approval the unapproved/approved counts update; approved rows show lock icon; **edits to approved time need Unapprove first** (managers see "Locked").
- **Submission:** with Approvals add-on, team members see **Submit Timesheet / Submit Time** prompt (weekly or per pay period); submitting locks nothing but flags time as "Submitted"; **Reject** returns it; customizable message ("Thank you …") and reminders (Notifications tab: *submission reminder day/time*, *manager approval reminder*). Not applicable in new QBO Time ("This is only applicable for classic QuickBooks Time and not for QuickBooks Online Time").
- Footer tool: **Time Card Selector**, **Export to QuickBooks/Gusto/ADP** (per integration).

**[Q] Time → Approvals** (verified):
1. Date range ▼ / **More filters**; Status ▼ (**Unapproved/Approved**); name search.
2. Row: **Approve** · **Unapprove** · total hours · name → drill-in list of timesheets with **Add +**, ✎ edit, **Delete**.
3. **Approve** button text variants: "**Approve and lock time**" (confirm modal: "Approving time locks the timesheets in this range"), "**Unapprove and unlock time**".
4. QBO **+ Create → Review time** opens **Approve Time** window; after approval each worker row shows green check + **Approved**.
5. No explicit submit step; "Reject" exists only when team-member submissions are turned on.

**[M] Approvals (managers):** Track Time → Timesheets → set **All timesheets** → ⋮ **More → Approve time** → **More filters** (date range → Apply) → **Approve All** / per-member **Approve** / **Unapprove** / **Reject** (toggle **Send message to [name]**, text, **Reject & Send**). Drill-in: tap name → list → **Add +**, tap timesheet → ⋮ → **Edit timesheet / Delete timesheet**, **Approve**. Deleting asks "**Delete**" confirm.

**Locking summary (all surfaces):** approved = locked; exported = locked; invoiced = locked; **Unlock Exported Time** available ≤ **90 days** after export; API field `locked` (>0).

### 4.6 Who's Working (live status)

- **[C] Who's Working** window: left list of team members with status dot (**green** clocked in, **orange** on break, hidden/gray off), job, elapsed time, last location; right **map** (Google-style) with pins coloured by status; filters *Group, Team member, Job*; refresh; click person → timeline of GPS points and **Add/Edit time**, **Clock Out**, **Send message** (inferred); requires permission **See "Who's Working"** (`status_box`). Workers see only themselves unless permitted.
- **[M] More → Who's Working**: list + map; managers: **Crew** tab with **Clock in/out** buttons for each crew member (remote punch → employee confirms).
- **[Q] Time team → Who's working** (inferred layout).

### 4.7 Schedule

**[C] Schedule window (Schedule add-on, included)** (verified help):
- **View by**: **Team members** (rows = people) or **Jobs/Customers** (rows = jobs) ; ranges **Day / Week / Month**; ⚙ **Edit view settings** (show totals; **daily hour totals in column headings; team member hour totals in left column — visible only to admins and schedule managers**; **dot colours: Green = on the clock, Orange = on break**); **Schedule Preferences** (publish permissions, view/manage defaults, hide/show open shifts).
- **Toolbar:** **Add Shift** / **+ Add** (plus buttons on day cells), **Publish** (button; **Draft** vs **Published** state; draft shown white), **Actions** ▼ (**Copy Previous Week**, **Save as Template**, **Apply Template**, **Subscribe to Calendar**, **Print**, **Export**), **Team** filter (Company / group / own), search ("morning shift", "on call").
- **Shift editor** (right panel or modal): **Team member(s)** (multiselect; blank = **Open shift** / "Unassigned"), **Job/Customer**, **Start/End** (all-day toggle), **Date**, **Repeat** (None, Daily, Weekly, Monthly, custom with end), **Colour** (24 swatches), **Title**, **Notes**, **Location/Address** (map pin), **Assigned to** with **Publish** toggle, **Draft** save, **Delete** (this/all in series), **Copy**, **Remind** (reminder offset, *Schedule reminders*), **Custom fields** (schedule-event custom fields), **Clock in to shift** (web; mobile can't), **Time zone**, **Hours total**.
- **Calendars** (API): *Schedule Calendars* are the "Customers/Jobs" lens; events have `all_day`, `draft`, `active`, `start/end`, `title`, `notes`, `color`, `user_id`, `jobcode_id`, `location`, `assigned_user_ids`, `rrule` (recurrence), `timezone` (inferred field names from API).
- **Alerts:** notifications for *shift published / changed / removed / upcoming reminder*; **Missed shift alert** ("employee didn't clock in as scheduled") to admins/managers.
- **Open shifts:** workers with **View schedule: Company** + **Manage schedule: Company** can claim an unassigned shift (edit → add own name → publish if required). Shift claims in the app are limited.
- **Time-off on schedule:** approved time-off appears as an all-day pseudo-shift; **pending requests not shown**; time off is **not** synced to external calendars.
- **Subscribe to Calendar:** **Actions → Subscribe to Calendar → pick schedule (My / All Team Members / group) → Copy Link** → paste into Google/Apple/Outlook calendar (one-way, read-only; sync rate is the other calendar's).
- **[M] Schedule tab:** agenda list only (no week/month views); managers can create/edit shifts (no recurring/copy-paste in app); search box; tapping shift → details (notes, custom fields, customer & address, date/time); employees' **Clock in** from Overview card (web can click shift to clock into it).
- **Permissions:** View schedule (**Own / Group / Company**), Manage schedule (**None / Own / Group / Company**).

### 4.8 Time Off

**[C] Time Off window** (add-on "Time Off Codes" + Company Settings → Time Options → Time Off):
- Tabs / sections: **Requests** (list with status chips **Pending / Approved / Denied / Canceled**, filters by group/team member/date/status), **Balances / Accruals**, **Calendar** (inferred).
- Buttons: **Add Time Off** (modal), **View my balances**, **Actions** (Download Time Off Balances, Upload New Balances (CSV), **Approve / Deny / Edit / Cancel**).
- **Add Time Off modal fields:** Team member; **Time off code** (e.g., Vacation, Sick, Holiday, Personal; shows balance after); **Days** list with **Add Day**: date, **hours per day** (**Full day** / **Partial** + hours), optional **Start time** (if scheduled); **Note**; **Submit** (**Send Request**). Admin/manager entries are **auto-approved**; a worker's entries are Pending when **Approval required** is on.
- Approving a request **creates timesheet(s)** with the time-off jobcode; "Once approved, it becomes a timesheet."
- Request statuses (API): `pending`, `approved`, `denied`, `canceled`; each day has `duration`, `date`, `time_off_request_entry_id`, `status`, `manager note` (inferred).
- **Notifications:** Company Settings → Notifications → **Time Off**: *When a team member enters time off (admins)*, *… (managers)*, *When time off is approved, denied, edited, or canceled (all)* — each by **Web / Mobile / Email**.
- **[M] Time Off tab:** list of balances + requests; **Add +** → select type → **Add Day** → note → **Save/Send**; ⋮ delete/cancel; **managers cannot approve/deny on mobile** (web only, Buddy Punch 2026).
- **[Q] Time → Time off:** unified request list/approval with Workforce (Premium/Elite).

### 4.9 Jobs / Customers / Projects

**Jobs [C] (label "Customers" if integrated):**
- Window: tree/list of Jobs ▸ sub-jobs (up to **2 levels** in practice; API `parent_id`), toggles **Active / Inactive**, search, **+ Add** (**Job** / **Customer**), **Import** (CSV), **Export**, **More ▸ Rename label**, bulk "**Assign to team members**".
- **Job fields:** Name (≤ 64 chars, unique among siblings), **Short code** (alphanumeric, ≤ 16, unique), **Type** (**Regular / PTO / Paid break / Unpaid break** — system types), **Billable** + **Billable rate**, **Assigned to all**, **Assigned team members/groups**, **Connect with QuickBooks Customer** (QBO), **Address/Location** (geocoded), **Geofence** (Elite: radius **100 m – 1000 m**), **Custom fields** (job-level), **Filter** (per-job custom-field items), **Required fields** note.
- Customers with **service items** & **classes** (QBO).
- **Job Assignment:** *My Team → team member → **Customers** tab* (assign parent/child customers they can clock in to); or *Job window → Assign*.

**Projects [C/Q] (Elite):**
- **Projects** window: list with cards (Project name, Customer, status **Not started / In progress / Complete**, **% of estimate used**, hours used vs estimated bar), **Add Project** button; filters (Active/Complete/Cancelled), search.
- **Add Project wizard** (Fit Small Business): Customer (list of QBO customers/sub-customers, or non-integrated: Project name + optional customer), **Start & End dates**, **Description**, **Location** (address or GPS coordinates), **Continue** → **Estimate** (by **Hours** / **Tasks (sub-jobs)** / **Service items** (QBO); can't change estimate type after save) → **Save**.
- **Project detail:** tabs **Overview** (estimate vs actual burn, status), **Time** (timesheets), **Activity feed** (clock-in/out, posts/photos with maps, edits), **Posts** (New Post, @mention, up to 8 attachments, Reply), **Estimate** (edit/add), **Team** (access Off/View/Create-Edit permission per member — "project permissions": **Off, View, Create/Edit**).
- Statuses (API): `not_started`, `in_progress`, `complete`. Project is shown as "(Project)" label in jobs picker.
- Reports: **Project Estimate** and **Project Estimate Detail** (API), "Project report" in Time reports; **estimates vs actuals** (Elite; QBO Advanced recommended).
- Mobile: **Projects** list, post photo/update; **Activity feed** web-only.

### 4.10 Reports (index & behaviours)

See §8 for full catalogue. UI behaviours: **Report Filters** bar (collapsible), **Run Report**, **Report Exports** bar (collapsible), **Open as PDF**, **Download** ▾, printer icon, "Expand All"/"+" row expanders, Group/Team member filter ("All team members" default), job/customer "Show" filter (**Assigned to [you] · Active · Active and deleted**), custom-field filters, **Show hour totals in** Decimal/HH:MM, **Add timesheet** from within payroll report (Timesheet Editor), pie charts (Itemized Total Time), colour-coded hour types (regular/OT/time off).

### 4.11 People / My Team / Employees (classic `My Team`; QBO `Time team`)

**List:** columns **Name · Username · Group · User type (Admin/Payroll Manager/Custom/Worker) · Status (Active/Archived) · Access (ON/OFF) · Mobile · Last active**; search; filter **Active / Archived**; **Add team members** (**Add individually / Import from software (QuickBooks/Gusto/…)/ Spreadsheet (.csv) / Share Company Code**); **Export team member list**; **Groups and Managers**.

**Add team member (classic):** First name*, Last name*, Email (recommended for invites/resets), Username (auto-generated first initial + last name, e.g. `jsmith`), Password / **Send invite**, Mobile phone (`###-###-####`), **Group**, **Employee #** (numeric, can't start with 0), **Payroll ID** (alphanumeric), Hire date, Time zone, Pay rate (US $) + Per (**hour/year**), **Salaried** Y/N, **Exempt** Y/N, **Access ON/OFF**.

**Team member detail tabs (classic, verified list):** **General** (Name, access, **kiosk PIN (4 numeric digits)**, **time zone**, pay info (**admin-only**), group, contact info) · **Permissions** (user type + checkboxes) · **Customers** (parent/child jobs they can clock in/out) · **Custom Fields** (which fields appear) · **Time Off** (codes/balances/accrual overrides) · **Overtime** (per-user overrides; Pay Rate Engine settings) · **Location** (tracking Required/Optional/Off; geofence config) · **Notifications** (clock-in/out reminders, method SMS/Push/Email — "if both SMS and push selected only push is sent").

**QBO "Track time only" user:** Settings → Manage users → Add user → role **Track time only** → **Send invite**. Cannot change user type later (delete & re-add).

**Archive/Delete:** *Archive* (set Active = Archived; keeps history; stops billing when access OFF); *Delete* (permanent; admin).

### 4.12 Groups & Managers

- **My Team → Groups and Managers**: list of groups (name, member count, managers); **Add Group** (name, **Save**), ✎ edit name, **Managers** (search → **+ Add**; remove icon), **Members** (assign). A team member belongs to **one group**; manager may manage **multiple groups**; if the manager is also in the group they manage, they have managerial permissions over themselves.
- **Manager permissions (in their groups):** Manage user accounts, Manage timesheets, Approve timesheets, Manage schedules, Run reports. Manager also needs permission-level **Custom/Manager**; workers cannot approve.
- **Mobile:** managers get **Crew** (More → Crew). Admins: **More → Settings → General → Show Admin Crew**.
- **QBO:** *Assignments → Workers* → group → ▼ **Assign group leads**.

### 4.13 Locations / Geofences

- **Company Settings → Location** (**Location Tracking**: **Required · Optional · Off**; **Geofencing: Enabled/Disabled** (Elite); **Allow nearby jobs**; **Geofence notifications** hours). Per-user override in My Team → Location.
- **Geofence config (API):** `enabled`, `type` (circle), `radius` (m, default/min 100, max 1000 inferred from marketing), `latitude/longitude` or address, attached to job/customer; **Locations** objects (Maps → "Locations" in new QBO).
- **Notifications (mobile):** "You've arrived at [Customer] — **Clock in now / Not now**"; leaving: "Looks like you've left [Customer] — **Clock out / Take break / Switch / Stay**"; require device location **Always**; if user ignores, **Geofence Timesheet Exceptions** flag logged.
- **GPS:** points saved at clock in/out, app open, job switch, and periodically while on clock; **never on break/off-clock/signed out**; not editable; ~15 seconds latency to appear; not recorded if phone off/app force-closed/offline (points synced later only if phone stays on); **location services off while clocked in & required → auto clock-out**.
- **Map modal:** *Timesheet → Location → display map*; points green (in), red (out), blue (on clock).
- **Admin Crew Threshold** (effective setting `AdminCrewThreshold`): minimum employees at a location before admin alerted (inferred use).

### 4.14 Company Settings (classic) — every area

(*Admin only; each section has **Save**.* Verified where cited; field order inferred.)

**A. Company Details**
- Company name, address, phone, website, **Admin contact**, logo upload (PNG transparent, **150×50**), **Company Code** (for team member app sign-in/QR).
- **Account / Billing**: plan (Premium/Elite), number of team members billed, payment method, **Upgrade your plan**, cancellation.

**B. Date & Time** (Time Options → tab **Date & Time**): **Company time zone** (IANA e.g. `America/Los_Angeles`), **Week starts on** (Sun–Sat; API `week_start`), **Date format** (MM/DD/YYYY, DD/MM/YYYY, YYYY/MM/DD, Month D YYYY… (inferred)), **Time format** (**12-hour / 24-hour**), **Hours format** (Decimal / HH:MM).

**C. Time Entry** (Time Options → **Time Entry** tab; verified labels):
- ☐ **Allow team members to manage their own timesheets** (turns on & greys-out mobile entry)
- ☐ **Allow team members to track time on the mobile app**
- ☐ **Allow team members to enter notes on Time Clock and mobile app**
- ☐ **Allow team members to adjust clock-out time** + **Clock-out override hours** (default **10**) — "Allow team members to edit their clock out time after consecutively working more than [ ] hour(s)" (QBO wording)
- ☐ **Email managers if their team members adjust clock-out time** / ☐ Notify admins (API `clockout_override_notify_admin/manager`)
- ☐ **Email group managers when team members add or edit timesheet notes**
- ☐ **Hide hours worked from team members** (doesn't affect existing timesheets)
- ☐ **Split timesheets at midnight** (needed for Time-of-Day OT; unchecked for overnight shift OT)
- ☐ **Sign out after clock in/out** (web only)
- ☐ **Capture signatures for timesheets** (Elite)
- ☐ Require **notes** (inferred; API `timesheet_notes_required`)
- Time clock label (`Time Clock`) and job label (`Job`/`Customer`) customizable (API `timeclock_label`, `jc_label`)

**D. Time Off** tab (Time Options → **Time Off**): **Administrators and Managers** ☐ (enter paid/unpaid time off for team and themselves) · **Choose which days requests are allowed on** · **All Team Members** ☐ · **Approval required** ☐ · (auto-approved regardless for: admins, managers of their group, users with manage-timesheets).

**E. Payroll & Overtime** (Company Settings → Payroll & Overtime): **Pay schedule** (**Weekly, Every two weeks, Twice a month, Every four weeks, Monthly**; **pay period end date / first period end** pickers); **Overtime**: ☐ **Calculate overtime** · **Weekly overtime after __ hours** (default 40) · **Daily overtime after __ hours** (default 8) · ☐ **Daily double-time after __ hours** (default 12) · ☐ **California overtime rules** · ☐ **Include time off hours in overtime calc** (`pto_overtime`) · **Use Pay Rate Engine** link (replaces simple OT tab).

**F. Breaks** (add-on; Company Settings → Breaks): see §6/§9; **Break types**: *Lunch*, *Rest* (rename), **Manual / Automatic**, length, **Paid/Unpaid**, threshold (shift length), **Apply to**: groups/team members.

**G. Payroll integration** (appears after QBO/QBD/Gusto/ADP install): preferences window, mapping tool, **Export timing**.

**H. Customize / Fields**: **Custom Fields add-on** (Timesheet fields vs Job fields vs Schedule fields), **Timesheet fields** (customer, billable & rate, class, services, notes), ⚙ Customize timesheet columns.

**I. Location** — see §4.13.

**J. My Team access / Security**: **Authorization** (Access Restriction): **No authorization / Authorize individual computers (cookie) / Authorize locations by IP**; password policy (min length 8 + complexity (inferred)); **Two-step/MFA** (Intuit account; inferred); **Single sign-on via Intuit ID**; **Share Company Code**.

**K. Notifications** (company-wide; per-user override in My Team → Notifications) — **tabs: Clock in/out · Schedule · Time Off · (Approvals via add-on)**:
- **Send clock-in reminder at** (time, e.g. 8:00 AM) — via **Email / Mobile (push+SMS)**
- **Send clock-out reminder at** (e.g. 5:00 PM)
- **Days of week reminders are sent** (Mon–Sun)
- **Notify when clock-in/out time is adjusted**: *Admins and managers / No one / All employees*
- **Notify when notes are added or edited**
- Schedule notifications: shift published/changed/removed; **shift reminder X hours before** (e.g., 2 hrs, 1 day); **late clock-in alert**; **missed clock-in**.
- Time off notifications: see §4.8.
- Overtime alerts (add-on): see §6.
- Delivery rules: *if both SMS and push selected → only push sent; if team member picks both → both sent*.

**L. System Log** (Reports → Logging and Auditing): 90-day max range, CSV.

**M. Mobile options** (per-user or company): **Require location to track time**, **Allow clock-in away from geofence** (inferred), **Mobile time zone auto**, **Hide hours**.

### 4.15 Feature Add-ons / Marketplace (classic)

**Feature Add-ons → Manage Add-ons**: tiles with **Install / Uninstall / Settings**; categories: *Time Entry, Approvals, Payroll, Reporting, Integration*. Add-ons (verified): **Approvals · Breaks · Custom Fields · Overtime Alerts · Time Off Codes · Timesheet Rounding · Time Clock Kiosk · Schedule · Time Card Selector · Pay Rate Engine · Invoicing · Mileage Tracking · DCAA · Attachments · Punch/Manual Time Import · Punch/Manual Time Export · QuickBooks Online / QuickBooks Desktop / Gusto / ADP RUN / Paychex Flex / Square Payroll / Namely / Xero / Reckon / Justworks / QuickBooks Workforce (payroll) integrations · API access (OAuth2)**. Add-ons can be installed/uninstalled any time; uninstall leaves historical data (inferred).

### 4.16 Integrations pages (QBO / QBD / Gusto / ADP)

**QuickBooks Online Integration — Preferences** (classic, verified):
1. **Connect to QuickBooks** → Intuit sign-in → choose company → **Authorize** → "connected".
2. Initial import: *Import Employees and Vendors* (choose which: Employees ☑ Vendors ☑ Customers/Jobs ☑ Service Items ☑ Classes ☑); **Don't import inactive**; **Pay type per user** (hourly/salaried).
3. **Preferences ▸ Export**: **Export timesheets as**: *Time Activities (non-payroll)* / *Payroll* ; **Don't export timesheets prior to [date]**; **Export to** *QuickBooks Online Payroll*; **Billable settings**; **Match employees by**; **Use QuickBooks Online payroll** (unlocks **Payroll Item Mapping Tool**); **Allow overrides by Customer / Service Item / Class**; **Let team members choose payroll items** (overrides OT calc; employee picks pay item).
4. **Sync cadence:** automatic every **1 minute** (customers/service items/classes inbound; approved time outbound if auto-export on); **QuickBooks ▼ → Import** (manual inbound), **Export All Approved Time** (outbound, locks time), **View Sync Log**, **Unlock Exported Time** (≤ 90 days).
5. **Errors ("Fix This" links):** employee not found in QBO; **Closing date** / error **6200** (period closed); missing payroll items; invalid customer; duplicate names; "**Exclude this user's time**" option.
6. **Notes** → mapped to Time Activity **Description** (invoice detail option).

**QuickBooks Desktop integration:** **Web Connector** (.qwc file) installed on the same machine as QBD (US 2021+; Pro/Premier/Enterprise; no Mac), runs on **auto-run every N minutes**; **single-user mode** for sync; Preferences same as QBO (Pay type: Payroll vs Time Activity), **Export timesheets as weekly timesheets**, **Use QuickBooks Payroll**; sync ≥ every 5 min.

**Gusto:** Feature Add-on → Gusto → Authorize; time types **Regular, Overtime, Vacation, Sick**; export **only completed pay periods/weeks**, replaces existing hours, **Approve All first**, button **Export to Gusto**; PTO types mapped.

**ADP RUN:** map employee IDs (Payroll ID = ADP Employee ID), PTO pay codes, totals per pay period batch; **Export Approved Time**; manual file upload optional.

**Other:** Paychex Flex, Square Payroll, Xero, Namely (xlsx), Justworks, Expensify (mobile), Zapier, Power BI, Procore, Salesforce, Dropbox/OneDrive/Google Drive, simPRO — "more than 50 apps".

### 4.17 Invoicing add-on (classic) & QBO invoicing

- **Invoice window** (when add-on installed and no accounting integration): **Create Invoice** → choose customer/dates → **Itemized by job/team member/rate** → **Finalize Invoice** (locks timesheets) → PDF/print/CSV.
- **QBO side:** billable time activities → **Add time to invoice** (from Customer → Billable time); invoice detail options: *employee name · hourly rate · hours decimal (1.25 on invoice, 1:15 on emailed version) · Description text · service item name · custom text*; **Time → Reports → Unbilled time** to find work to bill.

### 4.18 Profile, Notifications, Help

- Avatar menu → **Profile** (name, email, photo, **mobile number**, **PIN (kiosk)**, **time zone**, **Notifications** subpage (Schedule section; clock reminders), **Sign out**).
- Mobile **More → Settings**: *General* (Show Admin Crew, distance units mi/km, 12/24 hr), *Notifications* (Push / SMS / Email toggles per type), *Help & Support*, *Sync*, *Location permissions*.
- Mobile **QR sign-in**: scan company QR / enter **Company Code** + username.
- Web **Help**: "Help & Support" with phone/chat; **Get started** checklist (inferred).

### 4.19 Time Kiosk setup & use

**Add Device** (classic: *Company Settings → Time Kiosk*, QBO: *Time → Overview → Manage kiosk*):
1. **Time Clock Kiosk** add-on installed; **Add Device** → choose **Use this computer as Kiosk** / **Another device**.
2. On the device browser open `https://tsheets.intuit.com/kiosk` (or Intuit App); enter **Company identifier + 4-digit authorization code** (shown with expiry; code is single-use and valid for a limited time (inferred)).
3. Kiosk name (e.g., "Warehouse Front Desk") → **Save**.
4. **Kiosk Preferences** (verified list): **Kiosk name** · **Team members (limit visible)** · **Require photo on clock in/out** · **Device language** · **Record location** · **Show/hide team member list** · **Show/hide team member working status (green=in, orange=break)** · **Inactivity timer duration** (seconds).
5. **Facial recognition** add-on: consent screen on first capture ("I consent to the capture and processing of my image…"); mismatches flagged and emailed to admin.
6. Requirements: modern browser (Chrome 45+, Firefox 33+, Edge) with camera; tablet **≥ 1024 × 768 landscape**; ~**60 KB per punch** data; supports **Clock in/out, breaks, switch jobs, submit timesheets** (no manual entry); iOS Guided Access, Android screen pinning recommended to lock device. PIN first-time setup / reset: **Text Me a Code** or password fallback.
7. Permissions: team member needs **Kiosk time entry** (`pin_login`); kiosk-only workers do not need web/mobile access (and only count as billed if access ON).

### 4.20 Mobile-specific flows & screens (summary table)

| Screen | Key controls | Notes |
|---|---|---|
| Sign in | Company Code/QR, username, password, **Forgot password**, Intuit ID | |
| Time Clock | Clock In/Out, Switch, Break, Notes, Photo, Signature | |
| Timesheets | Day list, ⋮ More, **Add timesheet**, Edit/Delete | |
| Add timesheet | Customer, Service, Class, Billable, Date, Start/End or Duration, Notes, Photos, Custom fields | Save |
| Schedule | Agenda, shift detail | |
| Time Off | Balances, requests, **Add +** | |
| Pay/Money | Pay stubs, W-2, YTD | payroll customers |
| Crew | Crew list, remote clock in/out, edit time | managers |
| Projects | List, posts | Elite |
| Notifications | in-app list; push categories | |
| Offline | Banner, queued punches; **Sync** | |
| Permissions prompts | Location (Always/While using), Notifications, Camera | |

---

## 5. Core workflows (step by step, with exact labels)

### 5.1 Admin onboarding (first-run) — new account in 2026

1. Sign up for trial at quickbooks.intuit.com/time-tracking → **Try free for 30 days** (requires QBO; choose QBO plan or sign into existing). 
2. In QBO: **All apps → Time** → *"Choose why you want to track hours"* (Bill customers / Pay employees / Both) → *"Choose if you want basic time tracking in QuickBooks Online, or a QuickBooks Time account with more features."*
3. **SET UP TASKS** → **Start**: set **Company time zone**, **First day of work week**, **Pay schedule**; **Time Tracking** section → *First day of work week*.
4. Classic checklist (get-started article): (a) Company Settings (time zone, week start, pay period, OT); (b) **Integrations** (QBO import employees/customers); (c) **Team members** (add those who manage/approve even if they don't track); (d) **Permissions** (override company defaults); (e) **Groups and managers**; (f) **Jobs/Customers**; (g) **Feature Add-ons** (Schedule, Breaks, Approvals, Time Off Codes, Custom Fields, Overtime Alerts, Rounding, Kiosk); (h) **Mobile**: share **Company Code**/QR; (i) invite team members.
5. **Add team members**: (QBO) *Settings → Manage users → Add user → Track time only → Send invite*, or (classic) *My Team → Add team members → Invite*; team members install **QuickBooks Workforce** and tap **Sign in / Accept invite** (email/SMS with link).
6. **Assign jobs/customers** per team member (or "Assigned to all").
7. **Turn on features**: Approvals add-on, Overtime Alerts, Breaks, custom fields, location tracking, kiosk.
8. **Payroll mapping** (if payroll integration): Preferences → **Payroll Item Mapping Tool** (Map Employees / Customers / Service Items / Classes).
9. First payroll run.

### 5.2 Employee clocks in/out — web

1. Sign in (classic: click **Time Clock** on left menu; new: *Time → Time entries → Add time ▼ → Time clock*, or Workforce web → **Track time**).
2. In the **Time Clock** window pick **Job/Customer** (+ service item/class/custom fields/notes if required).
3. Click green **Clock In**. Button turns red **Clock Out**; pop-up turns green; **Current/Day/Week** timers start.
4. (Optional) **Switch** to another job; **Take a break** (Options menu) if Breaks add-on; add **Notes**.
5. **Clock Out** → shows summary; if > **clock-out override hours** (10) and permitted, user can **adjust clock-out time** back.
6. If *Sign out after clock in/out* is on, user is logged out.

### 5.3 Clock in via mobile (Workforce app) — incl. offline

1. Open app → **Track Time** (or **Overview → Time Clock card**).
2. Choose **Customer/Job**, (Service, Class, custom fields), allow **location** (Always when required), optional notes/photo.
3. Tap green **Clock In** → timer, location pin green point; app stays on-clock in background; GPS points periodically.
4. **Offline:** punches stored on device ("timesheet data stored offline, **Sync** when reconnected"). GPS points while offline are *not* recorded (Timeero hands-on 2026).
5. Tap **Break** → status orange for managers; **End Break**; tap **Switch** → pick other job; **Clock Out** (add signature if Elite + required; required fields enforced; "Save and clock out").
6. If geofencing is on: notification "**You've arrived at [Customer]**" → **Clock in**; leaving → **Clock out / Take break / Switch**.
7. Location services turned off while clocked in + required → **auto clock-out**.

### 5.4 Clock in via kiosk

1. Employee taps name (or searches) → **enters 4-digit PIN** (first time: set PIN; forgot → **Text Me a Code**).
2. Optional **photo capture** (camera) with consent; facial recognition compares.
3. Tap **Clock In** → choose job → confirm "**You're clocked in at 8:02 AM**" toast → returns to list after **inactivity timer**.
4. Break/Switch/Clock Out available; **Submit timesheet** at period end (Approvals add-on).
5. Status dot on tile: green (in) / orange (break).

### 5.5 Switch jobs / customers

- Classic web: select new job in Time Clock → **Switch** (closes previous, opens new, no gap).
- Mobile: **Switch** button → pick job → confirm.
- Kiosk: **Switch**.
- Result: separate timesheets per job with identical boundary timestamps; "Current" timer resets, "Day/Week" continue.

### 5.6 Breaks

- **Manual breaks:** employee uses **Take a break**; timer paused; Clock back in with **End break**. Break time can be paid or unpaid per rule/code (breaks are modeled as *Paid break* / *Unpaid break* jobcodes — created on install).
- **Automatic breaks:** Break rule: *Frequency* (after N hours worked), *Days of week*, *Place break at* (a time or "after X hours"), *Length*; at **Clock Out** the system deducts an unpaid break (shows as separate timesheet with "Automated"/system log "Customer Support"). **Employee Can't End Break Early** option (manual breaks); *Apply break rule on save* for manual edits.
- **Constraints (verified):** Auto-break skipped if employee already took a manual break ≥ rule length or if timesheet shorter than threshold; GPS is not recorded on break.
- Break times in schedule view = orange dot; paid breaks count toward overtime; unpaid don't.

### 5.7 Manual entry (no clocking)

1. Requires permission **Manage my timesheets** (or "Allow team members to manage their own timesheets").
2. **Time Entries → Manual Time Card**: choose week → pick job/customer → type `8.5` / `8:30` in daily cells → add Notes → **Save** (before leaving week); or **Time Entries → Timesheets → + Add Time** (in/out or duration).
3. Admin/manager may enter for others (**Switch User**) — "Enter team member's username → select **Currently working** if open → fill fields → **Save**".
4. Rounding **does not** apply to manual entries (only punches).
5. Mobile: **Track Time → Timesheets → ⋮ → Add timesheet**.
6. QBO: **Time entries → Add time ▼ → Single time entry / Weekly time entry / Break**.

### 5.8 Submit timesheet (employee) [classic only]

1. Approvals add-on installed ⇒ "Submit Time" **banner/button** appears when period ends (Time Entries → Timesheets or mobile **Submit**).
2. Click **Submit** → modal with admin-defined message ("**Your timesheet has been submitted for approval**" default (inferred)) → **Confirm**.
3. Status becomes **Submitted**; employee cannot edit submitted time unless rejected (inferred); manager receives notification/reminder.
4. **Optional:** kiosk submit.

### 5.9 Manager review → edit → approve → lock

1. Manager opens **Approvals** (classic *Approvals* report; QBO *Time → Approvals*; mobile *Track Time → Timesheets → ⋮ → Approve time*).
2. Set **date range** (pay period) and **group/team member** filter → **Run Report**.
3. Scan list; **overtime in red**; flags/exceptions (geofence, missed punch) visible via ⚙ columns or exception reports.
4. Click a name → **review timesheets** → ✎ **Edit Time** (fix missing punches, wrong job) / **+ Add Time** / **Delete Time**. Edits log as **Edited by Manager** with red user name.
5. **Approve** (per person) or **Approve All**; confirm "**Approve and lock time**".
6. Approved time **locked** (lock icon); employees can no longer edit; manager can **Unapprove** to reopen.
7. If unsubmitted or wrong: **Reject** (only for submitted time) → reason → **Send**; employee notified, corrects and resubmits.

### 5.10 Unapprove / reopen

Approvals → **Unapprove** (per member) → "**Unapprove and unlock time**" (unlocks back to start of displayed range) → edit → re-approve. Time that was **exported** stays locked until **QuickBooks ▼ → Unlock Exported Time** (≤ 90 days). Invoiced time locked until invoice deleted/voided (classic Invoicing add-on).

### 5.11 Reports → payroll → export to QuickBooks Payroll / QBO / QBD / Gusto / ADP

1. After approvals: **Reports → Payroll Report** (or *Time → Time reports*). Set dates + filters → **Run Report**.
2. Verify hours; **Download** → *Payroll Totals / Payroll by Day (CSV) / Individual Timesheets (CSV)* (note: **system won't allow exports if some timesheets are unapproved** per Fit Small Business); optionally **Open as PDF**.
3. **QuickBooks Workforce Premium/Elite:** approved time flows to payroll via "Payroll item mapping tool" (initial mapping at integration setup); QBO payroll preview shows **Hours** column; no manual export (inferred: new QBO Time has native sync).
4. **QBO (non-payroll) / classic:** **QuickBooks ▼ → Export All Approved Time** → *Proceed* → timesheets become **Time Activities** (billable → invoice) or **Payroll** hours; exported time locked.
5. **QBD:** Web Connector run; hours appear as **Weekly Timesheet** items.
6. **Gusto/ADP:** approve all → **Export to Gusto** / ADP batch.
7. **Invoicing:** QBO → *+ Create → Invoice → Add billable time* (select customer → "**Add time and costs**" panel → select Time Activities → **Add selected**) or classic Invoicing add-on.
8. **Lock check:** exported time shows lock; "**Unlock Exported Time**" for corrections.

### 5.12 Time-off request flow

1. Employee (web: Workforce → **Home → Add request**; mobile: **Time Off → Add +**) selects **Time off code**, **Add Day(s)**, hours, note → **Send request** (or **Save**).
2. Request status **Pending**; manager/admin gets notification (Email/Web/Mobile).
3. Manager (**web only**) opens **Time Off**/**Time → Time off** → selects request → **Approve** / **Deny** (+ note) / **Edit** / **Cancel**.
4. On approve: **creates timesheet** against the time-off jobcode; schedule shows all-day time-off block; balance decremented immediately (accrual ledger entry **Use**).
5. Employee gets "**Your time off request was approved**" notification; may **Cancel** (if not started) → status **Canceled**.
6. Admin/manager-entered time off is **auto-approved**.

### 5.13 Overtime alert flow

- **Overtime Alerts add-on:** Company Settings → *Overtime Alerts*: thresholds (**Hours until overtime: warn at X hours before weekly/daily OT**), **Notify** (employee ☑, manager ☑, admin ☑) via **Push / SMS / Email**, per-user overrides; "**[Name] is X hours from overtime**" (inferred copy); "**[Name] is now in overtime**".
- Also **Schedule: "Schedule Overtime"** alert when scheduled hours exceed OT (inferred).
- Managers see **OT in red** in approvals and on schedule hour totals.

### 5.14 Missed clock-out / auto clock-out / reminders

- **Reminders:** *Send clock-in reminder at*, *Send clock-out reminder at*, *Days of week*, per user override; delivery Email / Mobile (push+SMS).
- **Missed clock-out:** employee still on clock after **Clock-out override hours (10)** → employee (if permitted) is prompted to **adjust clock-out time backward** (manual correction); admins/managers may be emailed when adjusted (checkbox). Manager can **Edit Time** and set end time.
- **Auto clock-out:** at midnight if *Split timesheets at midnight* checked (kiosk and others get a new timesheet at 00:00 — breaks continuous-shift OT rules, unless unchecked); API/system also **ends any timesheet open > 7 days**? (inferred — not verified in 2026 docs).
- **Geofence leave:** notification prompts clock-out.
- **Location services off:** auto clock-out when required.
- **Break auto-end:** auto-ended break triggers **Automated** clock-in (In/Out via = Automated).

### 5.15 "Time Entry" vs "Timesheet" vs "Time Card" wording

| Term | Meaning | Where used |
|---|---|---|
| **Timesheet** | One continuous record (start/end or date+duration) — API `timesheet` | Everywhere (classic Timesheets window, mobile "Track Time → Timesheets", QBO "Timesheet History") |
| **Time Entries** | Menu/window containing Timesheets, Manual Time Card, Time Slider; QBO tab **Time entries** | classic menu, QBO |
| **Time entry** (QBO) | Same as a timesheet row (*"Single time entry", "Weekly time entry"*) | QBO |
| **Manual Time Card** | Weekly grid for entering daily total hours | classic |
| **Time Card Selector** | Add-on to choose which entry tools exist | classic |
| **Timesheet** (weekly, QBO basic) | "Weekly timesheet"/Time Activity grid | QBO basic time tracking |
| **Time Activities** | QBO accounting object exported from timesheets | QBO |
| **Time** (approval/lock noun) | "approve time", "lock time", "unlock exported time" | approvals |

---

## 6. Settings catalogue (defaults, plan gating)

| Setting | Default | Plan gate | Notes |
|---|---|---|---|
| Company time zone | account creator's tz | all | per-user tz override |
| Week start | Sunday (0) (API default) | all | |
| Time format | 12-hour | all | |
| Pay period | weekly (inferred default `payroll_type` weekly/biweekly) | all | |
| Calculate overtime | off (inferred) → on for US accounts typically | all | Weekly 40 / Daily 8 / Double-time 12 |
| Clock-out override hours | 10 | all | |
| Allow team members to manage their own timesheets | ON for Premium default? (unclear) → mobile "Manage my timesheets" permission | all | admin choice |
| Hide hours worked from team members | off | all | |
| Split timesheets at midnight | ON | all | untick for overnight shifts |
| Location tracking | Optional | all | **Required/Optional/Off** |
| Geofencing | off | **Elite** | radius 100–1000 m |
| Signatures | off | **Elite** | |
| Mileage tracking | off | **Elite** | |
| Projects | off | **Elite** | |
| Time Kiosk | off | all | |
| Approvals add-on | not installed (classic) | all | installing enables submissions + approvals + reminders |
| Timesheet Rounding | nearest 1 minute (QBO/Workforce-linked accounts) | all | direction **Up/Down/Nearest**; **1, 3, 5, 6, 10, 15, 30** min |
| Breaks | unconfigured | all | Manual / Automatic |
| Custom fields | none | all | ≤ 6 active (classic), ≤ 12 active (QBO) |
| Overtime Alerts | off | all | |
| Time off | off until codes created | all | |
| Notifications | clock-in/out reminders off; schedule on | all | |
| Rounding applies to | punches only | | not manual/edited time |
| Sign out after clock in/out | off | all | web only |
| Allow team members to adjust clock-out time | off | all | |
| Email managers on clock-out adjust | on (inferred) | all | |
| Authorized devices | No authorization | all | admin sets |
| Kiosk inactivity timer | e.g., 10 s (inferred) | all | |
| QBO sync frequency | 1 minute | integrations | |
| Unlock exported time window | 90 days | integrations | |
| Report max range (Logging & Auditing) | 21 days (CSV) | all | |
| Attachments per timesheet/post | 8 (inferred from posts) | Elite for projects | |
| Team member import row cap | 750 (inferred) | all | |

---

## 7. Roles & permissions matrix

### 7.1 Default user types (verified)

| User type | Summary |
|---|---|
| **Administrator** (Admin) | All permissions; company settings, feature add-ons, integrations, billing; more than one admin allowed (first included in base fee). |
| **Payroll Manager** | View timesheets and **approve timesheets for all team members**; run payroll/time reports; no company settings. |
| **Custom** | Fine-grained: all permissions optional **except Account Management**; to approve/run reports for everyone must enable *manage timesheets*. Typical for **group managers**. |
| **Worker** (Employee) | All permissions optional except those crossed off (admin-only). Default: manage-my-timesheets / mobile per company settings. |
| **Group Manager** (role via Groups and Managers) | Manager of one or more groups; manage user accounts, timesheets, approve, schedules, reports for **their group only**; needs *Custom/manager-capable* user type. |
| **Mobile-only worker** | Worker with only *Mobile time entry* permission (no web). |
| **Kiosk-only worker** | Worker with only *Kiosk time entry* (PIN); no sign-in. |
| **Read-only** | Not a distinct default role — achieved with Custom + *View timesheet reports for all team members* + no manage permissions **(inferred)**. QBO adds **Reports only** / **Track time only** users. |
| **QBO "Track time only" user** | Can enter own time; cannot be changed later (delete & re-add). |

### 7.2 Permission checkboxes (UI labels; API keys in brackets (mapping inferred))

| Permission (UI label) | Admin | Payroll Mgr | Custom | Worker | Notes |
|---|---|---|---|---|---|
| **Account management** [`admin`] | ✔ | ✘ | ✘ (cannot) | ✘ | change company settings/add-ons |
| **Mobile time entry** [`mobile`] | ✔ | ✔ | opt | opt | clock via app |
| **Kiosk time entry** [`pin_login`] | ✔ | ✔ | opt | opt | |
| **Manage my timesheets** [`manage_my_timesheets`] | ✔ | ✔ | opt | opt | add/edit/delete own time on web+app |
| **See "Who's Working"** [`status_box`] | ✔ | ✔ | opt | opt | |
| **View timesheet reports for all team members** [`reports`] | ✔ | ✔ | opt | opt | all reports except approvals |
| **Approve or reject timesheets for all team members** [`approve_timesheets`] | ✔ | ✔ | opt | ✘ | approvals report |
| **Manage timesheets for all team members** [`manage_timesheets`] | ✔ | ✘? (view+approve) | opt | ✘ | view/edit/delete any timesheet |
| **Manage authorization** [`manage_authorization`] | ✔ | ✘ | ✘ | ✘ | device/IP authorization |
| **Manage team members and groups** [`manage_users`] | ✔ | ✘ | opt | ✘ | |
| **Manage jobs/customers, custom fields for company** [`manage_jobcodes`] | ✔ | ✘ | opt | ✘ | |
| **View schedule** (Own / Group / Company) [`view_my_schedules`, `view_group_schedules`, `view_company_schedules`] | Company | Company | opt | Own | |
| **Manage schedule** (None / Own / Group / Company) [`manage_my_schedule`, `manage_company_schedules`, `manage_no_schedules`] | Company | opt | opt | None | |
| **Manage time off** (inferred) | ✔ | ✔ | opt | ✘ | |
| **External access** [`external_access`] | for API/SSO (inferred) | | | | |
| **Projects: Off / View / Create-Edit** (Elite) | per member | | | | |
| **Customers (jobs) visible** | per member | | | | |
| **Pay information visible** | admin only | | | | `pay_rate` admin-only |

Admin-only data: **pay rates** (hidden even from managers), billing, integration set-up, Company Settings, Feature Add-ons.
Managers cannot change their *own* permission beyond what admin allows; managers adjusting permissions only for their group/crew.

---

## 8. Reports catalogue

> CSV/XLSX export headers are **not published in help text**; those listed as *(inferred)* are reconstructed from the public API field names and report content for mock-up realism. Verified exact headers are marked ✔.

### 8.1 Report list (classic *Reports* menu — verified groupings)

| Group | Report | Output | Key filters | Notes |
|---|---|---|---|---|
| Top | **Payroll Report** | on-screen, PDF, CSV/XLSX/PDF downloads, printer | Report dates; Groups/Team member; Show hour totals in Decimal/HH:MM | Primary pre-payroll report; expand "+"; **Add timesheet**; exports below |
| Top | **Approvals Report** | on-screen | Report dates; Groups/Team member; status | needs Approvals add-on and *Approve* permission |
| Top | **Itemized Total Time (Project Report)** | on-screen with **pie charts**; **View Timesheets**, **Download Timesheets (.csv)**, Print | Date; Show: *Assigned to [you] / Active / Active and deleted* jobs; Team member/Group; custom fields | job costing; totals by job/customer/team member |
| Payroll | **Wage Report** | spreadsheet | dates; group; team member | gross wages using pay rates (admin) |
| Payroll | **Payroll Hrs Summary by Team Member** | **CSV only** (columns fixed; includes **D/T Hours**) | dates; group | can't customize columns |
| Payroll | **Payroll by Day** | CSV | dates | |
| Payroll | **Payroll Totals** | CSV/XLSX | dates | |
| Payroll | **Individual Timesheets** | CSV | dates; includes location & job columns | |
| Logging & Auditing | **Applicable Large Employer (ALE)** | CSV | year | ACA hours |
| | **Approvals History** | CSV | ≤ 21 days (inferred) | who approved/unapproved when |
| | **Time Off Balances** | CSV | as of date | |
| | **System Log** | CSV | ≤ 90 days | account activity |
| | **Timesheet Log** | CSV | | timesheet history entries |
| Exports | **Job Export** | CSV | | |
| | **User Export** | CSV | | team members |
| | **Groups and Group Managers Export** | CSV | | |
| Tracking | **Job Costing by Team Member** | on-screen | | cost vs billable |
| | **GPS Points** | CSV/map | | location detail |
| | **Hours by Date / Team Member / Full Job / Group / Top-Level Job** | list or grid | | |
| Exceptions | **Less Than X Hours Worked on a Weekday** | on-screen | threshold | |
| | **Not Yet Approved or Submitted** | on-screen | | |
| | **Geofencing Timesheet Exceptions** | on-screen | Elite | clock in/out outside geofence |
| Custom (add-on) | **Punch Time Export**, **Manual Time Export** | CSV | | enterprise flavour |
| Add-on | **DCAA report** | PDF/CSV | | time/attendance audits |
| Add-on | **Mileage Tracking report** | **.xlsx** (tabs by timesheet/job/team member) | | Elite |
| Elite | **Project Estimates vs Actuals**, **Project Estimate Detail** | on-screen, CSV | project | |
| QBO | **Time by worker**, **Time by customer**, **Unbilled time** | on-screen, export | | |
| QBO | **Recent/Edited Time Activities** (Reports page) | on-screen | | audit |

### 8.2 Payroll Report on-screen layout (classic/QBO)

- **Header:** *Report Filters* (collapsed), *Report Exports*, **Show hour totals in** [Decimal|HH:MM], buttons **Run Report**, **Download ▾**, **Open as PDF**, printer.
- **Rows by team member:** `[+] Name | Regular | Overtime | Double Time (or "Overtime (1.5x)" etc.) | PTO | Total` (colour-coded: **regular = neutral, overtime = red, PTO = green/blue** (inferred)).
- Expanded: per-day rows; per-timesheet rows with ✎ edit; **+ Add timesheet** link (opens Timesheet Editor).
- Footer: grand totals; "Show only selected team members".
- QBO: dates + filters + *Show hour totals in* + **Run Report**; **Expand All**.
- Payroll Report *with advanced overtime (Pay Rate Engine)* replaces OT/DT columns with **per-multiplier columns (1.5x, 2x, … fixed rate)** (API `overtime_seconds`, `fixed_rate_seconds`).

### 8.3 Export headers

**Team-member import/export CSV (✔ verified):** `First Name, Last Name, User Name, Email, Employee #, Payroll ID, Hire Date, Group, Pay Rate (US $), Per, Salaried, Exempt, Manage their timesheets, Admin, Mobile time entry, Enabled, Who's Working, Phone #, Kiosk time entry, Timezone, Kiosk PIN, Active, View schedule (company, group, own), Manage schedule (company, group, own, none)`.

**Payroll by Day (CSV) (inferred from API payroll report + docs):** `Username/Employee ID, First Name, Last Name, Payroll ID, Group, Date, Regular Hours, OT Hours, DT Hours, PTO Hours, Total Hours` (fixed set; "D/T Hours" column verified by community answer).

**Payroll Totals (inferred):** `Employee, Payroll ID, Group, Start Date, End Date, Regular, Overtime, Double Time, PTO, Total Work, Pay Rate (admin), Gross (Wage Report)`.

**Individual Timesheets (CSV) (inferred):** `Timesheet ID, Username, First Name, Last Name, Payroll ID, Group, Date, Start, End, Hours, Jobcode/Customer, Service Item, Class, Billable, Notes, Location (device), Latitude, Longitude, Custom fields…, Status (Approved/Exported), Locked`.

**Itemized Total Time CSV (inferred):** `Job, Parent Job, Team Member, Date, Hours, Billable, Notes, Custom fields`.

**Approvals History (inferred):** `Date/Time, Actor, Action (Approved/Unapproved/Rejected/Submitted), Team Member, Date Range`.

**Time Off Balances CSV (inferred):** `Name, Time Off Code, Balance (hrs), Accrued YTD, Used YTD, Next Accrual, Policy`. (Bulk upload: `Username, Code, Hours`.)

**GPS Points (inferred):** `Timesheet ID, User, Time, Latitude, Longitude, Accuracy (m), Type (In/Out/Mid)`.

**Mileage (✔ file type .xlsx; headers inferred):** `Employee, Date, Job, Start Mileage, End Mileage, Miles, Method (GPS/Manual)`.

**Payroll item export to QBO/QBD (inferred):** `Date, Employee, Customer:Job, Service Item, Class, Payroll Item, Hours, Billable, Description (Notes)`.

### 8.4 Report behaviours & rules

- Reports allow selecting **individuals, groups, pay periods, custom dates**.
- **Payroll report:** user must have *View timesheet reports for all team members*; manager view limited to own group.
- Hours formats: **Decimal** (e.g., 7.5) or **HH:MM**; row-level HH:MM option at bottom: *Options → Display time in HH:MM*.
- **Report Exports are disabled** while unapproved time exists in the range (Fit Small Business) (inferred; not stated by Intuit).
- **Approvals report** is the only report requiring *Approve* permission (others need *View reports*).
- **Time off in payroll report:** PTO breakdown by code (API `pto_seconds` per code ID).
- **Logging & auditing** CSV downloads limited to 21 days (inferred) / System Log 90 days.
- Custom Report Builder only in **QBO Advanced**.

---

## 9. Business rules & edge cases

### 9.1 Overtime
- **Basic** (Company Settings → Payroll & Overtime): *weekly OT after N hours* (default 40), *daily OT after N* (8), *daily double-time after N* (12), *California rules* (OT after 8 daily, DT after 12, 7th-day rules) — selecting "California" overrides manual thresholds.
- **Order:** daily rules evaluated first, then weekly; overtime hours shown as OT or DT; **time off hours** count toward OT only if *Include time off* ticked (`pto_overtime`).
- **Advanced / Pay Rate Engine** (add-on): rule types **Day, Week, Pay Period, Holiday, Time of Day, Consecutive Days**; each rule has *Days/Date/Range*, *Threshold hours*, and either **Rate multiplier** (≥ **1.01×**; **1×** is ignored) or **Fixed rate** (e.g., +$1.50/hr). Settings are named, can be **assigned to groups/team members**, and one can be **Default Setting** for new users.
- **Conflict resolution:** only **one rule applies per timesheet**; once marked OT it's ignored by other rules; **highest multiplier/rate wins** for Daily/Consecutive/Time-of-Day/Holiday (evaluated on the day timesheet created); overtime applies to **regular time only** (not other OT, time off or breaks).
- **Per-worker overrides:** My Team → Overtime; QBO Assignments → Workers → View settings → *Use company level settings / Use custom rules for this worker*.
- **Midnight split** issue: kiosks/clock-ins auto-split shifts at midnight (turn off *Split timesheets at midnight* for overnight OT).
- **Mapping:** with payroll integration, each OT rule must map to a payroll item (PRE incompatible with integrations lacking payroll-item mapping — Gusto, ADP etc.).

### 9.2 Rounding
- **Add-on** (auto-on for QBO/Workforce-linked accounts, default nearest 1 minute): directions **Up / Down / Nearest**, increments **1, 3, 5, 6, 10, 15, 30 minutes**.
- Applies **only to punches** (clock in/out/switch jobs); **manual entries & edited hours stay exact**.
- Nearest example: 4:16 PM → 4:15 (nearest or down), 4:30 (up). 1:03 AM nearest-15 → **1:00 AM** (not 1:15).
- **Mid-shift display artifact:** rounding up the in-punch may show *negative/lower* live totals; settles at clock-out if both punches round the same direction.
- Intuit warning: don't round clock-in up and clock-out down (employer loses time) — rounding must be neutral; consult counsel.
- Only **admins** can set rounding; QBO settings area shows **Round clock-in times / Round clock-out times** (inferred).

### 9.3 Unapproved/approved edits & locking semantics
- Approving **locks everything up to the end date** (even earlier unapproved periods).
- Exporting locks; invoicing locks.
- **Unapprove** unlocks from present back to start date shown; **Unlock Exported Time** ≤ 90 days.
- Editing approved time impossible until unapproved; **edits by manager** are flagged **"Edited by Manager"**.
- QBO: approved timesheet opens read-only ("view mode"); unapproved opens edit; **Delete Record** only when unapproved.
- Manager "Approve" does **not** modify hours; "Approve All" ignores per-user flags.

### 9.4 Time off & accruals
- **Time-off code** = jobcode type **PTO** (paid) or unpaid; paid/unpaid **cannot be changed** after creation (inferred from help; "Cannot edit paid/unpaid after create").
- **Accrual methods:** **None**, **Manual**, **Yearly** (fixed hours granted), **Every Pay Period**, **Based on Hours Worked** (e.g., 1 hr per 30 worked).
- Policy options: **Max balance cap**, **Allow negative balance (min)**, **Use-it-or-lose-it** (reset date & carryover cap), **accrual start**: *hire date* vs *calendar year*, **"Accrue X days after pay period ends" (5 recommended)**, **Don't begin accruals until [N days/months]**, **anniversary reminder email monthly**, **Allow time off entries outside accrual year**.
- **Ledger:** per team member/code showing *Accrual / Use / Adjustment / Reset*; **bulk balance CSV** (Actions → Download Time Off Balances → edit → Upload New Balances).
- **Time-off in OT:** toggle.
- **Time off request flow** gating: **Approval required**; auto-approve for admins/managers/manage-timesheets users.
- **Partial days** and "**Starts at**" times for scheduled shifts.
- Accrual **test mode** (preview) (inferred from "preview accruals" copy).

### 9.5 Manual-entry restrictions
- Needs **Manage my timesheets** permission (or company-wide checkbox).
- Rounding doesn't apply; **fully editable by manager**; duplicates/overlaps blocked.
- **Past date limit** none (inferred); **future entries** blocked (inferred) except time off.
- **Submitted/approved/exported** periods block new/edit time.

### 9.6 Time zones
- Company tz sets payroll week boundaries; each timesheet stores `tz`/`tz_str` (e.g., `tsMT`); **per-user tz** (My Team → General) and **mobile auto tz** (setting) — timesheet displays in user's tz; reports use company tz (inferred).
- Daylight-saving shifts handled by `tz_str` (not UTC offset only).
- Schedule events carry timezone; shown in viewer's tz (inferred).

### 9.7 Offline behaviour
- Mobile: clock in/out, switch jobs, notes, breaks work offline; data synced when reconnected; **GPS points not recorded offline** (Timeero 2026) though Intuit says points are "still recorded" if phone stays on; mileage not computed offline.
- Kiosk: requires continuous internet (cannot punch offline) (inferred).
- Web: online only.

### 9.8 GPS / geofence rules
- Points only while **on the clock and not on break**; first point at clock-in = green, at clock-out = red, others blue; **cannot be edited**; ~15 s display delay; need device online to view; off-clock never accessible.
- **Interval** not published (captured at clock in/out, app open, job change, periodically).
- Geofence radius **100–1000 m**; **Always** location permission required for geofence prompts; reminders "arrive/leave"; ignoring prompts → **Geofencing Timesheet Exceptions**.
- **Remote clock-in** requires employee confirmation; **Reject** deletes timesheet.

### 9.9 Other edge rules
- **One active timesheet per user**.
- **Clock-out after override hours** (10) → can adjust back only (never forward).
- Job name length 64, short code unique; max jobs per company (`max_jobcodes` setting).
- **Custom fields:** classic **6 active**, QBO **12 active** (dropdown ≤ 100 items).
- **Kiosk PIN**: exactly 4 numeric digits.
- **Employee #** numeric, no leading 0 (else use Payroll ID).
- Billing: team members with access OFF are not billed; **admin counts included**.
- Time entry **cannot be changed on locked sheet**; deleted timesheets recorded in "timesheets_deleted" (API).
- Notifications: SMS+push → push only.
- Schedule: time off not synced to external calendars.
- DCAA add-on: enforces **timesheet signatures**, **mandatory reason for edits**, **audit trail**.

---

## 10. Integrations, import/export, API, mobile, kiosk

### 10.1 Accounting & payroll integrations
| Integration | Direction | Key behaviour |
|---|---|---|
| **QuickBooks Online (Time Activities)** | 2-way | import customers/service items/classes/employees/vendors; export approved time as Time Activities; **sync 1 min**; notes→Description |
| **QuickBooks Online Payroll / Workforce** | 2-way | **Payroll Item Mapping Tool** (by employee; overrides by customer/service item/class; employee-choice); approved time → payroll |
| **QuickBooks Desktop (Pro/Premier/Enterprise)** | 2-way via Web Connector | weekly timesheets; US 2021+ |
| **Gusto** | export | regular/OT/vacation/sick; completed periods |
| **ADP RUN** | export | Payroll ID matching; pay codes |
| **Paychex Flex / Square Payroll / Justworks / Namely (xlsx) / Xero / Reckon** | export/sync | |
| **Zapier / Power BI / Procore / Salesforce / simPRO / Karbon / Expensify** | various | marketing: "more than 50 apps" |
| **Cloud storage** | Dropbox / OneDrive / Google Drive | attachments |
| **QuickBooks Employee mapping:** Payroll ID = QBO Employee ID (e.g., AU "External Id": REG, OT 1.5X, OT 2X) | | |

### 10.2 Import/export
- **Team members:** Import (CSV/XLSX template, Import from software); **Export team member list** (active+archived); options **Send invitations** / **Skip password change** → **Import List**; view details → successes/errors; archive by typing **Archived** in Active.
- **Jobs:** Import jobs CSV (parent/child), export job list.
- **Time:** **Punch Time Import** (clock-in/out CSV) / **Manual Time Import**; export via **Report Exports**.
- **Time off:** bulk balance download/upload.
- **Schedule:** **Subscribe to Calendar** (iCal URL).
- **Payroll:** Payroll Totals / by Day / Individual Timesheets CSV; **IIF** export for older QBD (inferred; Intuit removed IIF in favor of Web Connector — not verified for 2026).
- **API:** `https://rest.tsheets.com/api/v1/…` OAuth 2.0 Bearer; resources: timesheets, timesheets_deleted, current_user, users, jobcodes, jobcode_assignments, groups, locations, geolocations, geofence_configs, schedule_events, schedule_calendars, reminders, notifications, time_off_requests (+entries/notes), projects, estimates, project_notes/activity_feed, custom_fields, custom_field_items, custom_field_item_filters, files, effective_settings, last_modified_timestamps, reports (current_totals, payroll, payroll_by_jobcode, project, project_estimate, project_estimate_detail); batch limit 50 schedule events; webhook-like "last_modified" polling.

### 10.3 Mobile app capabilities (App Store listing, 2026)
Employees: pay stubs/W-2s; clock in/out offline; PTO tracking; edit timesheets/manage job schedules; switch jobs, pause tracking, break; GPS; photos/updates in project activity feed (Elite).
Employers: approve/edit/delete timesheets; schedule by job or shift; see who's working and where; geofence reminders (Elite); create/modify schedules; push/text/email alerts if employees don't clock in as scheduled or approach OT; track vacation/sick/holiday accruals; day/week totals; oversee project productivity (Elite); real-time reports (PDF, CSV, online, HTML); integrates with QBO/QBD; protect against labor disputes with detailed time log.

### 10.4 Kiosk
(See §4.19.) Also *Time Clock Kiosk* **admin kiosk list** with device name, last active, auth code, **Remove**.

---

## 11. Terminology glossary & exact status/badge wording

| Term | Meaning |
|---|---|
| Team member | employee/contractor/user (Intuit's word; "Employee"/"Worker" in some UI) |
| Admin / Administrator, Payroll Manager, Custom, Worker | user types |
| Manager / Group manager / Group lead (QBO) | |
| Group | set of team members (one group each) — "Crew" in mobile |
| Customer / Job / Jobcode | work item ("Jobs" label renamed "Customers" when QBO-integrated) |
| Service item, Class | QBO classification fields |
| Billable / Billable rate | |
| Time Clock | punch widget |
| Timesheet | a time record |
| Manual Time Card | weekly grid entry |
| Time Slider | slider entry |
| Time Card Selector | add-on choosing tools |
| Who's Working | live status |
| Overtime / Double time / Pay Rate Engine | |
| Time off code (PTO) | paid/unpaid |
| Accrual | balance growth policy |
| Approvals add-on | enables submit & approve |
| Submitted / Approved / Unapproved / Rejected | statuses |
| Locked | cannot edit |
| Exported | sent to payroll/QBO (locked) |
| Unlock Exported Time | admin undo ≤ 90 days |
| Crew | group in mobile |
| Admin Crew | admin sees all in app |
| Company Code | join code for app sign-in |
| Kiosk PIN | 4-digit |
| Geofence | circular zone (100–1000 m) |
| Edited by Manager | audit badge |
| Currently working | checkbox on Add Time |
| Display by | QBO time entries view mode |
| In/Out via | Website / Automated / iOS or Android |
| Automated | system-created clock-in |
| Draft / Published | schedule shift states |
| Open shift / Unassigned | shift without person |

### Status/badge wording (exact where verified)
- **Timesheet:** **On the clock** (green dot), **On break** (orange dot), **Approved** (lock), **Unapproved**, **Submitted**, **Rejected**, **Edited by Manager**, **Locked**, **Exported**.
- **Approvals report status filter:** `Unapproved / Submitted / Approved`.
- **Time-off request:** **Pending / Approved / Denied / Canceled**.
- **Project:** **Not started / In progress / Complete**.
- **Shift:** **Draft** (white) / **Published** (coloured); **On the clock** (green dot) / **On a break** (orange dot).
- **Remote clock-in:** **Confirm / Reject**.
- **Trial banner:** "Your free trial ends in N days" (inferred).
- **Buttons:** **Clock In / Clock Out / Switch / Take a Break / End Break / Add Time / Edit Time / View Log / Delete Time / Approve / Unapprove / Reject / Reject & Send / Approve All / Run Report / Download / Open as PDF / Save / Save Timesheet / Add Day / Send request / Subscribe to Calendar / Copy Link / Publish / Install / Uninstall / Authorize / Connect to QuickBooks / Export All Approved Time / Unlock Exported Time / Import List / Add team members / Add Group / + Add / Close**.
- **Mobile alerts:** "**You're clocked in**", "**You've arrived at [job]**", "**Time to clock out**" (inferred).

---

## 12. Numbered feature checklist

Format: `Q-nnn  Feature — detail [plan][platform][priority]`. Plan: **All** (Premium+Elite), **Elite**, **WF** (Workforce bundle). Platform: **C** classic web, **Q** new QBO Time web, **M** mobile app, **K** kiosk, **API**. Priority: **core** (needed for the timesheet workflow demo), **secondary**, **edge**.

### 12.1 Shell, navigation, branding
- Q-001 App shell with left vertical menu + floating draggable windows (classic skin) [All][C][secondary]
- Q-002 QBO-style left nav with All apps → Time tab bar (Overview, Time entries, Approvals, Schedule, Assignments, Time team, Time off, Time reports) [All][Q][core]
- Q-003 QuickBooks green (#2CA01C) logo/brand mark and action blue (#0077C5) primary buttons [All][C/Q][core]
- Q-004 Avenir Next for Intuit typography (fallback Nunito Sans/Helvetica) [All][all][secondary]
- Q-005 Top-right integration dropdown "QuickBooks ▼" (Launch QuickBooks, Import, Export All Approved Time, Preferences, View Sync Log, Unlock Exported Time) [All][C][core]
- Q-006 Profile/avatar menu (Profile, Notifications, Billing and Subscription, Sign out) [All][C/Q][core]
- Q-007 Company logo on header (transparent PNG 150×50) [All][C][edge]
- Q-008 "Go to classic QuickBooks Time" migration link/banner [All][Q][secondary]
- Q-009 Plan/trial banner (30-day free trial, days left, upgrade to Elite) [All][C/Q][secondary]
- Q-010 Role-aware menu (Employee sees Time Clock/Time Entries/Time Off/Schedule only; admin sees all) [All][C/Q][core]
- Q-011 Mobile bottom-tab app shell (Overview, Track Time, Schedule, Time Off, More) [All][M][core]
- Q-012 Kiosk full-screen shell with team tiles, PIN pad [All][K][core]
- Q-013 Workforce web home (balances, Add request) [All][web][secondary]
- Q-014 Windows can't be resized; multiple stack (classic behaviour) [All][C][edge]

### 12.2 Time Clock
- Q-015 Time Clock pop-up with Current / Day / Week timers [All][C][core]
- Q-016 Green Clock In button; turns red Clock Out; panel turns green [All][C/M][core]
- Q-017 Job/Customer picker (hierarchical, favourites, nearby) [All][C/M/K][core]
- Q-018 Service item and Class pickers when QBO-integrated [All][C/Q/M][core]
- Q-019 Billable toggle and billable rate [All][C/Q/M][core]
- Q-020 Custom field pickers (text/number/dropdown) with required validation [All][C/Q/M][core]
- Q-021 Notes field on clock in/out and mid-shift [All][C/M/K][core]
- Q-022 Switch job without clocking out [All][C/M/K][core]
- Q-023 Take a Break / End Break [All][C/M/K][core]
- Q-024 Photo attachment on timesheet [All][C/M][secondary]
- Q-025 Signature capture at clock-out (Elite, mobile) [Elite][M][secondary]
- Q-026 Sign out after clock in/out (web only) [All][C][edge]
- Q-027 Remote clock-in by manager + employee Confirm/Reject [All][M/C][secondary]
- Q-028 Offline clocking with queued sync [All][M][core]
- Q-029 Clock-out adjustment after override hours (default 10) [All][C/M][secondary]
- Q-030 Location capture with permission prompt (Always/While using) [All][M][secondary]
- Q-031 Auto clock-out when location services disabled while required [All][M][edge]
- Q-032 Only one active timesheet per user [All][all][core]
- Q-033 Clock in from scheduled shift (web click shift; mobile Overview card) [All][C/M][secondary]
- Q-034 Time Clock label / Job label customization [All][C][edge]

### 12.3 Timesheet views & entry
- Q-035 Timesheets window with My/All toggle [All][C][core]
- Q-036 Date selector: Today, Day, Week, Month, Year, Pay Period, calendar picker [All][C][core]
- Q-037 Team member search/switch [All][C/Q][core]
- Q-038 + Add Time modal (In/Out or Duration) [All][C][core]
- Q-039 "Currently working" checkbox on Add Time [All][C][core]
- Q-040 Column chooser (⚙) max 6 incl. custom fields, Wrap text [All][C][core]
- Q-041 Columns: Name, Time, Hours, Billable, Customer, Service, Class, Location, Billable Rate, Status, Notes, Attachments, Flags, Miles [All][C/Q][core]
- Q-042 In/Out via: Website / Automated / iOS or Android / Kiosk [All][C/Q][core]
- Q-043 Row actions: Edit Time, View Log, Delete Time (hidden when locked) [All][C][core]
- Q-044 Timesheet Log/History modal (who/what/when, red name for manager edits) [All][C/Q][core]
- Q-045 "Edited by Manager" badge [All][C][core]
- Q-046 Lock icon on approved/exported time [All][C/Q][core]
- Q-047 Map icon / display map showing GPS points [All][C/Q/M][secondary]
- Q-048 Manual Time Card weekly grid (type 8.5 or 8:30) [All][C][core]
- Q-049 Manual Time Card notes with red triangle indicator [All][C][secondary]
- Q-050 Copy Previous Week's Jobs / Timesheet actions [All][C][secondary]
- Q-051 Display time in HH:MM option [All][C][secondary]
- Q-052 Switch User on Manual Time Card (managers) [All][C][core]
- Q-053 Time Slider entry tool [All][C][edge]
- Q-054 Time Card Selector add-on (enable tools + default tool) [All][C][secondary]
- Q-055 QBO Time entries: Display by Date/Customer/All Team members/Employees/Contractors [All][Q][core]
- Q-056 QBO Date range dropdown + Custom [All][Q][core]
- Q-057 QBO Add time ▼: Single time entry, Weekly time entry, Break, Time clock [All][Q][core]
- Q-058 QBO hours format toggle (1h 30 mins / 1:30 / 1.50) [All][Q][secondary]
- Q-059 QBO unapproved opens edit; approved opens view; Delete Record only if unapproved [All][Q][core]
- Q-060 Mobile Timesheets list (My/All) with daily timesheet detail [All][M][core]
- Q-061 Mobile Add timesheet (past time) [All][M][core]
- Q-062 Attach files to timesheets (up to 8?) [All][C/M][edge]
- Q-063 Notes required option [All][C/Q][edge]
- Q-064 Break rows as separate timesheets with paid/unpaid types [All][C/Q][secondary]
- Q-065 Overtime rows shown separately/red in reports and approvals [All][C/Q][core]
- Q-066 Geofence flag in timesheet columns [Elite][C/M][secondary]
- Q-067 Mileage Miles column / auto-calc [Elite][C/M][edge]
- Q-068 Weekly time entry (QBO) grid [All][Q][core]

### 12.4 Approvals, submission, locking
- Q-069 Approvals add-on install enables submit + approve + reminders [All][C][core]
- Q-070 Employee "Submit" prompt/modal with custom message [All][C/M/K][core]
- Q-071 Approvals report with Report Filters (dates, group/team member, hour format) [All][C][core]
- Q-072 Status filter Unapproved / Submitted / Approved [All][C/Q][core]
- Q-073 Approve (per member) / Approve All / Approve Selected [All][C/Q/M][core]
- Q-074 Unapprove per member [All][C/Q/M][core]
- Q-075 Reject with required reason and "Reject & Send" message to employee [All][C/M][core]
- Q-076 Approve locks all time through report end date; warning text [All][all][core]
- Q-077 Unapprove unlocks back to range start; "Unapprove and unlock time" [All][all][core]
- Q-078 Expand row to review timesheets; edit/add/delete inline during review [All][C/Q/M][core]
- Q-079 Overtime highlighted red in approval rows [All][C][secondary]
- Q-080 Approver notifications/reminders (Notifications tab in Approvals add-on) [All][C][secondary]
- Q-081 Approve from mobile (More → Approve time; More filters) [All][M][core]
- Q-082 + Create → Review time (QBO Approve Time window) [All][Q][secondary]
- Q-083 Export Approved Time button post-approval [All][C][core]
- Q-084 Unlock Exported Time (≤ 90 days) [All][C][secondary]
- Q-085 Group manager can approve only own group [All][all][core]
- Q-086 Not-yet-approved/submitted exception report [All][C][secondary]
- Q-087 Timesheet signatures (Elite) [Elite][M][secondary]
- Q-088 DCAA mode (signatures, reason for edits, audit trail) [All][C][edge]
- Q-089 Approval history log (who/when) [All][C][secondary]
- Q-090 Rejected time returns to employee for resubmission [All][C/M][core]

### 12.5 Who's Working & Schedule
- Q-091 Who's Working list with green (in) / orange (break) dots [All][C/M/Q][core]
- Q-092 Who's Working map with GPS pins [All][C/M][core]
- Q-093 Who's Working permission toggle [All][C][secondary]
- Q-094 Schedule window: Day/Week/Month, View by Team members or Jobs [All][C/Q][core]
- Q-095 Add Shift editor (team member, job, start/end, notes, colour, repeat, location) [All][C/Q][core]
- Q-096 Open (unassigned) shifts [All][C/Q][secondary]
- Q-097 Draft vs Published; Publish button [All][C/Q][core]
- Q-098 24-colour shift palette [All][C/Q][secondary]
- Q-099 Copy Previous Week; Save/Apply Template [All][C/Q][secondary]
- Q-100 Recurring shifts (daily/weekly/monthly + end) [All][C/Q][secondary]
- Q-101 Daily/weekly hour totals in headings/left column (admins/managers only) [All][C/Q][secondary]
- Q-102 Subscribe to Calendar (iCal URL to Google/Apple/Outlook) [All][C/Q][secondary]
- Q-103 Schedule permissions View (own/group/company) & Manage (none/own/group/company) [All][C/Q][core]
- Q-104 Schedule notifications (published/changed/removed/reminder) [All][C][secondary]
- Q-105 Missed shift / late clock-in alerts [All][C/M][secondary]
- Q-106 Time off shown in schedule (approved only; not synced externally) [All][C/Q][edge]
- Q-107 Mobile schedule agenda + search [All][M][secondary]
- Q-108 Shift claim by employee [All][C][edge]
- Q-109 Schedule print [All][C][edge]
- Q-110 Schedule custom fields [All][C][edge]

### 12.6 Time Off
- Q-111 Time Off window (requests, balances) [All][C/Q][core]
- Q-112 Add Time Off modal (code, days, hours, note) with Add Day [All][C/M/web][core]
- Q-113 Request statuses Pending/Approved/Denied/Canceled [All][all][core]
- Q-114 Approval required toggle; auto-approve for admins/managers [All][C][core]
- Q-115 Approved request creates timesheet [All][C][core]
- Q-116 Time off codes (paid/unpaid) via Time Off Codes add-on [All][C][core]
- Q-117 Accrual methods: None, Manual, Yearly, Every Pay Period, Based on Hours Worked [All][C][secondary]
- Q-118 Max balance, negative balance, use-it-or-lose-it [All][C][secondary]
- Q-119 Accrual ledger/balance view [All][C/M][secondary]
- Q-120 Bulk balance CSV download/upload [All][C][edge]
- Q-121 Time-off notifications to admins/managers/team (Web/Mobile/Email) [All][C][secondary]
- Q-122 Manager approval of time off on web only (mobile can't) [All][C/M][edge]
- Q-123 Workforce web "Add request" + Cancel [WF][web][secondary]
- Q-124 Time off balances on mobile Overview [All][M][secondary]
- Q-125 Time off counted/not counted in overtime toggle [All][C][edge]
- Q-126 Anniversary/hire-date accrual options [All][C][edge]
- Q-127 Company setting: which days requests allowed [All][C][edge]

### 12.7 Jobs, Customers, Projects
- Q-128 Jobs/Customers window with hierarchy, Active/Inactive [All][C][core]
- Q-129 Job fields (name ≤64, short code, billable, rate, assigned to) [All][C][core]
- Q-130 Assign customers per team member (parent/child) [All][C][core]
- Q-131 Rename "Jobs" → "Customers" label [All][C][edge]
- Q-132 Import/export jobs CSV [All][C][secondary]
- Q-133 Job types: Regular / PTO / Paid break / Unpaid break [All][API/C][secondary]
- Q-134 Job address + geofence radius (100–1000 m) [Elite][C][secondary]
- Q-135 QBO customer/service item/class sync (1-minute) [All][C/Q][core]
- Q-136 Projects list (status, estimate used) [Elite][C/Q][secondary]
- Q-137 Add Project wizard (customer, dates, description, location, estimate) [Elite][C][secondary]
- Q-138 Estimate by hours/tasks/service items; locked type after save [Elite][C/Q][secondary]
- Q-139 Project activity feed + posts with @mentions & photos [Elite][C/M][secondary]
- Q-140 Project permissions Off/View/Create-Edit [Elite][C][edge]
- Q-141 Estimates vs actuals reports [Elite][C/Q][secondary]
- Q-142 Customers filter "Assigned to you / Active / Active and deleted" in reports [All][C][edge]

### 12.8 People, Groups, Permissions
- Q-143 My Team list with search, Active/Archived filter [All][C][core]
- Q-144 Add team members (individual, import software, CSV, share code) [All][C][core]
- Q-145 Team member detail tabs (General, Permissions, Customers, Custom Fields, Time Off, Overtime, Location, Notifications) [All][C][core]
- Q-146 Kiosk PIN 4 digits [All][C/K][core]
- Q-147 Pay info visible to admins only [All][C][core]
- Q-148 Employee #/Payroll ID rules [All][C][secondary]
- Q-149 CSV team member import with 24 headers [All][C][secondary]
- Q-150 Invitations (Send invitations, Skip password change) [All][C][secondary]
- Q-151 Groups and Managers (add/edit group, assign members, add managers) [All][C/Q][core]
- Q-152 One group per member; manager of many groups [All][C][core]
- Q-153 User types Admin/Payroll Manager/Custom/Worker [All][C][core]
- Q-154 Permission checkboxes (see §7) [All][C][core]
- Q-155 Mobile-only / Kiosk-only workers [All][C][secondary]
- Q-156 Archive team member [All][C][core]
- Q-157 QBO "Track time only" user role [All][Q][secondary]
- Q-158 Access ON/OFF drives billing [All][C][edge]
- Q-159 Individual overtime rules override [All][C/Q][secondary]
- Q-160 Individual notification overrides [All][C][secondary]
- Q-161 Crew view in mobile; Show Admin Crew [All][M][secondary]

### 12.9 Company Settings & add-ons
- Q-162 Company Settings: Date & Time (tz, week start, formats) [All][C/Q][core]
- Q-163 Time Entry tab checkboxes (see §4.14.C) [All][C/Q][core]
- Q-164 Clock-out override hours (10) + notify managers/admins [All][C/Q][secondary]
- Q-165 Hide hours worked from team members [All][C][edge]
- Q-166 Split timesheets at midnight [All][C][edge]
- Q-167 Payroll & Overtime: pay schedule options [All][C/Q][core]
- Q-168 Overtime basic (weekly 40/daily 8/DT 12/California) [All][C/Q][core]
- Q-169 Pay Rate Engine rule types Day/Week/Pay Period/Holiday/Time of Day/Consecutive Days [All][C][secondary]
- Q-170 Rate multiplier ≥1.01× or fixed rate; highest wins; one rule per timesheet [All][C][edge]
- Q-171 Timesheet Rounding add-on (Up/Down/Nearest; 1,3,5,6,10,15,30) [All][C/Q][secondary]
- Q-172 Rounding punches only, not manual [All][C/Q][edge]
- Q-173 Breaks add-on (Manual/Auto; length; paid/unpaid; frequency; days; place) [All][C/Q][secondary]
- Q-174 Custom Fields add-on (text/number/dropdown; limits) [All][C/Q][secondary]
- Q-175 Overtime Alerts add-on [All][C][secondary]
- Q-176 Feature Add-ons / Manage Add-ons install/uninstall [All][C][core]
- Q-177 Notifications settings (clock-in/out reminders time/days/method) [All][C/Q][core]
- Q-178 Location tracking Required/Optional/Off [All][C/Q][secondary]
- Q-179 Geofencing config & notifications [Elite][C/M][secondary]
- Q-180 Mileage Tracking [Elite][C/M][edge]
- Q-181 Authorization (computers/IP) [All][C][edge]
- Q-182 System Log [All][C][edge]
- Q-183 Billing/plan (Upgrade your plan) [All][C][secondary]
- Q-184 QBO Account & settings → Time tab with ✎ section editing [All][Q][core]
- Q-185 Invoicing add-on [All][C][edge]

### 12.10 Reports & exports
- Q-186 Payroll Report with Report Filters / Run Report [All][C/Q][core]
- Q-187 Expand All / + per member / daily details [All][C/Q][core]
- Q-188 Show hour totals Decimal/HH:MM [All][C/Q][core]
- Q-189 Add timesheet from report [All][C/Q][secondary]
- Q-190 Download: Payroll Totals, Payroll by Day (CSV), Individual Timesheets (CSV) [All][C/Q][core]
- Q-191 Open as PDF; print [All][C/Q][core]
- Q-192 Itemized Total Time with pie charts [All][C][secondary]
- Q-193 Time by worker / customer / Unbilled time (QBO) [All][Q][secondary]
- Q-194 Wage Report [All][C][edge]
- Q-195 Payroll Hrs Summary by Team Member (CSV with D/T Hours) [All][C][edge]
- Q-196 Time Off Balances report [All][C][secondary]
- Q-197 Approvals History [All][C][secondary]
- Q-198 System Log / Timesheet Log CSV [All][C][edge]
- Q-199 Exceptions: Less than X hours; Not yet approved; Geofencing exceptions [All/Elite][C][secondary]
- Q-200 GPS Points report [All][C][edge]
- Q-201 Job Costing by Team Member [All][C][edge]
- Q-202 Hours by Date/Team Member/Full Job/Group/Top-Level Job [All][C][edge]
- Q-203 Mileage report .xlsx [Elite][C][edge]
- Q-204 ALE report [All][C][edge]
- Q-205 Job/User/Groups exports [All][C][edge]
- Q-206 Punch Time Export / Manual Time Export [All][C][edge]
- Q-207 Report filter by group/team member [All][C/Q][core]

### 12.11 Integrations
- Q-208 Connect to QuickBooks Online (authorize, import) [All][C][core]
- Q-209 Export All Approved Time / auto sync / View Sync Log [All][C][core]
- Q-210 Payroll Item Mapping Tool (employee; overrides by customer/service item/class) [All][C][secondary]
- Q-211 Let employees choose payroll items [All][C][edge]
- Q-212 QuickBooks Desktop via Web Connector [All][C][edge]
- Q-213 Gusto export (completed periods; Approve All; regular/OT/vacation/sick) [All][C][edge]
- Q-214 ADP RUN export / Payroll ID [All][C][edge]
- Q-215 Other payroll/accounting connectors (Paychex, Square, Xero, Namely, Justworks) [All][C][edge]
- Q-216 REST API (OAuth 2) [All][API][edge]
- Q-217 Sync error "Fix This" and Exclude user [All][C][edge]
- Q-218 Closing-date/6200 error handling [All][C][edge]

### 12.12 Kiosk
- Q-219 Add Device / authorization code [All][K][core]
- Q-220 Kiosk PIN pad; first-time PIN set; Text Me a Code [All][K][core]
- Q-221 Photo capture; facial recognition [All][K][secondary]
- Q-222 Kiosk preferences (name, member limit, require photo, language, record location, show list, show status, inactivity) [All][K][core]
- Q-223 Status dots (green in / orange break) [All][K][core]
- Q-224 Clock in/out, break, switch, submit on kiosk [All][K][core]
- Q-225 Kiosk-only worker (no sign-in) [All][K][secondary]

### 12.13 Mobile
- Q-226 Overview with reorderable sections [All][M][secondary]
- Q-227 Hours by Team Member for managers [All][M][secondary]
- Q-228 Time Clock screen (Clock In/Out/Switch/Break/Notes/Photo) [All][M][core]
- Q-229 Crew management / remote punches [All][M][secondary]
- Q-230 Pay stubs/W-2s [WF][M][edge]
- Q-231 Notification settings in app [All][M][secondary]
- Q-232 Sign-in via Company Code/QR [All][M][secondary]
- Q-233 Sync button/profile [All][M][edge]
- Q-234 Projects list/posts [Elite][M][secondary]
- Q-235 Geofence arrive/leave prompts [Elite][M][secondary]

### 12.14 Rules & automation
- Q-236 Overtime computed daily then weekly [All][all][core]
- Q-237 Auto-break deduction at clock-out [All][all][secondary]
- Q-238 Clock-in/out reminders sent by time/day [All][all][secondary]
- Q-239 Rounding on punches only [All][all][edge]
- Q-240 Locked periods block edits [All][all][core]
- Q-241 Time zone per user/company [All][all][edge]
- Q-242 GPS only while clocked in [All][M][secondary]
- Q-243 Manager-edit audit trail [All][all][core]
- Q-244 Notification de-duplication SMS/push [All][all][edge]
- Q-245 Billing seats based on access [All][all][edge]
- Q-246 Time Off creates timesheets & balance changes [All][all][core]
- Q-247 Midnight timesheet split [All][all][edge]
- Q-248 Auto clock-in after auto-ended break ("Automated") [All][all][edge]
- Q-249 Payroll export blocked/locked after export [All][all][core]
- Q-250 Unlock exported time window 90 days [All][all][edge]
- Q-251 AI timesheet upload (new QBO Time) [All][Q][secondary]
- Q-252 Approved time locks earlier unapproved periods [All][all][core]
- Q-253 Reject only on submitted or previously approved-then-unapproved time [All][all][edge]
- Q-254 "Hide hours worked" for salaried staff [All][all][edge]
- Q-255 Team members see only assigned customers [All][all][core]
- Q-256 Required fields enforced at clock out ("Save and clock out") [All][M][secondary]
- Q-257 Delete confirmation for timesheets [All][all][core]
- Q-258 Attachments on projects posts up to 8 [Elite][C/M][edge]
- Q-259 View mode vs edit mode for approved/unapproved [All][Q][core]
- Q-260 Batch edit/bulk approve confirmation dialog [All][C/Q][core]
- Q-261 Payroll Manager default role [All][C][secondary]
- Q-262 Admin pay-rate privacy [All][C][core]
- Q-263 Overtime alerts to employee/manager/admin via push/SMS/email [All][C/M][secondary]
- Q-264 Missed clock-out alert/prompts [All][C/M][secondary]
- Q-265 Mobile offline GPS caveat [All][M][edge]
- Q-266 Geofence exception flags in timesheet and report [Elite][C][edge]
- Q-267 Pending vs approved time-off visibility in schedule [All][C][edge]
- Q-268 Search in schedule ("morning shift", "on call") [All][M][edge]
- Q-269 Weekly summary banner and "Hours today" overview [All][M][secondary]
- Q-270 Daily totals footer row (Reg/OT/PTO) [All][C/Q][secondary]
- Q-271 HH:MM vs decimal global preference [All][all][secondary]
- Q-272 Printable timesheet/report view [All][all][secondary]
- Q-273 Print/PDF with company logo [All][C][edge]
- Q-274 In-app help links & phone support [All][all][edge]
- Q-275 Subscription/upgrade modal [All][C/Q][edge]
- Q-276 Sample "what's new" product-update banner [All][Q][edge]
- Q-277 Keyboard-friendly time entry (8.5, 8:30, 1h 30m parsing) [All][C/Q][secondary]
- Q-278 Date range quick pick (This week, Last week, This pay period, Last pay period) [All][Q][core]
- Q-279 Overlap/duplicate punch validation [All][all][core]
- Q-280 Future-time prevention (inferred) [All][all][secondary]
- Q-281 Breaks counted/not counted in totals [All][all][core]
- Q-282 Job picker "(no job)" placeholder [All][C][secondary]
- Q-283 Show/hide columns persistence per user [All][C/Q][edge]
- Q-284 Sorting by name/date/hours (inferred) [All][C/Q][secondary]
- Q-285 Pagination/infinite list of timesheets (inferred) [All][Q][secondary]
- Q-286 Empty states (no timesheets, no time off, no shifts) (inferred) [All][all][secondary]
- Q-287 Toast/confirm patterns ("Saved", "Approved", "Request sent") (inferred) [All][all][secondary]
- Q-288 Error banners (locked, overlap, required field) [All][all][core]
- Q-289 Responsive layout for tablets (kiosk) [All][K][secondary]
- Q-290 Dark-mode support (QBO dark mode exists in QBDS; Time unverified) [All][Q][edge]

---

## 13. Sample-data suggestions & iconic UI strings

### 13.1 Company profile (field-service/contractor)
**"Tinker Field Services LLC"** (fictional) — landscaping + irrigation + light HVAC; 38 employees, 4 crews, bi-weekly payroll (Sun–Sat), QBO + QuickBooks Workforce Premium integration; Elite features partially enabled.

- **Groups:** Crew A (Landscaping), Crew B (Irrigation), HVAC Service, Office/Admin. Managers: *Dana Ruiz* (Crew A), *Mike Okafor* (Crew B + HVAC), *Priya Shah* (Office, also Payroll Manager).
- **Admin:** *Alex Rivera* (Owner).
- **Employees (examples):** Jordan Lee (Foreman, $28.50/h, exempt N), Sam Patel (Irrigation Tech, $24/h), Maria Gomez (Landscaper, $19.75/h), Chris Nolan (HVAC Tech, $31/h), Taylor Brooks (Office, salaried $52,000/yr, exempt Y), Jamal Carter (kiosk-only seasonal), Ellie Wong (mobile-only part-time).
- **Customers (parent → child jobs):**
  - Smith Residence → *Lawn Maintenance*, *Spring Cleanup*
  - Harbor View Condos HOA → *Irrigation Repair*, *Tree Trimming*, *Seasonal Planting*
  - Riverside Dental → *HVAC Maintenance*, *Emergency Call-out*
  - Oakwood Elementary → *Athletic Field Mowing*, *Playground Mulch*
  - Internal → *Shop Time*, *Training*, *Travel (non-billable)*
- **Service items (QBO):** Mowing, Irrigation Repair, Tree Trimming, HVAC Maintenance, Emergency Call-out, Installation Labor.
- **Classes:** Residential, Commercial, Municipal, Internal.
- **Custom fields:** *Equipment* (dropdown: Zero-turn Mower, Skid Steer, Mini Excavator, Service Truck #3, Trencher), *Work Type* (Regular, Emergency, Warranty), *Miles* (number), *Job Ticket #* (text).
- **Time-off codes:** Vacation (paid, yearly 80 h accrual), Sick (paid, 1 h per 30 worked, max 40), Holiday (paid), Jury Duty (unpaid), Bereavement (paid, manual).
- **Breaks:** Lunch (30 min unpaid, auto after 6 h on shifts > 6 h), Rest (15 min paid, manual).
- **Overtime:** weekly 40, daily 8 with California off; PRE rule: Saturday 1.25×, Holiday 2×, After 8 PM +$2.00/h.
- **Locations/Geofences (Elite):** Harbor View Condos (350 m), Riverside Dental (150 m), Shop (200 m).
- **Pay periods:** Biweekly ending Saturday; sample period 11/29/2026–12/12/2026.
- **Sample timesheet set:** Jordan Lee Mon 6:58 AM–11:32 AM @ Harbor View/Irrigation Repair (Billable $65/h, Equipment: Skid Steer), 11:32–12:02 Unpaid break (auto), 12:02–3:31 PM @ Smith Residence/Lawn Maintenance; manager-edited entry (Sam Patel clock-out edited 4:12 PM → 3:45 PM "Edited by Manager"); overtime day (Chris Nolan 7:00 AM–7:15 PM with 9:00 PM emergency call-out split); manual entry (Maria Gomez 8.5 h Tuesday); time off (Taylor Brooks Vacation 12/24 8 h Pending).
- **Approvals states:** pay period 11/15–11/28 **Approved & locked**; 11/29–12/12 **Unapproved / Submitted** mix; one **Rejected** with reason "Missing lunch break" (Maria).
- **Edge cases to seed:** missed clock-out (11 h open sheet), overlapping punch error, clock-out adjusted back after 10 h, geofence exception (clocked in 600 m away), rounding (15-min up) showing live total mismatch, remote clock-in awaiting confirmation, overnight shift with Split-at-midnight off.

### 13.2 Iconic UI strings (verbatim where verified)
- "**Clock In**", "**Clock Out**", "**Switch**", "**Take a Break**", "**Current / Day / Week**"
- "**Add Time**", "**Currently working**", "**Edit Time**", "**View Log**", "**Delete Time**"
- "**Edited by Manager**", "**Automated**", "**QuickBooks Time Web**" (location label for web punches), "**display map**"
- "**Approve and lock time**" / "**Unapprove and unlock time**" (QBO), "**Approve All**", "**Reject & Send**", "**Send message to [name]**"
- "**Export All Approved Time**", "**Unlock Exported Time**", "**View Sync Log**", "**Payroll Item Mapping Tool**", "**Allow overrides by**"
- "**Show hour totals in** Decimal | HH:MM", "**Run Report**", "**Expand All**", "**Open as PDF**", "**Report Exports**", "**Payroll Totals / Payroll by Day (CSV) / Individual Timesheets (CSV)**"
- "**Allow team members to manage their own timesheets**", "**Allow team members to track time on the mobile app**", "**Allow team members to adjust clock-out time**", "**Clock-out override hours**", "**Hide hours worked from team members**", "**Split timesheets at midnight**"
- "**Send clock-in reminder at**", "**Send clock-out reminder at**", "**Days of week clock-in/out reminders are sent**", "**Notify when clock-in/out time is adjusted**", "**Notify when notes are added or edited**"
- "**Feature Add-ons → Manage Add-ons → Install**"
- "**Groups and Managers**", "**+ Add**", "**Remove this manager**"
- "**Add team members → Import from software → Spreadsheet (.csv) → Download our spreadsheet template → Import List**"
- "**Track time only**" (QBO user role), "**Take me there**" (help links), "**Time off request**", "**Add Day**", "**Subscribe to Calendar → Copy Link**"
- Marketing lines: "Track employee time, jobs, and GPS", "Get your team on the same page — and the same schedule.", "Track on-site attendance", "Time tracking built to scale with your business".
- Legal micro-copy: "Location is only tracked while team members are clocked in. GPS data received when employees are off the clock or on break will never be accessible by employers."

---

## 14. Source URLs consulted (what each yielded)

**Intuit product/pricing (2026):**
1. https://quickbooks.intuit.com/time-tracking/ — brand claims, product pillars, 30-day trial.
2. https://quickbooks.intuit.com/time-tracking/pricing/ — Premium $20+$10, Elite $40+$12, feature bullets, promos.
3. https://quickbooks.intuit.com/time-tracking/timesheets/ — timesheet marketing: online timesheets, approvals, payroll sync.
4. https://quickbooks.intuit.com/time-tracking/kiosk/ — kiosk marketing (photo, PIN, facial recognition).
5. https://quickbooks.intuit.com/time-tracking/employee-scheduling/ — scheduling features.
6. https://quickbooks.intuit.com/time-tracking/mobile/ and /ca/time-tracking/mobile/ — mobile GPS/offline FAQs.
7. https://quickbooks.intuit.com/time-tracking/resources/gps-tracking-faq/ — GPS FAQ.
8. "QuickBooks Time Elite – Collaboration & Time Tracking" product page (Intuit; exact URL not retained) — Elite features, Workforce Elite $134/+$17.
9. https://quickbooks.intuit.com/time-tracking/time-overview/ — time overview marketing.
10. https://quickbooks.intuit.com/r/product-update/workforce-app/ — rename to QuickBooks Workforce (2023).
11. Product update blog (Aug 20, 2026) — classic → QBO Time migration.
12. https://digitalasset.intuit.com/…/QuickBooks-Brand-Guidelines-for-ProAdvisors-10-2023.pdf — #2CA01C green and logo rules.
13. https://apps.apple.com/us/app/quickbooks-workforce/id864076487 — App Store capabilities, size, ratings.

**Intuit Learn & Support (updated 2026):**
14. Get started with QuickBooks Time (admin) — onboarding checklist.
15. Update company settings for QuickBooks Time — Time Entry/Time Off/Notifications option names.
16. Choose how your team members can track time — permission toggles, Time Card Selector.
17. Install and uninstall add-ons — add-on list.
18. Set up timesheet submission and approvals — Approvals add-on tabs.
19. Approve, unapprove, reject timesheets (+ Workforce mobile article) — flow and lock semantics.
20. Track and manage your team's time in QuickBooks Time web — Add Time / Manual Time Card.
21. Enter your hours without clocking in — Manual Time Card steps.
22. View QuickBooks Time timesheets — QBO + classic timesheet views.
23. Turn on and set up time tracking in QBO — Overview/SET UP TASKS, Time tab sections.
24. Set clock in and out reminders — notification options.
25. Manage schedule notifications and permissions — schedule settings, dot colours.
26. View your schedule in another calendar system — Subscribe to Calendar.
27. Set up and Manage Time Off — Time Off settings, notifications.
28. https://quickbooks.intuit.com/learn-support/en-us/help-article/paid-time/set-configure-time-accruals-quickbooks-time/L8iHE6gYe_US_en_US — accrual methods, caps, use-it-or-lose-it, CSV balances.
29. Add and manage groups and managers — group rules, manager permissions, Crew.
30. Manage team member settings and permissions — tabs, user types, permissions.
31. Import and update team members using CSV — full header list.
32. Add and manage team members — add/archive flows.
33. Map QuickBooks Workforce items — payroll item mapping.
34. Integrate QuickBooks Time and QuickBooks Online (AU variant) — Payroll ID/External ID setup.
35. Run and use the payroll report — report steps, formats.
36. Use QuickBooks Time GPS tracking (admin) and Understand QuickBooks Workforce GPS — GPS rules, colours, remote clock-in.
37. https://quickbooks.intuit.com/learn-support/en-us/help-article/feature-preferences/get-started-quickbooks-time-kiosk/L8XIEnjlt_US_en_US — kiosk PIN, photo, preferences, requirements.
38. Advanced overtime / Pay Rate Engine / Overtime tricks (Community) — rule types, multiplier limits.
39. Breaks, Custom Fields, Rounding articles (support + Quickbooky analysis Dec 7 2026) — break rules, 1/3/5/6/10/15/30 increments, rounding semantics.
40. QuickBooks Community threads: clock-out override/overnight shifts; manager notifications; contractors open shifts; group manager permissions; payroll CSV column D/T Hours; change approver.

**Developer docs:**
41. TSheets/QuickBooks Time API reference (rest.tsheets.com/api/v1) — timesheet, user, jobcode, group, schedule, reminders, notifications, geofence, project, estimate, time-off, effective settings, payroll report objects.

**Third-party reviews/tutorials (2026 unless noted):**
42. Fit Small Business — How To Use QuickBooks Time (2024) — Time Clock, Manual Time Card, approvals, reports.
43. Buddy Punch review (Jul 2026) — mobile tabs, schedule limitations, 3.5/5.
44. Connecteam review; Workyard review; Timeero hands-on (Oct 2026) — web UI critique, offline/GPS/mileage tests, ratings.
45. MoHA wiki, Self-Growth/Kevin Stratvert tutorial (Mar 2026) — clock UI colours, QBO payroll time flow.
46. On the Clock pricing note — July 2026 per-user tiers (secondary).
47. brands.md / uiskillbook / DesignSystems — Intuit tokens, Avenir Next for Intuit.
48. CData Code Assist — GeneralSettings fields (clockout override, AdminCrewThreshold).
49. Quickbooky / QBConvert CSV import articles (Sep 2026).
50. brandcolorcode.com / intipbrand — logo colours.
51. Additional support pages: Create team member timesheets in QuickBooks Time; Navigate/Use timesheets; Run/use payroll report; Use GPS tracking admin/manager; Turn on time tracking in QBO (all updated Aug 2026).

### Known gaps (unverifiable without sign-in)
- Pixel-level UI (spacing, exact widget layouts, new QBO Time page visuals) — inferred.
- Exact CSV/XLSX export column headers (only team-member import headers verified).
- Exact dashboard/Overview widgets in QBO Time; empty-state copy; toast text.
- Exact font used in Time product UI (Avenir Next for Intuit verified for QB brand; Intuit Sans not).
- Approvals Preferences tab internals; Time Off accrual screens' exact labels; kiosk screen text.
- Intuit Assist-specific Time features (only "AI timesheet upload" noted).
- Plan gating for Time Off between Premium/Elite pricing snapshots (inconsistent).
- Comparison pages (QuickBooks Time vs competitors) not captured.

