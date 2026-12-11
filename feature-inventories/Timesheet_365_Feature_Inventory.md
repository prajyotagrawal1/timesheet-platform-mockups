<!-- Project tags (PROJECT_TAGS.md): @/documentation @modhr/documentation @/development-process -->

# Timesheet 365 (Apps 365 / HR365 / Cubic Logics) — Exhaustive Feature Inventory

> **Purpose:** acceptance checklist for a high-fidelity, fully interactive HTML mock-up of the Timesheet 365 workflow
> (employee fills weekly/daily timesheet or uses Track Time → submits → multi-level approval → reports / invoice / export / Power BI,
> plus leave, projects, tasks, expenses, planning).
> **Research date:** 2026-12-11. **Newest product build verified:** `26.1113.1834.0000` (released 13-Nov-2026; Marketplace `offerVersion 26.1113.1834.0`, catalog last modified 2026-11-16).
> **Primary evidence:** the vendor's own Knowledge Base (`kb.hr365.us/online-timesheet-software/`, Admin Guide + Release Notes + FAQ), the Microsoft Marketplace catalog record and 5 listing screenshots, the 2026 datasheet PDF, the apps365.com product/pricing/blog pages, and the sibling-product KBs (Time Off Manager 365, Expense 365) that Timesheet 365 integrates with.

## 0. How to read this document

| Marker | Meaning |
| --- | --- |
| *(verified)* or no marker | Taken from vendor docs / listing / screenshots. |
| *(inferred)* | Not stated by vendor; inferred from UI screenshots, adjacent products, release notes or industry convention. Treat as a design suggestion, not a fact. |
| *(marketing-only)* | Claimed on vendor marketing pages but not evidenced in the admin docs or screenshots. Build only if you want the claim, as a shallow/stub feature. |
| *(conflict)* | Vendor sources disagree; both versions shown. |
| `[PLAN]` | Edition gating: `Std` Standard, `Plus`, `Prem` Premium, `Ent` Enterprise, `All`. Gating comes from the older-but-consistent plan table (see §1.3) and is partly *(inferred)* for newer features. |
| `[PLATFORM]` | `SPO` SharePoint Online web part / full page, `Teams` personal/channel tab, `Outlook` calendar sync / add-in, `Mobile` responsive, `PA` Power Automate, `PBI` Power BI, `Adj` sibling product (Time Off Manager 365, Expense 365). |

### 0.1 Five things the mock-up author must know before starting (reality check vs. the brief)

1. **Timesheet 365 is a SharePoint Framework (SPFx) app, not a standalone SaaS.** It is a SharePoint Online web part / full-page app that is also surfaced as a Teams personal tab or Teams channel tab. All data is stored in **SharePoint lists in the customer's own tenant**; there is no vendor-hosted database. There is **no standalone web app, no native iOS/Android app, and no Dynamics 365 Business Central connector** in any vendor source (searched explicitly). "Mobile" = responsive UI inside SharePoint/Teams mobile app. Power Apps / Power Virtual Agents / Planner / Outlook are described as integrations. Anything in the brief about Business Central or a standalone app is therefore **not verifiable** and should be treated as out-of-scope or a stub.
2. **The weekly grid is the heart of the product** and its real column set, toolbar, tab bar and colours are known from vendor screenshots (see §2 and §4.2).
3. **Leave/Absence and Expenses are NOT inside Timesheet 365.** They are separate sibling apps (**Time Off Manager 365** and **Expense 365 / Expense Tracker 365**). Timesheet 365 only has a single toggle `Integrate with Time-Off Manager` (Enterprise) that imports approved leave so users cannot log hours into leave windows. For the mock-up the user wants "leave, expenses" — §4.14 and §4.15 document the sibling apps so you can mock them as adjacent modules.
4. **There is no dedicated "Resource Planner" screen or capacity heat-map in the admin docs.** Marketing pages claim "Resource Allocation / visual schedules" *(marketing-only)*. What does exist and is verifiable: per-task `Allocated Task Hours`, per-project `Allocated Hours` / `Project Planned Hours` (Feb-2026), `Disallow Exceeding Allocated Task Hours`, `Project Status – Allocated vs Completion`, and the Dashboard. A separate sibling product `RM365` exists on the KB root (not researched in depth).
5. **Pricing is inconsistent across vendor pages** (three different price sets, one page contains another product's feature list). See §1.3 for the reconciliation and a recommended mock-up choice.

---

## 1. Identity, editions & plan matrix

### 1.1 Identity

| Field | Value |
| --- | --- |
| Product name | **Timesheet 365** (legacy names: *Timesheet Plus – HR365* [AppSource `WA200000161`, 4.6★ / 13 ratings], *Timesheet Classic*) |
| Marketplace tagline | "Timesheet 365 – Smart Time Tracking for Microsoft 365" |
| Older tagline | "Smart and modern way to manage timesheets for the employees" |
| Website tagline (2026) | "Every hour logged, every project billed automatically in Microsoft 365" (datasheet); "Automate Timesheets, Approvals & Reporting 2× Faster with AI-Enabled SharePoint Time Tracking" (product page H1) |
| Publisher (Marketplace) | **Apps 365 & HR365** (publisher ID `PN200001575`, MPN `4552499`); company behind it: **Cubic Logics** (datasheet footer "© 2026 Cubic Logics"); HQ India per Microsoft certification form; offices Dover DE (USA), Toronto (Canada), Dubai (UAE) |
| Marketplace offer ID | `WA200005552`; offer type `Office365` (SharePoint add-in/SPFx); applicable products `Office365`, `SharePoint`, supported `SharePoint_Online` and "SharePoint 2016 or later" |
| Categories | Accounting & Finance · Productivity · Project Management; industries Finance, Professional Services |
| Marketplace keywords | "time sheet app", "employee timesheet app", "time tracking system" |
| Rating | **4.9 (4.908) from 87 Marketplace ratings** (85 × 5★, 2 × 1★); G2 quoted as 4.8, Capterra 4.5 (vendor blog); site schema claims 4.90 / 2,319 ratings *(marketing)* |
| Trust claims | "12,100+ deployments from 172 countries"; SOC 2 Type II (cert 2025-01-09), ISO 27001 "Yes" (MS cert form); GCC / GCC High ready; "Microsoft Certified App" (M365 App Certification type 3); datasheet also claims DCAA / SOX / FLSA compliance and "Zero Trust" *(conflict: MS certification form lists SOX = N/A, HIPAA = No, FedRAMP = No, GDPR requirements = No)* |
| Languages | English, Czech, Dutch, German, French, Hungarian, Italian, Japanese, Polish, Portuguese, Russian, Spanish, Ukrainian (Marketplace list; Settings language dropdown also lists Arabic) |
| Recommended browsers | Edge (Chromium), Chrome, Safari, Firefox; Internet Explorer not recommended |
| Support | `appsupport@apps365.com`; live chat; "24/5" support (KB FAQ); one free customization up to 4 hours (worth $400) bundled with purchase |
| AI statement (conflict) | Marketing: Microsoft Copilot integration, "AI-assisted project insights", "Automated time capture". MS certification form (updated 2025-09-26): *"Is AI functionality part of the app's features? No."* |
| Hosting | PaaS on Azure for the vendor's licence/support plane; customer data in tenant SharePoint lists; MS cert form: "does not store Microsoft customer data" |
| Trial | **14-day fully-featured free trial for one Microsoft 365 tenant**, no credit card. After expiry: "only **3 users** can use the application" (KB FAQ). Older listing text: "free up to 1 user forever" *(conflict, legacy)*. |
| Licence validation | After purchase vendor flips licence status; admin verifies in the app's **Help panel → License Validation**; **Help → Product Activation** |
| Purchase channels | apps365.com cart, Microsoft AppSource ("external purchase"), Azure Marketplace / Enterprise Agreement; NPO and government-funded education special pricing (form "NPO Price Request"); 50+/500+ users "Contact us for special price"; "Request a Custom Quote" form with user-count buckets: Upto 50 · 50-100 · 100-200 · 200-300 · 300-500 · 500-750 · 750-1000 · 1000-1500 · 1500-2000 · 2000-5000 · 5000 and above |
| Version history (selected) | 12.23.927 (26-Sep-2024) first modern release notes with Reports → … → 24.0424 (Approval Workflow) → 24.0704 (custom field in weekly timesheet) → 25.723 (Dashboard, audit logs, custom columns) → 25.1023 (Delegation) → 26.219 (Project Planned Hours, PDF itemized export) → 26.518 (Planner + Outlook integration, weekday/weekend hours) → 26.805 (Excel Migration, Teams smart reminders, custom theme, dept-based task allocation) → 26.923 → **26.1113 (Monthly Timesheet, Template Preview, Apply Column Layout to All Users)** |

### 1.2 Deployment / hosting variants

| Variant | Verified? | Notes |
| --- | --- | --- |
| SharePoint Online **web part** (inside a modern page) | Yes | Added with "+" → *Timesheet 365* on a site page; page title area can be set to *Plain*; recommended **Full Page** layout |
| SharePoint **full-page app** | Yes | Admin toggles "Hide SharePoint Page's Default Components" to remove side nav, top bar, site header, comments, etc. |
| **Teams personal app** (left rail) | Yes | Data stored in the tenant **root site** (`https://<tenant>.sharepoint.com`); separate fresh install from any non-root SharePoint install |
| **Teams channel tab** | Yes | Data stored in the SharePoint site linked to that team; add via "+" tab → Timesheet 365 |
| Install source | Yes | (a) SharePoint Store (AppSource), (b) package upload to tenant App Catalog; both keep data in SharePoint lists, switching between them loses nothing; downgrade via App Catalog → Version History → Restore → Deploy |
| Outlook | Partial | Calendar events synced *into* the weekly grid via Graph `Calendars.Read` (KB "Calendar Event Sync"); marketing also mentions "Outlook timesheet / emails into time entries" *(marketing-only)*; **no separate Outlook add-in manifest documented** |
| Power Apps / Power Virtual Agents | Marketing-only | Pages say "build custom apps with Power Apps"; data is in SharePoint lists so Power Apps/Power BI/Power Automate can connect (KB FAQ) |
| Business Central / Dynamics 365 | **Not found** | No vendor source |
| Standalone web/mobile app | **Not found** | Only responsive SharePoint/Teams; marketplace says "Mobile device interface for easy time registration" |
| Guest / external users | Yes (Ent) | Add guest in Entra ID, grant site member + app-catalog read access, run SharePoint Online PowerShell script; setting "Add Office 365 external users" |

### 1.3 Plans, prices, feature gating

**Three conflicting price sets exist.** Recommended mock-up choice: use **Set A** (named plans, per-site-bundle pricing, explicit feature lists) and show **Set C** ("Starting from $74.99 / month billed annually") in marketing copy.

**Set A — hr365.us / cubiclogics.com / "Timesheet 365 vs Timesheet Pro 365" blog (Sep–Dec 2026)** — all "per month, billed yearly", USD, 14-day free trial, "Includes one free customization (up to 4 hours, worth $400)":

| Plan | Price | Users included | Feature list (verbatim-ish) |
| --- | --- | --- | --- |
| **Standard** | **$49.99 /mo** | Up to 10 users | 2 support tickets per year · Free updates via Microsoft store · Integrates with Office 365 · SharePoint-hosted app · Data stays in your SharePoint · Weekly / Daily timesheets · Selection of Project / People Manager · Auto approve timesheets · Track hours, log hours & live tracking · Draft / Submit / Approve timesheets · Project / Tasks tracking · Daily / Weekly / Monthly reports |
| **Plus** | **$74.99 /mo** | Up to 20 users | Everything in Standard + 4 support tickets per annum · **Clone weekly time sheets** · Detailed project report · **Billable / non-billable hours tracking** · Configure flat hourly cost for projects · **Four user roles** · My team report · Configure user-specific hourly cost · Bulk project / task creation · Add custom columns · Self-assign task option |
| **Premium** | **$149.99 /mo** | Up to 30 users, **+$2 / additional user** | Everything in Plus + Unlimited support · Free updates with support · Configure user-specific rates · Flat hourly cost for projects · **Additional Program Manager role** · My team report · **Pending weekly timesheet reminders** · Bulk project / task / **activities** creation · **Activity tracking** · Select week days for time tracking · Add Office 365 external users (optional) · Disable projects |
| **Enterprise** | **$199.99 /mo** | Up to 30 users, **+$3 / additional user**; 500+ users "contact us" | Everything in Premium + **Configure start day of the week** · **Integrate with Time off Manager Plus** · **Project end date & notifications** · **Email Templates** · Delete projects · **Add Office 365 external users** · **Customize with Power Automate** · **API connectivity** · **Connect with Power BI** · **Dedicated Account Manager** |

Release-note & blog adjustments to Set A: release 24.0704 says *"Included an email template feature in the **Premium** plan"* (conflict with Enterprise); the Apploye comparison blog says *"Microsoft Copilot and Power BI integration (**Enterprise tier**)"*; the Timesheet Pro 365 comparison blog lists Enterprise as including "Time off Manager integration, Project end dates & notifications, Email templates, Delete projects, External users, Power Automate, API, Power BI, Dedicated Account Manager".

**Set B — apps365.com `/sharepoint-time-tracking-timesheet-365/pricing/` (2026-06 template)** *(conflict, and the page is evidently a copy of Helpdesk 365's pricing template)*: Standard **$19.99** / Plus **$29.99** / Premium **$49.99** / Enterprise **$69.99** *per user / month, billed yearly, minimum 5 users*; the bullet lists on that page are Helpdesk features ("ticket requesters", "Canned responses", "Kanban View", "SLA"…). **Do not copy those bullets.** Page FAQ (usable): "All plans include core time tracking, project timesheets and approvals with Microsoft 365 integration"; "Charges are computed by number of active users"; "No additional cost for mobile (Android/iOS), desktop (Windows/Mac), Teams or SharePoint access"; "You can upgrade your plan any time"; "All prices in USD".

**Set C — datasheet DS-TS365-VER001-0726 / product page:** "Starting from **$74.99 per month, billed annually**"; "Flexible plans for SMEs to enterprise"; "Special rates for nonprofits & govt-funded education"; "Enterprise (50+ users) special volume pricing, purchase via Azure Marketplace or Enterprise Agreement"; "14-days full-featured trial, no credit card".

**Set D — vendor blog (QuickBooks roundup):** "Free 14 days trial; paid: $5/user/month" *(marketing, unreliable)*.

**Mock-up recommendation:** a Plans screen (in Help → License Validation or an "Upgrade" modal) with four cards Standard / Plus / Premium / Enterprise, Set A prices; a lock icon + "Available in Plus" tooltip on gated features (Clone, Billable toggle, Program Manager role, Pending timesheet reminders, Email Template, Time-Off integration, Power BI). Trial banner: "Trial: 14 days left — 3 users after expiry".

### 1.4 Edition gating matrix (Set A + inferred)

| Feature | Std | Plus | Prem | Ent | Source |
| --- | --- | --- | --- | --- | --- |
| Weekly + Daily timesheet, Draft/Submit/Approve, Track/Log hours, auto-approve | ✔ | ✔ | ✔ | ✔ | Set A |
| Project/People-manager selection as approver | ✔ | ✔ | ✔ | ✔ | Set A |
| Daily/Weekly/Monthly reports | ✔ | ✔ | ✔ | ✔ | Set A |
| Clone weekly timesheet | – | ✔ | ✔ | ✔ | Set A |
| Detailed project report, My Team report | – | ✔ | ✔ | ✔ | Set A |
| Billable / non-billable | – | ✔ | ✔ | ✔ | Set A |
| Flat hourly cost per project; user-specific hourly cost | – | ✔ | ✔ | ✔ | Set A (Plus lists "user specific hourly cost", Premium "user specific rates") |
| Four user roles | – | ✔ | ✔ | ✔ | Set A |
| Bulk project/task creation; custom columns; self-assign task | – | ✔ | ✔ | ✔ | Set A |
| Program Manager role (5th/6th role); pending weekly timesheet reminders | – | – | ✔ | ✔ | Set A |
| Bulk activities; Activity tracking; select week days for tracking; disable projects | – | – | ✔ | ✔ | Set A |
| External (guest) users | – | – | opt. | ✔ | Set A |
| Start day of week config; Project end date & notifications; Delete projects | – | – | – | ✔ | Set A |
| Email Templates | – | – | (✔ per 24.0704) | ✔ | conflict |
| Time Off Manager integration | – | – | – | ✔ | Set A |
| Power Automate customisation; API; Power BI | – | – | – | ✔ | Set A |
| Approval Workflow (multi-level), Delegation, Dashboard, Audit Log, Excel Migration, Monthly Timesheet, Planner/Outlook sync, Invoice module | ? | ? | ? | ✔? | **not gated in any source** *(inferred: Ent or Premium+)* |
| Dedicated Account Manager; unlimited support tickets | – | – | unlimited tickets | ✔ | Set A |

---

## 2. Visual design

### 2.1 Overall look

Timesheet 365 is a **Fluent-UI-styled SPFx app that renders inside the SharePoint suite chrome** (or the Teams chrome). It is *not* a branded standalone shell. Screenshots show:

- **Host chrome (SharePoint):** blue suite bar `#0078D4` with waffle (app launcher) at far left, the word "SharePoint" in white bold Segoe UI, centred white rounded search box "Search this site", and right-aligned icons (megaphone/announcements, Power-Automate-like flow icon, gear, "?" help, round user photo). For Teams the host chrome is the Teams purple/indigo frame (Teams chrome `#5B5FC7` family, *inferred*).
- **App chrome:** a **narrow vertical left icon rail** (~34 px wide, collapsible via a hamburger "☰" at top) in **dark blue `#005A9E`** (Fluent themeDark) containing white outline icons; when expanded (see Marketplace screenshot 5) it shows a logo block (round clock icon + "Timesheet 365") and a text menu.
- **Page header band:** a row of **blue rectangular "tab buttons"** (not Fluent Pivot underlines): `Status · My Task · Weekly Timesheet · Track Time · Approval · Task status`. Inactive = `#005A9E` with white text; **active = lighter `#2B88D8`** with bold white text. Each has a small outline icon (list-check, person, plus, plus, check, list).
- **Typography:** **Segoe UI** (SharePoint default stack: `"Segoe UI","Segoe UI Web (West European)",-apple-system,BlinkMacSystemFont,Roboto,"Helvetica Neue",sans-serif`); body 14 px; grid header 13–14 px semi-bold in brand blue; dashboard KPI numbers ~32 px bold white.
- **Density:** compact data grid, 1 px light-grey row separators, no zebra striping (rows are `#F4F4F4` when read-only/disabled, white when editable), pagination "Entries [10 ▾]  ‹ 1 ›" bottom-right with "1 of 1" bottom-left.
- **Icons:** Fluent MDL2 / Office UI Fabric outline icons (clock/calendar-week, clipboard, bar-chart, person+gear, card, gear, "?" ).

### 2.2 Colour tokens (sampled from vendor screenshots; hex are measured, names are Fluent-equivalents)

**Default (blue) theme — Settings → General → Theme options: Dark Mode, Light Mode, Site Theme, Custom Theme**

| Token | Hex | Where |
| --- | --- | --- |
| Suite bar | `#0078D4` | SharePoint top bar |
| Brand dark (left rail, tab buttons, primary button "Submit", modal title bars, "Add Project" header) | `#005A9E` | Fluent themeDark |
| Active tab / selected radio / secondary accent | `#2B88D8` | themeSecondary-ish |
| Secondary button fill (Add More, Copy Previous Week, Clone, Save as Template, Draft) | `#BFDDF4` with `#005A9E`-ish text | themeLighter |
| Grid header background | `#BFDDF4` (header text brand-blue `#005A9E`/`#0F6CBD`) | |
| Row background (read-only) / disabled cell | `#F4F4F4` | |
| Input placeholder/disabled text | `#A6A6A6` / `#999999` | |
| Day-total OK (equals daily limit) | **green `#16A34A`** (Classic docs: "green if equal to daily time limit, blue if not") | totals row text |
| Zero / unfilled total | black `#333333` ("00:00") | |
| Required marker | red `#A4262C` asterisk | Add forms |
| Dashboard KPI tiles | `#57A5FF` (Total time tracked) · `#FC6C05` (All active projects) · `#5A9316` (All active tasks) · `#FAB223` (Total pending timesheets) · `#37C42D` (Total active users) | |
| Dashboard chart: Billable vs Non-Billable | teal `#00B894` (billable) and red `#D63031` (non-billable) | bar pair |
| Dashboard weekday bars | `#57A5FF`, `#FF7F2B`, `#5A9316`, `#FFB020`, `#37C42D` | |
| Donut palette | blue `#57A5FF`, orange `#FF7F2B`, olive `#5A9316`, amber `#FAA21B`, green `#37C42D` | |

**Custom purple theme (Marketplace screenshots; Settings → Theme → Custom Theme, Aug-2026 "Custom Theme Configuration")**: left rail & primary buttons `#691174`, active tab `#972AA5`, grid header & comment-popup header `#E1C5E5`, secondary buttons `#E0BED0`, modal title `#691174`, suite bar `#8D398F`. Expanded rail in Marketplace shot 5 uses `#691174` with "Settings" row highlighted `#972AA5`. **Brand logo** setting lets admin upload a logo shown at top of the left rail; **Favicon** 64×64 px custom icon.

**Status chip colours:** the vendor UI shows status as **plain text in the "Status" column** (e.g., "Approved", "Submitted", "Draft", "Partially Approved", "Partially Rejected", "Rejected", "Sent", "Open", "Ongoing", "Active") — *not* coloured pills. For the mock-up use subtle coloured text/chips *(inferred)*: Draft grey `#605E5C`, Submitted blue `#0078D4`, Approved green `#107C10`, Partially Approved teal `#038387`, Rejected red `#A4262C`, Partially Rejected orange `#CA5010`, Open blue, Ongoing amber `#C19C00`, Closed grey.

### 2.3 Weekly grid & cell editing look

- Header row (light-blue band) with columns separated without vertical lines; each column title is sortable (↑ arrow) in list pages; weekly grid header cells show day name over "dd Mmm" (e.g., "Mon / 22 Jul").
- Cell editing: each day cell is a **small text box with placeholder `hh:mm`** (e.g., `08:00`); disabled/unavailable days (non-working, future-blocked, weekend per *Time Tracking Days*) render grey `#F4F4F4`. A tiny **vertical "⋮" (three-dot) icon appears to the right of each day cell** — green ⋮ = comment present, grey ⋮ = no comment — opening a **Comments popup** (title "Comments – Fri", purple/blue header bar, free-text area, red ✕ close; sample "Task has been completed").
- Totals row at the bottom: "Total :" label left; per-day totals centred; green when the day equals the configured daily hours (e.g., 08:00), black when zero; grand total at the far right of the totals row.
- Right-hand fixed columns: `Total`, `Timesheet Status`, `Billable` (check-box), `Action` (paperclip attachment icon, row ✕/cross to delete, "›" expand).
- Horizontal scroll bar under the grid (grid is wider than the viewport); sticky first columns *(inferred)*.
- Row dropdowns (`Client : Project`, `Task`, `Activity`) are Fluent-style combo boxes with chevron; truncate with ellipsis ("Google : Cloud …"); **all dropdowns in the weekly timesheet have search** (release 24.0704).
- Toolbar below the grid: `+ Add More` · `Copy Previous Week` · `Clone` · `Save as Template` · `Draft` · **`Submit`** (dark-blue primary with send icon). Note: Copy Previous Week / Clone / Save as Template can each be **hidden/shown in Timesheet Customization** (release 24.808).

### 2.4 Mobile look

Responsive reflow inside the SharePoint/Teams mobile apps; marketing: "Fully responsive", "Mobile-friendly interface", "Track time anywhere" — **no native app and no offline mode is documented** (a vendor comparison blog claims "offline use" *(marketing-only, unverified)*). Mobile mock-up suggestion *(inferred)*: left rail collapses to the hamburger; tab buttons wrap/scroll; weekly grid becomes horizontally scrollable with sticky `Client : Project` column.

### 2.5 Teams look

Hosted in a Teams personal tab or channel tab; release 24.808 added a **collapsible side navigation panel in the Teams app**; setting *Use SharePoint URL for MS Teams installed application* routes interactions via the native SharePoint site collection. Teams delivers reminder/approval notifications via Power Automate / "Smart Reminder Notifications through Microsoft Teams" (Aug-2026).

---

## 3. Information architecture (navigation tree)

### 3.1 Left rail (icons, top → bottom; verified from screenshots and Marketplace shot 5 expanded menu)

```
☰  (collapse/expand)
[Logo block: ⏱ Timesheet 365]            ← brand logo (admin-uploadable)
⌂  Home                                  → Home page with 6 tab buttons (below)
📋 Timesheet  ▾                          (expanded text menu)
      • Weekly Timesheet
      • Track Time                        (only when "Daily Time Tracking" enabled)
      • Monthly Timesheet                 (new in 26.1113)  (inferred label)
      • Pending Weekly Timesheet          (only when "Pending Weekly Timesheet" enabled in Timesheet Customization)
📊 Reports  ▾                            → hover flyout: Reports · All Reports · Project Reports · My Teams · Invoice Report
                                           (User Guide 2026 also lists: Project Report (Hourly) · Client Reports)
📈 Dashboard                             (icon chart-with-bars; 25.723+)
👤⚙ Administration  ▾
      • Clients
      • Projects
      • Tasks   (+ "Global Task" button inside)
      • Activities                        (only when "Display Activities" is ON)
      • Approval Workflow                 (only when "Enable Approval Workflow" ON)
      • Delegation                        (Administration panel, 25.1023+)
💳 Invoice                                (when Invoice Module ON) (inferred: shown as a card icon in rail)
⚙  Settings                              → Settings landing page (3-column cards, §4.12)
?  Help  ▾                               → User Guide · Admin Guide · Feedback · Product Activation / License Validation
```

Home page tab buttons (always across the top of the Home area): **`Status` · `My Task` · `Weekly Timesheet` · `Track Time` · `Approval` · `Task status`** (Track Time appears only if Daily Time Tracking is enabled; Approval only for approver roles — a 26.0923 bug fix removed the Approval tab for plain Users).

### 3.2 Role-based visibility matrix of navigation

| Nav item | User (Team Member) | Project Observer | Project Coordinator | Project Manager | Program Manager | Admin |
| --- | --- | --- | --- | --- | --- | --- |
| Home → Status, My Task, Weekly Timesheet, Track Time | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Home → Approval | – | – | – | ✔ (own projects' team) | ✔ (PMs + project team) | ✔ (all, if approval settings enabled) |
| Home → Task status | ✔ (own) | ✔ | ✔ (view all) | ✔ (notify users) | ✔ | ✔ |
| Log as (submit on behalf) dropdown | – | – | – | ✔ (if "Time tracking delegation" ON) | ✔ | ✔ |
| Reports → All/Project/My Teams | own only | own projects | all projects (view/download) | own projects | own projects | all |
| Reports → Invoice Report | – | – | – | – (inferred) | – | ✔ |
| Dashboard | – | – | – | ✔ (inferred) | ✔ (inferred) | ✔ |
| Administration → Clients | – | – | view | – | – | ✔ |
| Administration → Projects | – | add tasks/activities to own | view | ✔ own | ✔ own | ✔ |
| Administration → Tasks / Activities | – | ✔ own projects | view | ✔ own | ✔ own | ✔ all |
| Administration → Approval Workflow / Delegation | – | – | – | Delegation ✔ | ✔ | ✔ |
| Settings (all tabs), Users | – | – | – | – | – | ✔ |
| Help | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |

### 3.3 Teams tab & Outlook entry points

- **Teams personal tab** — identical Home / Timesheet / Reports / Administration / Settings; collapsible side nav.
- **Teams channel tab** — same app bound to the team's SharePoint site data.
- **Teams notifications** — "Smart Reminder Notifications" (missing timesheet / pending approval) via Power Automate + Teams chat (`Chat.ReadWrite`, `Chat.Create` Graph scopes granted at install).
- **Outlook** — Weekly Timesheet top-right **Calendar Sync icon** → "Sync Calender Events" (sic) dialog; also **Approve/reject from Outlook** (actionable email) claimed in datasheet *(marketing)*.

---

## 4. Per-screen detail

Format per screen: **Purpose · Layout · Controls/fields · Columns · Behaviour/validation · Empty/error states · Status vocab.** Items without a verified source carry *(inferred)*.

### 4.1 First-run: Welcome pop-up, Quick Setup, Getting Started panel

**Welcome pop-up** (first admin open after install): modal with product logo, headline "Welcome to Timesheet 365", short text, primary button **`Get Started`** (also dismiss ✕).

**Quick Setup / Getting Started checklist** (Getting Started panel added 09-Jul-2025; reopened from *Settings → General → Configure Quick Setup*). Rows, each with a state label "Completed" (green) or action link:

| # | Step | Opens |
| --- | --- | --- |
| 1 | General settings | Settings → General |
| 2 | Users | Users page (Sync from M365 / Add User / Bulk) |
| 3 | Clients | Add Client |
| 4 | Projects | Add Project |
| 5 | Approval workflows | Add Approval Workflow |
| 6 | Tasks | Add Task |

Progress bar/percent; at **100 %** the **`Proceed`** button enables; then a **`Publish`** step (publish the page / app so users see it). Admin must grant API permissions first (SharePoint Admin Center → *API access* → Approve for: Microsoft Graph `Presence.Read.All`, `User.Read.All`, `MailboxSettings.Read`, `Calendars.Read`, `Group.Read.All`, `Chat.ReadWrite`, `Chat.Create`, `Mail.Read.Shared`).

**Sample data:** Settings → Features has **Show Sample Data** toggle, and Dashboard Settings has **Display sample data on dashboard** toggle *(so admins can preview before real data)*.

### 4.2 Home → **Weekly Timesheet** (the core screen)

**Purpose:** a user logs hours per `Client : Project → Task → Activity` per day for a calendar week, then Drafts or Submits.

**Header controls (left → right):**

| Control | Type | Detail |
| --- | --- | --- |
| Year | dropdown | e.g., `2024` (current year default) |
| Week No | dropdown | `Week 30` … (ISO numbering if *Follow ISO Week Number Format* ON) |
| Week Range | date-picker with `‹` `›` arrows | displays `07/22/2024-07/28/2024` in the admin's date format |
| Select Template | dropdown | lists saved templates; selecting fills rows from template; **Template Preview** available (26.1113) |
| Log as | user dropdown | visible to Admin / Project Manager / Program Manager when *Time Tracking Delegation* ON; lets them fill timesheet on behalf of any permitted user |
| Calendar sync icon | icon button top-right | opens "Sync Calender Events" dialog (needs Outlook integration ON) |
| Column chooser / layout | gear icon | users choose visible columns; Admin can **Apply Column Layout to All Users** (26.1113) |
| Dashboard/filter icons | — | n/a here |

**Grid columns (left → right; optional ones depend on Settings → Timesheet Fields):**

| # | Column | Type / content | Notes |
| --- | --- | --- | --- |
| 1 | **Client : Project** | combo (search) | Only projects where user is a team member (or **all projects** if *Allow All Users to Track Time for All Projects*); disabled/archived projects excluded; label can be renamed by *Display Title* settings |
| 2 | **Task** | combo | Hidden if *Display Tasks* OFF; **mandatory** if *Mandatory Tasks Selection While Tracking Time* ON; includes **Global Tasks**; closed tasks excluded unless *Allow Tasks Time Tracking After the Deadline* |
| 3 | **Activity** | combo | shown if *Display Activities* ON; list = Global + Project-specific + Task-specific + Global-task-specific activities assigned to the user |
| 4 | Task Allocated Hours | read-only `hh:mm` | optional column |
| 5 | Task Tracked Time (ⓘ) | read-only `hh:mm` | tooltip: total tracked against the task across all users/weeks |
| 6 | Workplace | dropdown (`Office`, `Onsite`, `WFH` by default; editable via **Work Place Options**) | only if *Work Place* field ON; drives regular vs onsite rate |
| 7 | Task Status | dropdown `Open` / `Ongoing` / `Closed` | only if *Task Status* toggle ON; lets users close a task from the timesheet |
| 8–14 | **Mon 22 Jul … Sun 28 Jul** | `hh:mm` text boxes | weekends hidden/greyed per *Time Tracking Days*; disabled on Project Off Days/public holidays; future days disabled unless *Allow Timesheet Submission for Upcoming Days in Current Week*; each has the ⋮ comment icon |
| 15 | **Total** | row total `hh:mm` | read-only |
| 16 | **Timesheet Status** | text | Draft / Submitted / Approved / Rejected / Partially Approved / Partially Rejected |
| 17 | **Billable** | checkbox | disabled for non-billable projects; hidden when *Disable billables*; Plus+ |
| 18 | *Custom columns* | text / number / date / choice | Weekly-Timesheet-category custom fields flagged "in timesheet" (24.0704); required flag enforced on submit |
| 19 | **Action** | icons | 📎 attachment (upload per row; file-type/size validation *(inferred)*), 💬 row comment (summary), ✕ delete row; after submit a "✕ Cancel submitted timesheet" icon appears for allowed roles |
| 20 | Audit Logs | 👁 eye icon | opens Audit Log panel (see 4.9) |

**Footer / toolbar buttons (left → right):**
`+ Add More` (adds a blank row) · `Copy Previous Week` (copies project/task/activity rows — hours optional — from last week) · `Clone` (Plus+; duplicates a row) · `Save as Template` (name prompt; stores row layout) · `Draft` · **`Submit`**. A **Total :** row sits above the buttons.

**Behaviour and validation:**
- A row needs a project (and a task unless the task toggle is off); *Draft* may save with only project/task and **no hours** (15-Oct-2024); *Submit* requires ≥ 1 non-zero hour entry *(inferred message "Please enter time")*.
- Per-day cap = *Max Daily Hours*; per-week cap = *Max Weekly Hours* (Restrict Daily and Weekly Hours); exceeding shows an inline red error and blocks Submit; with **Restrict Based on Rules** the caps depend on rule conditions (08-Aug-2024).
- **Minimum hours that can be added** (Jan-2024 setting) — entries below the minimum (e.g., 00:15) rejected.
- **Allocated hours:** if *Disallow Exceeding Allocated Task Hours* is ON (task or global) the cell rejects hours beyond the remaining allocation.
- **Past/future windows:** *Allow User to Submit Timesheet for Past (weeks)* / *for Future (weeks)*; *Previous Entries Sync Range* for imports.
- **Autosave** (Timesheet Customization) silently saves a Draft; unsaved-change guard on navigating weeks *(inferred)*.
- **Auto-approve** projects: on Submit status goes straight to *Approved* and the "Auto Approve Notification" fires.
- If the project has an **Approval Workflow** the status becomes *Submitted* and the L1 approvers are notified; approvals are per **row-set per project** → mixed outcomes produce **Partially Approved / Partially Rejected**.
- Submitted/Approved rows are read-only (cells `#F4F4F4`) unless *Allow User to Edit Submitted Timesheet* / *Allow Admin to Edit Approved Timesheet* (Admin edit triggers "Weekly Timesheet edited" system email).
- **Cancel submitted timesheet** (✕) returns it to Draft only while pending (no approver action yet) *(inferred)*.
- Rows for the same project but different activity are **not merged**.
- Submit blocked on public holiday days only for entries on that day *(fixed bug)*; Time Off Manager leave days are blocked when integration is ON.
- Toast messages *(inferred wording)*: "Timesheet saved as draft", "Timesheet submitted successfully", "Maximum daily hours exceeded".

**Empty state:** first-ever week shows one blank row with placeholders "Select Client : Project", "Select Task". **No-project state:** if the user belongs to no project → message "You are not assigned to any project. Please contact your administrator" *(inferred)*.

### 4.3 Home → **Track Time** (daily time tracking; only when *Daily Time Tracking* ON)

**Layout:** Date picker (`‹ 12/09/2026 ›`, default today) · `Log as` dropdown · optional `Select Template`.

**Columns:** `Client : Project` · `Task` · `Activity` · `Task Allocated Hours` · `Task Tracked Time (ⓘ)` · **`Tracker`** · **`Spent Time`** (`00:00`) · `Billable` (checkbox) · `Action`.

**Tracker cell** (the stopwatch/timer): a text box `Enter time` with a floppy "save" icon; two links underneath — **`Track Time`** (live stopwatch: click starts a running clock "00:12:41", click again stops and adds to Spent Time) and **`Log Time`** (manual entry or login/logout times; feeds the **Login–Logout report**). Classic documentation names three tracker modes: *Track time*, *Log time*, *Duration*; the daily tracker also carries a **Memo** field per entry. Multiple tracker entries per row accumulate to Spent Time.
**Buttons:** `Draft` and **`Submit`**. Daily Submit **appends the day into the weekly timesheet row** of that week (same Client:Project/Task/Activity), after which the weekly grid shows it in the proper day cell; email "Daily Timesheet Submission" (user template) may fire when *Enable Daily Timesheet Report Notification* is ON.
**Rules:** max hours per day apply; cannot start a second timer while one runs *(inferred)*; Project Off Day disables the date; delegation `Log as` works as in weekly.

### 4.4 Home → **Monthly Timesheet** (new 13-Nov-2026) *(label inferred; detail sparse)*

A month-view of the same timesheet: month/year selectors, rows per `Client : Project / Task / Activity`, columns 1…31, totals. Same Draft/Submit/status behaviour; approvals roll into weekly records *(inferred)*. Only release-note text exists; treat as medium-priority/secondary in the mock-up.

### 4.5 Home → **Status** tab (my submission history)

Radio: **○ Weekly  ○ Daily** · dropdown **Year**.
Grid (each column header has a search box underneath): `Week No` · `Week` (date range) · `Client` · `Project` · `Status`. Row click opens the timesheet (read-only or editable per status). Status values: `Draft`, `Submitted`, `Approved`, `Partially Approved`, `Partially Rejected`, `Rejected`. Pager "Entries [10 ▾]". Admin/PM variants add `Employee`.

### 4.6 Home → **My Task** tab

Read-only list of tasks assigned to the signed-in user: `Client` · `Project Name` · `Task` · `Task Allocated Hours` · `Task Tracked Time` · `Task Deadline`. Clicking a task jumps to Weekly Timesheet with the row pre-filled *(inferred)*. With *Allow Self-Assign Task* ON a `+ Self Assign` button appears (Plus+) to create a task for oneself (billable per setting).

### 4.7 Home → **Approval** tab

**Filters:** `Employee` (All Users default) · `Year` · `Month` · `Week` · funnel icon (Apply) · optional toggle **"Show Approval Pending Timesheets"** (06-Aug-2026).
**Grid:** `Week No` · `Week` · `Employee Name` · `Project` · `Status`. Expand arrow reveals the timesheet detail; **new approval screen (13-Nov-2026)** shows employee name, photo, designation, total tracked hours, entry count per week.
**Actions per timesheet:** `Approve` (green) and `Reject` (red) with **Comments** textarea (comment mandatory on Reject *(inferred)*); bulk select + "Approve selected" *(inferred)*; email notification to the employee includes the approver comment ("Timesheet Approved/Rejected" user templates; the weekly grid also gets a **Comments from approver** column, 25-Apr-2024).
**Multi-level:** when an Approval Workflow is attached, a timesheet shows only to the current-level approver(s); after L1 approves → L2 notified; the status text carries approver level *(inferred)*; Delegation substitution displays "(Delegatee name)" beside the approver.
**Empty state:** center text **"No Data Available"**.
**Statuses:** Submitted (pending), Approved, Rejected, Partially Approved/Rejected.

### 4.8 Home → **Task status** tab

Used by PM/Admin to see tasks and nudge. Columns: `Client` · `Project` · `Task` · `Assigned To` · `Task Start Date` · `Task End Date` · `Allocated` · `Tracked` · `Status` (Open / Ongoing / Closed) · `Action` (**Notify** → comment pop-up "Send notification" with message box + `Send`). `Export` to Excel (classic). Role-filter: Observer/Coordinator view only.

### 4.9 Overlays on the Weekly Timesheet

| Overlay | Trigger | Contents |
| --- | --- | --- |
| **Comments – Fri** popup | ⋮ icon next to a day cell | Title bar with day, multi-line text, `Save`, ✕; saved comment shows green ⋮ and appears in reports "Export with comments" |
| **Attachment** panel | 📎 in Action | list of files + `Upload`; delete; (24-Apr: attachments in weekly timesheet) |
| **Sync Calender Events** dialog | calendar icon top-right | Columns `Subject` · `Client : Project` (dropdown) · `Task` (dropdown) · `Start Date` · `End Date` · `Start Time` · `End Time` · `Duration` (`00:30`) · `Organizer` (avatar) · `Attendees` (avatars); row checkbox; button **`Sync Event(s) (1)`** (count live) and `Cancel`; maps Outlook meetings into the correct day cell as duration; events already synced are greyed *(inferred)*; the date range follows the week |
| **Audit Log** panel | 👁 in "Audit Logs" column (25.723) | Header: week range, `Client : Project`, `Task`, `Status`; vertical timeline: "Submitted by <user> on <date time>", "Approved by <approver> on …", "Edited by Admin …"; read-only |
| **Template Preview** | "Select Template" → preview eye | read-only grid of the template rows before applying (26.1113) |
| **Save as Template** modal | button | `Template Name*`, `Save`; templates are per-user |
| **Cancel timesheet** confirm | ✕ on submitted | "Are you sure you want to cancel this timesheet?" `Yes / No` *(inferred wording)* |

### 4.10 **Dashboard** (rail icon; 24-Jul-2025, enhanced 06-Aug-2026)

**Header (right):** funnel **Filter** icon · gear **Dashboard Settings**.
**KPI strip (5 coloured tiles, icon + number + label):**

| Tile | Colour | Label |
| --- | --- | --- |
| 1 | `#57A5FF` | **Total time tracked** (e.g., `1,284:30`) |
| 2 | `#FC6C05` | **All active projects** |
| 3 | `#5A9316` | **All active tasks** |
| 4 | `#FAB223` | **Total pending timesheets** |
| 5 | `#37C42D` | **Total active users** |

**Widgets (each card has title, ⤢ expand-to-fullscreen icon, "⋯"):**
1. **Total Hours Logged** — line/area chart with a `Current Month` dropdown (Current Month / Last Month / Last 3 Months / Custom *(inferred)*).
2. **Billable vs Non Billable Hours** — stacked/paired bars per week (teal vs red) + legend.
3. **Hours by Weekday** — bars Mon–Sun.
4. **Hours by Projects** — donut with centre total and legend.
5. **Hours by Tasks** — donut.
6. **Hours by Activities** — donut.
7. **Hours by Employee** — donut.
8. **Timesheet Submission Status** — donut + table with `Approved / Pending / Rejected` counts.
9. **Pending Timesheet** — donut for the **last five weeks**.
**Global Filter drawer:** `Date Range`, `Client`, `Project`, `Department`, `User`, `Billable`, button **`Apply Filter`**, `Clear`.
**Dashboard Settings:** arrange widgets: **up to 3 widgets per row across Row 1 / Row 2 / Row 3** (9 widget options → exactly 9 slots); toggle **"Display sample data on dashboard"**; `Save`.
**Empty state:** donuts show "No data to display" *(inferred)*.

### 4.11 Administration screens

All list pages share a layout: page title + breadcrumb; top-right buttons (`Add`, `Add Bulk`, `Update Bulk`, `Export` icon (Excel), `Archive`, `Delete`); **search box under every column header**; sortable headers; row-action icons (✎ edit, 🗄 archive, 🗑 delete, ⏸ pause); checkbox column for bulk ops; pager `Entries 10`; footer `1 of 1`.

#### 4.11.1 Clients
- **Columns:** `Client Name` · `Contact Person` · `Email` · `Phone` · `Country` · `Projects` (count) · `Status` · `Action` *(columns partly inferred from Add Client fields)*.
- **Add Client** = 3-step panel **General Details → Contact → Document**, bottom `Save and Continue`; final step button **`Add Client`**.
  - General Details: `Client Name*`, `Client ID/Code`, `Client Description`, `Website`, `Address 1/2`, `City`, `State`, `Country`, `Postal Code`, `Currency`, `Payment Terms` *(inferred; used by the Invoice module)*.
  - Contact: `Contact Name`, `Email`, `Phone`; (invoice email recipient).
  - Document: upload contract/NDA attachments.
- **Add Bulk:** download sample, upload .xlsx; import summary `Status : 0 of 1 records are updated. Message : 'Below records are not completed, Please check, validate, and try to import again.'` plus red error list; **Update Bulk**; **Bulk delete** with confirmation; **Archive/Unarchive**. A client with projects can't be deleted *(inferred)*.
- Custom fields (Clients category) appear as extra fields/columns.

#### 4.11.2 Projects
- **Columns:** `Client Name` · `Project Name` · `Project Code`(opt.) · `Project Manager` · `Start Date` · `End Date` · `Allocated Hours` · `Billable` · `Status` (Active/Disabled) · `Action` (✎, 🗄 archive, ⏸ disable, 🗑 delete when no submitted timesheets).
- **Buttons:** `Add` · `Add Bulk` · `Update Bulk` · Export · Archive tab/toggle.
- **Add Project side panel — 4 tabs: `General | People | Tasks | Billing`:**
  - **General:** `Client Name*` (+ Add Client link) · `Project Name*` · `Project Code` (mandatory if setting) · `Project Description` · `Project Start Date*` · `Project End Date` (required in Ent for end-date notifications) · `Allocated Hours` (hh:mm; **Project Planned Hours** since Feb-2026) · `Department` · `Program Manager` (if *Enable Program Manager in Projects Creation*) · toggles **Auto Approve**, **Enable Global Task**, **Billable** (Plus+) · Attachment upload · custom fields. Button **`Save and Continue`**.
  - **People:** `Project Manager*` (ⓘ tooltip) · `Project Observers` (ⓘ) · **`Approvers*`** (token chips such as `Project Manager`; choose approver or workflow) · **Project Team Member** table — `Name` · `Role` · `Status` (Active/Paused) · `Action` (⏸ pause, 🗑 remove) — with **`+ Add Members`** (user picker). *PM must be added to the team table separately to log time (07-Jul-2024).*
  - **Tasks:** inline add-task mini-grid (`Task Name`, `Start`, `End`, `Allocated Hours`, `Assign To`) — "add/assign tasks from Add Project" (25-Apr-2024).
  - **Billing:** billing method selector — *Flat project hourly rate*, *Individual (user-specific) rate*, *Individual with Onsite Rate* (when **Enable onsite billing** ON), *Individual activity rates* (activity-level rates, fixed in 24.x) ; currency (default from Settings); `Hourly Rate`; per-user rate table (`User`, `Regular Rate`, `Onsite Rate`); **Time & Material** toggle if *Enable Time and Material* ON. Exact field labels beyond these are *(inferred)*.
- **Rules:** can't delete a project with submitted timesheets → **Disable**; disabled/archived projects vanish from timesheet pickers; same project name allowed for different clients only if *Allow Same Projects Names for Different Clients*; project end date passes → notification email "Project Updation"/end-date warning (Ent).

#### 4.11.3 Tasks
- **Columns:** `Task Name` · `Client Name` · `Project Name` · `Task ID` · `Allocated Hours` · `Tracked Hours` · `Status` (`Open`, `Ongoing`, `Closed`) · `Action`.
- **Buttons:** `Add` · `Add Bulk` · `Reopen` (closed → open) · `Global Task` (tab/button listing global tasks with a `Billable` column) · `Bulk Move` (to a project; used also for Planner-synced tasks: dialog `Client`, `Project`, `Task Start Date`, `Billable`).
- **Add Task panel:** `Select Client*` (+ Add Client) · `Project Name*` (+ Add Project) · `Task ID` · `Task Name*` · `Task Status` · `Task Start Date*` · `Task End Date*` (mandatory only if setting ON) · `Assign Task To*` (multi-user, may be department-based since Aug-2026) · `Allocated Task Hours` · `Memo` · `Billable` · `Remark` · toggle **`Disallow Exceeding Allocated Task Hours`**.
- **Rules:** closed tasks not selectable for tracking; Bulk = max 1,000 rows; Planner tasks arrive as Global Tasks.

#### 4.11.4 Activities (only if *Display Activities* ON; Premium+)
- **4 activity types:** *Global*, *Project Specific*, *Task Specific*, *Global Task Specific*.
- **Columns:** `Activity` · `Type` · `Project/Task` · `Allocated Hours` · `Assigned To` · `Status` · `Action`.
- **Add Activity:** `Activity*` · `Activity Allocated Hours` (hh:mm, e.g., `80:00`) · `Assign Activity to` (user multi-select; "All User are selected" banner) · context pickers (Project / Task / Global Task) · buttons **`Save and Add More`**, `Cancel`.
- **Add Bulk:** sample file; mandatory columns `Activity Name`, `Project or Task`, `Assign Activity` (comma-separated emails); limit 1,000 rows; export list.

#### 4.11.5 Approval Workflow (Administration → Approval Workflow; 25-Apr-2024)
- **List title:** "New Approval Flow"; columns `Workflow Name` · `Clients` · `Projects` · `Levels` · `Status` · `Action`. Sample rows: "Flow with any and all", "Users Manager flow", "Project Manager".
- **Add New Approval panel:** `Workflow Name*` · `Workflow Description` · `Select Client` · `Select Project` (ⓘ) · optional `Department` (when *Enable Department in approval workflow*).
- **Flow canvas:** vertical diagram `Timesheet → [L1] → [+ Add Next Level] → [L2] → Complete`. Each level card shows the **selector `All` / `Any`**, ✎ edit, 🗑 delete and "Approvers: <names>". `All` = every approver at the level must approve; `Any` = first one finishes the level.
- **Approver types:** *People Manager* (user's manager from Users page), *Specific person*, *Project Manager*, *Program Manager*; delegatee name appears in brackets after the approver when a Delegation is active.
- **Buttons:** `Save and add more`, `Save`, `Cancel`. Warnings: "Workflow is missing approvers" system email (templates: missing-approver notifications; "Request to Assign User Manager").
- **Rules:** workflow assigned per project (or client/dept); project without workflow uses *Timesheet Approver* default (PM or auto-approve); changing a workflow doesn't affect already-submitted timesheets *(inferred)*.

#### 4.11.6 Delegation (Administration → Delegation; 25.1023+)
- **List columns:** `Title` · `Delegator` · `Delegatee` · `Delegate start date` · `Delegate end date` · `Type` (`Active`/`Hold`) · `Status` (toggle) · `Action`. Expired delegations are not listed.
- **Add Delegation:** `Delegation title*` · `Delegator*` · `Delegatee*` · `Delegation start date*` · `Delegation end date*` · `Delegation type*` (**Active** = delegatee approves while delegator also may; **Hold** = approvals held for delegatee only *(semantics inferred)*) · `Reason for the delegation` · `Save` / `Save and add more`. Creatable by Admin, User Manager, Project Manager or user themselves. Email "Delegation Removed" on delete.

### 4.12 **Settings** landing page (Admin only)

Three-column card layout; each card = icon + title + one-line description; click opens the settings panel.

| Column 1 | Column 2 | Column 3 |
| --- | --- | --- |
| **Email Template** | **Features** (Organization · Custom Fields · Departments · Location · Projects Off Days · Timesheet Fields · Timesheet Customization · Advance Permissions · Restrict Daily and Weekly Hours · Show Sample Data) | **General** (Theme · Date Format · Language · Week Format · Week Start Day · Default Currency · Display Titles · Custom Web-part CSS · Brand Logo · Favicon · Hide SharePoint components · Quick Setup · Logs) |
| **Notifications** | **Users** (Active / Inactive; Sync; Bulk) | **Integration** (SharePoint API · Time-Off Manager · Email · Calendar Sync · Planner · Excel Migration · TS365 Migration) |
| **Invoice** (when module enabled) | **Advance Settings** (Time Tracking Days · Allow Same Project Names · Reset Country Data · Exclude Finance Info · …) | **Help** (Feedback · Product Activation / License Validation) |

Full field catalogue in §6. Screen patterns:
- Each card opens a **right-side panel** (Fluent Panel) with a title bar, grouped toggles (Fluent toggle: blue when on, label "On/Off"), dropdowns, `Save` / `Cancel`; a green top toast "Settings saved successfully" *(inferred)*.
- **Users page:** tabs `Active Users` / `Inactive Users`; buttons `Add User`, `Bulk Add`, `Sync from M365`, `Full Sync`, `Update from M365` (settings dialog), Export; columns `Employee ID` · `Name` · `Email` · `Role` · `Department` · `Manager Email` · `Location` · `Status` · `Action` (✎, deactivate, delete if never submitted). **Add User:** `Employee ID`, `Name*`, `Role` (Admin / Program Manager / Project Manager / Project Observer / Project Coordinator / User), `Department`, `Manager Email*`, `Hourly Rate`(Plus+), `Onsite Rate`, `Auto Approve` (classic), `Location`, `Status`.
- **Update from M365 dialog:** toggles `Overwrite user details`, `Sync M365 Groups`, `Exclude Sign in Blocked`, `Unlicensed`, `Licensed`, `Free Licensed`, filters `by Department`, `by Location`; `Update` button.

### 4.13 **Reports** screens
See §8 for the catalogue; common layout: left rail Reports flyout; **tab strip** (Daily Report · Weekly Report · Monthly Report · Full Report · Custom Report · Itemized Report); **toolbar icons** (funnel filter · search · Excel export · column chooser · view toggle); **filter chip row** (e.g., `User: Dileep Shetty ✕` + `Add Filter`); filter panel with `Apply Filter(s)` / `Clear Filter(s)`; grid with `Week/Day`, summing footer; **Export** and **Export with comments** (classic).

### 4.14 **Invoice** (Plus+/Ent; module added 05-Jan-2024)

**Enable:** Settings → Invoice → *Enable Invoice Module*. **Config:** `Invoice Number Prefix`, `Suffix`, next number, `Time Rounding` (e.g., 15 min up/down/nearest), `Amount Rounding`, `Payment Due Terms` (days), default notes/terms, `Invoice Template` and `Credit Note Template` editors (logo, org details, bank details), `Send Invoice Mail to Client` toggle (uses Invoice Sent system template).
**Create Invoice:** `Invoices` list → `Create Invoice` → select **Client**, **Project(s)**, **Date range**, optionally multiple users of the same project → system pulls **approved** timesheet lines → preview table `Description` · `Hours` · `Rate` · `Amount` · tax *(inferred)* → `Save as Draft` / `Send`.
**Invoice Report columns:** `Country` · `Created By` · `Employee ID` · `Issue Date` · `Due Date` · `Overdue Days` · `Total Amount` · `Received Amount` · `Paid On` · `Status` (**Sent / Draft**; Paid/Overdue computed *(inferred)*). Row actions: view PDF, send, mark received, credit note.

### 4.15 Leave / absence — **Time Off Manager 365** (sibling app; integrated via toggle)

*Not part of Timesheet 365 UI.* In Timesheet 365: Settings → Integration → **Integrate with Time-Off Manager** (Ent) — approved leave is imported so the weekly grid blocks/pre-fills leave days; hours-based leave supported since 10-Jan-2024. For the mock-up build a second mini-app "Time Off" with:

- **Left nav:** Home / Dashboard · My Leaves · My Approvals · Comp Off · HR Actions · Reports · Settings *(inferred grouping from the KB)*.
- **Dashboard cards (admin):** `Leave days` · `Requests` · `Off today` · `Next 14 days` · `Pending approval` · `Avg. days / request`; chart **Daily Absence Outlook (Next 30 Days)**.
- **User home:** big **`Apply Leave`** button; **My Leaves** tabs `All | Draft | Pending | Rejected | Approved | Cancelled`; balance cards per leave type; **Comp Off** `+ Add`.
- **Apply Leave form:** `Leave Type` (e.g., Annual, Sick, Casual, Maternity, Comp Off, Unpaid) · `From` / `To` · `Partial Day` (Full / First half / Second half; quarter-day 0.25, hourly) · `Reason` · attachment · approver preview · `Submit` / `Save Draft`.
- **HR Actions:** `Apply Leave on Behalf of User` · `Company Leaves` (company-wide closures) · `Act as Manager` · `Delegation`; **Public Holidays** per location.
- **Leave setting fields:** Status · Accrual · Homepage · Deductable · Partial Day (0.5/0.25) · Leave Notice in Advance · Show in calendar · Secondary/Tertiary approver (HR, manager's manager, any user) · Import leaves · Calculate leaves include weekends/holidays · calculate partial leave (hourly/half/quarter) · based on daily/hourly · Allow backdate leaves · Enable Leave Eligibility Delay · policy basis **Regular (by location) / Level-Grade / Tenure / Employee Type**.
- **Statuses:** Draft · Pending · Approved · Rejected · Cancelled.

### 4.16 Expenses — **Expense 365** (sibling app; *no integration with Timesheet 365 documented*)

- **Tabs:** `My Expense` · `All Expenses` · `Team Expense` · `Approval` (`Pending` / `Approved` / `Rejected`).
- **Add Expense:** `Expense Type` · `Date` · `Amount` + `Currency` (forex custom rate) · `Project` · `Cost Center` · `Merchant` · `Payment method` · `Reimbursable` · receipt attachment (OCR via "AI API" optional) · `Description`; mileage via `Distance` (Google Maps) and per-km rate; `Clone` for multiple; Draft ID; Self-declaration checkbox.
- **Admin settings:** Approval workflows ("+ New Approval Workflow", "Add Approver(s)", "Add Next Level"; approver by name / role / manager / manager's manager; default L1 Admin, L2 Finance), Expense Types (+ bulk), Projects (with budget), Delegation, Approver Budget Limit, Cost Center, Departments, Job Title, Location, Distance, Mileage, Employee Grades, Custom Forex Rate, Import Cards.
- **Integrations:** QuickBooks, Xero, Zoho Books; roles Admin, Finance, HR, Finance Head, HR Head, User.
- **General settings:** Reimbursable, Paid Expenses, Expense Attachments, Expense Type Code, Multiple Cost Center, Draft Expense ID, Self Declaration, Expense Time, Clone Multiple Expense, Expense Future Days.
- **Statuses:** Draft · Pending · Approved · Rejected · Paid *(Paid inferred)*.

### 4.17 Resource planning *(marketing-only; build as a light derived view)*

No Resource Planner screen is documented. A defensible mock-up page "Project Allocation" can be derived from verified data: per project `Allocated Hours` (Project Planned Hours) vs `Tracked Hours` vs `Remaining` (% bar, over-budget red), per task allocated vs tracked, per user weekly logged vs available (daily hours × working days), department filters, **Dashboard → Hours by Project / Employee**, **Projects Details report (allocated/tracked/remaining hours with %, billable type, team)**. Mark in UI as *(inferred)*.

### 4.18 Power BI

Enterprise plan **"Connect with Power BI"** (since Aug-2020): because data is in SharePoint lists, the admin connects Power BI Desktop to the site's lists (SharePoint Online List connector) and builds/publishes reports; vendor offers sample Power BI template/report *(marketing)*; Power BI page links in KB Integration FAQ. Mock-up: "Open Power BI" tile on the Dashboard header or Reports menu that opens an embedded sample report with visuals: hours by project, billable ratio, utilization by employee, approval aging.

---

## 5. Core workflows (step by step)

### 5.1 Admin onboarding (install → first timesheet)

1. Global/SharePoint Admin adds **Timesheet 365** from SharePoint Store (or uploads the `.sppkg` to the tenant App Catalog); choose *Make this solution available to all sites* if desired; **Deploy**.
2. SharePoint Admin Center → *Advanced → API access* → approve pending requests (Graph: `Presence.Read.All`, `User.Read.All`, `MailboxSettings.Read`, `Calendars.Read`, `Group.Read.All`, `Chat.ReadWrite`, `Chat.Create`, `Mail.Read.Shared`).
3. Site owner creates a modern page → **+ web part → Timesheet 365** (or *Add to site*); set page layout "Full width/Plain", publish.
4. First admin open → **Welcome pop-up → `Get Started`** → Quick Setup checklist (General settings → Users → Clients → Projects → Approval workflows → Tasks) → `Proceed` at 100 % → `Publish`.
5. *(Teams)* Teams admin → Setup policies → add app; users see it in the left rail; or add a channel tab.
6. Optional: Help → License Validation after purchase.

### 5.2 Weekly timesheet entry → submit

1. User opens **Home → Weekly Timesheet**; current Year/Week/Range preselected (week start per *Week Start Day*).
2. Pick `Client : Project` in row 1 → pick `Task` → pick `Activity` (if shown) → optional `Workplace`.
3. Type hours in day cells as `hh:mm` (e.g., `08:00`; free text like `8` or `7.5` normalised to `08:00`/`07:30` *(inferred)*); add per-day comments via ⋮ popup; attach files via 📎.
4. Row totals and the green/black day totals update live; `+ Add More` for further rows, `Copy Previous Week` or `Select Template` to pre-fill, optional `Save as Template`.
5. `Draft` saves (status Draft). `Submit` validates caps, mandatory fields, custom fields → status **Submitted** (or **Approved** if project is auto-approve) and notifies approver(s) with the "Weekly Timesheet Submissions" manager template (table of rows).
6. User can follow progress in **Status** tab; **Audit Log** (👁) shows every transition; user can **cancel** a pending submission via ✕.
7. On approval the user gets "Timesheet Approved" email; on reject "Timesheet Rejected" with the comment, status **Rejected** → rows editable again → fix → resubmit.

### 5.3 Daily tracking & stopwatch

1. **Home → Track Time**; choose date.
2. On the row click **`Track Time`** to start the timer (clock counting up) → click again to stop → `Spent Time` increases; or type `01:30` into **Tracker** `Enter time` and press the save icon ("Log Time"/"Duration").
3. Add Memo; repeat across rows.
4. `Draft` or `Submit` → entries are written to the weekly timesheet for that week; the weekly timesheet then goes through normal approval *(daily submit "appends to weekly")*.
5. Login/Logout style: log start and end times → reported in **Login–Logout report** (classic).

### 5.4 Timesheet from calendar (Outlook)

1. Admin: Settings → Integration → ON **Sync Calendar Events in Timesheet** (requires Graph `Calendars.Read`).
2. User: Weekly Timesheet → calendar icon → **Sync Calender Events** dialog lists the week's meetings.
3. For each meeting select `Client : Project` and `Task`; tick rows → **`Sync Event(s) (n)`** → hours land in the corresponding day cells as `Duration` (e.g., `00:30`).
4. Review, Save/Submit as usual.

### 5.5 Approval (single and multi-level)

1. Submission creates approval items at **Level 1** according to the project's Approval Workflow (or default PM / auto-approve).
2. L1 approver(s) receive email "[WeekNumber] [WeekRange] timesheet pending" with table of employee/project/week; open **Home → Approval**.
3. Filter by Employee/Year/Month/Week; expand the week; review hours, comments; choose **Approve** or **Reject** with comment.
4. `Any` level: first approval completes the level; `All`: every listed approver must approve; a single reject → timesheet **Rejected** for that project.
5. After the last level completes the timesheet row-set becomes **Approved**; with several projects in one week, each project's rows have their own outcome → week shows **Partially Approved** / **Partially Rejected**; partially approved timesheets are **not editable** by users.
6. *Escalation / reminders:* "Weekly Approval Notification Day", "Pending Timesheet Approval Notification to Approver", "Notification to Project Manager in case of overdue"; Teams smart reminders (Aug-2026). Delegation lets a delegatee act in place of the approver for the delegation window.
7. Admin can **edit an approved timesheet** if *Allow Admin to Edit Approved Timesheet* is ON (sends "Weekly Timesheet edited").

### 5.6 Project setup

1. Administration → **Clients** → `Add Client` (General Details → Contact → Document).
2. **Projects → Add**: General → People (PM, observers, approvers, team) → Tasks → Billing → Save.
3. **Tasks → Add** with assignment and allocation, optionally **Global Task**.
4. **Activities → Add** (Premium+).
5. **Approval Workflow → Add New Approval** and attach to client/project(s).

### 5.7 Billing, invoice, export

1. Billable projects/tasks + billing rates defined (Billing tab / user rates).
2. Approved hours accumulate; **Reports → Full / Project / My Teams** show `Billable Hours`, `Rate`, `Amount`.
3. **Invoice**: create from approved timesheets of a client/project/date range (multi-user same project), apply rounding, due terms → Draft → **Send** (email "Invoice Sent" to client if enabled) → record payment (`Received Amount`, `Paid On`).
4. Export any report to **Excel / CSV / PDF (itemized)**; or Power BI.

### 5.7a Month-end close *(inferred composition)*

Admin opens Approval tab → "Show Approval Pending Timesheets" → Notify approvers → Reports → Monthly Report filter `Status = Approved` → Export → create invoices → run Dashboard → archive projects.

### 5.8 Leave / absence flow (Time Off Manager 365 + Timesheet integration)

1. Employee: **Apply Leave** → pick type, dates, partial day → Submit.
2. Manager (and optional secondary/tertiary approver HR / manager-of-manager) approves in **My Approvals**; status Pending → Approved.
3. With *Integrate with Time-Off Manager* ON, Timesheet 365 imports approved leave; leave days/hours display in the weekly grid (read-only, pre-filled with leave hours *(inferred)*) and cannot be overwritten by project hours.
4. Public holidays per location block entries on those days; Project Off Days (Settings → Features) do the same company/project-wide.

### 5.9 Expense flow (Expense 365)

User `Add Expense` → attach receipt → Submit → workflow L1 (manager / Admin) → L2 (Finance) with budget limits → Approved → Paid/exported to QuickBooks / Xero / Zoho Books.

### 5.10 Resource planning flow *(inferred from available data)*

PM sets `Allocated Hours` on project and tasks, assigns users; Dashboard/Projects Details report compares allocated vs tracked; PM uses *Task status → Notify* and *Project end date notifications* (Ent) to correct course; *Disallow Exceeding Allocated Task Hours* enforces the cap.

### 5.11 Excel migration (admin, 06-Aug-2026)

1. Settings → Integration → **Excel Migration**.
2. **Configure Column Mapping** — toggle `Use Standard Sample Format` ON (download template) or OFF (map your own columns to `Client`, `Project`, `Task`, `Date`, `User Email`, `Year`, `Week`, hours columns, `Status`).
3. **Import Bulk Timesheet** → choose `.xlsx/.xls/.csv` (dates `MM/DD/YYYY`; mandatory Client/Project, Date, User Email, Year, Week; status values Draft/Submitted/Approved/…) → **Migration Preview** table with row validation → button **`Import 51 Row(s)`** (live count) → success summary.
4. A separate **TS365 Migration from Timesheet Classic** tool migrates legacy data.

### 5.12 Delegation flow

Admin/PM/User → Administration → Delegation → `Add` → set delegator, delegatee, dates, type → Save; approvals of the delegator show to the delegatee ("Approvers: Anna (Bob)"); expiry auto-ends; delete sends "Delegation Removed".

---

## 6. Settings catalogue (exact labels; Admin-only)

### 6.1 General (Settings → General)

| Setting | Control | Options / default |
| --- | --- | --- |
| Theme | dropdown | `Dark Mode`, `Light Mode`, `Site Theme`, `Custom Theme` (colour pickers for primary/secondary/header, Aug-2026) |
| Date Format | dropdown | `MM/DD/YYYY`, `DD/MM/YYYY`, `YYYY/MM/DD`, `DD-MMM-YYYY`, `MMM DD, YYYY` … |
| Default Currency | dropdown | USD, EUR, GBP, JPY, KRW, NGN, AED, INR, ZAR … (full ISO list) |
| Language | dropdown + toggle `Use browser language` | 13 languages (see §1.1) |
| Week Format | dropdown | `Week 30`, ISO `W30` *(inferred)*; toggle **Follow ISO Week Number Format** |
| Week Start Day | dropdown | Sunday–Saturday (Ent: "configure start day of the week") |
| Clients / Projects / Tasks / Activities **Display Title** | text boxes | rename labels (e.g., Customer, Engagement, Work Item) |
| Custom Webpart CSS | textarea | admin CSS |
| Webpart Title on SharePoint Page | toggle | |
| Side Navigation Panel on SharePoint Page | toggle | |
| Hide SharePoint Page's Default Components | toggles | Full Page View · Custom Webpart CSS · Webpart Title · Side Navigation · Default Recommendations · Top Command Bar · Top Bar · Comments Wrapper · Site Header |
| Use SharePoint URL for MS Teams installed application | toggle | |
| Configure Quick Setup | button | reopens checklist |
| Enable Logs Collection | toggle + `Log Type` (e.g., Debug / Info / Error), `Auto-archive threshold`, `Retention days` | diagnostics |
| Favicon | upload 64×64 | |
| Brand Logo | upload | |

### 6.2 Advance Settings

`Time Tracking Days` (checkboxes Mon–Sun; controls weekend columns; Premium "select week days") · `Start Day of The Week` · `Reset Country Data` (button) · `Allow Same Projects Names for Different Clients` · `Exclude Finance Info from User's Reports` · *(classic extras)* Time-tracking delegation by Admin/PM, **Add Office 365 external users**, **Disable billables**, `Allowed domains`, `Auto approve` per user, `Sync Exchange/AD properties`.

### 6.3 Notifications (Settings → Notifications)

| Setting | Control |
| --- | --- |
| Send End of the Week Notification | toggle; `Select Day` (weekly day) or monthly date |
| Enable Smart Reminder Notification | toggle (Teams + email) |
| Following Day as Another Notification | toggle + day |
| Check Pending Timesheets from Past (weeks) | number dropdown |
| Weekly Report Overdue Submission Day | dropdown |
| Notification to Projects Manager in Case Overdue | toggle |
| Timesheet Submission and Approval Notifications | toggle |
| Pending Timesheet Approval Notification to Approver | toggle |
| Weekly Approval Notification Day | dropdown |
| Notification on Auto Approve | toggle |
| Notification on Task Assign | toggle |
| Enable Daily Timesheet Report Notification | toggle |
| Enable Reminder Notification Daily | toggle |
| Send Invoice Mail to Client | toggle |
| Shared Mail Box ID / Enable Local Shared Email | text + toggle |
| Pending submission notifications for managers (26.1113) | toggle |
| **Notification Audit Log** | grid of sent notifications (`Date`, `To`, `Subject`, `Template`, `Status`) |

### 6.4 Email Templates (Ent/Prem)

Three tabs **Manager**, **User**, **System**. Each template: `Template Type` dropdown · `Email Subject` · `Email Body` (rich-text editor with bold/italic/lists/links) · `Cc` · `Active` toggle · **Placeholders** list (`[WeekNumber]`, `[WeekRange]`, `[Table]`, `[User Name]`, `[Project Name]`, `[Task Name]`, `[Activity Name]`) · **Table configure (Column View)** to pick table columns · `Preview` · `Save` · `Reset to default`.

| Tab | Templates |
| --- | --- |
| Manager | Weekly timesheet pending approval (table columns `Employee Name`, `Client:Project`, `Week No`, `Email`, `Department`) |
| User (5) | Weekly Timesheet Submissions · Daily Timesheet Submission · Timesheet Approved · Timesheet Rejected · Pending Weekly Timesheet (table cols `Client:Project`, `Task`, `Activity`, `Task Tracked Hours`, `Mon`–`Fri`, `Total`, `Timesheet Status`) |
| System (11) | Project Creation · Project Updation · Invoice Sent · AccessRequest · missing-approver notifications (×2) · Weekly Timesheet edited · Request to Assign User Manager · Delegation Removed · App update (users) · App update (admins) |

### 6.5 Features group

- **Organization:** company details, bank details (name, account no., IFSC/IBAN/SWIFT), branch locations (used on invoices; AED/bank details added Nov-2023).
- **Custom Fields:** category tabs `Users`, `Projects`, `Clients`, `Tasks`, `Weekly Timesheets`; each field: `Name`, `Type` (Text, Number, Date, Dropdown/Choice, Yes/No, Person), `Is Global`, `Is Required`, `Show in Timesheet`, `Editable by` (Admin/PM/User); **Users** category can link SPO/EXO profile properties.
- **Departments:** list with `Add`, bulk; used for users, projects, tasks (dept-based allocation) and approval workflows.
- **Location:** `Active`/`Inactive`; `Sync from M365` (office location); bulk delete.
- **Projects Off Days:** calendar of company/project holidays that disable entry.
- **Timesheet Fields:** toggles `Display Tasks`, `Display Activities`, `Projects ID`, `Tasks ID`, `Display Department ID`, `Work Place` (+ **Work Place Options** editable list; defaults Office / Onsite / WFH), `Task Status`.
- **Timesheet Customization:** `Pending Weekly Timesheet` · `Mandatory Tasks Selection While Tracking Time` · `Make Projects Code Mandatory` · `Make Tasks Start/End Date Mandatory` · `Enable Program Manager in Projects Creation` · `Time Tracking Delegation` · `Timesheet Approver` (Project Manager / People Manager / Auto) · `Enable Approval Workflow` · `Daily Time Tracking` · `Show Save as Template` · `Show Copy Previous Week` · `Show Clone` · `Allow Self-Assign Task` (+ billable) · `Disallow Exceeding Allocated Task Hours` · `Autosave` · `Apply Column Layout to All Users` · **Weekday & Weekend Work Hours** (per-weekday hour defaults; weekend config) · `Minimum hours that can be added` · `Time Format` (hh:mm / decimal; required format) · `Monthly Timesheet`.
- **Advance Permissions:** `Allow User to Submit Timesheet for Past` (n weeks) · `…for Future` (n weeks) · `Allow Timesheet Submission for Upcoming Days in Current Week` · `Allow Admin to Edit Approved Timesheet` · `Allow User to Edit Submitted Timesheet` · `Allow Sync Department For Timesheet Entries` · `Previous Entries Sync Range` (`Last 1 Year` …) · `Enable Time and Material for Project and Task` · `Use User's Hourly Rate When Workplace Is Not Available` · `Allow Tasks Time Tracking After the Deadline` · `Allow All Users to Track Time for All Projects`.
- **Restrict Daily and Weekly Hours:** `Max Daily Hours`, `Max Weekly Hours`, `Restrict Based on Rules` (rule builder by department/role/location *(inferred)*), enable toggles; related **Time Tracking Days**.
- **Show Sample Data** toggle.

### 6.6 Invoice module settings

`Enable Invoice Module` · `Invoice Number Prefix` / `Suffix` · `Time Rounding` · `Amount Rounding` · `Payment Due Terms` · `Invoice Template` & `Credit Note Template` (HTML-ish editors with tokens) · `Send Invoice Mail to Client`.

### 6.7 Integration

| Integration | Controls |
| --- | --- |
| Configure SharePoint API Permission | status checklist of the 8 Graph scopes + "Grant" instructions link |
| Integrate with Time-Off Manager | toggle (+ Time Off site URL) |
| Send Email from User Mailbox | toggle (otherwise from shared mailbox / Power Automate flow "TS365 Send Email from Graph API") |
| Shared Email Address | text + `Validate` button |
| Enable Local Shared Email Address | toggle |
| Sync Calendar Events in Timesheet | toggle |
| TS365 Migration from Timesheet Classic | wizard |
| Integrate With MS Planner | toggle + **Sync Planner Tasks** button (tasks become Global Tasks; Bulk Move to a project) |
| Excel Migration | see §5.11 |

### 6.8 Help

`Feedback` (form: type, message, screenshot) · `Product Activation` / `License Validation` (license key, validate) · links to User Guide, Admin Guide, Release notes.

### 6.9 Users (Settings → Users)

See §4.12; **Sync from M365** pulls display name, email, manager, department, location, job title; **Full Sync** re-syncs everyone; users with submitted timesheets cannot be deleted (only `Deactivate`); inactive users appear under *Inactive Users* and can be reactivated.

---

## 7. Roles & permissions matrix

Roles (Settings → Users → Role): **Admin · Program Manager · Project Manager · Project Observer · Project Coordinator · User**, plus **No access**. Role availability by plan: Standard = Admin/PM/User(3 roles); Plus = four user roles; Premium+ adds **Program Manager**; Project Coordinator / Observer introduced June 2020 *(inferred plan placement)*.

| Capability | Admin | Program Manager | Project Manager | Project Observer | Project Coordinator | User |
| --- | --- | --- | --- | --- | --- | --- |
| Fill / submit own timesheet | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Submit on behalf (Log as) | ✔ | ✔ | ✔ (if delegation ON) | – | – | – |
| View own status / tasks | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Approve timesheets | all projects | PMs + their project teams | their projects' team | – | – | – |
| Edit approved timesheet | ✔ (if setting) | – | – | – | – | – |
| Add/edit clients | ✔ | – | – | – | view only | – |
| Add/edit projects | ✔ | own | own | – | view only | – |
| Add tasks / activities | ✔ | ✔ | ✔ | ✔ (own projects) | view only | – (unless self-assign) |
| View pending timesheets & send reminders | ✔ | ✔ (own) | ✔ (own) | – | view | – |
| Reports | all | own projects | own projects | view/download own projects | view/download **all** projects | own |
| Dashboard | ✔ | ✔ *(inferred)* | ✔ *(inferred)* | – | – | – |
| Invoice module | ✔ | – | – | – | – | – |
| Settings / Users / Email templates / Integration | ✔ | – | – | – | – | – |
| Delegation create | ✔ | ✔ | ✔ | – | – | ✔ (own) |
| Approval workflow admin | ✔ | – | – | – | – | – |
| Export | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ (own) |

Extra: **External/guest users** (Ent) appear as normal users after Entra invite; *Finance Info* in reports (rates/amounts) hidden when *Exclude Finance Info from User's Reports* is ON; users can only see projects they belong to unless *Allow All Users to Track Time for All Projects*; "No access" users get an "Access denied — Request access" page which sends the **AccessRequest** system email to admins.

---

## 8. Reports catalogue

### 8.1 Menu structure

`Reports` → **All Reports** · **Project Reports** · **My Teams** · **Invoice Report** (older nav). User Guide 2026 variant: **All Reports** · **Project Reports** · **Project Report (Hourly)** · **Client Reports** · **My Teams**.

### 8.2 All Reports — tabs

| Tab | Filters | Columns (default) |
| --- | --- | --- |
| **Daily Report** | `Date range`, `User`, `Client`, `Department`, `Status`, `Project`, `Task` | `Date` · `Employee Name` · `Employee ID` · `Client` · `Project` · `Task` · `Activity` · `Hours` · `Billable` · `Status` · `Comments` |
| **Weekly Report** | `Week`, `Client`, `Project`, `Task`, `User`, `Project Manager`, `Department`, `Status` | `Week/Day` · `Client` · `Project` · `Employee ID` · `Task` · `Activity` · `Mon … Sun` (per-day hours) · `Total Hours` · `Billable Hours` · `Non-Billable` · `Status` |
| **Monthly Report** | `Month`, `Client`, `Project`, `Task`, `User`, `Project Manager`, `Department`, `Status`, `Assigned To` | `Month` · `Employee` · `Client` · `Project` · `Task` · `Total Hours` · `Billable` · `Non-Billable` · `Amount` |
| **Full Report** | `Range`, `User`, `Client`, `Project`, `Task`, `Assigned To`, `Department`, `Status`; buttons `Apply Filter(s)` / `Clear Filter(s)` | `Date Range` · `User` · `Employee ID` · `Client` · `Project` · `Department` · `Task` · `Activity` · `User Status` (Active/Inactive) · `Submitted Date` · `Approved Date` · `Rejected Date` · `Month` · `Billable` · `Non-Billable` · `Project ID` · `Task ID` · `Dept ID` · custom columns · footer totals |
| **Custom Report** | choose columns | user-defined |
| **Itemized Report** | client-level; PDF export (26.0219) | line items with rate/amount |

Toolbar: funnel (filter) · search · **Excel export** (also CSV) · **column chooser** · view toggle; "Export" and "Export with comments" (classic); active filter chips with `Add Filter`; saved filters *(inferred)*.

### 8.3 Project Reports

Columns: `Client` · `Project Name` · `Project Manager` · `Project Team Members` · `Project Start Date` · `Allocated Hours` · (details) `Tracked Hours` · `Remaining Hours` · `% Complete` · `Billable Type` · attachments. `Project` dropdown filter; expand a row → per-user/per-task breakdown; **Project Report (Hourly)** shows hours by user per project.

### 8.4 My Teams

Tabs `Project` / `Team Members`; columns `Client` · `Project` · `Day/Week` · `Total Hours` · `Billable Hours` · `Billable` (Yes/No) · `Amount` (e.g., `70 ZAR`) · `Rate` · `Status`; PM/Program Manager only.

### 8.5 Invoice Report

`Country` · `Created By` · `Employee ID` · `Issue Date` · `Due Date` · `Overdue Days` · `Total Amount` · `Received Amount` · `Paid On` · `Status` (`Sent`/`Draft`).

### 8.6 Classic / other reports

- **Login–Logout report:** user, date, login time, logout time, total.
- **Status report (with Notify):** who has/hasn't submitted a week; `Notify` sends reminder.
- **Projects Details:** allocated / tracked / remaining with %, billable type, team, attachments.
- **Task status export.**
- **Pending timesheet** list (Admin/PM; send reminders).
- **Dashboard widgets** (see §4.10) double as reports.
- **Power BI** datasets over SharePoint lists.

### 8.7 Export formats

Excel `.xlsx`, CSV, PDF (itemized/invoice), Power BI; "Export with comments" includes day comments; exports respect *Exclude Finance Info*.

---

## 9. Business rules & edge cases

| # | Rule | Source |
| --- | --- | --- |
| 9.1 | Weekly timesheet requires a project; task required unless toggle off; drafts may omit hours | KB |
| 9.2 | Projects with submitted timesheets cannot be deleted → **Disable**; disabled projects hidden from pickers; unused projects can be deleted (08-May-2025) | KB |
| 9.3 | Users with submitted timesheets cannot be deleted → **Deactivate**; unused users deletable | KB |
| 9.4 | Closed tasks can't be tracked; override with *Allow Tasks Time Tracking After the Deadline* | KB |
| 9.5 | Partially Approved timesheets are not editable by users | KB |
| 9.6 | Rejected → user edits and resubmits; history in Audit Log | KB |
| 9.7 | Approvals per project; week-level status derived: all approved → Approved; mix → Partially Approved/Rejected | KB |
| 9.8 | Approval `All` vs `Any` per level | KB |
| 9.9 | Auto-approve per project (and per user in classic) | KB |
| 9.10 | Daily Submit maps to the weekly row | KB |
| 9.11 | Same project + different activity = separate rows (no merge) | KB |
| 9.12 | Public holiday / Off Day blocks entries | KB |
| 9.13 | Max daily and weekly hours enforced; **Restrict Based on Rules** | KB |
| 9.14 | Minimum entry size | KB |
| 9.15 | Billing rate fallback: *Use User's Hourly Rate When Workplace Is Not Available*; full precedence (activity > user > project?) **undocumented** | KB / *(inferred)* |
| 9.16 | Onsite vs regular rate by `Workplace` | KB |
| 9.17 | Invoice rounding for time and amount | KB |
| 9.18 | Overtime: **no overtime multiplier engine documented**; only caps and flags *(inferred: OT = hours above Max Daily; rate multiplier absent)* | – |
| 9.19 | Time zone: **not documented**; uses browser/SharePoint regional settings *(inferred)* | – |
| 9.20 | Week definition: `Week Start Day` and ISO toggle; a week crossing months appears in both monthly reports by day *(inferred)* | KB |
| 9.21 | Bulk imports limited to 1,000 rows; client/user imports validate mandatory columns | KB |
| 9.22 | Post-trial limit: 3 users | KB FAQ |
| 9.23 | Date format and currency are global settings | KB |
| 9.24 | Planner sync creates Global Tasks; must Bulk Move into project to bill | KB |
| 9.25 | PM is not automatically a team member (must be added to log time) | KB |
| 9.26 | Timesheet submit for future weeks gated by *Allow … Future (weeks)* | KB |
| 9.27 | Escalation of pending approvals: reminders + notify PM; automatic escalation to next approver not documented *(marketing "escalation triggers")* | marketing |
| 9.28 | Dependent dropdown: Task list filtered by chosen project; activity list by project/task | KB |
| 9.29 | Delegation: delegatee sees delegator's pending approvals only during window | KB |
| 9.30 | External users need Ent plan + Entra guest + PowerShell | KB |
| 9.31 | Rate hierarchy for invoices: flat project rate vs individual vs activity rate selected per project (Billing tab) | KB / *(inferred)* |
| 9.32 | Changing manager mid-week affects only future approvals *(inferred)* | – |
| 9.33 | Attachments stored in SharePoint library of the site | KB |
| 9.34 | Weekend entries hidden unless enabled via Time Tracking Days | KB |

---

## 10. Integrations & mobile specifics

| Integration | Status | Detail |
| --- | --- | --- |
| **Microsoft Teams** | Verified | Personal tab + channel tab; collapsible side nav; reminders in Teams (Smart Reminder, Aug-2026); Graph `Chat.ReadWrite` / `Chat.Create` |
| **SharePoint Online** | Verified | Web part / full page; lists store all data; SharePoint 2016+ listed (legacy) |
| **Outlook / Exchange** | Verified (calendar sync) | Calendar events → timesheet (May-2026); send email from user mailbox / shared mailbox; Outlook actionable approve *(marketing)* |
| **Microsoft Planner** | Verified (May-2026) | Sync Planner tasks as Global Tasks |
| **Power Automate** | Verified | Solution "HR365 Timesheet 365" with flow **TS365 Send Email from Graph API**, env var **Site Address**; Enterprise "Customize with Power Automate"; Teams/email reminders |
| **Power BI** | Verified (Ent) | Connect to SharePoint lists; vendor sample report |
| **Power Apps / Power Virtual Agents** | Marketing-only | Custom apps/bots over the lists |
| **Time Off Manager 365** | Verified (Ent) | Leave import, hours-based leave |
| **Entra ID (Azure AD)** | Verified | SSO, user sync, guest users |
| **Microsoft Project / Excel / CSV** | Datasheet | Excel/CSV import-export; "Microsoft Project" listed on datasheet *(marketing-only)* |
| **Copilot** | Marketing-only | Natural-language Q&A; conflicts with certification "AI: No" |
| **QuickBooks / Xero / Zoho Books** | Timesheet 365: not verified; **Expense 365: verified** | Timesheet 365 blog claims QuickBooks payroll sync *(marketing-only)* |
| **Jira / Azure DevOps / Slack** | Not found | do not build, or label stub |
| **API** | Enterprise | "API connectivity" (SharePoint REST/Graph over the lists); no public Swagger |

**Mobile:** responsive in SharePoint mobile browser/app & Teams iOS/Android; no offline; no push beyond Teams notifications; no GPS/geofence in docs (marketing says "location-based tracking" *(marketing-only)*).

---

## 11. Glossary & exact status / badge wording

| Term | Meaning |
| --- | --- |
| Client : Project | the combined dropdown label |
| Task / Global Task | work item under a project / available to all projects/users |
| Activity | category of work (Global, Project Specific, Task Specific, Global Task Specific) |
| Workplace | Office / Onsite / WFH (rate driver) |
| Tracked Time / Spent Time | logged hours |
| Allocated Hours | budget hours (task/project/activity) |
| Draft / Submitted / Approved / Rejected / Partially Approved / Partially Rejected | timesheet status |
| Open / Ongoing / Closed | task status |
| Active / Paused | project-team-member status |
| Active / Inactive | user, location status |
| Active / Hold | delegation type |
| Sent / Draft | invoice status |
| Approvers: `Any` / `All` | workflow level mode |
| Program Manager | role above PMs |
| Time Tracking Days | days enabled for tracking |
| Log as | submit on behalf |
| Quick Setup | onboarding checklist |

Exact UI strings worth copying: "No Data Available"; "Total :"; "Entries"; "hh:mm"; "Enter time"; "Track Time"; "Log Time"; "Sync Event(s) (1)"; "Sync Calender Events"; "Save and Continue"; "Save and add more"; "Add Bulk"; "Select Template"; "Copy Previous Week"; "Save as Template"; "Display sample data on dashboard"; "Apply Filter"; "Show Approval Pending Timesheets"; "Get Started"; "Import 51 Row(s)".

---

## 12. Numbered feature checklist

Format: `T-### [plan][platform][priority] description`. Priorities: **core** (must be in mock-up), **secondary** (should), **edge** (nice/stub).

### 12.1 Shell, navigation, identity
- T-001 [All][SPO][core] SharePoint-style suite bar (#0078D4, waffle, "Search this site", user avatar) wrapping the app
- T-002 [All][SPO][core] Collapsible left icon rail (#005A9E) with Home, Timesheet, Reports, Dashboard, Administration, Invoice, Settings, Help
- T-003 [All][SPO][core] Expanded rail with brand logo block "Timesheet 365"
- T-004 [All][SPO][core] Home page tab buttons: Status, My Task, Weekly Timesheet, Track Time, Approval, Task status (active #2B88D8)
- T-005 [All][Teams][secondary] Teams personal-tab chrome variant with collapsible side nav
- T-006 [All][Teams][edge] Teams channel-tab variant bound to a site
- T-007 [All][SPO][secondary] Role switcher (Admin / Program Manager / Project Manager / Observer / Coordinator / User) that changes nav and permissions
- T-008 [All][SPO][secondary] Welcome pop-up with "Get Started"
- T-009 [All][SPO][secondary] Quick Setup checklist (6 steps, Completed labels, Proceed, Publish)
- T-010 [All][SPO][edge] Trial banner "14-day trial · after expiry 3 users"
- T-011 [All][SPO][edge] Plans/upgrade modal Standard/Plus/Premium/Enterprise with lock icons on gated features
- T-012 [All][SPO][edge] Help menu: User Guide, Admin Guide, Feedback, License Validation
- T-013 [All][SPO][secondary] Theme switcher: Dark, Light, Site Theme, Custom (purple #691174 preset)
- T-014 [All][SPO][edge] Language switcher (13 languages)
- T-015 [All][SPO][edge] Date-format setting reflected globally (MM/DD/YYYY etc.)

### 12.2 Weekly timesheet
- T-016 [Std][SPO][core] Year dropdown, Week No dropdown, Week Range picker with prev/next
- T-017 [Std][SPO][core] Grid columns: Client : Project, Task, Activity, Task Allocated Hours, Task Tracked Time, Mon–Sun, Total, Timesheet Status, Billable, Action
- T-018 [Std][SPO][core] Searchable Client : Project dropdown
- T-019 [Std][SPO][core] Task dropdown filtered by project (+ global tasks)
- T-020 [Prem][SPO][core] Activity dropdown (Global/Project/Task/Global-Task specific)
- T-021 [Std][SPO][core] hh:mm day-cell inputs with placeholder and normalisation
- T-022 [Std][SPO][core] Live row total and column totals ("Total :")
- T-023 [Std][SPO][core] Green total when day equals daily limit; black when zero
- T-024 [Std][SPO][core] Per-day comment popup "Comments – Fri" with green indicator
- T-025 [Std][SPO][secondary] Row attachment upload (paperclip)
- T-026 [Std][SPO][core] + Add More row
- T-027 [Std][SPO][core] Delete row (✕)
- T-028 [Std][SPO][core] Draft button saves and sets status Draft
- T-029 [Std][SPO][core] Submit button validates and sets Submitted
- T-030 [Std][SPO][core] Submit on auto-approve project → Approved immediately
- T-031 [Std][SPO][secondary] Cancel submitted timesheet (✕) before approver action
- T-032 [Std][SPO][core] Read-only styling (#F4F4F4) for Submitted/Approved rows
- T-033 [Std][SPO][secondary] Rejected timesheet editable with approver comment column
- T-034 [Plus][SPO][secondary] Clone row
- T-035 [Std][SPO][core] Copy Previous Week
- T-036 [Std][SPO][secondary] Save as Template + Select Template dropdown
- T-037 [Std][SPO][edge] Template Preview (read-only)
- T-038 [Std][SPO][secondary] Admin/PM "Log as" dropdown to fill on behalf of a user
- T-039 [Std][SPO][secondary] Optional columns: Workplace, Task Status, Task Allocated Hours, Task Tracked Time
- T-040 [Std][SPO][secondary] Workplace dropdown Office/Onsite/WFH
- T-041 [Std][SPO][secondary] Task Status dropdown Open/Ongoing/Closed from timesheet
- T-042 [Plus][SPO][secondary] Custom columns (text/number/date/choice, required flag)
- T-043 [Std][SPO][secondary] Column chooser and "Apply Column Layout to All Users" (admin)
- T-044 [Std][SPO][core] Validation: max daily hours
- T-045 [Std][SPO][core] Validation: max weekly hours
- T-046 [Std][SPO][secondary] Validation: minimum entry increment
- T-047 [Std][SPO][secondary] Validation: Disallow exceeding allocated task hours
- T-048 [Std][SPO][secondary] Validation: mandatory task selection, mandatory custom fields
- T-049 [Std][SPO][secondary] Block entries on Project Off Days / public holidays (greyed cells)
- T-050 [Std][SPO][secondary] Block future days unless allowed; past/future week windows
- T-051 [Std][SPO][secondary] Weekend columns controlled by Time Tracking Days
- T-052 [Std][SPO][edge] Autosave of drafts
- T-053 [Std][SPO][core] Empty-state for new week and no-project users
- T-054 [Std][SPO][secondary] Audit Log eye icon with timeline panel
- T-055 [Std][SPO][secondary] Toast confirmations for Draft/Submit/errors
- T-056 [Std][SPO][edge] Partially Approved timesheet locked for user
- T-057 [Std][SPO][edge] ISO week numbering toggle changes Week No labels
- T-058 [Std][SPO][secondary] Leave days from Time Off Manager shown read-only in the grid

### 12.3 Daily tracking & timer
- T-059 [Std][SPO][core] Track Time tab with date picker and Log as
- T-060 [Std][SPO][core] Tracker cell with "Enter time" input + save icon
- T-061 [Std][SPO][core] "Track Time" live stopwatch start/stop link
- T-062 [Std][SPO][core] "Log Time" manual duration entry link
- T-063 [Std][SPO][secondary] Spent Time column accumulating entries
- T-064 [Std][SPO][secondary] Memo/notes per tracked entry
- T-065 [Std][SPO][secondary] Billable checkbox per daily row
- T-066 [Std][SPO][core] Daily Draft/Submit appends to weekly timesheet
- T-067 [Std][SPO][edge] Login/Logout time capture and Login–Logout report
- T-068 [Std][SPO][edge] Running-timer indicator persists across navigation *(inferred)*
- T-069 [Std][SPO][secondary] Monthly Timesheet view (26.1113)

### 12.4 Status, My Task, Task status
- T-070 [Std][SPO][core] Status tab with Weekly/Daily radio and Year filter
- T-071 [Std][SPO][core] Status grid: Week No, Week, Client, Project, Status with per-column search
- T-072 [Std][SPO][core] Status values: Draft, Submitted, Approved, Partially Approved, Partially Rejected, Rejected
- T-073 [Std][SPO][secondary] Click status row to open timesheet
- T-074 [Std][SPO][core] My Task tab: Client, Project Name, Task, Allocated, Tracked, Deadline
- T-075 [Plus][SPO][secondary] Self-assign task button
- T-076 [Std][SPO][secondary] Task status tab with Open/Ongoing/Closed list and Notify popup
- T-077 [Std][SPO][edge] Task status Excel export
- T-078 [Std][SPO][secondary] Pagination "Entries 10" and "1 of 1" footer on all grids

### 12.5 Approval
- T-079 [Std][SPO][core] Approval tab filters: Employee, Year, Month, Week + funnel
- T-080 [Std][SPO][core] Approval grid: Week No, Week, Employee Name, Project, Status
- T-081 [Std][SPO][core] Expand row to see entries; Approve / Reject with comment
- T-082 [Std][SPO][core] "No Data Available" empty state
- T-083 [Std][SPO][secondary] Enhanced approval card (photo, designation, hours, entry count)
- T-084 [Std][SPO][secondary] "Show Approval Pending Timesheets" toggle
- T-085 [Std][SPO][secondary] Bulk approve selected
- T-086 [Std][SPO][secondary] Email notification mock to employee with comment
- T-087 [Ent?][SPO][core] Multi-level approval progression L1 → L2 → Complete
- T-088 [Ent?][SPO][core] Level mode All vs Any behaviour
- T-089 [Ent?][SPO][secondary] Approver types: People Manager, Specific person, Project Manager, Program Manager
- T-090 [Ent?][SPO][secondary] Partial approval outcome when multiple projects differ
- T-091 [Ent?][SPO][secondary] Delegation substitution shown "(Delegatee)"
- T-092 [Std][SPO][edge] Admin edits approved timesheet with "edited" email
- T-093 [Std][SPO][edge] Approver comment column visible to user
- T-094 [Prem][SPO][secondary] Pending weekly timesheet reminders (admin sends)
- T-095 [Std][Outlook][edge] Approve from email *(marketing)*

### 12.6 Administration — Clients
- T-096 [Std][SPO][core] Clients list with search per column, sort, pager
- T-097 [Std][SPO][core] Add Client 3-step panel (General Details, Contact, Document)
- T-098 [Std][SPO][secondary] Edit/Archive/Delete icons
- T-099 [Plus][SPO][secondary] Add Bulk / Update Bulk upload with error summary text
- T-100 [Std][SPO][secondary] Export clients to Excel
- T-101 [Std][SPO][edge] Bulk delete with confirmation
- T-102 [Plus][SPO][edge] Client custom fields

### 12.7 Administration — Projects
- T-103 [Std][SPO][core] Projects list (Client, Project, PM, Start, End, Allocated Hours, Status)
- T-104 [Std][SPO][core] Add Project panel tabs General / People / Tasks / Billing
- T-105 [Std][SPO][core] General fields incl. Client*, Name*, Start*, End, Allocated Hours, description
- T-106 [Std][SPO][core] Toggles: Auto Approve, Enable Global Task, Billable
- T-107 [Std][SPO][core] People: Project Manager*, Observers, Approvers*, team table with + Add Members
- T-108 [Std][SPO][secondary] Team member Active/Paused toggle and remove
- T-109 [Std][SPO][secondary] Tasks tab inline add
- T-110 [Plus][SPO][core] Billing tab: flat rate / individual / onsite / activity rates, currency
- T-111 [Std][SPO][secondary] Project code (mandatory option)
- T-112 [Prem][SPO][secondary] Program Manager field
- T-113 [Std][SPO][secondary] Department field
- T-114 [Prem][SPO][secondary] Disable project (hidden from timesheets)
- T-115 [Ent][SPO][secondary] Delete unused project; block delete with submitted timesheets
- T-116 [Ent][SPO][edge] Project end-date notification
- T-117 [Plus][SPO][secondary] Add Bulk / Update Bulk projects
- T-118 [Std][SPO][edge] Archive/unarchive projects
- T-119 [Std][SPO][edge] Project attachments
- T-120 [Std][SPO][secondary] Project Planned Hours vs tracked indicator

### 12.8 Administration — Tasks & Activities
- T-121 [Std][SPO][core] Tasks list (Task Name, Client, Project, Task ID, Allocated, Tracked, Status)
- T-122 [Std][SPO][core] Add Task panel with all fields
- T-123 [Std][SPO][secondary] Multi-user assignment
- T-124 [Std][SPO][secondary] Disallow Exceeding Allocated Task Hours toggle
- T-125 [Std][SPO][secondary] Reopen closed task
- T-126 [Std][SPO][secondary] Global Task list with Billable column
- T-127 [Plus][SPO][secondary] Add Bulk tasks (1,000 limit), Bulk Move
- T-128 [Std][SPO][edge] Task deadline overrides
- T-129 [Prem][SPO][core] Activities list and Add Activity panel (4 types)
- T-130 [Prem][SPO][secondary] Activity Allocated Hours hh:mm and assigned users
- T-131 [Prem][SPO][edge] Add Bulk activities with sample file
- T-132 [Std][SPO][edge] Department-based task allocation

### 12.9 Approval workflow & delegation
- T-133 [Ent?][SPO][core] Approval Workflow list with sample flows
- T-134 [Ent?][SPO][core] Add New Approval panel (name, description, client, project)
- T-135 [Ent?][SPO][core] Flow canvas Timesheet → L1 → + Add Next Level → L2 → Complete
- T-136 [Ent?][SPO][core] Level card: All/Any selector, edit, delete, approvers list
- T-137 [Ent?][SPO][secondary] Save and add more
- T-138 [Ent?][SPO][edge] Missing-approver warning and "Request to Assign User Manager"
- T-139 [Ent?][SPO][secondary] Delegation list (Title, Delegator, Delegatee, dates, type, status)
- T-140 [Ent?][SPO][secondary] Add Delegation form with Active/Hold types
- T-141 [Ent?][SPO][edge] Delegation expiry and removal email

### 12.10 Dashboard
- T-142 [Ent?][SPO][core] Five KPI tiles with exact colours
- T-143 [Ent?][SPO][core] Total Hours Logged line chart with period dropdown
- T-144 [Ent?][SPO][core] Billable vs Non Billable bars
- T-145 [Ent?][SPO][secondary] Hours by Weekday
- T-146 [Ent?][SPO][secondary] Hours by Projects/Tasks/Activities/Employee donuts
- T-147 [Ent?][SPO][secondary] Timesheet Submission Status chart + table
- T-148 [Ent?][SPO][secondary] Pending Timesheet donut (5 weeks)
- T-149 [Ent?][SPO][secondary] Widget expand to full screen
- T-150 [Ent?][SPO][secondary] Global filter drawer with Apply Filter
- T-151 [Ent?][SPO][secondary] Dashboard Settings: 3 widgets per row × 3 rows, sample data toggle

### 12.11 Reports
- T-152 [Std][SPO][core] Reports flyout: All Reports, Project Reports, My Teams, Invoice Report
- T-153 [Std][SPO][core] Daily / Weekly / Monthly / Full report tabs
- T-154 [Std][SPO][core] Weekly report grid with Mon–Sun columns and totals
- T-155 [Std][SPO][core] Filter panel with Apply Filter(s)/Clear Filter(s) and chips
- T-156 [Std][SPO][core] Excel export button (and CSV)
- T-157 [Std][SPO][secondary] Column chooser and search
- T-158 [Std][SPO][secondary] Full report columns incl. dates, User Status, IDs
- T-159 [Plus][SPO][secondary] Non-Billable column and footer totals
- T-160 [Plus][SPO][core] Project report (allocated/tracked/remaining %)
- T-161 [Plus][SPO][core] My Teams report (Project / Team Members tabs, Amount, Rate)
- T-162 [Plus][SPO][secondary] Export with comments
- T-163 [Plus][SPO][secondary] Client reports and Itemized PDF export
- T-164 [Std][SPO][edge] Login-Logout report
- T-165 [Std][SPO][secondary] Pending/Status report with Notify
- T-166 [Std][SPO][edge] Exclude finance info toggle hides Rate/Amount

### 12.12 Billing & invoice
- T-167 [Plus][SPO][core] Billable flag at project/task/row level
- T-168 [Plus][SPO][secondary] Flat vs user-specific hourly rates
- T-169 [Prem][SPO][edge] Onsite vs regular rate by workplace
- T-170 [Plus][SPO][secondary] Currency per project; default currency
- T-171 [Plus][SPO][secondary] Time & Material option
- T-172 [Ent?][SPO][core] Create Invoice from approved timesheets
- T-173 [Ent?][SPO][secondary] Invoice number prefix/suffix, rounding, due terms
- T-174 [Ent?][SPO][secondary] Invoice and Credit Note templates
- T-175 [Ent?][SPO][secondary] Invoice Report grid with Sent/Draft
- T-176 [Ent?][SPO][edge] Send Invoice mail to client
- T-177 [Ent?][SPO][edge] Record payment (Received Amount, Paid On, Overdue Days)

### 12.13 Settings
- T-178 [All][SPO][core] Settings landing 3-column card layout
- T-179 [All][SPO][core] Users page Active/Inactive tabs
- T-180 [All][SPO][core] Add User form (Employee ID, Name, Role, Department, Manager Email)
- T-181 [All][SPO][secondary] Bulk add users; Sync from M365; Full Sync; Update from M365 options
- T-182 [All][SPO][secondary] Deactivate vs delete user rule
- T-183 [All][SPO][secondary] General: theme, date format, currency, language, week start, week format
- T-184 [All][SPO][edge] Display title renaming
- T-185 [All][SPO][edge] Hide SharePoint components toggles
- T-186 [All][SPO][edge] Logs collection settings
- T-187 [All][SPO][edge] Brand logo and favicon
- T-188 [All][SPO][secondary] Advance Settings: Time Tracking Days, Same project names, Exclude finance info
- T-189 [All][SPO][core] Notifications: end-of-week, smart reminder, following day, overdue, approvals
- T-190 [All][SPO][secondary] Notification Audit Log
- T-191 [Ent][SPO][secondary] Email Templates (Manager/User/System tabs, placeholders, editor)
- T-192 [All][SPO][secondary] Features: Organization, Departments, Location, Projects Off Days
- T-193 [Plus][SPO][secondary] Custom Fields categories with flags
- T-194 [All][SPO][secondary] Timesheet Fields toggles (Tasks, Activities, IDs, Work Place, Task Status)
- T-195 [All][SPO][core] Timesheet Customization toggles
- T-196 [All][SPO][core] Advance Permissions toggles
- T-197 [All][SPO][core] Restrict Daily and Weekly Hours + rules
- T-198 [All][SPO][edge] Weekday & weekend work-hours configuration
- T-199 [All][SPO][edge] Show Sample Data
- T-200 [Ent][SPO][secondary] Integration: Time-Off Manager toggle
- T-201 [All][Outlook][secondary] Integration: Calendar events sync toggle
- T-202 [All][SPO][secondary] Integration: Planner sync with Bulk Move
- T-203 [All][SPO][secondary] Integration: Excel Migration wizard (mapping, preview, Import n Row(s))
- T-204 [All][SPO][edge] Integration: shared mailbox validate, send as user
- T-205 [All][SPO][edge] Integration: SharePoint API permission checklist
- T-206 [All][SPO][edge] Help: Feedback and License Validation

### 12.14 Calendar sync, audit, notifications
- T-207 [All][Outlook][core] "Sync Calender Events" dialog with all columns
- T-208 [All][Outlook][secondary] Sync Event(s) (n) button and result landing in cells
- T-209 [All][Teams][secondary] Teams reminder notification mock
- T-210 [All][SPO][secondary] Submission/approval email previews
- T-211 [All][SPO][edge] Daily timesheet report notification
- T-212 [All][SPO][secondary] Audit log timeline panel

### 12.15 Leave / absence (sibling, Time Off Manager 365)
- T-213 [Ent][Adj][core] Time Off home with Apply Leave button
- T-214 [Ent][Adj][core] Apply Leave form (type, dates, partial day, reason)
- T-215 [Ent][Adj][core] My Leaves tabs All/Draft/Pending/Rejected/Approved/Cancelled
- T-216 [Ent][Adj][secondary] My Approvals for managers
- T-217 [Ent][Adj][secondary] Leave balance cards per type
- T-218 [Ent][Adj][secondary] Admin dashboard cards and Daily Absence Outlook chart
- T-219 [Ent][Adj][edge] Comp Off request
- T-220 [Ent][Adj][edge] Public holidays by location
- T-221 [Ent][Adj][edge] HR Actions: apply on behalf, company leaves
- T-222 [Ent][Adj][secondary] Leave imported into weekly timesheet (read-only)
- T-223 [Ent][Adj][edge] Hours-based leave

### 12.16 Expenses (sibling, Expense 365)
- T-224 [n/a][Adj][secondary] Expense tabs My Expense / All Expenses / Team Expense / Approval
- T-225 [n/a][Adj][secondary] Add Expense form (type, date, amount, currency, project, receipt)
- T-226 [n/a][Adj][secondary] Expense approval workflow levels
- T-227 [n/a][Adj][edge] Mileage/distance expense
- T-228 [n/a][Adj][edge] Expense types, cost centers, budget limits admin
- T-229 [n/a][Adj][edge] Accounting export (QuickBooks/Xero/Zoho)

### 12.17 Resource & capacity (inferred)
- T-230 [Std][SPO][secondary] Allocated vs tracked progress bars per project *(inferred composition)*
- T-231 [Std][SPO][secondary] Allocated vs tracked per task
- T-232 [Ent][SPO][edge] Utilisation per user per week (logged vs available) *(inferred)*
- T-233 [Ent][SPO][edge] "Resource Allocation" visual schedule *(marketing-only)*
- T-234 [Ent][PBI][edge] Power BI embedded sample report

### 12.18 Mobile & responsive
- T-235 [All][Mobile][secondary] Responsive layout at ≤ 480 px
- T-236 [All][Mobile][secondary] Collapsed rail → hamburger
- T-237 [All][Mobile][secondary] Horizontal scroll grid with sticky project column *(inferred)*
- T-238 [All][Mobile][edge] Teams mobile frame

### 12.19 Cross-cutting
- T-239 [All][SPO][core] Realistic persisted state (localStorage) across screens
- T-240 [All][SPO][core] Status machine Draft → Submitted → Approved/Rejected/Partial
- T-241 [All][SPO][secondary] Search boxes under every grid header
- T-242 [All][SPO][secondary] Sort arrows on grid headers
- T-243 [All][SPO][secondary] Fluent toggles, dropdowns, side panels, modals
- T-244 [All][SPO][secondary] Red required asterisks and inline validation
- T-245 [All][SPO][secondary] Seeded sample data (§13) with Dashboard numbers consistent with reports
- T-246 [All][SPO][edge] Keyboard navigation in grid (Tab/Enter) *(inferred)*
- T-247 [All][SPO][edge] Print/PDF export mock
- T-248 [All][SPO][edge] Accessibility labels (aria) *(inferred)*
- T-249 [All][SPO][edge] Guest/external user badge
- T-250 [All][SPO][edge] "Access denied — request access" page for No-access role
- T-251 [All][SPO][edge] Plan-gated feature lock tooltips
- T-252 [All][SPO][edge] Custom CSS/brand logo preview
- T-253 [All][SPO][edge] Time zone indicator in header *(inferred; undocumented)*
- T-254 [All][SPO][edge] Overtime highlight when day > max (visual only) *(inferred)*
- T-255 [All][SPO][edge] Rejection reason required
- T-256 [All][SPO][edge] Cancel-submitted confirmation dialog
- T-257 [All][SPO][secondary] Unsaved-changes prompt when switching weeks
- T-258 [All][SPO][edge] Duplicate-row prevention message
- T-259 [All][SPO][edge] Locked/closed period message "Timesheet for this period is locked"
- T-260 [All][SPO][edge] Billable toggle disabled for non-billable projects

---

## 13. Sample data suggestions (Microsoft-365 consultancy "Northwind Cloud Partners")

**Clients:** Contoso Ltd (Retail) · Fabrikam Health · Adatum Manufacturing · Tailspin Travel · Wingtip Toys · Litware Inc. · Proseware Legal.
**Projects (Client : Project):** Contoso Ltd : SharePoint Online Migration · Contoso Ltd : Intune Rollout · Fabrikam Health : Teams Voice Deployment · Adatum Manufacturing : Power BI Dashboards · Tailspin Travel : Copilot Readiness Assessment · Wingtip Toys : Entra ID Conditional Access · Litware Inc. : Azure Landing Zone · Internal : Bench / Training / Pre-Sales / Admin.
**Tasks:** Discovery & Assessment · Tenant Configuration · Data Migration (Batch 1–3) · Pilot Group Testing · Training Sessions · UAT Support · Go-Live Hypercare · Documentation · Governance Workshop · License Optimization.
**Activities:** Development · Consulting · Testing · Project Management · Meetings · Documentation · Training · Support · Travel.
**Users (10–14):** Admin *Priya Raman* (Practice Admin); Program Manager *Marcus Chen*; Project Managers *Sofia Alvarez*, *Tomasz Nowak*; Observer *Hannah Weber*; Coordinator *Liam O'Connor*; Team members *Aisha Khan* (M365 Consultant), *Diego Santos* (Power Platform Developer), *Elena Petrova* (Security Engineer), *Jamal Brooks* (Azure Architect), *Mei Lin Tan* (Business Analyst), *Oliver Schmidt* (Trainer); departments: Consulting, Development, Security, PMO.
**Rates:** Consultant $120/h, Developer $135/h, Architect $165/h, PM $140/h, onsite +$20/h; currency USD (plus one EUR client).
**Weeks:** use real dates around Dec 2026 (Week 50: 12/07–12/13/2026); include one Rejected week with comment "Please split Contoso hours between migration and Intune", one Partially Approved week, one Draft, one pending L2 approval.
**Approval flows:** "Standard PM Flow" (L1 Project Manager); "Billable Client Flow" (L1 Project Manager `Any`, L2 Marcus Chen `All` with Priya Raman); "Users Manager flow".
**Iconic UI strings:** "Total :" · "hh:mm" · "Enter time" · "Select Template" · "Log as" · "No Data Available" · "Show Approval Pending Timesheets" · "Sync Event(s) (3)" · "Display sample data on dashboard" · "Task has been completed" (comment) · "Weekly Timesheet Submissions" · "Timesheet Approved".
**Dashboard seeds:** Total time tracked 1,284:30 · 14 active projects · 63 active tasks · 7 pending timesheets · 12 active users; Billable 78 % vs Non-billable 22 %.
**Invoice seeds:** INV-2026-0042 · Contoso Ltd · Issue 12/01/2026 · Due 12/31/2026 · $18,450.00 · Sent; INV-2026-0043 · Draft.
**Leave seeds:** Annual leave 12/24–12/31, Sick 12/08, Public holiday 12/25 and 01/01 (blocked in grid).
**Expense seeds:** Client travel Seattle $642.18 Pending; Training course $299 Approved.

---

## 14. Source URLs consulted & yield

| # | Source | Yielded |
| --- | --- | --- |
| 1 | https://marketplace.microsoft.com/en-us/product/wa200005552 (+ Microsoft Marketplace catalog API record) | Offer ID, version 26.1113.1834.0, ratings 4.908/87, categories, languages, trial, support, legacy listing, 5 screenshots (purple custom theme, grid layout, comments popup) |
| 2 | https://www.apps365.com/sharepoint-time-tracking-timesheet-365/ (+ /features, /pricing, /integrations, /whats-new) | marketing claims (AI/Copilot, Power BI, 12,100 deployments), conflicting pricing, feature list |
| 3 | Timesheet 365 datasheet PDF DS-TS365-VER001-0726 | $74.99 starting price, compliance claims, integration list, KPIs |
| 4 | https://kb.hr365.us/online-timesheet-software/ — modern Admin Guide (home page, dashboard, reports, administration, settings-general, advance, notification, email-template, features, role, integration, installation, FAQ), User Guide, Release Notes | primary source for screens, fields, settings, roles, release dates |
| 5 | KB classic admin guide (~20 pages) | classic tracker modes, Login–Logout report, rate options, role definitions |
| 6 | https://www.hr365.us and cubiclogics.com pricing pages | Standard/Plus/Premium/Enterprise price & feature lists |
| 7 | Microsoft App Certification page (updated 2025-09-26) | SOC 2/ISO status, AI "No", SOX N/A, HIPAA/FedRAMP No |
| 8 | Time Off Manager 365 KB (admin + user) | leave settings, tabs, statuses, dashboard cards |
| 9 | Expense 365 KB | expense tabs, workflows, settings, roles, integrations |
| 10 | apps365.com blogs (Timesheet 365 vs Pro 365, Excel migration, QuickBooks roundup, Apploye comparison, Power Automate solution) | plan lists, Excel migration, Power Automate flow, comparison claims |
| 11 | SharePoint Admin/Teams admin docs (via KB installation pages) | install, API permissions, Teams setup |
| 12 | Vendor screenshots (KB images, Marketplace shots) | measured hex colours, grid layouts, labels |

**Notable gaps / not found:** Business Central, standalone and native mobile apps; Resource Planner screen; leave/expense inside Timesheet 365; Jira/Azure DevOps integrations; rate precedence; overtime engine; time zone rules; detailed Monthly Timesheet UI; precise plan gating of Approval Workflow/Dashboard/Invoice; Outlook add-in beyond calendar sync; weekly-timesheet KB page (reconstructed from Home Page KB + screenshots).

---
*End of inventory.*
