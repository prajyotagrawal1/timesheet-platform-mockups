<!-- Project tags (PROJECT_TAGS.md): @/documentation @modhr/documentation -->

# Clockify — Exhaustive Feature Inventory (acceptance checklist for a high-fidelity HTML mock-up)

> **Subject:** Clockify (clockify.me), by CAKE.com Inc. — free-forever + 4 paid plans + CAKE.com Bundle.
> **Research date:** 2026-12-11. Prefer-2026 information throughout; changelog entries go up to **December 2026**.
> **Method:** Public sources only (Help Center `clockify.me/help/*`, pricing/feature pages, Changelog `clockify.me/help/whats-new`, `cake.com/updates`, `docs.clockify.me`, OpenAPI mirrors, brand guidelines, Screenrove UI captures dated 2026-10-22, G2/Capterra/Timely reviews). **No account was created and nothing was signed in.** Anything not verified from a source is marked **(inferred)**.
> **Purpose:** Another engineer will use §12 (numbered checklist `C-001…`) as the acceptance list for a mock-up that lets a user complete every real Clockify timesheet workflow. Sections 1–11 and 13 supply the detail that backs each checklist line.
> **Naming caveat:** The product is "Clockify". The host repo (Tinker HR / `modhr`) is unrelated; this document is a competitor/reference inventory only.

---

## Table of contents

1. Identity, editions & plan matrix
2. Visual design
3. Information architecture (navigation trees)
4. Per-screen detail
5. Core workflows (step by step)
6. Settings catalogue
7. Roles & permissions matrix
8. Reports catalogue + export column names
9. Business rules & edge cases
10. Integrations, import/export, API, webhooks, apps
11. Terminology glossary & exact status/badge wording
12. Numbered feature checklist (C-001 …)
13. Sample data & iconic UI strings
14. Source URLs consulted

---

# 1. Identity, editions & plan matrix

## 1.1 Identity

| Item | Value | Status |
|---|---|---|
| Product | Clockify (the time tracker / timesheet / attendance / light-PSA product of CAKE.com) | verified |
| Vendor | CAKE.com Inc. (Clockify, Pumble = chat, Plaky = project management). Footer: "© Clockify by CAKE.com Inc." | verified |
| Web app host | `app.clockify.me` (global); regional prefixes `euc1` (EU Germany), `use2` (USA), `euw2` (UK), `apse2` (AU); custom subdomain `yourcompany.clockify.me` (Enterprise) | verified (API docs) |
| Account system | **CAKE.com Account** (single sign-in across Clockify/Pumble/Plaky; user name/email/avatar edited there; deleting users and transferring ownership are completed there) | verified |
| Hierarchy | **Organization** (largest block) → **Workspace** (people + projects) → Projects → Tasks → Time entries. Users can belong to many workspaces; switch via "Manage workspaces"/workspace picker | verified |
| Sign-up methods | Continue with Google, Continue with Microsoft (added Feb 2026), Continue with Apple, "Continue with email" (verification code emailed) | verified (Screenrove + changelog) |
| Marketing claims | "Free time tracker for teams" (inferred wording); trial banner "7 days left in trial" (verified); customer-logo strip of large brands (inferred) | partly verified |
| Support | support@clockify.me (Help pages); support offered to every plan; Enterprise-tier 24/7 support wording (inferred from pricing grid) | partly verified |
| Languages | English default; UI language picker (Profile → Preferences → Language); report exports honour user language (Feb 2026 fix); Hebrew RTL PDF issues fixed | verified |

## 1.2 Plans and prices (USD, prices per seat per month, excl. tax; checked 2026-12-03 by third parties and Clockify pricing/Help)

| Plan | Tagline | Billed annually | Billed monthly | Notes |
|---|---|---|---|---|
| **Free** | "Time Tracking" — free forever | $0 | $0 | Max **5 active users** (owner + 4 invitees). API 30 req/hour, 3 webhooks. |
| **Basic** | — | **$3.99** | **$4.99** | Removes user cap; billable rates, kiosk (PIN), exports CSV/Excel, etc. |
| **Standard** | "Timesheeting & Billing" | **$5.49** | **$6.99** | Approval, invoicing, time off, lock, attendance, rounding… |
| **Pro** | "Profit & Productivity" | **$7.99** | **$9.99** | Scheduling, expenses, budgets, labor cost/profit, activity monitoring, GPS… |
| **Enterprise** | "Control & Security" | **$11.99** | **$14.99** | SSO, SAML/OAuth, SCIM, audit log, custom subdomain, account control, 24/7 support |
| **CAKE.com Bundle** | Clockify Enterprise (minus data regions) + Pumble + Plaky | **$12.99** | **$15.99** | "BEST VALUE" cap on the plan card; global servers only; "save 53%" |
| **Kiosk limited seats** | add-on style pricing (name-only users who can clock in via kiosk only) | Basic $0.79 / Standard $1.19 / Pro (value not extracted) / Enterprise (value not extracted — page shows $2.99 monthly) | Basic $0.99 / Standard $1.49 / Pro $1.99 / Enterprise $2.99 | per limited seat/month |
| Annual discount | **20% OFF** when paid annually (prepaid for the year; "SAVE 20%" green chip on the Annual/Monthly switch) | | | verified |
| Free trial | **7-day free trial of all PRO features, no credit card**; auto-activates at sign-up; after trial the workspace drops to Free — only first **4 invitees + owner** remain active, others auto-deactivated | verified |
| Seat rule | Every **active or invited** user on the Team page takes a paid seat (Owner, Admins, Managers, Members). Deactivated users do not. Mid-cycle seat purchase is prorated. | verified |
| Add-ons | **Per-seat pricing for Marketplace Clockify add-ons** (Nov 2026): pay for add-ons per active team member; manage seats/subscriptions/billing in one place | verified (changelog Nov 2026) |
| Payment | Credit card on all plans; wire transfer & purchase orders for large annual multi-seat licenses (sales@clockify.me); no refunds except system-error charges; cancel anytime on Subscription page → Billing tab → "Cancel subscription"; data kept (downgrade to Free) | verified |
| Dedicated success rep | Qualifying seats: Basic 120, Standard 90, Pro 60, Enterprise 40, Bundle 30 | verified |

> Pricing-page copy discrepancy to note: pricing FAQ text says "invite up to 4 people for free"; Help says "5 active users including owner". Both are consistent (owner + 4).

## 1.3 Feature-by-plan gating matrix

Legend: ✔ included · — not included · ◐ partial (see note). Sources: Help "Subscription plans", pricing page, per-feature Help pages.

| Feature | Free | Basic | Standard | Pro | Enterprise |
|---|---|---|---|---|---|
| Unlimited tracking, projects, tasks, clients, tags | ✔ | ✔ | ✔ | ✔ | ✔ |
| Time Tracker (timer + manual), Calendar, Timesheet view, Dashboard | ✔ | ✔ | ✔ | ✔ | ✔ |
| Auto tracker (desktop), Pomodoro, idle detection, reminders (extension/desktop) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Mobile apps (iOS/Android), desktop apps (Win/Mac/Linux), browser extension, 80–100+ tracking integrations | ✔ | ✔ | ✔ | ✔ | ✔ |
| Summary / Detailed / Weekly reports | ✔ (date range ≤ 31 days; PDF export only; no sharing) | ✔ | ✔ | ✔ | ✔ |
| Multiple currencies (define in workspace) | ✔ | ✔ | ✔ | ✔ | ✔ |
| Public API (30 req/h Free) + webhooks (3 on Free) | ✔ | ✔ (20 req/s; 10 webhooks/user, 100/workspace) | ✔ | ✔ | ✔ (50 req/s; 100/user, 300/workspace) |
| Private projects (Public/Private visibility) | — (all public) | ✔ | ✔ | ✔ | ✔ |
| Permission controls ("Roles & permissions" restrictions: who creates projects/tags, hide pages, etc.) | — | ✔ | ✔ | ✔ | ✔ |
| Project manager role | — | ✔ | ✔ | ✔ | ✔ |
| Groups (user groups) | — | ✔ | ✔ | ✔ | ✔ |
| Billable rates (billable hours, hourly rates, historic rates, billable amount) | — | ✔ | ✔ | ✔ | ✔ |
| Project time estimate (Manual / Task-based), Project status tab, progress | — | ✔ | ✔ | ✔ | ✔ |
| Project templates | — | ✔ | ✔ | ✔ | ✔ |
| Export CSV/Excel; share reports; customize export; cross-31-day ranges | — | ✔ | ✔ | ✔ | ✔ |
| Add time for others; Detailed-report bulk edit; Time audit | — | ✔ | ✔ | ✔ | ✔ |
| Required fields (Project/Task/Tag/Description) | — | ✔ | ✔ | ✔ | ✔ |
| Decimal duration format | — | ✔ | ✔ | ✔ | ✔ |
| Favorite entries (up to 5), Split time, Breaks (web + kiosk) | — (listed as "All FREE features, plus: Split time, Favorite entries, Breaks" on Basic) | ✔ | ✔ | ✔ | ✔ |
| Duplicate entry | (inferred) ✔ | ✔ | ✔ | ✔ | ✔ |
| Hide time & pages from regular users | — | ✔ | ✔ | ✔ | ✔ |
| Import data (users, timesheets) | ◐ Projects/clients/tasks/tags import on Free | ✔ | ✔ | ✔ | ✔ |
| Webhooks (beyond 3) | ◐ 3 | ✔ | ✔ | ✔ | ✔ |
| **Kiosk** (shared clock-in; limited users; PIN 4/6-digit; breaks on kiosk) | — | ✔ (PIN) | ✔ (+ QR code, "Customize kiosk") | ✔ (+ photo capture) | ✔ |
| Kiosk **QR code** login | — | — | ✔ | ✔ | ✔ |
| Kiosk **photo capture** at clock-in/out/break | — | — | — | ✔ | ✔ |
| Time off (policies, holidays, requests, balances, timeline) | — | — | ✔ | ✔ | ✔ |
| Export time off (CSV/Excel) | — | — | ✔ | ✔ | ✔ |
| Invoicing, recurring invoices, taxes/discounts, record payment, overdue reminders, invoices from reports | — | — | ✔ | ✔ | ✔ |
| Time approval (weekly/semi-monthly/monthly), bulk approve/reject, withdraw; multi-level (beta) | — | — | ✔ | ✔ | ✔ |
| Expense approval | — | — | — | ✔ | ✔ |
| Lock time & expenses (fixed/automatic) | — | — | ✔ | ✔ | ✔ |
| Time rounding in reports | — | — | ✔ | ✔ | ✔ |
| Targets & reminders (team timesheet reminders) | — | — | ✔ | ✔ | ✔ |
| Team manager role; "Team manager" assignment on Team page | — | — | ✔ | ✔ | ✔ |
| Task rates; task billable status | — | — | ✔ | ✔ | ✔ |
| Attendance report, overtime/undertime, capacity | — | — | ✔ | ✔ | ✔ |
| QuickBooks integration (native retires 2027-03-01 → "QuickBooks Payroll" add-on) | — | — | ✔ | ✔ | ✔ |
| Bulk submit for others | — | — | — | ✔ (Help states Pro/Ent; changelog Nov 2025 lists general) | ✔ |
| Scheduling (Schedule page: Projects/Team views, assignments, milestones, recurring, publish) | — | — | — | ✔ | ✔ |
| Assignments report; Forecasting | — | — | — | ✔ | ✔ |
| Project budget (monetary estimate), alerts at x% of estimate, recurring (reset) estimates | — | — | — | ✔ | ✔ |
| Expenses (categories, units, receipts), Expense report | — | — | — | ✔ | ✔ |
| Cost rate / Labor cost & profit | — | — | — | ✔ | ✔ |
| Custom fields (time entries), User fields | — | — | — | ✔ | ✔ |
| Scheduled (email) reports | — | — | — | ✔ | ✔ |
| Force timer | — | — | — | ✔ | ✔ |
| GPS tracking (mobile) → Activity > Locations | — | — | — | ✔ | ✔ |
| **Activity monitoring** (desktop agent, screenshots, productivity rules, timeline, apps & websites, locations Office/Remote) | — | — | — | ✔ | ✔ (Bundle ✔) |
| Legacy screenshots | — | — | — | ✔ ("Legacy" badge until 2027-02-01) | ✔ |
| Assign currency to client | — | — | — | ✔ | ✔ |
| Data regions (EU Germany, UK, USA, Australia) | — | — | — | ✔ | ✔ (not in Bundle) |
| Single sign-on (SAML 2.0 / OAuth 2.0 OIDC), custom subdomain | — | — | — | — | ✔ (owner only) |
| SCIM provisioning | — | — | — | — | ✔ (owner only; Apr 2026) |
| Audit log (1-year retention) | — | — | — | — | ✔ |
| Account control / "Manage user accounts" (Login As, API key view, send password) | — | — | — | — | ✔ |
| Edit invited-user names via CAKE.com | — | — | — | — | ✔ |
| 24/7 support (email, chat, phone) | — | — | — | — | ✔ |
| Insights add-on (customizable dashboard) | ✔ add-on (Time-off card needs Standard; Expenses/Financial cards need Pro) | | | | |

---

# 2. Visual design

## 2.1 Brand

- **Primary colour — Clockify Blue `#03A9F4`** (RGB 3,169,244; CMYK 69/20/0/0). Companions: white `#FFFFFF`, black `#000000` (brand.cake.com). Secondary colours are tints/shades of the blue. Logo SVG uses `#03A9F4` + `#222222`. CAKE.com shape system: rounded rectangle; 5% base radius, 10% product shapes, 20% logo box.
- **Logo:** blue rounded-square "clock-mark" icon + "Clockify" geometric-sans wordmark (header band is grey on sign-up card). Marketing site tag line "Free time tracker for teams".
- **Product accent set (measured 2026-10-22, Screenrove):**

| Token | Hex | Where |
|---|---|---|
| clockify-blue / accent | `#03A9F4` | Primary buttons (uppercase labels), links, selected tab, UPGRADE pill |
| cta-blue (marketing) | `#0287C5` | Marketing site buttons (8px corners) |
| trial-royal | `#2254E1` | "7 days left in trial" strip, sample-data banner (dark mode) |
| canvas | `#F2F6F8` | Page background |
| card | `#FFFFFF` | Panels, rows, sidebar, header |
| hairline | `#E1E9EF` | 1px borders/dividers |
| ink | `#333333` | Headings/strong text (product) |
| muted | `#999999` | Secondary text |
| tag-fill / tag-ink | `#E1F5FE` / `#02587F` | Tag chips |
| stop-red | `#F44336` | STOP button, destructive DELETE |
| project-teal | `#009688` | Default sample project colour (teal names + 3px left bar on calendar blocks) |
| billable-green / non-billable-green | `#8BC34A` / `#AED581` | Report charts (stacked bar: billable dark green, non-billable light green) |
| star (inferred) | amber (≈`#FFC107`) | Favourite star in project picker |
| dark canvas / dark card | `#12191D` / `#1D272C` | Dark theme; text `#C6D2D9`; accents unchanged |
| login page bg | `#F0F1F3` | Sign-up/login centred 400px white card, 8px radius |
| marketing text (inferred) | near-black headings, slate body (~`#3D4853`) | marketing site only |

- **Project colours:** project colour is a six-digit hex (API: `^#(?:[0-9a-fA-F]{6})$`); picker offers a "Custom" row of swatches + colour picker. Sample projects show brown, blue, orange, red, teal dots.
- **Time-off policy colours:** each policy gets a colour + symbol; approved leave paints calendar day in the policy colour; Timeline: Green = approved, Light green = pending, Gray = public holidays.
- **Approval icons:** Approved = green check ✓ on entry (and time-off entry rows shaded green on Timesheet); Pending = orange check; Unsubmitted/Rejected = no icon. Sidebar **Approvals** gets an **orange dot** when requests are pending. Running-timer in team table = **red dot**. Kiosk: person on break has **orange dot**.

## 2.2 Typography

- **Product UI:** **Roboto**, 14px/21px body, weights 400/500. Sidebar items UPPERCASE 14px (weight 400). Buttons UPPERCASE 14px/19.6px. Entry duration and week total 18px/18px weight 500. Day-header caption 12px/18px. Tag chip 12px.
- **Marketing site:** HumanSans (licensed) headings 45/40/30px weight 500; **Inter** body (20.8px lede, 16px nav/buttons). Free alternatives for a mock-up: **Roboto** (product), Work Sans + Inter (marketing).

## 2.3 Layout and density (desktop web)

- **Header (white, 60px):** app-switcher grid icon (CAKE.com app switcher: Clockify/Pumble/Plaky/CAKE.com Account) + logo; **workspace name** with a **◦◦◦ (three-dot) menu**; blue **UPGRADE** pill (free/trial); right cluster: **add-ons/integrations icon**, **bell** (notification dropdown with badge), **help** (?), **avatar** (initials in a teal circle) → profile menu. A **48px trial strip** (royal blue `#2254E1`) sits above the header during trial: "7 days left in trial - You are currently using sample data to help you explore. Manage".
- **Workspace ◦◦◦ menu items:** "Workspace settings", "Subscription", "Manage workspaces".
- **Left sidebar (white, ~197px, rows 50px):** uppercase labels with 22px thin line icons, selected item = grey fill. When the timer runs, the first item (TIME TRACKER) shows the **live time** (e.g. `00:01:08`) in place of its label. Group captions in small caps: **ANALYZE**, **MANAGE** (see §3).
- **Content canvas:** `#F2F6F8`, ~20px gutters; flat white cards with **2px radius** and 1px `#E1E9EF` borders; no drop shadows (modals have soft shadow). Modals ~600px wide with header/footer rules; large onboarding modal 1200×660, 16px corners.
- **Timer bar (60px white card at top of Time Tracker):** left = description input "What are you working on?" (Timer mode) / "What have you worked on?" (Manual mode); then **+ Project** chip (red asterisk `*` when Project required), **tag icon**, **$ billable icon** (blue when billable), time display `00:00:00` (Timer) or `start – end` + calendar icon + date + duration (Manual), solid blue **START** (turns red **STOP** while running) / blue **ADD** in manual mode, **⋮ mode menu** ("Timer Mode" / "Manual Mode" / "Break Mode" with clock / list / cup icons).
- **Entry list:** grouped by day in cards. Grey 40px **day header** ("Today", "Yesterday", "Tue, Oct 20"…) with **Total** and a **bulk-edit (pencil/check) icon**; 62px white rows split by vertical hairlines: description · coloured project name (+ ": Task") · tag chips · blue $ · `04:07 - 04:09` · calendar icon · bold duration (18px) · ▷ continue icon · ⋮ menu. Week header: "This week" + "Week total: 13:31:32" + "Submit for approval" link (when approval on). Similar consecutive entries are **grouped** into an expandable "n×" entry (preference toggle).
- **Project dot/chip:** coloured dot or text in the project's colour; client name shown beside in grey in pickers.
- **Reports page:** segmented switch **"TIME REPORT ▾ | Summary | Detailed | Weekly | Shared"**, date-range chip ("This week" + ◀ ▶), outlined **EXPORT ▾**, filter bar (FILTER, Team, Client, Project, Task, Tag, Status, Description, Kiosk) with blue count badges and a pale **APPLY FILTER** (turns solid blue when changes pending), "Clear filters" link, grey totals strip "Total: 92:31:32 · Billable: 56:31:32 · Amount: 468,00 USD", icons Create invoice / print / share / **Rounding** switch / **Show amount**. Charts: stacked bar (billable/non-billable greens) + donut in project colours with total centred.
- **Tables:** dense rows, checkboxes, sortable headers, inline edit boxes appear on hover, "Show active ▾" filters, "Search by name", resize-able columns (Projects: name, client, status, access).
- **Dark mode:** Profile → Preferences → General → Themes **Light / Dark** radios; whole app flips (see tokens). Mobile apps: App theme **System default / Light / Dark**. Dark mode keeps blue accents and green charts. (Kiosk page has its own dark-mode visuals; changelog May 2026.)
- **Density/impression:** utilitarian, plain, "old-school"; reviewers: "clean and simple" (G2) but "cluttered when many projects" and "UI looks a bit old school" (Capterra). Empty states use a 3D stopwatch ("Let's start tracking!"), list illustration ("No tasks yet — Add your first one and start tracking progress."), receipt illustration ("No results — Try adjusting the filters to get some results.").
- **Toasts:** bottom-right green toast "Entry deleted" with outlined **Undo** pill (20 s on web; 4 s on mobile). Delete confirm modal: red `#F44336` **DELETE** button, "Cancel" link, text "Are you sure you want to delete entry?".
- **First-run overlays:** dark-grey coachmark tooltips ("Type what you're working on", "Start timer", "Categorize your time", "Add time manually here"); bottom-right toast "Prefer to enter hours in Timesheet? Enable Timesheet".
- **Mobile look:** hamburger (top-left) opens sidebar; Time Tracker lists the **50 most recent entries**; blue **play/timer** FAB (bottom-right, "+" opens Timer/Manual/Break); swipe right = continue/duplicate, swipe left = delete; footer shows running timer; Android Material layout; iOS native; widgets (Timer, Track again, Track break); Pomodoro tab; What's new screen after updates.
- **Desktop app look:** compact window (Windows 10/11 native, macOS native, Linux), mini timer, **A** icon opens Auto tracker; menu (⋮): Switch workspaces, Refresh, Mini timer, Auto tracker, Preferences, Reports on web, Help, Version, Share feedback, Log out, Quit.
- **Browser extension look:** toolbar popup with timer; hamburger menu → Settings / Integrations; injects "Start timer" buttons into 80–100+ web apps; timer icon on browser tab changes while running.
- **Kiosk look:** full-screen shared tablet/web page: employee list (or PIN pad / QR scan camera), actions Clock in / Clock out / Start break / Finish break; selfie capture with face-centering overlay (hold 3 s).

---

# 3. Information architecture

## 3.1 Global shell

```
[48px trial strip - only during 7-day trial: "N days left in trial" … "Manage"]
[Header 60px] app-switcher ▦ | logo | Workspace name ◦◦◦ | [UPGRADE] | add-ons ⌗ | 🔔 | ? | (avatar)
[Sidebar 197px]  |  [Content]
```

- **App switcher (top-left grid icon):** Clockify · Pumble · Plaky · "CAKE.com Account" (Members, Subscriptions/Billing, Security).
- **Workspace ◦◦◦ menu:** Workspace settings · Subscription · Manage workspaces (create/join/switch; global/regional/subdomain workspaces switchable since Oct 2026).
- **Bell (Notifications):** dropdown with unread badge; includes Pumble notification prompts, approval and time-off events (full list in Profile → Email notifications); "Notifications" bottom link.
- **Help (?):** Help Center, Contact support, Shortcuts (inferred), What's new.
- **Avatar menu:** Profile settings, Preferences?(opens Profile settings tabs), "Manage CAKE.com account", "Log out"; version number in desktop apps.
- **Add-ons icon** opens **Integrations & add-ons** (Marketplace) — also reachable via Workspace settings → "Integrations & add-ons".
- Unknown URLs redirect to the Time tracker.

## 3.2 Sidebar tree (desktop web; entries appear only when the feature is enabled/plan-eligible)

```
TIME TRACKER   (shows live HH:MM:SS while timer runs)
TIMESHEET      (admin enables; "Hide time tracker view" option)           [paid? Timesheet view itself is Free]
CALENDAR
SCHEDULE       (Pro)                    tabs: Projects | Team
EXPENSES       (Pro)
TIME OFF       (Standard)               tabs: Timeline | Balance | Requests | Policies | Holidays
-- ANALYZE --
DASHBOARD                               (Only me / Team; Insights add-on adds a dashboard tab - inferred)
REPORTS        ▸ flyout/section list:
                  TIME:      Summary · Detailed · Weekly · Shared
                  TEAM:      Attendance (Standard) · Assignments (Pro) · [Time off (inferred)]
                  EXPENSES:  Detailed (Pro)
-- MANAGE --
KIOSKS         (Basic+)
APPROVALS      (Standard; orange dot when pending)       tabs: Timesheet | Expenses → Pending | Unsubmitted | Archive
PROJECTS
TEAM           tabs: Full | Limited | Groups | Reminders
CLIENTS
TAGS
INVOICES       (Standard)
-- other (conditional) --
ACTIVITY       (GPS tracking Locations map; Audit log (Enterprise))
MONITORING     (Activity monitoring - Pro; Dashboard, Timeline, Activity, Screenshots, Logs, Locations, Productivity rules)
INSIGHTS       (add-on)
```
Notes: sidebar labels can be renamed through "Organize time by" preferences (e.g. "Organize time by: Client > Project > Task" with custom words for Client/Project/Task, e.g. "Customer", "Job", "Activity"); labels such as "Create new project button dynamic label" derive from the custom words (changelog Apr 2026).

## 3.3 Profile / Preferences (avatar → Profile settings)

Tabs: **GENERAL · EMAIL NOTIFICATIONS · PUMBLE NOTIFICATIONS · ADVANCED**; also "Manage account" links to CAKE.com. (Mobile: Settings.)

## 3.4 Workspace settings tree (left list in page)

`General` · `Time tracking` (Tracking rules, Tracking features — Auto/Break/Pomodoro/Timesheet…) · `Finances` (rates, currencies, defaults) · `Time planning` (Schedule, Time off, Holidays) · `User activity` (GPS, Audit log, Screenshots) · `Kiosk` · `Security` (Data region, Subdomain, Login setup, SSO configuration, SCIM) | `Accounts` (Name & email, Registration, API key, Login As) · `Permissions` (Roles & permissions) · `Integrations & add-ons` · `Import/Export`. Exact order from Screenrove 2026-10-22: General, Time tracking, Finances, Time planning, User activity, Kiosk, Security | Accounts, Permissions, Integrations & add-ons, Import/Export.

## 3.5 Route map (inferred from product URLs; web app uses SPA path slugs)

| Screen | Path (inferred) |
|---|---|
| Time tracker | `/tracker` |
| Timesheet | `/timesheet` |
| Calendar | `/calendar` |
| Schedule | `/scheduling` |
| Time off | `/time-off` |
| Expenses | `/expenses` |
| Dashboard | `/dashboard` |
| Reports | `/reports/summary`, `/reports/detail`, `/reports/weekly`, `/reports/shared`, `/reports/attendance`, `/reports/assignments`, `/reports/expense` |
| Projects | `/projects`, `/projects/:id/tasks|access|status|forecast|note|settings` |
| Team | `/team`, `/team/groups`, `/team/limited`, `/team/reminders` |
| Clients / Tags | `/clients`, `/tags` |
| Approvals | `/approvals` |
| Invoices | `/invoices`, `/invoices/:id`, `/invoices/settings` |
| Kiosks | `/kiosk` |
| Settings | `/workspace-settings`, `/subscription`, `/user/settings` |
Unknown URLs → redirect to tracker (verified).

---

# 4. Per-screen detail

For each screen: **Layout**, **Controls/labels**, **Columns**, **Filters/dropdown values**, **Validation**, **Empty state**, **Status labels/colours**. All labels are exact where marked ✔ (observed in captures/Help); otherwise (inferred).

## 4.0 Sign-up, login & onboarding

1. **Landing sign-up card** (centred 400px white card on `#F0F1F3`): Heading "Sign up"/"Log in"; buttons **Continue with Google**, **Continue with Microsoft**, **Continue with Apple**; divider **OR**; **Continue with email** (email field → verification code / password). Link "Already have an account? Log in". Footer: Terms of Service, Privacy Policy.
2. **Create account card:** Name, Organization name, password (inferred for email path), checkbox "I agree to the Terms of Service and Privacy Policy", button **Create account**.
3. **Verification email** link expires after **60 days** (Help).
4. **"Help us customize your Clockify experience" modal (1200×660)**: sentence-builder — "I'm here to [Select primary goal] with my team of [Select size] and our primary billing model is [Select model]". Goal options ✔: *Bill clients accurately · Keep projects profitable and on budget · Manage team payroll · Monitor employee screens or location · Plan projects and track progress*. Size options (inferred): Just me, 2–5, 6–10, 11–25, 26–50, 51–100, 101–250, 250+. Billing model (inferred): Hourly rate, Fixed price, Retainer, Not billed. A **Continue** button; the choice pre-enables settings (inferred).
5. **"Your trial starts today!"** card + notifications dropdown ("Pumble notifications", "Email updates").
6. **First tracker view with sample data:** banner "You are currently using sample data to help you explore" + **REMOVE SAMPLE DATA**. Sample items prefixed "[SAMPLE]": [SAMPLE] Client A/B, Project Alpha/Beta/Gamma, users Amy Smith, James Anderson, Lara Peterson, Mike Johnson. Coachmarks (4 steps).
7. **Login:** Email, Password, "Forgot password?", Continue with Google/Microsoft/Apple, "SSO login" (Enterprise subdomain redirect). Rate-limit/lockout (inferred).
8. **Invitation acceptance:** email "Join workspace" → set name/password or SSO.
9. **Account deletion:** Initiate directly in Clockify (Dec 2025) → revoke pending invitations.

## 4.1 Time Tracker (`TIME TRACKER`)

**Timer bar modes** (toggle via ⋮ menu or icon at right of bar): **Timer Mode** (clock icon), **Manual Mode** (list icon, hot-key `m`), **Break Mode** (cup icon; when Breaks enabled).

| Element | Detail |
|---|---|
| Description | Placeholder "What are you working on?" (timer) / "What have you worked on?" (manual); free text (max 3000 chars per import limits; ≤ ? UI inferred 3000) |
| `+ Project` | Opens project picker. **Required** → red asterisk. Picker: search "Search Project or Client", entries grouped by client (client name grey caps; "NO CLIENT" group), coloured dots, "n Tasks" expander with task list, star (favourite project, inferred), "+ Create new Project" link; quick-create inline "Press Ctrl+Enter to quickly create…" |
| Tag icon | Multi-select tag picker; search; "Press Ctrl+Enter to quickly create '…' tag." checkbox list; archived tags excluded |
| `$` | Billable toggle (grey off, blue on). Visible only with Billable rates enabled (paid). Changing project resets billable to project default |
| Time display | `00:00:00` shown while running; click it to **edit start time** (running entries). In manual mode shows `start - end` boxes, calendar icon (date) and duration box |
| START / STOP | START blue, STOP red |
| Timer menu ⋮ | Timer Mode / Manual Mode / Break Mode |
| Pomodoro | Desktop/mobile; default 25/5, long break after 4 cycles; web has timer-only |
| Idle | Desktop: dialog "Discard idle time / Discard and continue / Keep idle time" |
| Reminder banner | If the timer runs 8h → email "Long running timer" (Help) |
| Entry row ⋮ | Split · Duplicate · Delete (red) · Add as favorite |
| Row actions | ▷ **Continue** (restarts timer with same data; blocked when tracker not empty) · click start/end times to edit · duration click edits end · date icon opens date picker · Project click opens picker · tags edit |
| Day header | Date caption, day total, **bulk edit** (pencil with check) → checkboxes on each entry → toolbar "Edit / Delete" with "n selected"; **select all** (Dec 2026: bulk edit/delete all entries in a day) |
| Week header | "This week" + "Week total: HH:MM:SS" + (approval enabled) "Submit for approval" link; state "Submitted for approval"/"Approved" |
| Pagination | "Load more" at bottom (inferred) |
| Empty state | 3D stopwatch + "Let's start tracking!" (inferred wording) |
| Banner | Time zone mismatch banner when profile TZ ≠ browser TZ; "Fix" link on entries missing required fields |

**Edit time entry modal** (also opened from Calendar/Timesheet): Description, Project/Task picker, Tags, Billable `$`, Start time, End time, Date, Duration box, Custom fields (Pro), buttons **CANCEL / SAVE** (inferred), delete icon.

**Dropdown/format rules (Time tracker):**
- Duration input: `1`–`59` → minutes (decimal mode → hours); `60` → 1h; `123` → 1h 23m; `1:1` → 1h 1m; `0.1` → 6 min; `.5` → 30 min; `2h`, `30m`, `1s`, combos `1h 30m`.
- Start/end input: `0345` → 03:45; `9.45` → 9:45; `1pm` → 13:00; `130` → 1:30; overnight shows superscript "+1".
- Shortcuts (web): `n` new timer, `c` continue latest, `s` stop, `m` manual mode, `1`–`5` start favourite #1–5. Browser extension shortcut **Ctrl+Shift+U** (Cmd+Shift+U Mac).

**Favourites bar:** up to **5** per user per workspace, shown only when tracker empty; drag to reorder; hotkeys 1–5; "Add as favorite" popup lets you rename.

## 4.2 Timesheet

| Element | Detail |
|---|---|
| Header | `Timesheet` title; **Teammates ▾** (admins/managers pick users; also "My timesheet"); list-view icon (switch to time-tracker list); date nav "This week" with ◀ ▶ and calendar picker |
| Grid | Rows = Project/Task pairs (project coloured name, task grey, client small); columns **Mo Tu We Th Fr Sa Su** (weekends tinted); Total column and bottom Total row; each cell is a boxed duration input; hover shows ⋮ → **Add description / Add tags / Billable / Start–End time** |
| Row controls | Project picker "Select project", Task picker, delete row (removes **all** that week's time for that task), copy/duplicate row (inferred) |
| Buttons (bottom/top) | **Add new row**, **Copy last week** (menu: "Copy activities only" / "Copy activities and time"), **Save as template** (conflict choices Add / Replace / Skip when applying), **SUBMIT FOR APPROVAL** (confirm pop-up; "Submit Changes" for additions after submit) |
| Status icons | Approved = green check ✓ (row locked) · Pending = orange check ✓ (editable) · Unsubmitted/Rejected = none |
| Time off row | Time-off entries appear with PTO icon, tinted **green** |
| Empty state | "Add new row" prompt with project selector |
| Validation | Duration cell accepts same grammar as Tracker; Project required (if Timesheet on ⇒ Project forced required); with Task required only projects with tasks show; weekly-approval period must be set for Copy last week |

## 4.3 Calendar

- **Toolbar:** Today / ◀ ▶ range; **view switch** Day · Work week · Week · Month (inferred); **zoom** 60/30/15/5 min; **gear**: "Show working days only", **Teammates** view (admins), "Show … calendars"; connect **Google Calendar** / **Outlook (cloud)** (read-only events; no all-day; private; "Copy as time entry", play ▷ icon, launch icon).
- **Grid:** hour rows (dashed hour lines), weekend columns grey, sticky day headers with daily totals (today highlighted blue), **"Planned"** all-day strip showing scheduled assignments/holidays/time off. Time entry **blocks**: pale project-coloured fill with 3px left bar in project colour; drag to move, drag edges to resize, click → edit modal, empty-slot drag → **Add time entry modal** (duration box, `10:15 - 11:15`, date, Description "What have you worked on?", Select Project, Add tags, Billable toggle, **CANCEL / ADD**).
- **Split:** right-click/⋮ → Split (not available for entries < 2 min). Break entries shown striped (inferred).

## 4.4 Dashboard

- **Controls:** "Project ▾" (grouping dropdown: Billability / Project), "Only me ▾"/"Team" toggle (admins, team managers; regular users if permission), date range ("This week"), filter by user (Nov 2026), **Export PDF** (Nov 2026).
- **Stats band:** **Total time · Top Project · Top Client** (+ Billable/Amount when finance visible).
- **Charts:** daily bar chart (stacked by project colour or billable/non-billable), **"Most tracked activities"** (top 10 or "show all"), donut of project share.
- **Team view widgets:** **Team activities** table (user · current/last activity · time; **red dot** = running timer; sort by Total/Latest; "Pin to top"), clocked-in/on-break (kiosk).
- **Insights add-on:** admin-only customizable cards (Members, Projects, Financial, Timesheets to approve, Time off, Expenses, Unpaid invoices; up to 4 cards).

## 4.5 Projects

**List (`PROJECTS`):**
- Buttons: **CREATE NEW PROJECT** (label can be customised via "Organize time by"), **forecast icon**, export (inferred).
- Filters: **Active ▾** (Active/Archived/All), **Client**, **Access** (Public/Private/Mine), **Billing** (Billable/Non-billable), search "Find by name", **APPLY FILTER**.
- **Columns:** checkbox · **NAME** (coloured dot/bar) · **CLIENT** · **TRACKED** (hh:mm) · **AMOUNT** (billable amount; hidden w/o permission) · **PROGRESS** (bar: green normal, red when over estimate; with "Show estimate") · **ACCESS** (Public / Private lock icon + member avatars) · ⋮ (Edit, Archive, Restore, Delete, Make template…). Columns also include Budget/Estimate and "Project manager" (inferred). Page-size picker; sort by clicking headers; "Compact project list" (50 rows) in preferences.
- Row bulk actions: Archive, Delete, "Change client", "Edit billable" (inferred).
- Alert bell (project at X% of estimate).
- Empty state: "No projects yet…" (inferred).

**Create project modal (600px):** Project name* (≤ 250 chars), Client dropdown ("Select client" + inline "+ Create new client"), Colour swatch, **Public** checkbox (Private requires paid plan), **Template dropdown "No template"** (project templates), **CREATE** / Cancel. Creator becomes **Project manager** automatically.

**Project page tabs:** `TASKS · ACCESS · STATUS · FORECAST · NOTE · SETTINGS`.
- **TASKS:** top row "Anyone ▾" (assignee: Anyone / user / group) + billable rate "— | Change"; "Show active ▾" (Show active / Show done / Show all), "Search by name", input "Add new Task" + **ADD**; row: checkbox done, name, assignee chips ("+ Assignee"), estimate hh:mm ("+ Estimate"), billable $ toggle, hourly rate, cost rate (Pro), ⋮ (Edit/Delete/Mark done). Empty: "No tasks yet — Add your first one and start tracking progress."
- **ACCESS:** "+ Add members" (users or groups), table: name · role "Project manager" toggle (paid) · billable rate "— | Change" · cost rate · remove; Public/Private indicator. Removing a user from a group removes inherited access.
- **STATUS:** tracked / billable / expenses / amount summary + donut + task table (Pro: budget). Visibility governed by "Who can see project status".
- **FORECAST (Pro):** scheduled vs tracked per user/period (inferred from "forecast icon").
- **NOTE:** Markdown editor (max **16,384** chars), admins & PMs edit.
- **SETTINGS:** Name, Client, Colour, Status (Active/Archived), **Billable** + billable rate (project rate), **Estimate** (Time estimate vs Project budget; Manual or Task-based; reset Never/Weekly/Monthly/Yearly; "Include non-billable"; "Budget includes billable expenses"), Custom fields (≤ 10 visible per project), recurring estimate; **Archive** (+ "Also mark all tasks as done"), **Restore**, **Set as template** / "Don't use as template", Delete.

## 4.6 Team

- **Tabs:** **FULL · LIMITED · GROUPS · REMINDERS**. Top-right **ADD FULL MEMBER** (or "Add limited member" on Limited tab; "+ Add new group" on Groups).
- **Filters:** All (status: All/Active/Inactive/Pending), Billable rate, Cost rate, Role, Group, "Search by name or email", column chooser (Billable rate, Cost rate, Role, Week start, Daily capacity, Working days, Manager, custom user fields, Group).
- **Columns (Full):** checkbox · **NAME** (+email, avatar) · **Billable rate** ("— | Change") · **Cost rate** · **Role** ("Member" text / "+ Role" link; badges Owner/Admin/Project manager/Team manager) · **Group** ("+ Group") · status (Active/Inactive/**Invited** envelope icon with resend/revoke) · ⋮ (Edit profile, Deactivate/Activate, Remove?(delete via CAKE.com), Transfer ownership (owner), Resend invitation, Revoke invitation, "Login as" (Enterprise)).
- **Invite modal "Add full members":** "Invite by email — Separate multiple emails with commas, spaces, or semicolons." + chips; "Insert names" toggle (owners/admins can set names on invite — Jul 2026; ≤ 50 chars); **SEND INVITE**; copy invite link (inferred); free plan blocked at 5 users with upgrade modal.
- **Bulk:** checkbox selection → **Deactivate** (active-only selection) / **Activate** (inactive-only selection); admins can't manage owners/admins.
- **Edit profile:** Week start, Capacity (daily hours), Working days, Part-time employment, User ID, **user custom fields** (Pro).
- **Groups tab:** group list (name, members count, Team manager, project access) · create/rename/delete · "+ Access" · member chips.
- **Reminders tab:** "Add new reminder" — repeat Daily/Weekly/Monthly, threshold hours (defaults 8h / 40h / 160h; max 24/168/744), "Their work capacity" or "Custom time", recipients (user/group/"Everyone"/managers/admins), day/time of sending; multiple rules; reminders skip time off.
- **Limited users:** name only (no email), kiosk only, charged at kiosk-limited seat price; convertible to full by email.

## 4.7 Clients & Tags

- **Clients:** "Show active ▾" (Active/Archived/All), "Search by name", **Add new Client** input + **ADD**; row: name, address (inferred), currency, ⋮ (Edit, Archive, Delete). Currency requires Pro ("Assign currency to client").
- **Tags:** same pattern ("Add new tag"); row: name, status, ⋮; archive → cannot be used on new entries.

## 4.8 Expenses (Pro)

- **Page:** "Teammates ▾" (admins), date nav ("This week" ◀ ▶), settings **cog** (categories), **ADD EXPENSE**, week groups with totals, per-group **Submit** button (approval), **Pending approval** tag.
- **Add expense modal:** Date, Project (+ Task), Category (+ "Create new category" inline since Mar 2026), Amount (or **Quantity** for unit categories — amount auto = unit price × qty), Note, Receipt upload (**png, gif, pdf, jpg, jpeg; ≤ 5 MB**), Billable toggle; CANCEL / ADD.
- **Categories (cog):** list with "Add category": Name, "Has unit price" (Unit name, price per unit), Billable default; archive then delete; amount cannot be 0; deleted → "Uncategorized".
- **Empty state:** "No results — Try adjusting the filters to get some results."

## 4.9 Approvals (Standard+)

- **Top tabs:** **Timesheet | Expenses**; sub-tabs **Pending | Unsubmitted | Archive**.
- **Pending:** table of requests (user, period, tracked, billable, amount, submitted-at, status), **Approve All**, row checkboxes + **Approve** / **Reject** (note required), **Remind to approve** (admin → managers), click row → timesheet detail (entries grouped by day; edit pen on each entry for admins/TMs; Approve/Reject top-right).
- **Unsubmitted:** users with time not submitted; **Remind to submit**; ⋮ **Submit** (for others); bulk select + **Submit**.
- **Archive:** Approved & Rejected history with timestamps; **Withdraw approval** (note) (top-right in request).
- **Status labels:** Pending, Approved, Rejected, Withdrawn (API: `PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN_SUBMISSION`, `WITHDRAWN_APPROVAL`).
- **Sidebar orange dot** while pending exist. Multi-level approval (beta): up to 2 levels (Add level), up to 2 roles per level.
- **Expenses tab** extra "Quantity" column (Dec 2026).

## 4.10 Time Off (Standard+)

- **Tabs:** Timeline · Balance · Requests · Policies · Holidays (Policies/Holidays added Apr 2026; earlier were in the policy gear).
- **Timeline:** monthly calendar/people grid; "Team ▾" filter (users/groups/…); colours: **green = approved**, **light green = pending**, **grey = holidays**; hover tooltip; "Request time off" button.
- **Request time off modal:** Policy, Dates (From/To), "Half day" checkbox (if policy allows), Note, "Request for" (admin selects user), submit **REQUEST**.
- **Requests:** columns Employee, Policy, Period, Days/Hours, Note, Status (Pending/Approved/Rejected/Withdrawn), Approve/Reject/Withdraw.
- **Balance:** columns **Accrued · Used · Available · Negative days · Upcoming accruals**, "Manage balance" (add/remove specific days; positive & negative adjusted separately), "Bulk edit/update", History, Export (CSV/Excel), "Separate negative balance" export column, optional expiry, deduct from soonest-expiring balance.
- **Policies:** "Create policy" modal fields: Name, Colour/Symbol, Assignee (everyone/users/groups), Time unit (Days/Hours), Allow half day, Requires approval + approvers (Admins / Team managers / specific members), Balance expiry (Never expires / Has expiry dates), Automatically accrues (monthly/yearly; amount), Allow negative balance (limit; reset at year end), Limit days per period, **Automatically create time entries** (project/task). Archive policy (requests can't be submitted).
- **Holidays:** "Create holiday": name, assignees, date/period, "Occurs annually", auto time entries; **Import public holidays** (country + year; auto-import yearly since Aug 2026).
- **Rules:** time-off entries show PTO icon; excluded from Attendance/Assignments/Invoices; approvers may reject approved requests later; Android users can't withdraw approved.

## 4.11 Schedule (Pro)

- **Tabs:** **Projects | Team** (rows = projects or users; columns = days/weeks; "Show scheduled billable and cost amount"; capacity heat colours — under / at / over).
- **Create assignment modal:** Project/Task, Users/Groups, Period (start–end), Hours per day or total, Start time, Billable/Non-billable, Note, **Repeat** (None, Weekly, Every 2 weeks, Monthly exact day/date; end date or occurrences), **Publish** checkbox ("Notify assignees").
- **Actions:** drag move/resize, split (hover between days), copy, delete, **Publish** (unpublished = admins only), **Add milestone**, **Add project**.
- **Rules:** same user can't have two assignments for the same project/same dates; time off/holidays reduce availability; half-day time off respected (Dec 2025).

## 4.12 Reports

(see §8 for columns and exports)

## 4.13 Invoices (Standard+)

- **List:** columns Invoice # · Client · Issue date · Due date · Amount · Status chip (**UNSENT / SENT / PAID / PARTIALLY_PAID / VOID / OVERDUE**) · ⋮; filters (Status, Client, Date range), "CREATE INVOICE", cog (**Invoice settings**), "Recurring" tab/toggle.
- **Create modal:** Client, Currency, Invoice number (auto "Invoice1…", editable; no prefix config), Issue date, Due date → **Create**.
- **Invoice editor:** Bill-from / Bill-to blocks, Subject, Notes, **item table** (Description, Unit price, Quantity, Amount, **Tax**, **Tax 2** checkboxes), **+ Add item**, **Import time and expenses** modal (only uninvoiced billable; "Group hours: Detailed / Project…"), Discount % row (percent only), taxation mode **Simple/Compound** ($100 @10%+10% → $120 simple, $121 compound), totals (Subtotal, Tax, Tax 2, Discount, Total, Paid, Balance due), **Actions** ▾ (Download PDF, Send, Duplicate, Record payment, Payments, Mark as sent/void/unsent, Delete), **Record payment** modal (Date, Amount, Note), "Payments" window.
- **Invoice settings (cog):** tabs **Defaults** (labels/translations e.g. Tax→VAT, subject, notes, due-date days, tax defaults), **Appearance** (hide Quantity/Unit price, RTL, TAX columns), **Emails** (parameters, invoice & reminder templates), **Bill-from contacts**. Recurring invoices: weekly/monthly/custom days, next date, enable toggle, notifications; reminders for overdue; send to multiple emails.
- Rules: changing status to Unsent deletes payments; Paid/Partially paid/Void invoices cannot be edited; Overdue set automatically after due date for Sent invoices.

## 4.14 Kiosks (Basic+)

- **Kiosks page:** list (Name · Assignees · Default project · Authentication · Status Active/Archived · orange-dot on-break count), **Create kiosk** modal: Name (no special chars), Assignees (users/groups), Default Project, "Authentication required" toggle; actions Launch, Edit, Archive/Restore, Regenerate PINs, Send QR codes (multi-user, Feb 2026).
- **Kiosk app:** pick profile → enter PIN (4 or 6 digit) / scan QR → **Clock in / Clock out / Start break / Finish break**; 3 failed PIN attempts ⇒ "contact admin"; universal PIN (admins can't use); personal PIN delivered as CSV when edited; selfie capture (privacy "I agree"; hold 3 s).
- **Team Dashboard** shows clocked-in and on-break members.

## 4.15 Workspace settings, Subscription, Profile

See §6 (settings catalogue). **Subscription page** (no sidebar): top "Annual (SAVE 20%) | Monthly" switch, 5 plan cards (Basic, Standard, Pro, Enterprise, Bundle with BEST VALUE cap) each with feature list and "Subscribe/Upgrade" button; **tabs Billing | Plans** (invoices list, payment method, billing details, "Cancel subscription"); FAQ accordion below ("Can I cancel anytime?", "How are seats counted?", "Do you refund?"…).

## 4.16 Mobile apps (Android/iOS)

- **Sidebar (hamburger):** Time Tracker · Calendar · Timesheet · **Time off** (tabs Timeline / Balance / Requests) · Expenses · Reports · Manage (Team, Clients, Tags, Projects) · Settings.
- **Time Tracker:** most recent 50 entries; bottom bar timer; tabs **Timer / Manual / Break / Pomodoro**; swipe left to delete (undo toast 4 s Android), swipe right to continue/duplicate; "+0.25h / +1h" quick-add shortcuts; widgets; GPS toggle ("I AGREE" prompt); reminders; theme System/Light/Dark.
- Android: Dynamic Approvals — manually submit additional entries (Apr 2026).

## 4.17 Desktop, extension, kiosk apps

See §10.6.

## 4.18 Activity / Monitoring (Pro)

- **Activity → Locations:** map; sidebar list with recording **red dot**, per-user route replay, last-7-day history with arrows; auto-delete after 7 days; location removed with entry.
- **Monitoring (agent app Windows/macOS):** pages **Dashboard · Timeline · Activity · Screenshots · Logs · Locations · Apps & websites · Productivity rules** (renamed from "Productivity" Oct 2026); member dashboard tabs **Timeline / Analytics**; Utilization % (= active productive time ÷ expected capacity; "/" when capacity 0; capped display "999%+"); statuses Active / Idle / Productive / Neutral / Unproductive / Undefined; screenshot interval 30–1800 s, blurred by default; Office/Remote locations.

## 4.19 Audit log (Enterprise)

Activity → Audit log: Date range (≤ 30 days), Author, Action filters; categories Time entries/Projects/Tasks/Clients/Tags/Expenses/Users(Logins, Profile updates, Role changes); "Run report", **Export as CSV**; Update events show Previous / New value; retention 1 year.

---

# 5. Core workflows

Each workflow lists the click path so the mock-up can be walked end to end.

## 5.1 Start/stop a timer
1. Type description in "What are you working on?" (optional unless required).
2. Click **+ Project** → pick project (+ task) / create inline; optionally tag icon and `$`.
3. Click **START** → the bar shows `00:00:01…`; sidebar TIME TRACKER shows live time; page title/browser tab shows time.
4. Click running time to edit start time; click project/tags while running to change.
5. Click **STOP** (red) → entry appears under "Today" at top, bar resets. If required fields are missing STOP is blocked (inline error + "Fix" link).
6. Only one running timer per workspace — starting another stops the current one (inferred behaviour: stops & starts; documented: only one active timer).

## 5.2 Manual entry
1. ⋮ → **Manual Mode** (or `m`). 2. Fill description, project, tags, billable, `09:00 - 11:30` or duration, date. 3. **ADD** → entry added to the day group. Duration-only entries start at day start (inferred: now minus duration).

## 5.3 Edit, split, duplicate, delete, undo, favourite
- Click a field in row to edit; ⋮ **Split** (choose split time slider/input; ≥ 2 min), **Duplicate**, **Delete** (confirm modal → toast **Entry deleted** + **Undo** 20 s), **Add as favorite** (rename popup).
- Bulk: day header pencil → select entries → bulk Edit (Description, Project, Tags ("Add to existing"), Billable, Start/End time, Date) or Delete.

## 5.4 Timesheet weekly entry and submission
1. Enable Timesheet (Workspace settings → Time tracking, or tooltip "Enable Timesheet").
2. TIMESHEET → **Add new row** → project/task → type durations in day cells (e.g. `8`, `7:30`, `1h30`).
3. Optionally hover cell ⋮ to add description/tags/billable.
4. **Copy last week** (activities only / activities + time); **Save as template**; apply template (Add/Replace/Skip).
5. **SUBMIT FOR APPROVAL** → confirm pop-up → status icon turns orange (Pending). Add more later → **Submit Changes**.
6. Approved = locked (green check). Rejected = no icon; user sees note; edit and resubmit.

## 5.5 Approval cycle (Standard+)
- Employee submits (Timesheet or Tracker "Submit for approval" or from Approvals by admin "Submit for others").
- Manager/admin: Approvals → Timesheet → Pending → click user → review (edit pen allowed for admins/TMs) → **Approve** or **Reject** (note required) / **Approve All** / bulk checkbox approve.
- Remind: **Remind to approve** (admin → managers), **Remind to submit** (Unsubmitted tab).
- After approval: Archive tab → **Withdraw approval** (note) re-opens; user can **Withdraw pending**.
- Expenses follow a separate Expenses tab (since Jul 2026 separate approval workflow).
- Workflow change (period weekly/semi-monthly/monthly) requires pending requests be withdrawn/unsubmitted first.
- Notifications: email + Pumble + in-app bell.

## 5.6 Reporting
1. REPORTS → Summary: pick date range → add filters → **APPLY FILTER** → choose Group by (up to 3 levels) → chart/table update.
2. Toggle **Rounding** (Standard+), **Show amount**, **Show estimate**.
3. **EXPORT** → Save as PDF / Save as CSV / Save as Excel (CSV/Excel paid) → file downloads; "Quick export" (Apr/May 2026) skips customize dialog.
4. **Share** icon → name, Public/Private, Lock dates, "Always open as…" → **Create link** → copy link; appears under **Shared** tab.
5. **Create invoice** from report (client chosen) → invoice editor with items imported.
6. Scheduled email reports (Pro): ⋮ / "Schedule" → Daily/Weekly/Monthly, recipients, format (inferred).

## 5.7 Create a project with tasks and members
PROJECTS → CREATE NEW PROJECT → name/client/colour/public → Create → TASKS "Add new Task" → ACCESS "+ Add members" (set manager/rates) → SETTINGS estimate/billable/rates → Save.

## 5.8 Invite a team
TEAM → ADD FULL MEMBER → emails → SEND INVITE → pending (envelope icon) → resend/revoke. Assign **+ Role**, **+ Group**; set rates "Change" (Today / First entry ever / Custom date). Deactivate/activate. Transfer ownership via CAKE.com.

## 5.9 Invoicing
REPORTS → Detailed (filtered by client/billable/unbilled) → **Create invoice** → INVOICES editor → add/adjust items, taxes → **Actions → Send** → email → status SENT → **Record payment** → PARTIALLY_PAID/PAID. Recurring invoice setup; overdue reminder automation.

## 5.10 Request time off
TIME OFF → **Request time off** → policy, dates, half-day, note → request → approver approves → green on Timeline, balance Used updates, time entries auto-created if policy configured.

## 5.11 Kiosk clock-in
Admin enables Kiosk in Workspace settings → creates kiosk → assigns users & PINs/QR → employee opens kiosk URL on shared device → picks name → PIN/QR → Clock in (photo if enabled) → later Start break / Finish break / Clock out; entries appear in tracker/reports with Kiosk filter.

## 5.12 Scheduling (Pro)
SCHEDULE → Projects/Team tab → drag or **Create assignment** → hours/day/period → **Publish** → assignee sees planned strip on Calendar → Assignments report compares scheduled vs tracked.

## 5.13 Expenses
EXPENSES → ADD EXPENSE → fill → ADD → Submit per week → Approvals (Expenses) → approved → billable expenses importable to invoices.

## 5.14 Import/export data
Workspace settings → Import/Export → choose type (Users / Clients & Projects (+Tasks, Tags) / Timesheets) → download template → upload CSV (≤ 10 MB, ≤ 200,000 rows) → **Field mapping** → Import → success/failure notification → **Revert** within 48 h (type REVERT). Export: by year data export (admin).

## 5.15 Billing: trial → paid
Subscription page → choose Annual/Monthly → plan card **Subscribe** → payment form → seats count shown → confirmation → UPGRADE pill disappears. Cancel: Subscription → Billing → Cancel subscription (downgrades to Free, deactivates extra users beyond 5 — keeps first 4 invitees + owner).

---

# 6. Settings catalogue (with defaults and plan gating)

**Convention:** "Default" is the value on a fresh workspace (verified where noted, otherwise (inferred)). "Plan" is the minimum plan to change/use.

## 6.1 Profile settings (per user) — avatar → Profile settings

### GENERAL
| Setting | Options / Default | Plan |
|---|---|---|
| Name, email, profile photo | Edited in CAKE.com account | all |
| Timezone | Auto (browser) / list; "Time data display" Original vs Viewer time zone (workspace-level for reports) | all |
| Date format | MM/DD/YYYY, DD/MM/YYYY, YYYY-MM-DD, DD.MM.YYYY… (inferred list) default MM/DD/YYYY | all |
| Time format | 12-hour (default US) / 24-hour | all |
| Week start | Workspace default (Monday); Team-page override | all |
| Language | English default; many (inferred 10+) | all |
| Themes | **Light** (default) / **Dark** | all |
| Group similar time entries | **On by default** | all |
| Compact project list | Off (shows 50 rows) | all |
| Task filter / "Show tasks in picker" | Off (inferred) | all |
| Time format? "Duration format" | Full (hh:mm:ss, default) / Compact (h:mm) / Decimal (h.hh; paid) | Decimal: Basic |
| Default billable | per workspace | |
| Reminders | Show timer reminders (days, start/end time, interval) — extension/desktop | all |
| Auto start/stop | Start timer on browser open / stop on close | all |
| Idle detection | Discard idle / Discard and continue / Keep idle; threshold minutes | all |
| Pomodoro | 25/5, long break after 4 | all |
| Pumble notifications tab | granular (Feb 2026) toggles per event | all |
| Email notifications tab | Weekly report, Daily reminder, Long running timer, approval events, time-off events, invoice events, project estimate alerts (list inferred) | all |
| ADVANCED | Delete account (initiates CAKE.com deletion), sign out other devices (inferred), API key (via CAKE.com account → Accounts?) | all |

## 6.2 Workspace settings — GENERAL
| Setting | Default / options | Plan |
|---|---|---|
| Workspace name | editable | all |
| Logo / **Workspace color** (inferred) | | |
| **Default billable projects** | Off | Basic |
| **Default project visibility** | Public (Free forced) / Private | Basic |
| **Organize time by** | Client → Project → Task (custom words) | all |
| Currency | USD default; "Define currency" (multi-currency) | all |
| Date/Time defaults | Time format 12h; **Week start** Monday; **Duration format**; **Time data display** Original TZ vs Viewer TZ | all |
| **Dashboard** "Team activity" visibility | on | all |
| **Project creation/edit rights** | see Roles | Basic |

## 6.3 TIME TRACKING
- **Tracking rules:** *Time tracker modes* — "Timer", "Manual", **Force timer** (Pro: disables manual mode, start-time edit, duplicate, split; admins still add via Detailed). Required fields: **Project / Task / Tag / Description / custom fields** (Basic+). "Only show projects with tasks" (inferred automatic when Task required). **Time tracking in Timesheet:** "Timesheet" toggle; "Hide time tracker view". **Lock time entries** ("Don't lock" / "Fixed lock date" / "Automatically update lock date: weekly/monthly") (Standard).
- **Tracking features:** Auto tracker (Free), Breaks + "Default break project", Favorites (admin enables), Split time, **Pomodoro**, **Approval period** (Weekly / Semi-monthly / Monthly), **Allow users to edit own time/ delete** etc.
- **Time rounding** (Standard): Report rounding Off / Round up to / Round to nearest / Round down to; interval 1/5/6/10/12/15/30/60 minutes (recommended 6 or 12 to match invoice rules).
- **Targets & reminders** pointer to Team tab.
- **Break entries:** "Breaks" on/off; break project.
- **Timer long-running email:** fixed 8h.

## 6.4 FINANCES
| Setting | Default | Plan |
|---|---|---|
| **Billable rates** (workspace hourly rate) | 0 / none | Basic |
| **Cost rates** | none | Pro |
| Rates apply (modal): Today / First entry ever / Custom date | — | Basic |
| **Historic rates** | on | Basic |
| Currencies list ("Multiple currencies") | USD | all |
| Billable time default | Off |  Basic |
| **Show/hide amounts** | Admins | Basic |
| Invoice settings link | | Standard |
| "Budget includes billable expenses" default | off | Pro |

## 6.5 TIME PLANNING
- **Schedule**: toggle on/off, "Regular user can see everyone's assignments", "Default hours/day", publish notifications. **Time off**: toggle, "View time off outside their team", approval defaults, **public holidays import**, accrual job. **Default work capacity** (8h) and **working days** (Mon–Fri) (workspace-level), "Show working days only" calendar. Assignments: "Who can create and edit assignments" (Roles).

## 6.6 USER ACTIVITY
- **GPS tracking** (Pro; mobile; "I AGREE" privacy consent), **Audit log** (Enterprise; categories to record), **Activity monitoring/Screenshots** (Pro; legacy "Screenshots" interval 5 min + high-resolution; new monitoring), **Auto tracker** rights.

## 6.7 KIOSK
Toggle Kiosk; "Enable switching between projects and tasks inside kiosk"; "Require login to launch kiosk"; **Clock-in authentication** (4-digit PIN / 6-digit PIN / QR code); "Enable breaks"; **Photo capture** (privacy "I agree"); "Universal PIN"; "Autologin" (inferred from Feb 2026 bug). Launch rights as permission for PM/TM.

## 6.8 SECURITY | ACCOUNTS
- **Security:** Data region (EU Germany / UK / USA / Australia; Pro+); **Subdomain** (Enterprise, owner); **Log-in setup** (Email + password, Google, Microsoft, Apple, OAuth 2.0, SAML 2.0; disable other methods); **SSO logo**; **SSO configuration** (Add: type SAML 2.0 or OAuth 2.0; IdP template Google/Okta/OneLogin/Entra/Rippling/JumpCloud; Entity ID, SSO URL, metadata URL, X.509 cert; "Test" before enabling; auto-create users toggle); **SCIM** (Enable → Base URL + Bearer token).
- **Accounts:** Name & email (CAKE.com), **Registration** (Open? / invite-only, inferred), **API key** (Generate/Regenerate; copy), **Login As** (Enterprise).

## 6.9 PERMISSIONS (Roles & permissions) — changes require **Save changes** (Dec 2026)
Settings (verified labels):
- Who can see hourly rates and amounts (Everyone / Admins / Admins & PMs …)
- Who can see and change billable status of time entries and expenses
- Who can create projects and clients
- Who can create tasks
- Who can create tags
- Regular users can see (all projects / public projects / only own)
- Users can access team dashboard
- Who can see project status
- Hide pages from regular users (Reports, Dashboard, Team, etc.)
- Who can approve submitted timesheets; Who can approve submitted expenses
- Who can edit time and expenses for others
- Who can manage invoices (Admins / + Financial manager)
- Who can create and edit assignments
- Activity monitoring data access
- Regular user can see everyone's assignments; View time off outside their team
- Role options per setting: **Admins**, **Team managers**, **Project managers**, **Financial managers (inferred)**, **Everyone**, **No one**.

## 6.10 INTEGRATIONS & ADD-ONS
Marketplace grid (CAKE.com): add-ons with **Settings / View on Marketplace / Enable–Disable / Uninstall**; categories; Q2 2026: 10 new (Slack, Jira, FreshBooks…); Q3 2026: 11 new (QuickBooks, Trello, Claude, NetZen…). Webhooks page (add-ons tab → webhooks).

## 6.11 IMPORT / EXPORT
Import wizard cards: **Users**, **Clients & Projects** (also Tasks, Tags), **Timesheets**; "Download template"; revert; data export by year. Tab "Export" (transfers workspace data: time entries / Projects / Clients).

## 6.12 Per-feature small settings
- **Custom fields (Pro):** page Workspace settings → ? (Custom fields) (inferred inside "Time tracking"); field types **Text, Number, Link, Switch, Select, Select multiple** (API TXT/NUMBER/LINK/CHECKBOX/DROPDOWN_SINGLE/DROPDOWN_MULTIPLE); statuses INACTIVE/VISIBLE/INVISIBLE; max 50 created, **5 visible per workspace**, **10 per project**; "Who can edit" Everyone/Admins; description ≤ 500 chars; placeholder; default value; required toggle. **User fields:** max 50 created, 10 active; Placeholder + Default value.
- **Tags:** none.
- **Currency:** workspace currency, client currency (Pro).
- **Notification schedule:** weekly report day.

---

# 7. Roles and permissions matrix

## 7.1 Roles

| Role | Min plan | Notes |
|---|---|---|
| **Owner** | all | Exactly 1 per workspace. Exclusive: delete workspace, set up SSO/subdomain/SCIM, billing/payment, transfer ownership (in CAKE.com), remove Admin role from someone, delete users (via CAKE.com), manage subscription at highest level |
| **Admin** | all | "Admin overrides other roles". Manages workspace settings, users, everything; cannot deactivate other admins/owner |
| **Project manager** | Basic | Per-project; view tracked time on their projects, manage project details, launch Kiosk (if enabled), approve (if configured) |
| **Team manager** | Standard | Per user/group; view team's time, edit team time (if enabled), approve; "Team manager" assigned on Team page / Groups tab. **Approver may be TM or PM but not both** |
| **Financial manager** | Standard | Invoicing rights (manage invoices) without full admin (inferred label from "Who can manage invoices") |
| **Member / Regular user** | all | Default |
| **Limited user** | Basic | Kiosk-only; name only |

Role badge column on Team page shows "Member" text for plain members (Jul 2026) and badges for others; "+ Role" link opens a role-checkbox modal (Admin, Project manager?, Team manager) with **Save**.

## 7.2 Permission matrix (default settings; "★ configurable" = controlled by a Workspace settings → Permissions toggle)

| Capability | Owner | Admin | Team mgr | Project mgr | Member |
|---|---|---|---|---|---|
| Track/edit own time | ✔ | ✔ | ✔ | ✔ | ✔ (unless locked/approved) |
| View others' time in reports | ✔ | ✔ | ✔ own team | ✔ own projects | ✔★ "Regular users can see": all / public / only own |
| Add/edit time for others | ✔ | ✔ | ✔★ | ✔★ (inferred) | ✘ |
| Delete others' time | ✔ | ✔ | ✔★ | ✘ | ✘ |
| Create projects | ✔ | ✔ | ★ | ★ | ★ (Free: everyone) |
| Create clients / tasks / tags | ✔ | ✔ | ★ | ★ | ★ |
| Edit project settings/estimates | ✔ | ✔ | ✘ | ✔ own projects | ✘ |
| Set rates (billable/cost) | ✔ | ✔ | ✘ | ✔ project rate (inferred) | ✘ |
| See rates/amounts | ✔ | ✔ | ★ | ★ | ★ |
| See project status/budget | ✔ | ✔ | ★ | ✔ | ★ |
| Team dashboard | ✔ | ✔ | ✔ own team | ✔ (inferred) | ★ |
| Invite/deactivate users | ✔ | ✔ (not owners/admins) | ✘ | ✘ | ✘ |
| Assign roles | ✔ | ✔ (cannot remove Admin) | ✘ | ✘ | ✘ |
| Groups manage | ✔ | ✔ | ✔ own groups (inferred) | ✘ | ✘ |
| Approve timesheets | ✔ | ✔ | ✔★ | ✔★ | ✘ |
| Approve expenses | ✔ | ✔ | ✔★ | ✔★ | ✘ |
| Withdraw approval | ✔ | ✔ | ✔ own team | ✘ (inferred) | ✘ (can withdraw pending of self) |
| Time off: approve requests | ✔ | ✔ | ✔ if designated | ✘ | ✘ |
| Manage time-off balance | ✔ | ✔ | ✔ | ✘ | ✘ |
| Manage policies/holidays | ✔ | ✔ | ✘ | ✘ | ✘ |
| Create/edit assignments | ✔ | ✔ | ★ | ★ | ★ |
| Invoices | ✔ | ✔ | ★ | ★ | ✘ |
| Create/launch kiosk | ✔ | ✔ | ✔ (launch) | ✔ (launch) | ✘ |
| Reports: share/export | ✔ | ✔ | ✔ | ✔ | ✔ (own scope) |
| Workspace settings | ✔ | ✔ | ✘ | ✘ | ✘ |
| Billing/subscription | ✔ | ✔ (view?) (inferred: owner-only payment) | ✘ | ✘ | ✘ |
| SSO/SCIM/subdomain | ✔ | ✘ | ✘ | ✘ | ✘ |
| Delete workspace / transfer ownership | ✔ | ✘ | ✘ | ✘ | ✘ |
| Audit log | ✔ | ✔ | ✘ | ✘ | ✘ |
| Login As (Enterprise) | ✔ | ✔ | ✘ | ✘ | ✘ |
| Activity monitoring data | ✔ | ✔★ | ★ | ★ | self |

## 7.3 Visibility rules (examples to reproduce)
- Private project: only members can select it; if **Hide time from users** is enabled, regular members see only own time on it; PM sees all.
- Public project: everyone can track; everyone sees its time in reports.
- Hide pages from regular users: removes sidebar items (Reports, Dashboard, Team…).
- Regular users may see only own time ("Regular users can see → only own").
- Inactive users' data visible only via **Inactive** filter.

---

# 8. Reports catalogue

All time reports share: **date-range picker** (Today, Yesterday, This week, Last week, Past two weeks, This month, Last month, This year, Last year, Custom; ◀ ▶ navigation), **filter bar** (Team, Client, Project, Task, Tag, Status, Description, Kiosk, Category, Currency, Custom fields — hide/unhide via "Filter" dropdown), **APPLY FILTER** / **Clear filters**, totals strip (Total / Billable / Amount), **EXPORT** menu, **Share**, **Create invoice**, **Rounding** (Standard+), **Show amount / Hide amount**, "Time zone: viewer/original".

**Filter value lists (verified):**
- **Team/User:** All, Active, Inactive, Groups (select), Without group, Users (select).
- **Client:** Active, Archived, Without Client, specific.
- **Project:** Active, Archived, Without Project, specific.
- **Task:** All, Active, Done, Without task, specific.
- **Tag:** modes **Contains**, **Does not contain**, **Contains only**; plus "Without tag".
- **Status:** Billable, Non-billable, Approved, Pending (approval), Invoiced, Not invoiced (inferred), Time Off, Holiday.
- **Description:** free-text contains; option "Without description".
- **Kiosk:** list of kiosks.
- **Custom fields / user custom fields:** text contains / select values.
- Free plan: range ≤ 31 days; paid: unlimited.

## 8.1 Summary report
- **Group by** (up to 3 levels, drop-downs): Project, Client, User, Group, Tag, Month, Week, Date, Description (workspace-dependent label "Project" may be renamed).
- **Table:** group name (expand/collapse), **Duration**, **Amount** (if rates), **Estimate/Progress** (with "Show estimate" toggle, projects only), optional Cost/Profit (Pro; "Show cost" toggle (inferred)).
- **Chart:** bar chart (per day/week/month) with **Billability / Project** dropdown + donut/pie of top-level groups.
- Pagination none (collapsible), "Compact/expanded" toggle.
- **CSV columns (inferred from export option list):** Project, Client, Description (if grouped), User, Group, Tag, Time (h), Time (decimal), Amount (<CUR>), Cost, Profit.
- PDF includes chart; hh:mm only; ≤ 3000 rows.

## 8.2 Detailed report
- **Row columns on screen:** checkbox · Description · Project (coloured) · Client · Task · Tags · $ billable · Time Entry (start–end) · Date · Duration · Amount (rate) · User · ⋮ (Edit, Duplicate, Delete, Add description…) — **inline editing** of any cell (unless Rounding on or entries locked/approved); hover reveals **edit boxes**.
- **Top controls:** "Time audit ▾" (Without project/task, Suspicious duration [define threshold; default < 1 min or > 8 h]), **"Add time for others ▾"** (user picker → manual entry bar with user), bulk edit toolbar (select rows → Edit: Description/Project/Task/Tags/Billable/Date/Time; Delete) , undo toast, pagination page-size (50/100/200), sort by date.
- **CSV columns (verified field list):** Project, Client, Description, Task, User, Group, Email, Tags, Billable (Yes/No), Start Date, Start Time, End Date, End Time, Duration (h), Duration (decimal), Billable Rate (<CUR>), Billable Amount (<CUR>), optional: Cost Rate, Cost Amount, Profit, **Date of creation, Date of approval submission, Time of approval submission, Date of approval processing, Time of approval processing, Approval processed by, Approval status**, user custom fields, entry custom fields, kiosk name (inferred). Duration formats follow preference.
- **Exports:** PDF (≤ 3000 rows, "Customize" modal: choose columns, report title, **notes footer**, logo), CSV, Excel (.xlsx).

## 8.3 Weekly report
- Group by **User** or **Project** (switch), columns Mon–Sun, Total; **Show Time → Amount** toggle; "Show users without time"; row expand; week start from workspace.
- CSV: group, daily durations, total.

## 8.4 Shared reports
- Table: Name · Type (Summary/Detailed/Weekly) · Created by · Visibility (Public/Private + user count) · Date range · Actions (copy link, edit, delete). Admins see all public shared reports (Jun 2026).
- Share modal: Name (≤ 250), **Public link** vs **Private** (Specific users), "Lock dates", "Always open as…" (view as Detailed/Summary), **Create link**; viewers can change dates (unless locked), export and sort but not regroup; report reflects **creator's** permissions, timezone, week start.
- **Scheduled reports (Pro):** Daily/Weekly/Monthly e-mail with link to relative range; admins only.

## 8.5 Attendance report (Standard+; "Team" section)
- Columns: **User · Date · Start · End · Break · Work · Capacity · Time off · Overtime · Undertime · OT deviation**; **summary headers** (total overtime, undertime, break, balance — Jul 2026); grouping (User/Date); overtime period **Daily / Weekly / Monthly**; filters (e.g. breaks > 30 min); decimal format parity fixed Apr 2026; excludes time-off entries from work.

## 8.6 Assignments report (Pro)
- Grouped up to 3 levels (project / user / group / client / time).
- **Columns:** Scheduled · Amount scheduled · Cost scheduled · Expected profit · Tracked · Amount tracked · Cost tracked · Difference · Amount difference · Cost difference · Realized profit · Status/Performance bar.

## 8.7 Expense report (Detailed) (Pro)
- Filters Team, Client, Project, Task, Categories, Status, Currency, Note. Columns: Date · User · Project · Category · Description/Note · Quantity · Amount · Billable · Status (Pending/Approved/…) · Receipt link. Export PDF/CSV/Excel with customization.

## 8.8 Time-off reports
- Balance export (CSV/Excel): Policy, User, Accrued, Used, Balance, "Separate negative balance"; Requests export (inferred).

## 8.9 Dashboard export
- PDF of dashboard (Nov 2026).

## 8.10 Report-level rules
- Rounding: each entry rounded first, then sums; Detailed not editable while rounding on; invoices round to 2 decimals so totals may differ.
- Duration formats Full / Compact / Decimal; PDFs show only hh:mm.
- Time zone: Original vs Viewer; mismatch banner.
- Currency: amounts grouped by currency; separate totals for each ("Amount: 468.00 USD + 120.00 EUR").
- Report generation runs async ("Generating…" with cancel; can change filters while generating — Feb 2026).

---

# 9. Business rules and edge cases

## 9.1 Time tracking
1. **Only one running timer per workspace per user.** Starting from Calendar/extension stops previous.
2. Overlapping entries are **allowed**; no setting to forbid; **Force timer** reduces overlap risk.
3. Entry spans midnight: displays `+1` superscript on end time; counts to start day (inferred) in reports. Bulk-editing to span overnight had bug fixed Jan 2026.
4. Entries < 2 min cannot be split.
5. Changing project resets billable and rate to the new project's defaults.
6. Delete → 20 s Undo (restores GPS, required fields, screenshots); mobile 4 s.
7. Required fields block STOP and save; "Fix" link on tracker.
8. Required **Task** ⇒ only projects with tasks selectable; required **Project** when Timesheet on.
9. Archived project/client/tag cannot be used for new entries (bug fixed Apr 2026 for tags).
10. Deleting a project deletes/detaches its time (confirm wording: "Delete project and its time entries" inferred).
11. Max single entry duration: UI accepts up to 999:59:59 (inferred); running timer emails at 8 h; time audit default suspicious > 8 h.
12. Description max 3000 chars (import limit); Task 1000; Project/Client/Tag 100–250 (import limits).
13. Tag count per entry: unlimited (inferred).
14. Manual duration defaults: 1–59 numbers = minutes.

## 9.2 Approvals and locks
1. Period workspace-wide: Weekly / Semi-monthly (1st–15th, 16th–end) / Monthly.
2. Pending: still editable; Approved: locked permanently (even admins can't change without leaving a "permanent written record" — via Withdraw).
3. Rejected requires note; Withdraw approval requires note.
4. Changing approval period or workflow requires all pending requests unsubmitted/withdrawn.
5. Week start cannot change when pending approvals exist; profile TZ cannot change with pending timesheets.
6. Locking: cannot lock current or future dates; admins/owners exempt; lock applies to expenses too.
7. Time-zone mismatch hides "Submit for approval" (fixed Feb 2026 to not show).
8. Expense approval separate from timesheet (Jul 2026).

## 9.3 Rates (hierarchy conflict flagged)
- Documented order (low → high): **Workspace rate < Member (user) rate < Project rate < Task rate < Project member rate**. **Conflict:** two Help pages disagree on Member vs Project (one lists Member above Project). The glossary/overview page orders Workspace, Member, Project; **mock-up should use Workspace < Member < Project < Task < Project member** and note the doc conflict.
- Rate changes: "Apply from: Today / First entry ever / Custom date". Cost rate change prompts "From today" or "Past and future".
- Rates are per-entry snapshot (historic rates) when historic rates enabled.
- Cost rates apply to all entries regardless of billable.
- Currency: client/project currency (Pro); workspace default otherwise.

## 9.4 Plans/limits
- Free: 5 active users; reports ≤ 31 days; PDF-only; no shared reports; all projects public; every member can create clients/projects/tasks/tags; "Who can edit time for others" = No one; billable toggle/rates unavailable (after trial); API 30 req/h; 3 webhooks.
- Trial → Free: first 4 invitees + owner remain active.
- Seat changes are prorated; annual prepaid.
- Webhook limits; API rate limits by plan (Free 30/h; others 20 rps; Enterprise 50 rps; add-on token 50 rps).
- Kiosk limited seats priced separately.

## 9.5 Time off
- Accrual monthly/yearly; negative balance with limit; reset at year end; balance expiry; deduct from soonest-expiring; balances up to 999 days display limit; time-off entries excluded from Attendance/Assignments/Invoices.
- Half-day requires policy allow; policy in Hours disables half day (inferred).
- Past/future dates and DST issues fixed; entries created for invited users after join.

## 9.6 Kiosk
- 3 failed PIN attempts → contact admin; PIN uniqueness enforced (4-digit regular user can't equal admin PIN); universal PIN not usable by admins.
- Break = auto clock-out + break timer; entries typed BREAK.
- Photo: selfie required before action completes; privacy consent.
- Kiosk time zone for logs = device time zone (Aug 2026).

## 9.7 Invoices
- Only uninvoiced billable time/expenses importable; items become locked from re-invoicing; deleting invoice un-invoices (inferred).
- Percent discount only; Compound/simple tax; status automation; no number prefix config.

## 9.8 Scheduling
- Unpublished assignments admin-only; no duplicate project assignment same dates per user; recurring assignments weekly/bi-weekly/monthly; capacity colours; non-working days handling.

## 9.9 Security/identity
- SSO: users log in via subdomain; OTP on first access; Google login disabled after subdomain created unless OIDC set up; SCIM deletes existing groups when enabled; SCIM manages status; invites revoked on name/email change while SCIM active (bug Apr 2026).
- Deactivation: instantly logged out, timer stopped; reactivation any time; deletion only after deactivation; deleted users' data kept anonymised.
- Owner transfer: previous owner becomes Admin; TM/PM roles removal bug fixed.

## 9.10 Misc
- "Group similar time entries" collapses entries with same description/project/tags/billable per day.
- Sample data auto-created in new workspace; removable.
- Browser extension & desktop can run offline (force offline option); sync later.
- Auto tracker data local (45 days; Linux 7 days), threshold windows 15 s, Mac 10 s, Linux 5 s; idle after 20 min.
- Reports reflect creator's perms; time-zone picks; shared link viewers limited.
- Mac App Store build lacks idle detection & auto tracker.

---

# 10. Integrations, import/export, API, webhooks, apps

## 10.1 Apps
| App | Platforms | Key features |
|---|---|---|
| Web app | any browser | everything |
| Desktop | Windows, macOS, **Linux** | timer, Pomodoro, idle detection, auto tracker, mini timer, keyboard shortcuts, always-on-top, start at login, force offline, theme, language, stop timer on lock/sleep/shutdown |
| Mobile | iOS, Android | timer/manual/break/pomodoro, calendar, timesheet, time off, expenses, reports, GPS, widgets, offline |
| Browser extension | Chrome, Firefox, Edge | popup timer, Ctrl+Shift+U, injects start buttons into 90–100+ web apps, context-menu "Start timer with description", custom domains, Pomodoro/Focus mode |
| Kiosk | web | see §4.14 |
| Activity monitoring agent | Windows, macOS | see §4.18 |
| Pumble | web/desktop/mobile | notifications from Clockify; CAKE.com sibling chat app |

## 10.2 Integrations (80–100+ tracking integrations)
Asana, Trello, Jira (v2/DC plugins), GitHub, GitLab, Bitbucket, Slack, Notion, Todoist, ClickUp, Monday.com, Basecamp, Zendesk, HubSpot, Salesforce, Gmail, Google Calendar, Outlook, Linear, Figma, Airtable, Confluence, Wrike, Zoho, ServiceNow, Freshdesk, … (list is inferred as representative; Help states 80+/90–100+ integrations). **Accounting/payroll:** QuickBooks (native retires 2027-03-01, replaced by paid "QuickBooks Payroll" add-on ~$6.99/mo), Xero, FreshBooks (new Q2 2026), Peppol e-invoicing. **Automation:** Zapier (triggers New time entry, New project, New client, New task, Timer started; actions Start timer, Create task, Create project, Create client, Stop timer), Make (inferred), Clockify MCP server (announced). **Calendars:** Google, Outlook cloud. **Other:** Claude, NetZen, Trello add-ons (Q3 2026).

## 10.3 Import/Export
- Import types: Users (with roles + custom user fields; Mar 2026), Clients & Projects (+Tasks, Tags), Timesheets; CSV ≤ 10 MB, 200,000 rows; **Field mapping** (May 2026); templates match "Organize time by" naming; revert within 48 h; notification on failure; limits Description 3000, Task 1000, Project 250, Client/Tag 100.
- Export: Reports PDF/CSV/Excel; data export (by year); time-off balances; audit log CSV; invoices PDF.

## 10.4 API (docs.clockify.me)
- **Auth:** header `X-Api-Key` (user key from Profile/CAKE.com) or `X-Addon-Token`; base `https://api.clockify.me/api/v1`; reports `https://reports.api.clockify.me/v1/…`; regional prefix `euc1/use2/euw2/apse2`; subdomain workspaces need subdomain base. Pagination `page`, `page-size` (default 50) with `Last-Page` response header. `TimeViewMode` param (Oct 2026) for aggregate time zones.
- **Rate limits:** Free 30 req/h; Basic/Standard/Pro/Trial 20 req/s; Enterprise 50 req/s; add-on token 50 req/s.
- **Time entry:** `{id, description, userId, billable, projectId, taskId, tagIds[], timeInterval{start,end,duration(ISO-8601 PT#H#M)}, workspaceId, hourlyRate{amount(cents),currency}, costRate{…}, customFieldValues[{customFieldId,name,type(WORKSPACE|PROJECT|TIMEENTRY),value,timeEntryId}], isLocked, kioskId, approvalRequestId, type(REGULAR|BREAK|HOLIDAY|TIMEOFF|OVERTIME…)}`.
- **Project:** `{id, name, workspaceId, clientId, clientName, color(#RRGGBB), archived, billable, public, template, note, duration(ms), estimate{estimate(ISO duration),type AUTO|MANUAL}, timeEstimate{active,estimate,includeNonBillable,resetOption,type}, budgetEstimate{active,estimate,includeExpenses,resetOption,type}, hourlyRate{amount,currency}, costRate{…}, memberships[{userId,targetId,membershipType(WORKSPACE|PROJECT|USERGROUP),membershipStatus(PENDING|ACTIVE|DECLINED|INACTIVE|ALL),hourlyRate,costRate}], estimateReset{dayOfMonth,dayOfWeek,hour,interval,month}}`.
- **User:** `{id,email,name,activeWorkspace,defaultWorkspace,memberships[],profilePicture,settings{weekStart,timeZone,timeFormat,dateFormat,theme?,collapseAllProjectLists,groupSimilarEntriesDisabled,isCompactViewOn,sendNewsletter,summaryReportSettings…}, status(ACTIVE|PENDING_EMAIL_VERIFICATION|DELETED|NOT_REGISTERED|LIMITED|LIMITED_DELETED), roles: WORKSPACE_ADMIN|OWNER|TEAM_MANAGER|PROJECT_MANAGER}` (settings subfields partially inferred).
- **Approval request:** `{id, workspaceId, dateRange{start,end}, owner{userId,userName,timeZone,startOfWeek}, creator, status{state(PENDING|APPROVED|REJECTED|WITHDRAWN_SUBMISSION|WITHDRAWN_APPROVAL),updatedBy,updatedByUserName,updatedAt,note}, type(TIMESHEET|EXPENSE|TIMESHEET_AND_EXPENSE)}`; submit with `{period: WEEKLY|SEMI_MONTHLY|MONTHLY, periodStart}`.
- **Expense category:** `{id,name,unit,priceInCents,hasUnitPrice,archived,workspaceId}`; expense: `{id,category,date,notes,quantity,total,billable,projectId,taskId,userId,fileId,approvalRequestId,approvalStatus}` (inferred partially).
- **Invoice statuses:** UNSENT, SENT, PAID, PARTIALLY_PAID, VOID, OVERDUE.
- **Custom field types:** TXT, NUMBER, LINK, CHECKBOX, DROPDOWN_SINGLE, DROPDOWN_MULTIPLE; statuses INACTIVE/VISIBLE/INVISIBLE.
- **Webhooks:** body `{name,url,triggerSourceType (WORKSPACE_ID|USER_ID|PROJECT_ID…), triggerSource[], webhookEvent}`; list returns `{workspaceWebhookCount, webhooks[]}`; webhook `type` USER_CREATED | SYSTEM | ADDON; `enabled`. **Events (verified list):** NEW_TIMER_STARTED, TIMER_STOPPED, NEW_TIME_ENTRY, TIME_ENTRY_UPDATED, TIME_ENTRY_DELETED, TIME_ENTRY_RESTORED, TIME_ENTRY_SPLIT, NEW_PROJECT, PROJECT_UPDATED, PROJECT_DELETED, NEW_TASK, TASK_UPDATED, TASK_DELETED, NEW_CLIENT, CLIENT_UPDATED, CLIENT_DELETED, NEW_TAG, TAG_UPDATED, TAG_DELETED, NEW_INVOICE, INVOICE_UPDATED, USER_JOINED_WORKSPACE, USER_DELETED_FROM_WORKSPACE, USER_DEACTIVATED_ON_WORKSPACE, USER_ACTIVATED_ON_WORKSPACE, USER_EMAIL_CHANGED, USER_UPDATED, USERS_INVITED_TO_WORKSPACE, LIMITED_USERS_ADDED_TO_WORKSPACE, NEW_APPROVAL_REQUEST, APPROVAL_REQUEST_STATUS_UPDATED, TIME_OFF_REQUESTED, TIME_OFF_REQUEST_UPDATED/APPROVED/REJECTED/STARTED/WITHDRAWN, BALANCE_UPDATED, ASSIGNMENT_CREATED/UPDATED/DELETED/PUBLISHED, EXPENSE_CREATED/UPDATED/DELETED/RESTORED, USER_GROUP_CREATED/UPDATED/DELETED, BILLABLE_RATE_UPDATED, COST_RATE_UPDATED. Payloads are POSTs with signature header (verifying token). Limits: Free 3; Basic–Pro 10/user & 100/workspace; Enterprise 100/user & 300/workspace.
- **Add-ons (Marketplace) manifest:** webhooks types per category (Time tracking, Client & project, Approvals…), component/lifecycle/settings (see dev-docs.marketplace.cake.com).

## 10.5 SSO & SCIM
SAML 2.0 IdPs: Google, OneLogin, Okta, Entra, Rippling, JumpCloud; OAuth 2.0 (OIDC): Google, Entra, Okta. Okta SAML: ACS `https://global.api.clockify.me/auth/saml2`, Audience URI = subdomain URL, Default Relay State JSON. SCIM: Okta "SCIM 2.0 Test App (Header Auth)", enable Create Users, Update User Attributes, Deactivate Users, Push Groups.

## 10.6 Desktop/extension preference lists (verified summary)
- Windows/Mac/Linux: keyboard shortcuts, always on top, start at login, force offline, theme, language, timer stop on lock/sleep/shutdown, mini timer, Auto tracker (threshold, idle 20 min, Start Recording via **A** icon, "+" add to timesheet, "Hide added items", merge entries).
- Extension: Settings (Pomodoro/Focus, reminders, auto start/stop, idle, "Start timer with description", custom domains, shortcut), 90–100+ integrations.

---

# 11. Glossary and exact status / badge wording

## 11.1 Terminology
| Term | Meaning |
|---|---|
| Workspace | Container of people and data; belongs to an Organization |
| Organization | CAKE.com-level grouping; billing and ownership |
| Member / Regular user | Default role |
| Full member / Limited member | Full = email login; Limited = name-only kiosk user |
| Group (User group) | Set of users for access, reminders, reports (Basic+) |
| Project / Client / Task / Tag | Core categorisation; labels customisable ("Organize time by") |
| Time entry | Start/end/duration + description, project, task, tags, billable, custom fields; types REGULAR, BREAK, HOLIDAY, TIME_OFF |
| Billable / Non-billable | `$` flag; rate-based amount |
| Billable rate (hourly rate) / Cost rate | Revenue vs cost per hour |
| Historic rates | Rate effective-date history |
| Estimate | Time estimate or Budget (Pro) |
| Assignment | Scheduled work block for a user on a project (Pro) |
| Milestone | Date marker on the Schedule |
| Capacity | Daily expected hours; Working days |
| Policy | Time-off type with accrual rules |
| Holiday | Org/user-specific day off, importable by country |
| Balance | Accrued − used time-off |
| Kiosk | Shared clock-in point |
| Universal PIN | Admin-defined PIN for kiosk (admins can't use it) |
| Lock | Prevent edits to time/expenses before a date |
| Rounding | Report-time rounding rule |
| Time audit | Detailed report assistant for faulty entries |
| Shared report | Link-based, optionally locked report |
| Insights | Add-on dashboard |
| Favorite | Pinned entry template with hotkey |
| Break | BREAK-type entry |
| Pumble / Plaky | Sister products (chat; PM) |
| Productivity rules | Activity monitoring classification (Productive/Neutral/Unproductive/Undefined) |
| Utilization | Active productive time ÷ expected capacity |
| Subdomain | `company.clockify.me` (Enterprise) |
| Data region | EU Germany / UK / USA / Australia (Pro+) |

## 11.2 Exact status / badge labels
| Context | Labels (case as UI) | Colour / icon |
|---|---|---|
| Approval (timesheet/expense) | **Pending**, **Approved**, **Rejected**, **Withdrawn** (API: WITHDRAWN_SUBMISSION, WITHDRAWN_APPROVAL) ; tag "Pending approval" (expenses) | Pending = orange check; Approved = green check/lock; Rejected = none (note shown) |
| Team member status | **Active**, **Inactive**, **Invited** (envelope icon "Pending"), API ACTIVE/INACTIVE/PENDING/DECLINED | Invited = envelope; Inactive greyed |
| Project status | **Active**, **Archived**; progress bar green → red when over estimate | |
| Task status | **Active**, **Done** ("Show active / Show done / Show all") | |
| Invoice | **Unsent**, **Sent**, **Paid**, **Partially paid**, **Void**, **Overdue** | Overdue red, Paid green, Sent blue, Void grey (inferred colours) |
| Time off request | **Pending**, **Approved**, **Rejected**, **Withdrawn**/**Cancelled** (inferred) ; Timeline: approved green, pending light green, holiday grey | |
| Kiosk | **Active**, **Archived**; person state "Clocked in" / "On break" (orange dot) | |
| Timer | running = red STOP + red dot in Team activities | |
| Time entry badges | blue `$` billable; "Locked" lock icon; PTO icon; "Legacy" badge on old screenshots (until 2027-02-01) | |
| Plan chips | UPGRADE (blue pill), "BEST VALUE", "SAVE 20%", "Beta" (multi-level approval), "COMING SOON" (Beta program page), "NEW" (inferred) | |
| Banners | "7 days left in trial"; "You are currently using sample data to help you explore"; time-zone mismatch banner (text inferred "Your time zone settings differ from your browser's") | |
| Role badges | Owner, Admin, Project manager, Team manager, Member | |
| Error strings | "Required fields are missing" with "Fix" link (inferred), "Time off period invalid", "Unauthorized" | |
| Buttons (uppercase) | START, STOP, ADD, ADD EXPENSE, CREATE NEW PROJECT, ADD FULL MEMBER, SEND INVITE, APPLY FILTER, SUBMIT FOR APPROVAL, DELETE, CANCEL, SAVE, EXPORT, UPGRADE, REMOVE SAMPLE DATA, CREATE INVOICE | |

---

# 12. Numbered feature checklist

Format: `C-nnn` — requirement · `[plan][platform][priority]`. Plans: Free/Basic/Std(Standard)/Pro/Ent. Platforms: web / mobile / desktop / ext(ension) / kiosk / api. Priority: core / secondary / edge.

## 12.1 Shell, auth, onboarding
- C-001 App shell: 60px white header with app switcher, logo, workspace name + ◦◦◦ menu, UPGRADE pill, add-ons icon, bell, help, avatar. [Free][web][core]
- C-002 Left sidebar 197px with uppercase labels, line icons, grey selected state, group captions ANALYZE/MANAGE. [Free][web][core]
- C-003 Sidebar entries conditionally shown per enabled feature/plan/role. [Free][web][core]
- C-004 TIME TRACKER sidebar label shows live HH:MM:SS while timer runs. [Free][web][core]
- C-005 Workspace ◦◦◦ menu: Workspace settings, Subscription, Manage workspaces. [Free][web][core]
- C-006 Trial strip "N days left in trial" with Manage link; counts down daily. [Free][web][secondary]
- C-007 UPGRADE pill opens Subscription page. [Free][web][core]
- C-008 Sign-up card: Google/Microsoft/Apple/email buttons with OR divider. [Free][web][core]
- C-009 Create account card (name, organization, ToS checkbox). [Free][web][core]
- C-010 "Help us customize your Clockify experience" goal/size/billing-model modal with exact goal options. [Free][web][secondary]
- C-011 "Your trial starts today!" step + notification preference dropdown. [Free][web][secondary]
- C-012 Sample data workspace with [SAMPLE] clients/projects/users and REMOVE SAMPLE DATA banner. [Free][web][core]
- C-013 Coachmark tour (4 steps) on first visit; dismissible. [Free][web][secondary]
- C-014 Login with email/password, forgot password, social, SSO redirect. [Free][web][core]
- C-015 Unknown URL redirects to Time tracker. [Free][web][edge]
- C-016 Avatar menu: Profile settings, Manage CAKE.com account, Log out. [Free][web][core]
- C-017 Bell dropdown with unread badge and notifications list. [Free][web][secondary]
- C-018 Help menu with Help Center link, what's new. [Free][web][secondary]
- C-019 Workspace switcher / Manage workspaces (create, join, switch). [Free][web][secondary]
- C-020 Light/Dark theme switch (Preferences) restyling entire app with documented dark tokens. [Free][web][core]
- C-021 Profile Settings tabs GENERAL / EMAIL NOTIFICATIONS / PUMBLE NOTIFICATIONS / ADVANCED. [Free][web][core]
- C-022 Preferences: language, timezone, date format, time format, week start, group similar entries, compact project list. [Free][web][core]
- C-023 Email notification toggles list (reports, reminders, approvals, time off, invoices, long timer). [Free][web][secondary]
- C-024 Account deletion initiation with confirmation. [Free][web][edge]

## 12.2 Time tracker
- C-025 Timer bar with description input, + Project, tag, $ billable, time display, START/STOP. [Free][web][core]
- C-026 Start timer; running time updates every second; STOP turns red. [Free][web][core]
- C-027 Stop timer creates entry at top of Today. [Free][web][core]
- C-028 Only one running timer; starting second stops first. [Free][web][core]
- C-029 Timer/Manual/Break mode menu (⋮). [Free][web][core]
- C-030 Manual mode: start–end boxes, date picker, duration box, ADD. [Free][web][core]
- C-031 Duration input grammar (60→1h, 123→1:23, 1:1, .5, 2h, 30m). [Free][web][core]
- C-032 Start/end time input grammar (0345, 9.45, 1pm, 130). [Free][web][secondary]
- C-033 Overnight entries show +1 superscript. [Free][web][edge]
- C-034 Edit running entry's start time by clicking time display. [Free][web][core]
- C-035 Project picker: search, client grouping, colour dots, NO CLIENT group, task expander, + Create new Project. [Free][web][core]
- C-036 Quick-create project/tag via Ctrl+Enter. [Free][web][secondary]
- C-037 Tag picker: multi-select, search, quick-create. [Free][web][core]
- C-038 Billable toggle ($) with blue state; resets on project change. [Basic][web][core]
- C-039 Entry list grouped by day with day total and bulk-edit icon. [Free][web][core]
- C-040 Entry row layout (description, project, tags, $, times, date icon, duration, continue, ⋮). [Free][web][core]
- C-041 Inline edit of description, project, tags, time, date, billable from row. [Free][web][core]
- C-042 Continue (▷) restarts timer with same data. [Free][web][core]
- C-043 Row ⋮ menu: Split / Duplicate / Delete / Add as favorite. [Basic][web][core]
- C-044 Delete confirmation modal + green Entry deleted toast + Undo (20 s). [Free][web][core]
- C-045 Split entry dialog (≥ 2 min). [Basic][web][secondary]
- C-046 Duplicate entry. [Basic][web][secondary]
- C-047 Favorite entries (max 5, rename popup, hotkeys 1–5, drag to reorder, only when tracker empty). [Basic][web][secondary]
- C-048 Bulk edit per day (select entries; edit description/project/tags/billable/time/date; bulk delete; select all). [Basic][web][core]
- C-049 Bulk edit "Add to existing" tags mode. [Basic][web][edge]
- C-050 Group similar entries (collapsed n× rows; preference). [Free][web][secondary]
- C-051 Keyboard shortcuts n, c, s, m, 1–5. [Free][web][secondary]
- C-052 Week header with total and "Submit for approval" link. [Std][web][core]
- C-053 Required fields enforcement (Project/Task/Tag/Description) with red asterisk and Fix link. [Basic][web][core]
- C-054 Required Task limits project picker to projects with tasks. [Basic][web][edge]
- C-055 Break mode with default break project; BREAK entries. [Basic][web][secondary]
- C-056 Force timer disables manual mode, start edit, duplicate, split. [Pro][web][secondary]
- C-057 Edit time entry modal from calendar/timesheet. [Free][web][core]
- C-058 Tracker empty state and first-run coachmarks. [Free][web][secondary]
- C-059 Timezone mismatch banner. [Free][web][edge]
- C-060 Long-running timer (8 h) notification (simulate banner). [Free][web][edge]
- C-061 Locked/approved entries show lock/check and block edit. [Std][web][core]
- C-062 Page load "Load more" pagination of older days. [Free][web][secondary]
- C-063 Custom fields inputs on entries (text/number/link/switch/select/multi). [Pro][web][secondary]
- C-064 Time zone display modes (original vs viewer). [Free][web][edge]
- C-065 Duration format Full/Compact/Decimal applied everywhere. [Basic][web][secondary]

## 12.3 Timesheet
- C-066 Timesheet page enable toggle (Workspace settings) + prompt toast. [Free][web][core]
- C-067 Grid rows project/task × Mo–Su cells with weekend tint, totals row/column. [Free][web][core]
- C-068 Add new row with project/task picker. [Free][web][core]
- C-069 Cell duration entry using same grammar; autosave to entries. [Free][web][core]
- C-070 Cell ⋮ adds description/tags/billable/start–end. [Free][web][secondary]
- C-071 Delete row removes week's time (confirm). [Free][web][secondary]
- C-072 Copy last week (activities only / with time) with preconditions. [Free][web][secondary]
- C-073 Save as template + apply with Add/Replace/Skip. [Free][web][secondary]
- C-074 Teammates dropdown to view/edit others. [Basic][web][secondary]
- C-075 Date navigation This week ◀ ▶ + picker. [Free][web][core]
- C-076 SUBMIT FOR APPROVAL with confirm pop-up; Submit Changes after edits. [Std][web][core]
- C-077 Status icons (orange pending, green approved) and locking. [Std][web][core]
- C-078 Time-off rows green with PTO icon. [Std][web][secondary]
- C-079 List-view icon to switch back to tracker view; "Hide time tracker view" setting. [Free][web][edge]
- C-080 Timesheet rejection banner with note. [Std][web][secondary]

## 12.4 Calendar
- C-081 Week grid with sticky day headers, daily totals, today highlight. [Free][web][core]
- C-082 Drag to create entry opening Add time entry modal. [Free][web][core]
- C-083 Drag/resize blocks with 5/15/30/60-minute snap (zoom). [Free][web][core]
- C-084 Block styling (pale fill + 3px project-colour bar). [Free][web][core]
- C-085 Split via block menu. [Basic][web][secondary]
- C-086 Show working days only toggle and weekend greying. [Free][web][secondary]
- C-087 Teammates view (admins). [Basic][web][secondary]
- C-088 Google/Outlook calendar connection with read-only events and "Copy as time entry". [Free][web][secondary]
- C-089 Planned strip showing assignments, holidays, time off. [Pro][web][secondary]
- C-090 Day / Work week / Week / Month views (inferred). [Free][web][secondary]

## 12.5 Projects, tasks, clients, tags
- C-091 Projects list with columns NAME/CLIENT/TRACKED/AMOUNT/PROGRESS/ACCESS. [Free][web][core]
- C-092 Filters Active/Client/Access/Billing + Find by name + APPLY FILTER. [Free][web][core]
- C-093 CREATE NEW PROJECT modal (name, client, colour, public, template). [Free][web][core]
- C-094 Private project option disabled on Free with upgrade nudge. [Basic][web][secondary]
- C-095 Progress bars green→red when over estimate. [Basic][web][secondary]
- C-096 Project page tabs TASKS/ACCESS/STATUS/FORECAST/NOTE/SETTINGS. [Free][web][core]
- C-097 Tasks: add, assignee, estimate, billable, rates, done status, filter Show active/done/all. [Free][web][core]
- C-098 Tasks empty state. [Free][web][secondary]
- C-099 Access tab: add members/groups, PM toggle, member rates. [Basic][web][core]
- C-100 Status tab with tracked/billable/amount, donut, task table. [Basic][web][secondary]
- C-101 Forecast tab/button (scheduled vs tracked). [Pro][web][secondary]
- C-102 Note tab Markdown with 16,384-char limit. [Free][web][secondary]
- C-103 Settings tab: billable, rate, estimate (time/budget, manual/task-based, reset), custom fields. [Basic][web][core]
- C-104 Archive (with mark tasks done), restore, delete. [Free][web][core]
- C-105 Set as template / use template when creating. [Basic][web][secondary]
- C-106 Project alerts at x% of estimate (bell). [Pro][web][secondary]
- C-107 Client list: add/edit/archive/currency. [Free][web][core]
- C-108 Tags list: add/edit/archive. [Free][web][core]
- C-109 Compact project list preference. [Free][web][edge]
- C-110 Project colours (swatches + hex). [Free][web][core]

## 12.6 Team, groups, roles
- C-111 Team page tabs FULL/LIMITED/GROUPS/REMINDERS. [Free][web][core]
- C-112 Team table columns & column chooser. [Free][web][core]
- C-113 ADD FULL MEMBER modal with comma/space/semicolon email parsing. [Free][web][core]
- C-114 Free-plan 5-user cap with upgrade prompt. [Free][web][core]
- C-115 Invited status (envelope), resend, revoke. [Free][web][core]
- C-116 Deactivate/activate single and bulk (active-only/inactive-only selection rule). [Free][web][core]
- C-117 Role assignment modal (+ Role) with Admin/PM/TM; owner-only admin removal. [Basic][web][core]
- C-118 Edit profile modal (week start, capacity, working days, part-time, user ID, user fields). [Free][web][secondary]
- C-119 Billable/cost rate "— | Change" modal with effective date (Today / First entry ever / Custom). [Basic][web][core]
- C-120 Groups tab create/edit/delete, team manager assignment, "+ Group". [Basic][web][core]
- C-121 Reminders tab: add rule, threshold, recipients. [Std][web][secondary]
- C-122 Limited members tab and conversion. [Basic][web][secondary]
- C-123 Transfer ownership deep link, delete user deep link (CAKE.com). [Free][web][edge]
- C-124 Login As (Enterprise). [Ent][web][edge]
- C-125 Filter by role/group/rate; search by name or email. [Free][web][core]

## 12.7 Approvals and lock
- C-126 Approvals page tabs Timesheet/Expenses × Pending/Unsubmitted/Archive. [Std][web][core]
- C-127 Approve, Reject (note required), Approve All, bulk select. [Std][web][core]
- C-128 Request detail view with entries, edit pen. [Std][web][core]
- C-129 Remind to approve / Remind to submit. [Std][web][secondary]
- C-130 Submit for others (single/bulk). [Pro][web][secondary]
- C-131 Archive: history, Withdraw approval (note). [Std][web][core]
- C-132 Withdraw pending by submitter. [Std][web][core]
- C-133 Approval period Weekly/Semi-monthly/Monthly and workflow-change rule. [Std][web][core]
- C-134 Sidebar orange dot on pending approvals. [Std][web][secondary]
- C-135 Multi-level approval (beta) with Add level. [Std][web][edge]
- C-136 Approval icons on entries. [Std][web][core]
- C-137 Lock time and expenses (fixed/auto). [Std][web][core]
- C-138 Approver restrictions (TM or PM not both). [Std][web][edge]
- C-139 Expense approvals tab with Quantity column. [Pro][web][secondary]
- C-140 Rejected note displayed to user. [Std][web][core]

## 12.8 Reports
- C-141 Reports header segmented control Summary/Detailed/Weekly/Shared. [Free][web][core]
- C-142 Date range picker with presets and arrows. [Free][web][core]
- C-143 Filter bar (Team/Client/Project/Task/Tag/Status/Description/Kiosk) with APPLY FILTER and badges. [Free][web][core]
- C-144 Filter value options per §8 (All/Active/Inactive/Groups/Without…). [Free][web][core]
- C-145 Hide/unhide filters dropdown. [Free][web][secondary]
- C-146 Totals strip Total/Billable/Amount. [Free][web][core]
- C-147 Summary group-by up to 3 levels. [Free][web][core]
- C-148 Summary bar chart with Billability/Project dropdown and donut. [Free][web][core]
- C-149 Show estimate / Show amount toggles. [Basic][web][secondary]
- C-150 Detailed table with inline editing. [Free][web][core]
- C-151 Add time for others. [Basic][web][secondary]
- C-152 Time audit menu (without project/task, suspicious duration). [Basic][web][secondary]
- C-153 Detailed bulk edit/delete. [Basic][web][secondary]
- C-154 Weekly report with group by user/project; Show Time↔Amount; show users without time. [Free][web][core]
- C-155 Rounding switch with methods and intervals. [Std][web][secondary]
- C-156 EXPORT menu PDF/CSV/Excel (CSV/Excel paid) with correct headers. [Free][web][core]
- C-157 Customize export dialog with notes footer. [Basic][web][secondary]
- C-158 Quick export. [Free][web][edge]
- C-159 Share report modal (name, public/private, lock dates, Always open as) and Shared tab. [Basic][web][core]
- C-160 Scheduled email reports. [Pro][web][secondary]
- C-161 Free plan 31-day limit message and PDF-only export. [Free][web][core]
- C-162 Create invoice from report. [Std][web][secondary]
- C-163 Attendance report with overtime period and summary. [Std][web][secondary]
- C-164 Assignments report with profit columns. [Pro][web][secondary]
- C-165 Expense report with filters/exports. [Pro][web][secondary]
- C-166 Report generation async state/cancel. [Free][web][edge]
- C-167 Print icon (browser print) (inferred). [Free][web][edge]
- C-168 Dashboard Only me/Team toggle, stats band, daily bars, top-10 activities, donut. [Free][web][core]
- C-169 Team activities table with red running dot. [Free][web][secondary]
- C-170 Dashboard PDF export and user filter. [Free][web][edge]
- C-171 Insights add-on cards. [Pro][web][edge]

## 12.9 Finance: rates, invoices, expenses
- C-172 Workspace billable rate and Finances settings. [Basic][web][core]
- C-173 Rate hierarchy resolution and rate effective-date modal. [Basic][web][core]
- C-174 Cost rates and profit columns. [Pro][web][secondary]
- C-175 Invoice list with status chips and filters. [Std][web][core]
- C-176 Create invoice modal and editor with items/tax/discount. [Std][web][core]
- C-177 Import time/expenses into invoice with grouping options. [Std][web][core]
- C-178 Tax and Tax 2 with Simple/Compound modes. [Std][web][secondary]
- C-179 Record payment, payments list; auto status PARTIALLY_PAID/PAID. [Std][web][core]
- C-180 Send invoice by email (multi-recipient); mark sent. [Std][web][core]
- C-181 Download invoice PDF. [Std][web][core]
- C-182 Invoice settings (Defaults/Appearance/Emails/Bill-from). [Std][web][secondary]
- C-183 Recurring invoices. [Std][web][secondary]
- C-184 Overdue auto-status and reminder. [Std][web][secondary]
- C-185 Void/duplicate/delete invoice and edit restrictions. [Std][web][secondary]
- C-186 Expenses page with ADD EXPENSE modal (receipt, category, quantity). [Pro][web][core]
- C-187 Expense categories (units, archive). [Pro][web][secondary]
- C-188 Expense submit/Pending approval tag/withdraw. [Pro][web][secondary]
- C-189 Expense empty state. [Pro][web][edge]

## 12.10 Time off and scheduling
- C-190 Time off tabs Timeline/Balance/Requests/Policies/Holidays. [Std][web][core]
- C-191 Timeline with green/light green/grey colours. [Std][web][core]
- C-192 Request time off modal with half-day. [Std][web][core]
- C-193 Requests list with Approve/Reject/Withdraw. [Std][web][core]
- C-194 Balance table columns and Manage balance modal. [Std][web][secondary]
- C-195 Create policy modal (all fields). [Std][web][core]
- C-196 Holidays create + Import public holidays. [Std][web][secondary]
- C-197 Auto time-entry creation on approval. [Std][web][secondary]
- C-198 Balance export & history. [Std][web][edge]
- C-199 Schedule page Projects/Team tabs with capacity colours. [Pro][web][core]
- C-200 Create assignment modal with repeat and publish. [Pro][web][core]
- C-201 Drag/split/copy/delete assignments; milestones. [Pro][web][secondary]
- C-202 Unpublished assignment visibility. [Pro][web][edge]

## 12.11 Settings and admin
- C-203 Workspace settings left list and each page layout. [Free][web][core]
- C-204 General settings toggles (default billable, project visibility, organize time by). [Free][web][core]
- C-205 Time tracking settings (force timer, required fields, rounding, lock, approval period, breaks, favorites). [Basic][web][core]
- C-206 Finances settings. [Basic][web][core]
- C-207 Time planning settings. [Std][web][secondary]
- C-208 User activity settings (GPS, audit log, screenshots). [Pro][web][secondary]
- C-209 Kiosk settings. [Basic][web][secondary]
- C-210 Security settings (region, subdomain, SSO, SCIM). [Ent][web][secondary]
- C-211 Accounts tab (API key). [Free][web][secondary]
- C-212 Roles & permissions page with Save changes. [Basic][web][core]
- C-213 Integrations & add-ons marketplace grid. [Free][web][secondary]
- C-214 Import/Export wizard (types, mapping, revert). [Basic][web][secondary]
- C-215 Custom fields management. [Pro][web][secondary]
- C-216 Subscription page (annual/monthly, plan cards, Billing/Plans tabs, FAQ). [Free][web][core]
- C-217 Plan gating UI (lock icons, upgrade modals). [Free][web][core]
- C-218 Audit log page. [Ent][web][edge]
- C-219 SSO configuration forms. [Ent][web][edge]
- C-220 Data region selection. [Pro][web][edge]

## 12.12 Kiosk, activity, GPS
- C-221 Kiosks page and Create kiosk modal. [Basic][web][secondary]
- C-222 Kiosk launch screen: profile list, PIN pad, QR option. [Basic][kiosk][secondary]
- C-223 Clock in/out and break actions with confirmation screens. [Basic][kiosk][secondary]
- C-224 Photo capture step. [Pro][kiosk][edge]
- C-225 Team dashboard clocked-in/on-break. [Basic][web][edge]
- C-226 Activity → Locations map with route replay. [Pro][web/mobile][edge]
- C-227 Activity monitoring pages and productivity rules. [Pro][web][edge]
- C-228 Screenshots gallery with blur. [Pro][web][edge]

## 12.13 Mobile, desktop, extension
- C-229 Mobile sidebar and Time Tracker list (50 entries). [Free][mobile][core]
- C-230 Mobile timer bottom bar; Timer/Manual/Break/Pomodoro. [Free][mobile][core]
- C-231 Swipe actions. [Free][mobile][secondary]
- C-232 Mobile time off Timeline/Balance/Requests. [Std][mobile][secondary]
- C-233 Mobile expenses/reports/manage. [Free][mobile][secondary]
- C-234 Mobile themes. [Free][mobile][edge]
- C-235 Desktop mini timer and auto tracker. [Free][desktop][secondary]
- C-236 Idle detection dialog. [Free][desktop][secondary]
- C-237 Pomodoro settings. [Free][desktop/ext][secondary]
- C-238 Extension popup timer and integration buttons. [Free][ext][secondary]

## 12.14 Cross-cutting
- C-239 Toast patterns (success/undo/error). [Free][web][core]
- C-240 Empty states for each list. [Free][web][core]
- C-241 Confirmation modals for destructive actions. [Free][web][core]
- C-242 Form validation messages for required fields. [Free][web][core]
- C-243 Timezone handling and weekly boundaries (week start). [Free][web][core]
- C-244 Currency formatting (symbol/code). [Basic][web][secondary]
- C-245 Responsive behaviour (collapsed sidebar) (inferred). [Free][web][edge]
- C-246 Keyboard accessibility for modals (Esc closes). [Free][web][edge]
- C-247 Pagination and page-size pickers on long lists. [Free][web][secondary]
- C-248 Table sorting headers. [Free][web][core]
- C-249 Search boxes with debounce. [Free][web][core]
- C-250 Role-based hiding of nav items/pages. [Basic][web][core]
- C-251 "Hide pages from regular users". [Basic][web][secondary]
- C-252 Workspace currency & multi-currency totals. [Free][web][secondary]
- C-253 Locked-date edits blocked with error message. [Std][web][core]
- C-254 Notification emails preview (inferred mock emails). [Free][web][edge]
- C-255 Webhooks/API pages inside Integrations (API key reveal, webhooks table). [Free][web][edge]
- C-256 Marketplace add-on card actions Settings/View/Enable/Uninstall. [Free][web][edge]
- C-257 Pumble notification settings tab. [Free][web][edge]
- C-258 Sidebar custom labels via Organize time by. [Free][web][edge]
- C-259 Invoice number editing/no prefix. [Std][web][edge]
- C-260 Archived entities hidden by default with Show archived filters. [Free][web][core]
- C-261 Per-plan limit messages (e.g. "Upgrade to export CSV"). [Free][web][core]
- C-262 PDF export preview mock (hh:mm only). [Free][web][edge]
- C-263 CSV preview with exact header row. [Basic][web][core]
- C-264 Data export by year. [Basic][web][edge]
- C-265 Beta testing program page ("COMING SOON"). [Free][web][edge]
- C-266 Sample-data removal flow. [Free][web][secondary]
- C-267 Trial expiry downgrade modal listing deactivated users. [Free][web][edge]
- C-268 Kiosk failed-PIN lockout message. [Basic][kiosk][edge]
- C-269 Utilization "/" and "999%+" display rules. [Pro][web][edge]
- C-270 Overtime/undertime calculations per Daily/Weekly/Monthly. [Std][web][secondary]
- C-271 Break filter (>30 min). [Std][web][edge]
- C-272 Assignment profit (expected vs realized). [Pro][web][edge]
- C-273 Project estimate reset (weekly/monthly/yearly). [Pro][web][edge]
- C-274 Task-based estimate rollup. [Basic][web][edge]
- C-275 Group-based access inheritance. [Basic][web][edge]
- C-276 Tag filter modes Contains/Does not contain/Contains only. [Free][web][secondary]
- C-277 Status filter options (Billable, Non-billable, Approved, Pending, Invoiced). [Free][web][secondary]
- C-278 Report “Without project/client/task/tag” options. [Free][web][secondary]
- C-279 Shared report viewer limitations. [Basic][web][edge]
- C-280 Report share lock dates. [Basic][web][edge]
- C-281 Reports reflect creator timezone/permissions. [Basic][web][edge]
- C-282 Inactive users visible only via Inactive filter. [Free][web][edge]
- C-283 Deleted users anonymised in reports. [Free][web][edge]
- C-284 User profile week start override. [Free][web][edge]
- C-285 Part-time capacity influences attendance/time-off. [Std][web][edge]
- C-286 Holiday per-assignee configuration. [Std][web][edge]
- C-287 Time-off balance expiry and negative-balance reset. [Std][web][edge]
- C-288 Kiosk universal PIN and CSV PIN delivery. [Basic][web][edge]
- C-289 SCIM enable (Base URL + token display). [Ent][web][edge]
- C-290 Subdomain creation flow. [Ent][web][edge]
- C-291 OAuth/SAML IdP template selection UI. [Ent][web][edge]
- C-292 Audit log filters and CSV export. [Ent][web][edge]
- C-293 Custom user fields on Team page. [Pro][web][edge]
- C-294 Import users CSV with roles. [Basic][web][edge]
- C-295 Revert import (48 h). [Basic][web][edge]
- C-296 Expense receipt upload validation (type/size). [Pro][web][edge]
- C-297 Mileage-style unit categories. [Pro][web][edge]
- C-298 Invoice discount % and negative-line workaround. [Std][web][edge]
- C-299 Email invoice template parameters. [Std][web][edge]
- C-300 CAKE.com Bundle plan card with BEST VALUE. [Free][web][secondary]

---

# 13. Sample data suggestions and iconic UI strings

## 13.1 Suggested seed data
**Workspace:** "Northwind Studio" (owner: Priya Raman, owner/admin), week start Monday, 12h/24h per locale, USD.

| Users (Full) | Role | Group | Billable / Cost rate |
|---|---|---|---|
| Priya Raman | Owner | Management | 120 / 70 |
| Marcus Lee | Admin | Management | 110 / 65 |
| Amy Smith | Team manager (Design) | Design | 95 / 55 |
| James Anderson | Member | Dev | 100 / 60 |
| Lara Peterson | Project manager | Dev | 105 / 62 |
| Mike Johnson | Member | Support | 70 / 40 |
| Sofia Alvarez | Member (part-time 20h) | Design | 85 / 50 |
| Limited users: Warehouse Kiosk 1, Front Desk | Limited | — | — |
| Pending invite: new.hire@northwind.test | Invited | — | — |
| Deactivated: Old Contractor | Inactive | — | — |

**Clients:** Acme Retail (USD), Globex Corp (EUR), Initech (USD), "No client".
**Projects (colours):** Website Redesign [Acme Retail, teal `#009688`, billable, 120h estimate, tasks Design/Dev/QA], Mobile App [Globex, blue `#03A9F4`], Retainer Support [Initech, orange `#FF9800`, monthly budget reset], Internal [No client, grey, non-billable], Training [purple `#9C27B0`], plus sample "[SAMPLE] Project Alpha/Beta/Gamma" if mimicking onboarding.
**Tags:** meeting, bug, review, travel, urgent.
**Time entries:** ~150 across 4 weeks with: running timer on Amy; overnight entry; break entries; entries with each billable state; one locked/approved week, one pending week, one rejected week with note "Missing Friday hours"; entries missing project for Time audit; 9h+ entries for suspicious duration.
**Time off:** policies Vacation (days, accrual monthly 1.67, half-day), Sick (hours), Unpaid; holidays Jan 1, Jul 4, Dec 25 (annual); requests pending/approved/rejected.
**Expenses:** Mileage (unit "mile", $0.67), Meals, Software; receipts.
**Invoices:** INV-1 Paid, INV-2 Sent, INV-3 Partially paid, INV-4 Overdue, INV-5 Unsent, INV-6 Void (note Clockify auto-numbers "Invoice1…").
**Kiosk:** "Front Desk" kiosk with 6-digit PINs; one user on break.
**Schedule:** 8 assignments incl. recurring weekly, one overbooked user (red), milestones.

## 13.2 Iconic strings (verbatim)
- "What are you working on?" / "What have you worked on?"
- "+ Project", "Search Project or Client", "+ Create new Project", "NO CLIENT"
- "Press Ctrl+Enter to quickly create '…' tag."
- "Entry deleted" / "Undo" / "Are you sure you want to delete entry?" / "DELETE"
- "This week", "Week total: 13:31:32", "Submit for approval", "Submit Changes"
- "Add new row", "Copy last week", "Save as template", "SUBMIT FOR APPROVAL", "Teammates"
- "Copy activities only", "Copy activities and time"
- "TIME REPORT", "Summary | Detailed | Weekly | Shared", "APPLY FILTER", "Total", "Billable", "Amount", "Group by:", "Show estimate", "Rounding", "Show amount", "Create invoice"
- "Time audit", "Add time for others", "Billability", "Most tracked activities", "Only me", "Team"
- "CREATE NEW PROJECT", "Find by name", "TASKS / ACCESS / STATUS / FORECAST / NOTE / SETTINGS"
- "No tasks yet — Add your first one and start tracking progress."
- "ADD FULL MEMBER", "Invite by email — Separate multiple emails with commas, spaces, or semicolons.", "Insert names", "SEND INVITE"
- "Add new tag", "Add new Client", "Show active", "Search by name"
- "ADD EXPENSE", "No results — Try adjusting the filters to get some results."
- "Pending", "Unsubmitted", "Archive", "Approve All", "Remind to approve", "Remind to submit", "Withdraw approval", "Withdraw pending"
- "Request time off", "Create Policy", "Create Holiday", "Import public holidays", "Manage balance"
- "Annual (SAVE 20%)", "Monthly", "BEST VALUE", "7 days left in trial", "UPGRADE", "REMOVE SAMPLE DATA"
- "You are currently using sample data to help you explore"
- "I'm here to [Select primary goal] with my team of [Select size] and our primary billing model is [Select model]"
- "Your trial starts today!", "Help us customize your Clockify experience"
- "Bill clients accurately", "Keep projects profitable and on budget", "Manage team payroll", "Monitor employee screens or location", "Plan projects and track progress"
- "Clock in", "Clock out", "Start break", "Finish break"
- "Timer Mode", "Manual Mode", "Break Mode"
- "Discard idle time", "Discard and continue", "Keep idle time"

## 13.3 Realistic numerics for fidelity
- Duration formats: Full `01:30:00`, Compact `1:30`, Decimal `1.50`.
- Week total `13:31:32`; report totals `92:31:32`; amount `468,00 USD` (locale-sensitive).
- Dates: "Tue, Oct 20" day headers; times `04:07 - 04:09`.

---

# 14. Source URLs consulted and what each yielded

> Searches with snippet-only value are marked (snippet). Sources accessed 2026-12-10/11. Screenrove and Help Center content is the primary evidence for UI strings; changelog for recency.

## 14.1 Clockify marketing & pricing
| URL | Yielded |
|---|---|
| https://clockify.me/pricing | Plan prices, plan feature lists, FAQ, kiosk pricing, success-rep seat thresholds, trial |
| https://clockify.me/pricing?campaign_id=680&… (snippet) | Basic/Free feature bullets, "invite up to 4" FAQ |
| https://clockify.me/help/administration/billing/subscription-plans | Plan → feature lists (Free/Basic/Standard/Pro/Enterprise/Bundle) |
| https://clockify.me/help/administration/billing/updates-to-clockify-free-plan | Free plan limits, auto trial, user cap, 31-day report limit, PDF-only |
| https://clockify.me/learn/resources/clockify-free-plan-features/ | Free feature overview, user limit (Apr 2026) |
| https://hourtick.com, https://invoisin.com (pricing mirrors) | Pricing cross-check Dec 2026 |
| https://brand.cake.com | Brand colours/shape rules |

## 14.2 Help Center (clockify.me/help/…)
| URL (path) | Yielded |
|---|---|
| /whats-new (changelog) | Monthly 2025–Dec 2026 changes (Time off, Approvals, Kiosk, Attendance, Activity monitoring, SCIM, imports, etc.) |
| /getting-started/workspace-settings | Full workspace settings catalogue |
| /getting-started/single-sign-on-sso | SSO/SAML/OIDC/Okta steps, subdomain |
| /administration/scim-user-provisioning | SCIM enabling, behaviours, Okta steps |
| /administration/inviting-users | Team table customisation, roles, deactivate/delete, transfer ownership |
| /administration/bulk-activate-or-deactivate-team-members | Bulk rules |
| /administration/edit-profiles | Edit profile fields |
| /getting-started/getting-started-as-admin-and-workspace-owner/* | Invite/assign roles, edit entries, approve entries, bulk submit |
| /track-time-and-expenses/time-tracker (via search) | Timer, manual, shortcuts, parsing |
| /track-time-and-expenses/approval, /submit-time-expenses-for-approval, /notifications-in-clockify | Approval flows, reminders |
| /track-time-and-expenses/time-audit | Time audit options |
| /reports/filtering-reports | Filter list, group-by |
| /troubleshooting/permissions/overlapping-entries | Overlap rules, Force timer |
| /troubleshooting/troubleshooting-sso | SAML pitfalls |
| /projects/managing-people-on-projects | Public/private projects |
| /activity-monitoring/overview/activity-monitoring-basics | Utilization, productivity categories |
| /help/glossary, timesheet FAQ, projects pages, time-off pages, invoice pages, kiosk pages, GPS pages, auto-tracker pages, rounding, lock, custom fields, import pages (via search snippets & saved pages) | Detailed rules in §6, §9 |
| Android/iOS/Mac app help pages | Mobile/desktop UI & behaviours |

## 14.3 Changelogs / updates
| URL | Yielded |
|---|---|
| https://cake.com/updates | Q2–Q4 2026 product update headlines (Activity Monitoring, Kiosk photo capture, Attendance update, add-on pricing, Audit logs) |
| https://cake.com/updates/scim-provisioning | SCIM availability/Enterprise-only/owner-only |

## 14.4 API/developer
| URL | Yielded |
|---|---|
| https://docs.clockify.me | Auth headers, rate-limit intro |
| https://github.com/apet97/clockify-ts-sdk (OpenAPI 2026-05-12 mirror, webhook-events.ts, approvals.ts) | Schemas, enums, webhook event list, approval states |
| https://www.withone.ai/knowledge/clockify/… | Time-entry & user-filter schema details |
| https://docs.pinkfish.ai/…/clockify-workspace | User filter params |
| https://clockify-api.readthedocs.io | Time entry/project model |
| https://dev-docs.marketplace.cake.com/clockify/build/manifest/webhooks.html | Webhook categories |
| https://vxagents.net/marketplace/specs/clockify-timesheet-approvals-expenses-… | Approval and expense API semantics |
| https://cdn.cdata.com/help/FAN/api/clockify/pg_clockifytable-projects.htm | Project columns |

## 14.5 UI capture / review sources
| URL | Yielded |
|---|---|
| https://screenrove.com/clockify/design and /flows | Exact fonts/colours/dimensions, sidebar items, onboarding modal text, report layouts, team tabs, subscription page, preferences, dark mode (UI as of 2026-10-22) |
| https://uizze.com (Clockify) | Layout corroboration |
| G2 / Capterra / TrustRadius / Timely review pages (snippets) | UI impressions ("clean", "old-school", clutter) |
| https://forum.clockify.me/t/overlapping-time/304 | Overlap policy |

## 14.6 Known gaps (not verified)
1. Exact Summary/Weekly CSV header text (only Detailed field list verified; others inferred).
2. Full email-notification toggle list on Profile → Email notifications.
3. Exact Reports flyout section titles beyond Summary/Detailed/Weekly/Shared/Attendance/Assignments/Expense detailed.
4. Dec 2026 add-on per-seat prices; Pro/Enterprise kiosk seat prices (partially unclear).
5. Expense API field names (partially inferred).
6. Chrome Web Store listing text, Linux app UI, Kiosk app pixel detail, Pumble/Plaky add-on UI.
7. Exact time-zone-mismatch banner wording, "Required fields" error copy.
8. Feb–Mar 2026 minor UI changes beyond changelog headlines.
9. Colour of invoice status chips (inferred).
10. Exact modal widths/shadows for non-onboarding modals (600px reported; others inferred).

---

*Completion note:* This is a research/reference document; per repository rules it lives under `documents/other/`. No application code was modified.
