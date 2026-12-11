<!-- Project tags (PROJECT_TAGS.md): @/documentation @modhr/documentation -->

# Connecteam — Time Clock / Timesheets / Scheduling / Time Off / Payroll-Export Feature Inventory

**Research date:** 2026-12-11 (all "current" statements reflect Connecteam public help center, release notes, pricing page and developer docs as of Nov–Dec 2026).
**Purpose:** acceptance checklist for building a high-fidelity, fully interactive HTML mock-up of Connecteam's timesheet workflow (employee clocks in/out → manager reviews, approves, locks → admin exports to payroll).
**Method:** public pages only (no sign-in). Pages consulted are listed in section 14. Anything not directly confirmed in a source is marked **(inferred)**. Screenshots were not available to the fetch tool, so *visual* details (spacing, exact hex of in-app UI) are mostly **(inferred)** from written descriptions; textual UI labels are quoted from help-center articles and are high confidence.

**Confidence legend:** no marker = stated in a Connecteam source; **(inferred)** = reasoned from context/analogy; **(2026-new)** = introduced/changed in 2026 release notes; **(moved)** = relocated in 2026 UI.

> **Big 2026 change to know about before mocking:** Breaks, Overtime & Pay Rules, Pay Rates and Working Hours moved from per-Time-Clock settings tabs into a company-wide **Users → Company Policies** page (six tabs: Scheduling Rules, Overtime & Pay Rules, Breaks, Pay Rates, Working Hours, Assignment Rules). Older help articles still mention "Time Clock → Settings → Breaks / Overtime & Pay Rules". A new **Payroll Prep** tab sits next to **Today** and **Timesheets** (Nov 2026). The mock-up should follow the 2026 layout and may keep the old tab names as redirects.

---

## 1. Identity, hubs, editions & plan matrix

### 1.1 Identity
| Item | Value |
| --- | --- |
| Product | Connecteam — "all-in-one employee app" for deskless / frontline teams |
| Company | Connecteam Inc. (Israel/NYC; marketing claims "Trusted by Over 90,000 Companies", "1.8M+ managers and employees") |
| Marketing tagline (Time Clock page) | "Track precise hours, without losing time or money" / "One smooth flow from clock-in to payday" |
| Four-step story | **Track → Control → Approve → Pay** ("Let employees clock in/out only when actually on site" / "See who's working, where, and when in real time" / "Have employees confirm their timesheets, then approve" / "Sync hours straight to payroll with no manual entry or errors") |
| Compliance badges on page | GDPR Aligned, ISO 27001, SOC 2 Certified, "Best ease of use" |
| Ratings | Capterra 4.6 (5,321 reviews, Nov 2026); G2 4.6 (3,506 reviews); Google Play 4.8 (31.5K reviews, 1M+ downloads) |
| Surfaces | Web admin dashboard (desktop), employee desktop web app ("employee dashboard"), iOS/Android mobile app (employees + "Admin" tab for managers), separate **Kiosk App** (iPhone/iPad/iPod/Android phone or tablet only; portrait only) |
| Free offer | 14-day free trial of the **Expert** experience, no credit card; then Limited (free, ≤30 users) / Small Business (free, ≤10 users) / paid plan |
| Product naming in help center | "Time Clock", "Job Scheduling" / "Job Scheduler", "Jobs" (a.k.a. **Resources**), "Quick Tasks", "Forms", "Time Off", "Smart Groups", "Shift Entries" (UI) = "Shift Attachments" (older/plans table) |

### 1.2 Hubs (three, each priced independently)
| Hub | Contents |
| --- | --- |
| **Operations Hub** | Time Clock, Job Scheduling, Forms (checklists), Quick Tasks — *this is the hub that matters for the mock-up* |
| **Communications Hub** | Chat, Updates, Directory, Surveys, Events, Knowledge Base, Help Desk |
| **HR & Skills Hub** | Time Off, Courses, Quizzes, Documents (e-sign), Recognition, Rewards, Celebrations, Timeline, Hiring, Onboarding, Org Chart |

Each hub also gets **Limited-plan** access to the other two hubs (e.g. Operations Hub customers also get Limited Chat/Updates/Directory/… and Limited Time Off/Courses/…). Time Off is HR-hub, but Time Off requests/absences surface on the Time Clock timesheet and scheduler.

### 1.3 Plans and prices (USD; yearly = "save 18%", i.e. 2 months free; monthly toggle exists)
Prices are **fixed for the first 30 users**; per-user charge starts at user 31. Currency is USD only.

**Operations Hub**
| Plan | Yearly /mo (first 30 users) | Monthly /mo | Add'l user (yearly / monthly) | Tagline |
| --- | --- | --- | --- | --- |
| Limited (free for life, ≤30 users) | $0 | $0 | – | essentials only |
| Small Business | $0 (≤10 users, all hubs, "all features*") | – | – | "The most powerful solution for small businesses – all hubs and all features*, entirely free for up to 10 users" |
| **Basic** | $29 | $35 | $0.8 / $1.0 | "Kick-start with the essentials" |
| **Advanced** | $49 | $59 | $2.5 / $3.0 | "Work faster and save time" |
| **Expert** | $99 | $119 | $4.2 / (monthly figure not on page; **inferred** ≈ $5.0) | "Automate your processes" |
| **Enterprise** | contact sales | – | – | "A pricing plan customized for your business" (recommended 201–10,000 employees) |

**Communications Hub & HR & Skills Hub** (same price ladder): Basic $29 (yr) / add'l $0.5 yr, $0.6 mo; Advanced $49 / $59 (add'l $1.5 / $1.8); Expert $99 / $119 (add'l $3 / $3.6); Enterprise custom.

**Billing rules (FAQ):** monthly can be cancelled any time (no refunds); annual has prorated refund if cancelled within 30 days; seats added mid-cycle are prorated (cost ÷ days in cycle × days remaining; next cycle charges full seat); upgrade/downgrade/cancel any time; "2 free months" = annual price equals 10 months of monthly; downgrading loses capabilities seen during trial (Limited plan "doesn't include everything you experienced during your free trial").

**Add-ons / extras seen:** NFC tags (buy from Time Clock Settings → NFC → "Order NFC"; or standalone link); HIPAA-registered account (additional fees on every plan); Earned Wage Access via Clair (free to employer, on by default; employee pays $4.99 for instant transfer, standard advances free in 1–3 business days); Sales & Labor data integrations (POS); Personal Success Manager (Enterprise).

### 1.4 Time Clock feature gating matrix (from the pricing "Compare Everything → Employee Time Clock" table)
Columns: **Limited | Basic | Advanced | Expert | Enterprise | Small Business** (Small Business ≈ Expert-level features, with a few caps). "✔" = included.

| Feature | Limited | Basic | Advanced | Expert | Enterprise | Small Biz |
| --- | --- | --- | --- | --- | --- | --- |
| Real-time clock in/out | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Number of time clocks | 1 | 1 | up to 3 | up to 6 | unlimited | 1 |
| Custom jobs (projects, customers, locations…) | up to 5 | unlimited | unlimited | unlimited | unlimited | unlimited |
| Sub-items (sub-jobs) | – | – | up to 3 | unlimited | unlimited | unlimited |
| Kiosk station | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Mobile admin capabilities | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Timesheet edit indication (orange dot) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Set payroll period | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Set pay rate per resource | – | – | ✔ | ✔ | ✔ | ✔ |
| Overtime rules (daily/weekly thresholds) | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| View timesheets > last 30 days | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Push notification reminders | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Custom admin notifications | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Exportable timesheet | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| NFC clock-ins | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| NFC events / webhooks | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Auto clock out from fence for NFC clock-ins | – | – | – | ✔ | ✔ | ✔ |
| GPS geolocation stamps | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Maps display of clock locations | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Modify approvals (require admin approval of user edits) | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| **Timesheet submission & approval** | – | – | ✔ | ✔ | ✔ | ✔ |
| Payroll integration (see which timesheets exported) | – | ✔ | ✔ | ✔ | ✔ | **Not included** |
| Payroll period notifications | – | – | ✔ | ✔ | ✔ | ✔ |
| **Lock days in timesheets** | – | – | ✔ | ✔ | ✔ | ✔ |
| Timesheet issues (incl. working days with no entry) | – | – | – | ✔ | ✔ | ✔ |
| Kiosk-only clock in/out | – | – | ✔ | ✔ | ✔ | ✔ |
| Modify options to track time (devices / scheduled vs free) | – | – | ✔ | ✔ | ✔ | ✔ |
| Auto clock out (daily limit) | – | – | ✔ | ✔ | ✔ | ✔ |
| Breaks (paid & unpaid, per user, reminders) | – | ✔ | ✔ | ✔ | ✔ | ✔ |
| Filter who's scheduled | – | – | ✔ | ✔ | ✔ | ✔ |
| Chat with multiple users from Today view | – | – | ✔ | ✔ | ✔ | ✔ |
| Bulk actions: add shifts / add absences | – | – | ✔ | ✔ | ✔ | ✔ |
| Geofence | – | – | up to 10 sites | unlimited | unlimited | unlimited |
| Shift attachments (Shift Entries) | – | – | up to 2 | unlimited | unlimited | unlimited |
| Breadcrumbs (live GPS route) | – | – | – | ✔ | ✔ | ✔ |
| Clocking in/out limitations (Limitations tab) | – | – | – | ✔ | ✔ | ✔ |
| Custom report export (saved template) | – | – | – | ✔ | ✔ | ✔ |
| Scheduled vs actual hours | – | – | ✔ | ✔ | ✔ | ✔ |
| Daily work limit notification | – | – | ✔ | ✔ | ✔ | ✔ |
| Automations | – | – | ✔ | ✔ | ✔ | ✔ |
| Automated (auto) reports | – | – | – | up to 3 | unlimited | up to 3 |
| Auto clock-out based on geofence | – | – | – | ✔ | ✔ | ✔ |

**Additional gating statements from help-center articles (Time Clock):**
- Timesheet rounding: **Advanced+**. Bulk actions in Timesheets tab: **Advanced+**. Bulk delete records: **Advanced+**. Duplicate / archive Time Clock: **Advanced+** (Advanced capped at 3 time clocks).
- Manual breaks: **Basic+**; Automatic (unpaid) breaks: **Advanced+**; per-employee break assignment: Basic+ (Basic/intermediate = max 2 break policies, unlimited from Advanced); break reminders (take / end break) and "Restrict early returns from breaks": **Basic+**; **Auto End a paid break**: **Expert** (paid manual breaks only).
- Timesheet conflicts view/resolve: **Expert**. Timesheet issues (empty working day, etc.): **Expert**.
- Requiring admin approval of timesheet requests: **Basic+**; requiring admin approval of Time Off requests: **HR & Skills Basic+**.
- Time Clock Limitations (clock-in window, auto clock-out at shift end, custom limit by days): **Expert+**.
- Auto clock-out on leaving geofence: **Expert**. Auto Reports: **Expert** (3 per Time Clock) / Enterprise unlimited (extra reports deactivated, configs retained, if plan downgrades).
- API access & webhooks: **Expert+**; increased API rate limits, SSO, 2FA for admins, biometric app lock, personal success manager: **Enterprise**.
- Manager (admin) permissions: **Advanced+ in any hub**; **deep permissions**: **Expert+**.
- Time Off policies with balances: Basic 6, Advanced 9, Expert/Enterprise unlimited, Small Business 9; carryover limit & yearly accrual limit & manager permissions: Advanced+; "Limitations" (notice, min/max, waiting period, team availability cap): Expert+; deep permissions on Time Off: Expert+.
- Scheduler: single schedule on Limited/Basic/Small Biz, up to 6 Advanced, up to 12 Expert, unlimited Enterprise; repeating shifts, templates, bulk shift add, replicate previous week, shift replacements, open-shift approval, advanced filters, employee availability: Advanced+; auto-assign shifts, scheduling limitations (max hours/shifts), cross-schedule conflict detection, shortcuts in shifts, custom shift fields: Expert+; "Not visible to users" shift fields: Expert; shift attendance status (Excused/Not excused): Advanced+; labor cost row (needs Pay Rates).

### 1.5 Free-plan nuance for mock-up
Small Business plan gets "all features*" but **no payroll integrations**; Limited plan: max 5 jobs, 1 time clock, only last 30 days of timesheets, **no payroll period, no overtime, no geofence, no exports**. The mock-up should include a visible plan banner and at least one "Upgrade" lock overlay (e.g. on Lock days, Timesheet issues, Auto clock-out) to be faithful (**inferred** wording: "Available on the Advanced plan").

---

## 2. Visual design

### 2.1 Brand & palette
| Token | Value | Source / confidence |
| --- | --- | --- |
| Logo wordmark | lowercase "connecteam", compact rounded geometric sans, dark navy, connected-letter treatment, no separate emblem | Brandfetch |
| Brand navy ("Tarawera") | **#0B3858** (RGB 11,56,88) | Brandfetch |
| Brand light blue ("Anakiwa") | **#94CBFF** (148,203,255) | Brandfetch |
| Near-black ("Cod Gray") | **#0B0B0B** | Brandfetch |
| Marketing-site dark indigo (headings, 84 uses) | **#201C44** | scraped connecteam.com CSS |
| Marketing tint backgrounds | #E1F1FF, #CAE6FF (light blue), #EEECFF (lavender), #E3F5F4 (pale mint), #F2EEE9 / #FBFAF9 (warm off-white), #BCBBC7 (grey text) | scraped connecteam.com CSS |
| Marketing accent blue | #026FD4 / #0693E3 appear in CSS but are WordPress core presets — treat as **(inferred / unreliable)** |
| In-app primary action blue | Bright medium blue buttons ("blue **Start Shift** button", blue **Actions** banner, blue "Submitted" pill, blue Export/Approve) — hex **(inferred)** ≈ #2D6CF6 / #1A73E8 family |
| Break button | **purple** "Start Break" button bottom-right of mobile clock screen (help article) — hex (inferred) #7B4DFF |
| Company-customizable primary color | Owner chooses from a palette in avatar → Settings → **Logo and Colors**; "some of the buttons on the app" adopt it; live "Theme Preview" at right; owner-only (admins can't) |

> The user brief says "teal/green/blue palette"; verified brand is **navy + light blue**. Teal/green appears only as status accents (green text for time off, green dots for confirmed/completed, mint marketing tint). Do not invent a teal brand color.

### 2.2 Typography
- Marketing site loads **Plus Jakarta Sans** (variable) and **Inter** (subset variable) — verified from page `<link rel=preload>`.
- Help center / app theming references **Poppins** (OFL notice on "Customizing Your App" article) — treat product UI font as **(inferred) Poppins-like geometric sans**; for the mock-up use **Inter or Poppins** at 14 px body, 12 px table meta, 600 weight for headings and totals.

### 2.3 Layout — admin web dashboard
- **Left vertical sidebar** (collapsible via arrow at top "Clean Workspace"): top item **Overview**, then admin-defined **Sections** (e.g. "Operations", "HR") each containing **Features** (Time Clock, Job Scheduling, Forms, Quick Tasks, Time Off, Chat, Updates, Directory, Users, Smart Groups…). Sections can be added ("Add a Section" at bottom), renamed, dragged, deleted; features have editable **title, color and icon**; "Add new feature" per section; Chat can't be deleted. Sidebar items are fully renameable (e.g. "Users" → "Employees").
- **Top bar:** page title / breadcrumb, notification bell (**inferred**), **avatar menu top-right** → Settings (General Settings, Logo and Colors, Security, Pay Rate Settings, Integrations, Billing), Kiosk Code (user's own), profile.
- **Time Clock lobby:** card/list of every Time Clock with a three-dot menu (Edit Name, Edit Assignments, Duplicate, Archive, Delete) and an **Access clock** button. Inside a clock: tab strip **Today | Timesheets | Payroll Prep (2026-new)** at top; right-hand toolbar: **Settings** (gear), **Jobs / Job List / Resources** button, **Pending Requests**, **Export**.
- **Tables:** dense data tables with sticky header, row hover revealing icons (lock, trash, "+" add, chat), checkbox column → blue floating **Actions** banner ("select all N users" link), a **Columns icon** (table icon, top-right) to toggle columns, filter funnel icon top-left (Quick Filters / Advanced Filters), date-range selector top-left.
- **Timesheet visual vocabulary:** red exclamation (issues, auto clock-out), orange dot (modified by – hover shows who/when), blue dot (created by), grey lock icon (locked day), green text (time off), blue crossed circle (incomplete week), moon icon (overnight shift), red hours (exceed daily limit/overtime), light-blue "Submitted" label, "Approved" icon w/ three-dots menu (Reopen).
- **Cards:** summary tiles above tables (overview strip on a single timesheet; Payroll Prep panels; Job Insights card at bottom of Timesheets tab; Attendance widget on Overview page).
- **Modals** for add/edit shift, break, time off, requests, geofence "Add site", pay rule editor; right-side drawers for request preview with a **day timeline**.

### 2.4 Layout — employee mobile app
- **Home = customizable feed** (company logo/welcome screen) with: **Quick Actions** row at top (clock in, tasks, find work contacts, scheduled shifts — "if enabled by your manager"), optional **content topics** chips, **shortcuts for upcoming actions** (e.g. "clock out", "verify shift"), then posts/updates.
- **Ongoing shift banner** at top of feed when clocked in (tap to open clock).
- **Time Clock screen:** large blue **Start Shift** (scheduled) / **Clock In** (unscheduled) button; live running timer at top; after clock-in a purple **Start Break** (bottom-right) and **Switch Job** (bottom-right) buttons; **End Shift** after filling Shift Entries; tabs/sections inside Time Clock: **Today's Clock**, **Timesheets**, **My requests** (+ **Add new request** → Add a shift request / Add time off request / break request), Time Off lives under My Profile or My requests.
- **Bottom navigation (mobile):** employee: Home/Feed, Chat, Schedule/Time Clock shortcuts, Profile (**inferred**); managers additionally get an **Admin** tab at the **bottom-right** (Time Clock → Timesheets / Pending requests / Time Off / Schedule).
- **NFC button** top-right on the mobile Time Clock when NFC enabled.
- **Kiosk look:** portrait-only shared-device screen; **station name** shown; PIN pad for **4-digit Kiosk Code**; (2026 UI) selfie camera step with **Confirm and login**; "Utilize full Time Clock capabilities only" mode = stripped one-screen clock; "Utilize all app tools" mode = looks like the regular mobile app.
- **Map:** web dashboard only (Today tab, scroll down to Map view; "Full Map" button); bubbles with employee initials; blue path icon = breadcrumb route.

---

## 3. Information architecture (exact labels)

### 3.1 Web admin sidebar (default)
`Overview` · `Users` (tabs: Users, Admins, Company Policies [Scheduling Rules | Overtime & Pay Rules | Breaks | Pay Rates | Working Hours | Assignment Rules], Smart Groups, Earned Wage Access powered by Clair [user settings]) · `Time Clock` · `Job Scheduling` · `Jobs` (a.k.a. Resources; only shown when account has >2 Time Clocks/Schedulers combined, else reached via "Jobs"/"Job List" inside the clock) · `Forms` · `Quick Tasks` · `Time Off` · `Chat` · `Updates` · `Directory` · `Surveys` · `Events` · `Knowledge Base` · `Help Desk` · `Courses` · `Quizzes` · `Documents` · `Recognition` · `Rewards` · `Celebrations` · `Timeline` · `Hiring` · `Onboarding` · `Org Chart` · `Automations` · `Sales & Activity` (labor/sales report; admin bubble for permissions).
- Avatar menu → `Settings` with tabs (names observed): **General Settings** (Security, Pay Rate Settings, Integrations, NFC overview, Admin permissions defaults), **Logo and Colors**, **Security** (2FA for admins, "Users must take a selfie when logging in" for Kiosk, app lock), **Pay Rate Settings** (Enable Pay Rates toggle, currency, admin permissions table), billing tab.

### 3.2 Time Clock → inside one clock
Tabs: **Today** · **Timesheets** · **Payroll Prep**
Top-right buttons: **Settings** · **Jobs** (Job List / Resources / "Add job") · **Pending Requests** · **Export** (Timesheets tab) · **Add shift** / **Add break** / **Add time off** (individual timesheet) · **Chat** icon.

**Settings left menu (2026 organization; names verified across articles, order partially inferred):**
1. **General** (Work Days, Work Hours, Default Work Day Hours, Daily Limit, Auto Clock Out, Scheduled vs Worked, Show Pay Rates, Timesheet Rounding, Timesheet & Payroll Export Format, Time Zone)
2. **Time Tracking** (a.k.a. "Check-In and Out") — clock-in devices, scheduled/unscheduled options, timesheet access & edit rights, requests
3. **Payroll** (week start, payroll cycle, closing date, overnight allocation, reminders, Timesheet Approval, require submit, who approves/reopens, prevent self-approval, Close Pay Periods, scheduled pay date)
4. **Overtime & Pay Rules** *(moved → Users → Company Policies)*
5. **Breaks** *(moved → Users → Company Policies → Breaks)*; **Reminders** tab stays in Time Clock
6. **Limitations** (Expert)
7. **Location tracking** (a.k.a. **Geolocation**; Clock in & out / Breadcrumbs)
8. **Geofences** ("Add site")
9. **NFC** (Order NFC / Add NFC; owners only)
10. **Shift Entries** (a.k.a. Shift Attachments: "At clock-in" resource selection per device + "During shift or before clocking out" fields)
11. **Reminders** (push reminders)
12. **Notifications** (per-admin)
13. **Timesheet issues** (what shows on timesheets)
14. **Auto Reports** (scheduled exports + weekly timesheet reports)
15. **Integrations** (payroll providers)
16. Setup wizard stages: payroll cycle → location tracking → **Categorization** (choose resource type: Jobs/Clients/Sites/Vehicles; configure).

### 3.3 Employee surfaces
- **Mobile → Time Clock:** Today's clock · Timesheets (period, "…" menu → Submit Timesheets) · My requests (Add new request) · (Time Off in My Profile → Time Off → View requests).
- **Desktop employee dashboard → Time Clock:** **Today's Clock** (hover → Clock In), **Requests**, **Timesheet** (Submit timesheets button top-right; Export) ; **Add an absence request** button.
- **Quick Actions (employee feed):** clock in, tasks, work contacts, scheduled shifts, form shortcuts, "Verify shift"/"Clock out" upcoming-action shortcuts.
- **Kiosk app:** Login (admin/owner phone → SMS code → Verify) → Station name + mode → user PIN screen → clock UI.

### 3.4 Admin mobile ("Admin" tab, bottom right)
Time Clock → Timesheets → user → "…" (Approve timesheet / Reopen) · Pending requests · Add to this day → Add shift / Add break / Add time off · Time Off → who's off today, pending requests, request history, Add Time Off · Job Schedule management ("The Admin Tab: Mobile App Schedule Management") · Scheduling Issues (Aug 2026) · Unresolved issues bar.

### 3.5 Time Clock Quick Actions (lobby three-dot menu)
Edit Name · Edit Assignments (All Users group or a Smart Group; optional "notify assigned users" step; Confirm) · Duplicate the Time Clock (checkbox list of settings to copy; Advanced+) · Archive (deactivate, timesheets kept, restorable; Advanced+) · Delete (removes all records).

---

## 4. Per-screen detail

### 4.1 Time Clock lobby
- **Layout:** list/cards of all Time Clocks (one on Limited/Basic/Small Biz; up to 3/6/∞ on higher plans). Each row: name, assigned group ("All Users" or Smart Group), three-dot menu, **Access clock**.
- **Actions:** Edit Name (e.g. "Emergency Room"), Edit Assignments (stepper: choose group → notify users? → Confirm), Duplicate (modal with checkboxes of settings to copy), Archive, Delete (destructive; records removed).
- **Empty state (inferred):** "Activate your first Time Clock" with setup wizard.
- **Multi-clock rationale (FAQ):** different branches/users/admins/settings per clock; *automatic breaks and other Time-Clock-wide settings can't differ by employee, so create another clock*. Settings changes apply to all users assigned to that clock.

### 4.2 Today tab (admin only)
**Purpose:** real-time daily operations.
- **Quick Filters strip (top):** `Running late` · `Scheduled` · `Late clock-ins` · `Clocked in now` · `On time off` · `Total attendance for the day` (counts per chip).
- **Date scroller:** pick any date for history (clock-in/out history, map locations, activity history).
- **Filter funnel (top-left):** Quick Filters (Smart Groups, Department, Location, Direct Manager; replaceable via +) / Advanced Filters (field + condition + value rows joined by And/Or; "Switch to quick filters"; Reset all). Example filter: "Users who haven't clocked in today" → can create a team chat from the filtered set.
- **Table columns (default):** user (avatar+name), status (Currently clocked in / Clocked out / Overnight link-symbol), **Job** (next to the name), **Scheduled shifts** column (what they were scheduled vs actually clocked), **Clock in** time, **Clock out** time (hover → address tooltip), total hours, **Issues** (conflicts), Columns icon (far right) to add/remove columns including **shift layers from Job Schedulers**.
- **Overnight shifts:** link symbol; automatically start 12:00 AM on the viewed day and end when user clocks out.
- **Row/bulk actions:** select employees → **Add a missed shift**, **Send chat message**, **Create team chat**; chat icon (Advanced+: chat with multiple users from Today view).
- **Map view (scroll down; web only):** Full Map button; filters "All activity / clock-in only / clock-out only", "All jobs", date, tags; bubbles with initials; click name → exact location/route; blue path icon = **breadcrumbs** (one user's trail at a time by default; "All" toggle); **Map Indicators**: Jobs location, Geo fence sites, Point of interest (Google POIs). Breadcrumb refresh ≈ every 5–10 min, map updates after ~25 m (80 ft) movement.
- **Activity view:** chronological log (clock-ins/outs, shift approvals, other time-clock activity for selected day).
- **Overview page → Attendance widget** (Time Clock + Scheduler accounts): tabs/links `Running Late`, `Clocked In`, `On Time Off`; chat icon = bulk message late employees; three-dot per row → personalized message / view scheduled shift details; Quick Filters by profile field (e.g. location).

### 4.3 Timesheets tab (summary / all employees)
**Header row:**
- **Date-range selector (top-left):** list of **payroll periods** (current default) or custom start/end dates ("Click outside the window to save"). *Approve / Close Pay Period buttons only appear when a payroll period (not custom range) is selected.*
- **Filter funnel** (Quick/Advanced) and **search** (name).
- **Approval progress bar:** counts of users who still need to submit and how many approved; filter icon (Admin Approval: Approved/Open; Employee Submission: Submitted/Open; Unresolved issues); **chat icon** → message users who haven't submitted.
- **All timesheets toggle:** "Unresolved issues only" (combinable with open timesheets).
- Buttons: **Pending Requests** (shift/edit requests), **Export** (dropdown), **Exports → Create a new template** (custom export), **Settings**.
- **Overview tiles (top of table, 2026):** number of paid/unpaid time-off hours for all employees in the period; Payroll totals.
**Summary table columns (per employee row):**
`☐` · Name · **Total hours** · **Regular hours** (one column per Regular pay rule if multiple) · **Overtime** (column per overtime/special/additional rule, e.g. "OT x1.5", "Double OT x2", "Holiday", "Night shift") · **Paid time off** · **Unpaid time off** (**inferred**) · **Break hours** (select via Columns icon) · **Total pay** (only when Pay Rates enabled and viewer permitted) · **User Submission** (`Open` / `Submitted`) · **Admin Approval** (`Open` / `Approved`) · **Issues** (red icon with count) · optional **Daily Totals** columns (Mon…Sun/each day) showing total worked hours, "No work recorded", issue flag, time-off taken; optional **Color scale** (colour intensity by hours vs standard hours from Settings); **Scheduled vs worked** diff.
- **Job Insights card (scroll down):** `View All`, toggles **View by Jobs** / **View by Users**, date range, Filter (+ layers); shows total hours per job, total pay, avg hours/shift per job, sub-job breakdown, employees per job, number of shifts; **View Job Usage** → per-user job detail with notes & shift attachments. *Note: Job Insights hours always include break hours.*
- **Bulk Actions (Advanced+):** tick checkboxes (header checkbox = first page; blue banner "select all N users") → blue **Actions** menu: `Add Shift` · `Add Break` · `Export as PDF` (one combined PDF) · `Export multiple PDFs` (zip, one per user) · `Approve` · `Send a chat message` · `Create team chat` · `Create task`. Approve/Reopen also in bulk.
- **Row click:** opens the employee timesheet (4.4). **Next employee** arrows inside.

### 4.4 Individual employee timesheet (core mock-up screen)
**Navigation:** Time Clock → Access clock → Timesheets → click user.
**Header:** user name + avatar, **chat icon**, **Next employee ◀ ▶**, date-range selector (defaults to current payroll period, or custom), **day-type filter** (`All days` / `Locked days` / `Unlocked days` / `Unresolved issues`), **Add shift**, **Add break**, **Add time off**, **Export** (Payroll Totals · Timesheets Excel/PDF · Shift Report Excel/PDF · integration targets e.g. *Export to Gusto / QB Online / Xero / Paychex*), **Pending Requests**, red **Conflicts** button (open conflicts + history; Expert), "Employee Submitted" label (hover shows submission date-time), **Approve** (upper-right; greyed when already approved; absent for custom ranges) with **three-dots → Reopen**, **Close Pay Period / Reopen Pay Period** (with Close Pay Periods setting), Columns (table) icon.
**Overview strip:** `Total paid hours` (= regular + overtime + paid time off) · `Days worked` · `Breaks` (paid & unpaid) · `Unpaid time off` · `Total pay` per date (if pay rates on). Admin sees overtime/regular policy names on the right; hovering an overtime number shows **which condition triggered it**.
**Row grouping:** by date; each date row has **lock icon on hover** (click → confirm lock), a **+** to add shift/break, **Issues** exclamation next to the date; multiple entries per day for multiple jobs/breaks; **Daily total** and **Weekly total** summary cells (hover → enter hours → auto-creates an entry: "Add daily hours / Add weekly hours" shortcuts).
**Columns (all toggleable via table icon):**
| Column | Notes |
| --- | --- |
| Type | `Shift` or `Break` (and time off rows in green) |
| Job | resource if clock-in to jobs enabled |
| Sub-item | sub-job |
| Start | exact start time; click to edit; selfie/location tooltip; orange dot if edited |
| Start Location | GPS address (only if location sharing required); admins can edit by clicking |
| Start – Device | `Mobile` / `PC` / `Kiosk` (API: mobile, pc, kiosk, nfc, api, admin, autoClockOut) |
| Start – selfie | only with Kiosk selfie security |
| End | exact end; red "!" if auto clock-out |
| End Location / End – Device / End – selfie | mirrors Start |
| Total hours | per entry |
| Daily total | per day across entries |
| Weekly total | for selected range (regular + overtime) |
| Regular | regular hours in daily total |
| Overtime columns | one per rule category (e.g. OT 1.5x, Holiday, Night) |
| Break Hours | add via Columns → "Break Hours" (shows deducted automatic unpaid break) |
| Issues | red icon; hover = count; click → Review |
| Day Log | per-day handled break issues (waived, adjusted) |
| Scheduled vs worked diff | red `+` / `–` minutes; click → exact scheduled shift vs actual; chat icon |
| Shift Entries (far-right panel) | **Employee notes**, **Manager notes**, attachments (custom columns: e.g. "Record your Mileage") — hover to expand |
**Visual cues:** red daily total > daily limit; red "!" near End = auto clock out (hover text: "This shift ended automatically because Sara left the working zone" / "Sara turned off her GPS" / "Sara turned off location permissions"); orange dot = modified (hover who/when); blue dot = created by; "!" next to date = issue(s) that day; green text = time off; blue crossed circle = incomplete week (range shorter than a week so totals only reflect selected period); moon icon = overnight shift; lock icon = locked day; strike-through on unpaid break hours when daily limit compared.
**Editing rules:** click Start/End to edit inline; click Location to edit; hover shift → trash icon (cannot restore; needs *Edit timesheets* permission); admins can retroactively add hours inside the current pay period; locked/approved days only allow *Unlock/Reopen*. Bulk multi-select days → add shifts/breaks, lock/unlock, delete.
**Add Shift modal (admin) fields:** Date, Start, End (defaults from *Default Work Day Hours*), Job (+ Sub-job), Break(s) (when manual breaks enabled, "Add a break directly from the shift" pre-populates configured breaks), Shift entries/attachments, Manager note, (employee version adds "Add a note explaining the adjustment"). Adding a break to an existing shift **splits the shift** into multiple time entries.
**Add Break modal:** Type = Break (instead of Shift), break type (configured manual breaks e.g. "Lunch", "Rest"), Start, End; unpaid overlap creates a conflict.
**Add time off modal:** policy/type, hours (or All day), note.
**Time-off rows:** approved time off appears green; delete via Start/End → three dots → **Reject**.
**Locked states:** locked day = grey lock; approved timesheet = every day in pay period locked (only reopen-permission admins can edit); employee message when trying to clock in: **"Can't clock in. This day was locked by your admins"**.

### 4.5 Pending Requests (admin) and request preview
- **Entry points:** Timesheets tab → `Pending Requests`; individual timesheet → `Pending Requests` (top-right); issue icon → Review; mobile Admin tab → Pending requests.
- **Request types:** shift request, shift/break **edit** request, break request, time-off request (Time Off dashboard), absence request.
- **Preview drawer:** shows change, employee note; buttons **Approve** / **Decline**. **2026 day timeline** inside the preview: hour-by-hour bar with rows toggled by an **eye icon**: `After Approval`, `Original Times`, `Scheduled` (only when scheduled shifts enabled + scheduled-vs-actual on); shows conflicts the approval would create; collapse arrows top-left; preference remembered.
- **Permission:** admin needs **Approve Requests**.
- **Notifications:** admins get notification when employee adds/edits a shift (per-admin setting).

### 4.6 Payroll Prep tab (2026-new, Nov 2026)
- Opens on the pay period "you most likely need to run payroll for"; **pay period picker**, search, filters (group, direct manager, department, pay type).
- After a period ends it shows **days left until payday**.
- **"Before exporting payroll" panel** — rows with counts: `Missing info` · `Pending requests` · `Didn't submit timesheet` · `Timesheet issues` · `Timesheets waiting for approval` · `Hired & terminated`; **Review all** button (steps through) or click a row.
  - *Missing info:* worker type, pay type, overtime eligibility, policies.
  - *Pending requests:* approve/decline shift & break change requests in the period.
  - *Timesheet issues:* grouped by type (Conflicts, Break issues, Missing pay rate…); each issue **Fix** or **Ignore**, bulk ignore group.
  - *Pending approval:* grouped by approver; approve one-by-one or bulk; **Remind** approver / **Remind all approvers** (only if approval enabled).
  - *Hired & terminated:* review-only list of starters/leavers.
  - *Didn't submit timesheet* appears only if "require users to submit" is on.
- **User payroll progression** section: statuses `Submitted` → `Approved` → `Exported`; search; group by status or group.
- **Payroll totals** section: Regular hours · Overtime · Paid time off · Total paid hours · Total pay for the period.
- **Export:** `Export to payroll` (if an integration is connected) else `Export`; if issues remain, choose "export only the users without issues for now".

### 4.7 Export menu & reports (see also §8)
Timesheets tab (all users) or individual timesheet → **Export**:
1. **Payroll Totals (.xlsx)** — one row per employee; customizable; optional **Columns vs Rows** layout (each pay rule as its own row).
2. **Timesheets (.xlsx)** — day-by-day; options: more user fields, shift attachments, shift layers, Hourly Rates, Scheduled Shift Titles, short codes for dropdown attachments, Punch device, Users with no entries, day name in date column, User name on every row, Shift attachments on every row, **Job codes**, Pay rule conditions breakdown, Job sub items; includes scheduled vs actual columns (total, scheduled, difference).
3. **Timesheets (PDF)** — presentable per-day report; up to **four** shift attachments (employee signatures, employee notes, manager notes, Punch Device, Punch Location addresses); all-employee PDF is **emailed**.
4. **Shift Report (.xlsx / PDF)** — one row per shift (overnight shifts not split).
5. **Export as PDF / Export multiple PDFs (zip)** — bulk action.
6. **Exports → Create a new template** — custom export (Expert).
7. **Export to <provider>** — Gusto, QuickBooks Online, Xero (AU/UK/NZ), Paychex Flex, PrismHR, MYOB Business, ADP Workforce Now / Next Gen / Canada / Run; export templates for QuickBooks Desktop, ADP Run, ADP Workforce, Sage 50/200 (UK).
8. **Auto Reports** (scheduled email).

### 4.8 Time Clock Settings — per tab detail

#### 4.8.1 General
| Setting | Options / behaviour |
| --- | --- |
| **Work Days** | toggle each weekday; disabled day hidden from timesheets; absence requested on a disabled day = 0 hours |
| **Work Hours** | default absence hours per weekday (e.g. 8 → any absence on that day = 8 h) |
| **Default Work Day Hours** | default shift times (e.g. 09:00–17:00) shown when creating a shift |
| **Daily Limit** | notify when user still clocked in after N hours (doesn't count unpaid breaks; unpaid break shown crossed out) — Advanced+ |
| **Auto Clock Out** | checkbox + hours; clocks user out after N clocked-in hours; standalone or equal to daily limit (Advanced+) |
| **Scheduled Vs Worked** | "Show the difference between scheduled and worked time" + optional highlight when ± X minutes |
| **Show Pay Rates** | `Qualified admins only` / `Qualified admins and users`; users see only own pay; web + mobile |
| **Timesheet Rounding** | 5 / 10 / 15 / 30 min; applies to current **and past** timesheets; Advanced+ |
| **Timesheet & Payroll Export Format** | `Hours & Minutes` (9:30) / `Decimal` (9.50) — account-wide |
| **Time Zone** | pay period ends midnight in this zone; clock limitations follow it |
| *Timesheet issues toggles live in their own tab* | |

#### 4.8.2 Time Tracking (Check-in/out)
- **Clock-in Devices ("Users can clock in & out"):** Mobile app · Desktop (PC) · Kiosk · NFC (multi-select; Kiosk-only possible).
- **Clock-in options (independent toggles, each with gear → choose devices + which Schedulers):**
  - `Users can clock into scheduled shifts` ("Clock In From Scheduled Shifts").
  - `Users can clock in without scheduled shifts`.
  - Setups: "Clock into scheduled shifts only", "Timesheets App" (no clock, only manual shifts/breaks + approval).
- **Timesheet access:** master toggle "Users can access their timesheets" (off → only a clock-in button visible).
- `Users can edit and delete shifts and breaks from their timesheets` + sub-checkbox **Requires admin approval** (cannot be fully disabled: editing existing worked shifts is always allowed; control with approval).
- `Users can manually add shifts and breaks to their timesheets` + **Requires admin approval**.
- `Users can add and edit shifts and breaks for future dates` (off → only today/past; admins can still).
- Employee-side request flow when approval required: **Send for Approval**; otherwise **Confirm Hours**.

#### 4.8.3 Payroll
- **Week starts on** (e.g. Wednesday).
- **Payroll cycle** dropdown: `No predefined cycle` · `1 Week` · `2 Weeks` (26/yr) · `4 Weeks` · `Twice a month` (24/yr; choose first-period end day and second-period end day or last day) · `1 Month` (end on specific day or last day).
- **Most recent closing date** (anchor; subsequent periods auto-roll).
- **Scheduled pay date** (optional, June 2026): weekly → weekday; monthly → day 1–28 or last day; bi-weekly/four-weekly/twice-monthly → 1–7 days after period end. Used to align Time Off accruals/reporting.
- **Overnight shifts total hours will be assigned to the day the shift started** (checkbox).
- **Reminders:** `Remind users to review their timesheets`; `Remind admins to approve timesheets` (+ payroll period notifications, Advanced+).
- **Timesheet approval:** toggle `Timesheets approval`; checkbox `Require users to submit their timesheets`; pick **admins who can approve** and **admins who can reopen** (separate); option to **prevent admins from approving/locking their own timesheets** (per Time Clock; owners exempt).
- **Close Pay Periods** toggle → adds **Close Pay Period / Reopen Pay Period** buttons; needs **Payroll Manager** permission.
- Note: approval must be enabled **per Time Clock**.

#### 4.8.4 Overtime & Pay Rules (moved to Users → Company Policies → Overtime & Pay Rules)
See §5.4/§9. Sub-tabs: **Policies** and **Manage pay rules**; `Add policy` (name, default policy checkbox, Add rules, assign users/smart groups, effective date, summary) ; `Add rule` (name, **Code**, Rule type, multiplier/amount, condition, Advanced settings).

#### 4.8.5 Breaks (moved to Users → Company Policies → Breaks; "Manage Breaks" → "Add Break")
See §5.5.

#### 4.8.6 Limitations (Expert+)
- **Clock-in limitation:** (a) `Users can only clock in within their scheduled shifts`; (b) `Users can clock in up to X minutes before their assigned shift starts`. Requires "clock in from scheduled shifts" and (for strict mode) turning off "Users can clock in without scheduled shifts". Employees see a greyed-out clock-in and a **countdown timer a minute before** allowed time.
- **Clock-out limitation:** `Auto clock out at the end of a shift` → `Users will be automatically clocked out at the end of their shift` or `If users didn't clock out at the end of their shift, clock them out automatically X minutes after their shift ends`.
- **Custom limit by days:** monthly-day calendar circles (blue = limitation applied) to set per-day earliest clock-in and daily auto clock-out limit; early attempts offer "remind me when clock-in is available".

#### 4.8.7 Location tracking / Geolocation
- Modes: **Clock in & out** (capture location; sub-toggle `Users must enable location sharing in order to clock in & out` = Required; off = Optional) · **Breadcrumbs (live-tracking)** (Expert) · **Off**.
- Breadcrumbs: tracks only while clocked in; needs OS location "Always"; can **exempt selected devices**; admin map shows route; 2026 Breadcrumbs Report API.
- Recommended: **Require admin approval if users clock out outside the geo-fence**.

#### 4.8.8 Geofences
- Views: **List view / Map view** toggle; button **Add site** (older: "Add Fence"). Site types: **Site for branch** (pick Branch; slider Fence size), **Site linked to Job** (only jobs with location), **Standalone site** (Site Name *required*, address, Fence size slider, available jobs / Select All).
- Per site: **when clocked-in user leaves** → `Do nothing` · `Send a reminder to clock out` · `Automatically clock them out` (Expert).
- Max fence radius **30,000 ft (~9,000 m)** (Nov 2026); plan caps: 10 sites (Advanced) / unlimited (Expert+).
- Job-level shortcut: Job modal → Location → toggle **Create Geofence for this location**, adjust size (linked geofence deleted with job).
- Semantics: job with no fence = clockable anywhere; job with fence = only inside fence; company has fence but no jobs = only inside fence.

#### 4.8.9 NFC
`Order NFC` · `Add NFC` (owners only): NFC ID (case-sensitive, must match tag; own tags must be written as text record starting `CT-…`, no spaces, plus Application record "Connecteam"), Display name, Location; assign jobs per tag: **Custom NFCs** (Any Job / Any Job except… / Specific Job items only) or **NFCs by Job**; employees tap **NFC button** (top-right in app). NFC requires internet; works with geofence auto-clock-out; NFC events/webhooks (Zapier trigger).

#### 4.8.10 Shift Entries (a.k.a. Shift Attachments)
- Section **At clock-in:** which resource (job/client/site/vehicle) selection per device via gear: **Flexible** (Any Job / Any Job Except / Specific Job List) or **Fixed** (auto-assigned job per device, e.g. NFC "Office").
- Section **During shift or before clocking out:** `+ Add field` (name, **Field type**, icon, **Required**): Dropdown list (options, e.g. "Confirmed"/"Unable to Confirm"), Text box, Number (e.g. mileage), Image attachment, File attachment, Signature. Required fields block End Shift (field highlighted red). "Copy from previous entry" / "Clear all" in ⋯ menu. Always-available shift **note**. Admins can add entries retroactively in timesheet. Plan caps: Advanced up to 2, Expert unlimited.
- API supports only dropdownList, freeText, number on clock-out; image/file/signature required → clock-out rejected.

#### 4.8.11 Reminders
`Remind employees to clock in at` / `Remind employees to clock out at` (time pickers), **Reminders active by days** (blue = on), `Remind users to take breaks` (At break start / N minutes before), `Remind users to end their break`, daily-limit-exceeded reminder. Push-only, not user-disableable, sent to all assigned users. Basic+.

#### 4.8.12 Notifications (per admin)
Toggle each, with channels **Mobile push / Web push (Chrome, Firefox) / Email**: Employee adds a shift · edits a shift · exceeds work-hour limits · auto-clocked-out · N requests pending approval · submitted timesheets · clocks in or out; Admin approved/declined a shift. **All on by default.**

#### 4.8.13 Timesheet issues
Toggles for what appears on timesheets: **Pending time off requests · Conflicts · Missing pay rate · Auto clock out · Empty working days (off by default) · Breaks (Missed/Late/Short/Outside hours/Waived — pick manual break types)**; separate checkboxes controlling which issue types employees see.

#### 4.8.14 Auto Reports
Create report: frequency, send time, recipients (admins, users, any email), export type(s) (single or all), optional filter (e.g. specific jobs). Weekly timesheet email reports (default **on** for admins and users; uncheck to disable; users need email on profile). Limits: 3/clock Expert, unlimited Enterprise.

#### 4.8.15 Integrations
Provider tiles → connect → map users → map jobs/pay rules → map PTO → export (see §10).

### 4.9 Jobs (Resources) and sub-jobs
- **Naming:** account picks resource label: Jobs / Clients / Sites / Projects / Vehicles / Locations / Roles… ("Add job" becomes "Add client" etc.).
- **Where:** `Jobs` sidebar tab (when >2 clocks+schedulers) or `Jobs/Job List` button in Time Clock or Scheduler (needs permission to Jobs tab).
- **Job modal fields:** Name · **Code** (for exports/integrations) · **Description** (file allowed; visible to *users when entering shift*, not shown to admins in shift) · **Qualified** (users and/or Smart Groups; Edit) · **Address** (map autocomplete; clickable in app → Google/Apple Maps) · **Create Geofence for this location** + Fence size · **Assign to Time Clocks & Schedulers** (unassigned jobs possible) · **Add sub-job** (only at creation) · custom fields from **Manage Fields** tab · pay-rate per job (Job Rate in user's pay rate).
- **Sub-job modal:** inherits parent ("Use same settings as parent job" checkbox); can override qualified users, location, description, code (default code same as parent).
- **Rules:** user must be qualified for parent *and* sub-job to clock in; job must be assigned to the Time Clock; a job with sub-jobs requires choosing a sub-job on shifts (else no job assigned); imports: **Import Jobs** / **Import Sub-Jobs** from Excel.
- **Errors:** "No jobs found" (job not assigned to clock / user not qualified / location constraint).
- **Timesheet add-shift job dropdown:** shows only jobs on that clock + footer "Jobs that aren't assigned to this clock" → "Got it" adds job to clock.
- **Plan caps:** Limited 5 jobs; Advanced up to 3 sub-items; Expert unlimited.

### 4.10 Switch Job / Switch Shift
After first clock-in, **Switch Job** button (bottom-right) lets user move to another job without clock-out; each job becomes its own timesheet line; if clocking into scheduled shifts only, the button is **Switch Shift**. Required shift entries still prompted per job. "What if a user forgot to switch jobs?" → admin edits split in timesheet.

### 4.11 Users → Company Policies (six tabs)
`Scheduling Rules` (max hours/day & week, max shifts, min rest between shifts, min hours/shifts per week) · `Overtime & Pay Rules` · `Breaks` · `Pay Rates` (hourly/monthly/yearly; job rates) · `Working Hours` (regular days/hours per policy) · `Assignment Rules` (auto-assign policies and populate user fields by role/location/team on add or onboarding). Each tab = policies list + "Add policy"/"Manage …"; policies assigned to users/Smart Groups with an **effective date**; one policy can be **default** for new users; per-user override in **Users → user → Employment tab** (sections: Overtime and Pay Rules, Breaks, Pay Rate "Set Pay Rate", Working hours, Scheduling rules) with assignment history.

### 4.12 Pay Rates
- Enable: avatar → Settings → **Pay Rate Settings** → `Enable Pay Rates`; set **currency**; add admins with permission `View` (rate + estimated salary) or `View and Edit` (owners always edit). Admin visibility limited by Managed Groups (Smart Groups).
- Set rate (desktop only, not mobile): User profile → Employment → **Set Pay Rate** → **Rate Type** (Hourly / Monthly / Yearly) → **Default Rate** (hourly) or **Pay Rate** (monthly/yearly) → optional **Job Rate** per job → **Continue** → **Effective Date** (current pay period / employee start date / custom; may be past, present or future) → **Confirm**.
- New 2026: "Set different pay rates based on hours worked"; auto-set pay rules by location (default policies per location); weighted overtime rate toggle.
- Timesheets show **Total pay** / user "Estimated Pay" section in profile (also hosts Clair widget).

### 4.13 Time Off (HR hub) — screens
- **Dashboard (lobby):** main table of users with requests/approved time off, remaining balance hover, user row → request history; policy dropdown filter; **Pending Requests** button (top-right); **Add time off**; **Export** (Export Time Off Hours / Export Totals / Current balances snapshot; choose user-detail fields); tabs `Paid policies` / `Unpaid policies` / `Current balances`; policy view with red person icon showing unassigned users; three-dots on policy → Edit policy / edit assignments / delete; bulk Actions → Add time off, per-user ⋯ → Edit balance.
- **Policy wizard (6 parts):** (1) **Details**: name, calculated by `Hours` or `Days`, limit (Yes limit / Unlimited / managed elsewhere), accrual cycle `Calendar year (January 1)` / `Custom date` / `Employee anniversary`, default work days & hours; (2) **Accrual**: `Fixed amount` (weekly/biweekly/monthly/…/start of year; next accrual date; amount per cycle, e.g. 1.5 days/month; tenure add-ons; **accrual preview**) or `Earned per hour` (cycle or immediate threshold; e.g. 1 day per 150 hours; include paid breaks, paid time off, pay-rule filters "Only selected pay rules"/"Any pay rule except…"; salaried → standard work hours; tenure tiers); (3) **Limitations**: yearly accrual limit, **carryover limit**, **negative balance limit**, **maximum balance**, **maximum yearly usage** (each tenure-based or all users); (4) **Request settings**: `Time off request requires admin approval`, minimum notice (e.g. 7 days), min/max duration, waiting period for new hires (e.g. 90 days), require attachment (doctor's note), **team availability limit** (max people off per day; requests blocked); (5) **Assign users** (filters, Next step); (6) **Set balances** per user (total or Carryover/Accrued/Used breakdown; import from file).
- **Request review (admin):** modal with employee, policy, dates, hours deducted, note, attachment, **conflict panel (Nov 2026)**: who else is off those dates + whether requester has shifts; **Approve** / **Decline**; approved → auto-populates timesheet; auto-approved if approval toggle off (deducted immediately); requests overlapping locked periods are **split** (locked dates unchanged, unlocked dates actionable — Oct 2026).
- **Employee request:** Mobile: Time Clock → My requests → Add new request → Add time off request → policy type → date range → `All day off` toggle (hours) → explanation → **Send for approval**; Desktop: Time Clock → **Add an absence request** / Time Off → **Request time off**. Statuses: pending / approved / declined.
- **User profile → Time Off tab:** policies, balances per policy, request history, balance **log** (accruals, grants, manual adjustments, used, carryover) exportable (`time_off_balance_log_[start]-[end].xlsx`).
- **Admin mobile:** Admin → Time Off: who's off today, pending, history, add on behalf.

### 4.14 Job Scheduling — screens
- **Schedule lobby/list** of schedulers (Single / up to 6 / 12 / unlimited); `How To Create a Scheduler`; duplicate/archive/delete; **Week and Time settings** (Week starts, Work hours default, Time zone, Date format MM/DD/YYYY or DD/MM/YYYY, Time format 12h/24h — per scheduler).
- **Schedule grid:** Week/Day/Month-style views via top button; rows = Users, or Jobs ("View by Jobs"), or Layers ("View by Layers"); special row **Shifts without users** (open/unassigned); **labor cost row** (Scheduled labor / Actual labor toggles under View options → Show more → Labor costs; needs Pay Rates + permission); filters (quick/saved/advanced), search, **View options** (Issues toggle, minimized view, labor costs), **Add** menu (Add single shift, bulk, import, template), **Actions** (Add from shift templates, Load week/day template, replicate week, clear/un-assign/un-publish week), **Publish** (top-right), **Shift Templates tab** (right side drawer), print weekly schedule, share live link (up to 1/6/∞), sync to personal calendar, Excel import/export, **Issues** red "!" top-right.
- **Shift modal fields:** Date · Start/End (or All day → uses Week&Time work hours) · Repeat (series) · Time zone · **Shift title** · **Job** (and Sub-job) · **Color** · **Users** (multi = group shift; "Enable users to claim this shift" + **available spots** = open shift) · **Shift tasks** (1 / 5 / unlimited per shift by plan) · optional: **Layers**, **Location** (clickable in maps), **Note** (images, files, shortcuts), custom Text/Dropdown fields, **Shift tag**, shift break suggestions (not payroll-affecting) · Publish / Save as draft / Save as template / trash.
- **Shift states / dots:** draft (unpublished), published, red dot = rejected, light green dot = confirmed, light blue = checked-in, dark green = completed, blue square with number = open-shift spots left, red "!" = issue, late-clock-in indicator, attendance tile.
- **General settings:** Users Schedules (view all vs only personal [+ Hide names of other users in group shifts]) · **Enable Availability** (Unavailability and/or **Prefer to work** — independent toggles, 2026) · Enable shift replacement requests (`Enable shift offer requests`, `Enable shift swap requests` each with approval) · **Reject/Confirm shifts** · **Check-in / Completed shifts** (GPS stamp + note) · Users can view who created/assigned/published · claim/reject time limits (Expert) · open-shift approval.
- **Shift attendance status** (2026): `On Time` · `Late In` · `Callout` · `No Show` + `Excused` / `Not excused`; note ≤ 500 chars; auto-mark from Time Clock (grace default **5 min** → Late In; No Show default **4 h** after shift start/end → unassigns user); Callout/No Show unassign user (shift with one user becomes draft in unassigned row); admin-visible only.
- **Issues types (toggle in Issues tab):** Overlapping Shifts · Unavailability · Scheduling Rules · Work preference · Regular Working Hours · Rejected Shifts · Unassigned Shifts · Pending Replacement Requests · Unconfirmed Shifts · Unpublished Shifts · Running Late · Short notice alerts (set hours).
- **Shift ↔ Time Clock:** employee clocks in from the shift (Start Shift); `schedulerShiftId` links punch to shift; scheduled vs worked diff on timesheet; **Import published shifts into timesheets in one click** (Timesheets or Today tab, Nov 2026) for pay-by-schedule companies.
- **Publish notifications** customizable (Advanced+); publish to specific users; admin notifications for check-in/complete.

### 4.15 Users / Directory / Smart Groups / Admins
- **Users tab:** table of users with profile fields (Branch, Department, Position, Location, Direct manager…), custom user fields (text, dropdown…), Kiosk Code (profile → Usage Info), archive users (Advanced+), export users, Earned Wage Access toggle (owner only), `Add Users` (manual, import, invite link/SMS), assignment of features via Smart Groups.
- **Admins tab:** columns **Managed Groups** and **Permissions** (modal grouped: System & General, Users Information, Operations, Communication, HR). "Existing admins have full permissions by default"; only admins with "Manage admins" can edit permissions.
- **Smart Groups:** **Segments** (e.g. Location) containing **Groups** (e.g. New York) defined by rules on user profile fields; auto membership; time-based filters; can assign managers, features (Time Clock/Scheduler/Forms/Chats), content; "All Users" group undeletable; can create from Users tab or sidebar; auto-create from field values.
- **Directory (brief):** employee/contact directory with custom fields, hide fields, rename tabs.

### 4.16 Admin permissions (screen)
Time Clock → admin section → category **admins** (or Users → Admins → Permissions column → search Time Clock → select clock + permissions): **View** (min, cannot be removed) · **Approve Requests** · **Edit Timesheets** (edit/delete shifts, add shifts, bulk, conflicts) · **Edit Settings** (name, assignments, settings) · **Add & Delete Time Clocks**. Payroll-tab permissions: *approve timesheets*, *reopen timesheets*, *Payroll Manager* (close/reopen pay period). Jobs tab permission required to edit jobs. Pay-rate permission View / View & Edit. "Approve Timesheet" permission needed to un-ignore issues. See §7.

### 4.17 Forms / Quick Tasks / Chat / Updates (touch time)
- **Forms (only briefly researched; details beyond this are (inferred)):** form/checklist builder with templates, required fields, entries export. **Cannot attach a form directly to a job/clock-out** — workaround: required dropdown shift entry ("Confirmed / Unable to Confirm") — feature-request noted in help article.
- **Quick Tasks:** tasks with sub-tasks, labels, recurring, multi-user, past-due view, All Tasks tab, shortcuts; Timesheets bulk action **Create task** (e.g. "review your timesheet before payroll"); **Shift tasks** inside shifts.
- **Chat:** auto **Time & Attendance Chat** (system channel) delivers reminders: unresolved-issue reminders (day after, one per workday), paid-break auto-end message with one-tap **Clock In**; admin can chat user from timesheet/Today/break issue modal; Zapier "Receive Chat Messages in Team Chats When Users Clock In".
- **Updates:** announcements (feed), scheduled, read confirmation — not time-critical for mock-up.
- **Documents (payslips):** the Time Clock marketing page mentions users viewing payslips in the app; screen detail **(inferred)**.

---

## 5. Core workflows, step by step

### 5.1 Employee clocks in (mobile, scheduled shift) — happy path
1. Employee opens the app → Home feed (ongoing-shift banner absent) → tap **Time Clock** (or Quick Action *Clock in*).
2. If account has >1 Time Clock → choose clock. The **Today's clock** screen shows the day's scheduled shift card (title, time, job, location, note, shift tasks) and a large blue **Start Shift** button.
3. If location is **Required** → OS permission prompt; denial blocks clock-in with message to enable location sharing (**inferred** copy). If a geofence exists and user is outside → clock-in blocked ("You're outside the allowed area" **inferred**).
4. If *Limitations* active and it's too early → button greyed with countdown and **remind me** option.
5. Tap **Start Shift** → timer starts; banner "Ongoing shift" on feed; optional selfie (kiosk only).
6. During shift: **Start Break** (purple), **Switch Job**, fill **Shift entries** (dropdown/text/number/photo/file/signature), shift tasks tick-off, notes.
7. Tap **End Shift** → required shift entries validated (red highlight) → summary: "Confirm Hours" (if edits need no approval) with **Edit Shift** option → **Confirm Hours**/**Send for Approval**.

### 5.2 Employee clocks in without scheduled shift
Time Clock → **Clock In** → select **Job** (flexible list; "No jobs found" if none qualified) → (sub-job if any) → confirm. Same break/end flow.

### 5.3 Employee clocks in on kiosk
Admin sets station (login by phone/SMS → name station → pick mode) → employee enters **4-digit Kiosk Code** (PIN) → (if selfie security) camera → **Confirm and login** → clock screen → Clock In/Out/Breaks → auto-returns to PIN screen. Clock-in devices must include Kiosk. Offline kiosk punches are **not** supported.

### 5.4 Breaks (employee, manual)
Clock-in → **Start Break** → choose break type (e.g. "Lunch (unpaid)", "Rest (paid)") → timer on break → **End break** → options: `Back to the same job` / `Switch job` / `End shift`. Reminders: take-break and end-break push. If break limited to hours window: starting outside it flags **Outside hours** issue. Restrict-early-return: "End break" disabled until minimum duration. Waivable break: checkbox **"I agree to waive this break"** at shift end; California rules option (meal 1 after 5h, meal 2 after 10h).
Automatic breaks: deducted at fixed duration without employee action; always **unpaid**; applied retroactively to existing timesheets; shown as "Break Hours" column; may trigger "Break wasn't scheduled" notes (**inferred**).
Auto-ended paid break (Expert): at configured duration, either **auto-clocks out the employee** or **switches to an unpaid break** (chat message in Time & Attendance Chat with **Clock In** button).

### 5.5 Employee forgot to clock in/out
- **Forgot to clock in:** Time Clock → **My requests** → **+ Add a New Request** → **Add a Shift Request** → date, start/end, job, note → **Send for Approval** (or auto-saved if approval off). Admin reviews in Pending Requests.
- **Forgot to clock out:** Daily limit/auto clock-out (flag "!" and tooltip) → employee edits shift on timesheet (message "These changes will require admin approval" when set) → Send for Approval.

### 5.6 Employee reviews and submits timesheet
Mobile: Time Clock → **Timesheets** → pay period → review totals/entries → "…" **Submit Timesheets** (desktop: top-right **Submit timesheets**). Submission locks nothing but marks **Submitted** (light-blue label; admin sees `Submitted` in User Submission). Editing after submit shows modal **"These changes will undo your timesheet submission."** with `Make Changes` / `Save Anyway`; after edit employee must resubmit. Reminders: "Remind users to review their timesheets" (X hours/days before close). Not required unless "Require users to submit their timesheets" on; submitting can be required before approval.

### 5.7 Manager reviews and approves (end-to-end)
1. Manager opens **Time Clock → Payroll Prep** (or Timesheets) → pay period selected.
2. **Before exporting payroll** panel: resolve **Pending requests** (Approve/Decline with timeline preview), fix/ignore **Timesheet issues** (Missed/Late/Short/Outside-hours breaks, Conflicts, Missing pay rate, Empty working days, Auto clock-out), chase **Didn't submit timesheet** (chat icon / remind), handle **Missing info** and **Hired & terminated**.
3. Open an employee's timesheet → hover **Employee Submitted** to see time → check Daily/Weekly totals, scheduled-vs-worked diff, notes/attachments → edit (click times) → **Add shift/break/time off** if needed.
4. **Lock** individual days via lock icon (or Actions → Lock days; Unlock similarly) to freeze them; locked day blocks employee clock-in/edit.
5. Click **Approve** (upper right, only for a payroll period). If period not over: dialog **"Pay period isn't over yet"** with `Approve anyway` / `Cancel`. Approval **locks all days** in the period, approval is idempotent across Time Clocks only per clock.
6. Bulk: Timesheets tab → select rows → Actions → **Approve**.
7. Mistake? Approved timesheet → three-dots → **Reopen** → confirm → days stay unlocked; employee submission is reset (**inferred**) and employee may edit if allowed.
8. When all approved, optionally **Close Pay Period** (Payroll Manager permission): freezes the entire period (all employees) and prevents clock-in/editing/time off split changes; **Reopen Pay Period** reverses.
Prevent self-approval: admins listed in setting cannot approve/lock own timesheet; owner can.

### 5.8 Admin exports to payroll
1. Timesheets tab (period selected, optional filter e.g. only approved) → **Export**.
2. Choose: **Payroll Totals** (or **Export to <provider>** if integration connected).
3. Integration path: Select period → modal lists matched/unmatched users & jobs → fix mapping → **Export** → status flips to `Exported` in Payroll Prep → toast "Timesheets exported" (**inferred**). If a user is not mapped: warning, option **Don't include** this user.
4. Manual path: download .xlsx / PDF; in Payroll Prep choose "Export" (CSV/xlsx) and choose "export only users without issues".
5. Auto Reports can mail same export weekly/bi-weekly/monthly.
6. After payday, Close Pay Period.

### 5.9 Set up a new Time Clock (admin onboarding)
Sidebar → **Time Clock** → **Add a new feature** → name → assign users (All users / Smart Group) → wizard: (1) **Payroll** (week start, cycle, last closing date) (2) **Location tracking** (clock in/out / breadcrumbs) (3) **Categorization** (Jobs/Clients/Sites …) (4) add first Jobs → Done. Then Company Policies for overtime & breaks; Settings tabs for limitations, approval, reminders.

### 5.10 Switch jobs / multiple jobs
Clock-in → pick Job A → mid-shift **Switch Job** → pick Job B → timesheet shows two lines (A end = B start); required entries asked at each switch; overnight shifts unify under start day when setting on.

### 5.11 Request time off & manager approval
Employee: My requests → Add new request → Time off → policy → dates → **Send for approval** → admin gets notification (push/web/email) → Time Off dashboard **Pending Requests** (or Time Clock → Pending Requests) → review modal (balance impact, team availability, shifts) → **Approve** → green time-off entries appear in timesheet and balance deducted; scheduler shows time-off tile; declined → employee notified with reason (**inferred**).

### 5.12 Scheduling → timesheet
Build week in scheduler → Publish → employee sees shifts; **Reject/Confirm** → **Start Shift** from shift; clock-in links shift (`schedulerShiftId`); late = Running Late issue + **Today** quick filter; compare scheduled vs worked; **Import published shifts into timesheets** if pay-by-schedule.

### 5.13 Open shift claiming and replacement
Admin creates shift with **Enable users to claim this shift** + spots (shows in "Shifts without users" with blue square count). Qualified users see **Open shifts**, tap **Claim** (Advanced+ approval step: admin Approve/Decline in Pending). Replacement: employee opens own shift → **Find a Replacement** → `Offer Shift` (give away) or `Swap Shift` (exchange with a shift of coworker) → pick coworker(s) → coworker accepts → admin approval (if on) → schedule updates; **Replacements** tab (Sent by me / Received) and Issues bar "Pending Replacement Requests".

---

## 6. Settings catalogue with defaults and plan gating

Defaults marked **(default)** are explicit in the docs; the rest are **(inferred default: off)** unless noted.

| Area | Setting | Values | Default | Plan |
| --- | --- | --- | --- | --- |
| General | Work days | Mon–Fri on (**inferred**) | Mon–Fri on | Basic+ |
| General | Work hours (absence hours/day) | hours per day | 8 (**inferred**) | all |
| General | Default work day hours | start/end | 09:00–17:00 (**inferred**) | all |
| General | Daily limit | N hours | off | Advanced+ |
| General | Auto clock out | after N hours | off | Advanced+ |
| General | Show difference scheduled vs worked | on/off + X min highlight | off | Advanced+ |
| General | Show pay rates | admins only / admins & users | admins only | Advanced+ |
| General | Timesheet rounding | off/5/10/15/30 | off | Advanced+ |
| General | Export format | Hours&Minutes / Decimal | Hours & Minutes (**inferred**) | Basic+ |
| General | Time zone | tz list | account tz | all |
| Time tracking | Devices | Mobile, Desktop, Kiosk, NFC | Mobile+Desktop+Kiosk (**inferred**) | NFC Basic+; kiosk-only Advanced+ |
| Time tracking | Clock into scheduled shifts | on/off | on when scheduler linked | Advanced+ |
| Time tracking | Clock in without schedule | on/off | on | all |
| Time tracking | Users access timesheets | on/off | on | all |
| Time tracking | Users edit/delete shifts+breaks | on/off + approval | on, approval off (**inferred**) | approval Basic+ |
| Time tracking | Users manually add | on/off + approval | on | approval Basic+ |
| Time tracking | Future-date edits | on/off | off | all |
| Payroll | Week starts | any day | Sunday/Monday by locale (**inferred**) | Basic+ |
| Payroll | Cycle | No predefined/1w/2w/4w/twice monthly/1 month | No predefined | Basic+ |
| Payroll | Overnight allocation | start day / split | split (default); checkbox for start-day | Basic+ |
| Payroll | Timesheet approval | on/off | off | Advanced+ |
| Payroll | Require submit | on/off | off | Advanced+ |
| Payroll | Prevent self-approval | on/off | off | Advanced+ |
| Payroll | Close pay periods | on/off | off | Advanced+ (**inferred**) |
| Payroll | Reminders (users review / admins approve) | N days/hours before | off | Advanced+ |
| Policies | Overtime | per policy | none (default rule "Regular") | Basic+ |
| Policies | Breaks | rules + policies | **30-min unpaid + 10-min paid** examples on new accounts | manual Basic+, automatic Advanced+ |
| Limitations | Clock-in window | X min before | off | Expert+ |
| Limitations | Auto clock-out at shift end | + X min after | off | Expert+ |
| Location | Clock in & out | optional / required | optional/off | Basic+ |
| Location | Breadcrumbs | on/off | off | Expert+ |
| Geofence | On leaving fence | nothing / remind / auto clock out | do nothing | auto Expert |
| Geofence | Admin approval when clock-out outside fence | on/off | off | Basic+ |
| Notifications | all admin notifications | channels push/web/email | **all on** | Basic+ |
| Reminders | clock-in/out, break reminders | time/days | off | Basic+ |
| Issues | Pending time off, Conflicts, Missing pay rate, Breaks, Auto clock out, Waived break | on/off | on (**inferred**) | Expert |
| Issues | **Empty working days** | on/off | **off** | Expert |
| Auto Reports | weekly timesheet email | on/off | **on** | Expert (weekly to users) |
| Account | Earned Wage Access (Clair) | on/off (owner) | **on** | all |
| Security | Kiosk selfie | on/off | off | all (**inferred**) |
| Security | 2FA admins, SSO, app lock | | off | Enterprise |
| Scheduler | Users see all schedules | all/personal | all | all |
| Scheduler | Availability | Unavailability / Prefer to work | off | Advanced+ |
| Scheduler | Shift replacement offer/swap | on/off + approval | off | Advanced+ |
| Scheduler | Reject/Confirm | on/off | off | all |
| Scheduler | Check-in/completed (GPS, note) | on/off | off | all |
| Scheduler | Attendance auto-mark grace | minutes | **5 min late**, **4 h no-show** | Advanced+ |
| Time Off | Admin approval | on/off | on (**inferred**) | Basic+ |
| Time Off | Accrual cycle | calendar year/custom/anniversary | calendar year | all |

---

## 7. Roles and permissions matrix

### 7.1 Roles
| Role | Description |
| --- | --- |
| **Owner** | Account owner; all permissions; only one who can: disable Earned Wage Access, add/edit NFC, edit Logo & Colors, manage billing, set admin permissions (with "Manage admins"), bypass self-approval prevention; **cannot** be locked out by restrictions |
| **Admin / Manager** | Users with access level "Admin"; granular permissions by category; scope limited by **Managed Groups** (Smart Groups) — "Direct Manager"/"Managers can only see their team" |
| **User / Employee** | App user; sees only own data; capabilities set by admin toggles |
| **Kiosk station** | Authenticated by admin/owner SMS login; not a role per se |
| Payroll Manager | Additional permission within admin: close/reopen pay periods |

### 7.2 Capability matrix (Time Clock)
Legend: ✔ allowed; – not; (S) = setting-dependent; (P) = permission per clock.
| Capability | Employee | Admin (View only) | Admin + perms | Owner |
| --- | --- | --- | --- | --- |
| Clock in/out, breaks, shift entries | ✔ (S) | ✔ own | ✔ | ✔ |
| View own timesheet | ✔ (S) | ✔ | ✔ | ✔ |
| Edit/add own shifts | ✔ (S, may need approval) | (S) | ✔ | ✔ |
| Submit own timesheet | ✔ (S) | ✔ | ✔ | ✔ |
| See own pay rate | ✔ if "Show pay rates → admins and users" | ✔ if perm | ✔ | ✔ |
| View Today/Timesheets of others | – | ✔ (managed groups) | ✔ | ✔ |
| Approve requests | – | – | **Approve Requests** | ✔ |
| Edit others' timesheets | – | – | **Edit Timesheets** | ✔ |
| Approve/lock timesheets | – | – | Approve permission | ✔ |
| Reopen timesheets | – | – | "admins who can reopen" | ✔ |
| Ignore/un-ignore issues | – | – | Approve Timesheet perm (un-ignore) | ✔ |
| Close/Reopen Pay Period | – | – | **Payroll Manager** | ✔ |
| Edit Time Clock settings | – | – | **Edit Settings** | ✔ |
| Add/Delete Time Clocks | – | – | **Add & Delete Time Clocks** | ✔ |
| Manage Jobs | – | – | Jobs tab permission | ✔ |
| View/edit pay rates | – | – | View / View & Edit | ✔ |
| Export timesheets | – | ✔ | ✔ | ✔ |
| Time Off approve | – | – | Time Off permission | ✔ |
| Scheduler | view own | view | View/Add/Edit/Publish | ✔ |
| NFC add | – | – | – | ✔ only |
| Kiosk station setup | – | ✔ (admin login) | ✔ | ✔ |
| Edit company policies | – | – | "Users information" perms | ✔ |

**Deep permissions (Expert+):** choose within each feature exactly which sub-permissions; **Manager permissions (Advanced+):** Managed Groups scoping. **Admin cannot approve own timesheet** when preventing self-approval.

---

## 8. Reports catalogue and export columns

> Connecteam does not publish verbatim header rows; column names below are reconstructed from option names in help articles and API field names. **Exact headers = (inferred).**

| # | Report | Format | Scope | Key columns / options |
| --- | --- | --- | --- | --- |
| R1 | **Payroll Totals** | xlsx | per employee, period | First name, Last name, (extra user fields e.g. employee ID), Regular hours, one col per overtime/special/additional rule, Paid time off, Unpaid time off, Total paid hours, Total pay (if rates), optionally **Rows format** (employee × pay rule rows) / **Columns format** |
| R2 | **Timesheets (xlsx)** | xlsx | day-by-day | Date (+ day name), User (name on every row optional), Job, Sub job, Start date, Start time, End date, End time, Total hours, Daily total, Weekly total, Regular, OT cols, Break hours, Shift attachments (+ note/ manager note), Hourly rate, Scheduled shift title, Scheduled start/end/total, Difference, Punch device, Job code, pay-rule condition breakdown; with rounding: also **Start date (unrounded)**, **In (unrounded)**, **End date (unrounded)**, **Out (unrounded)** (the 4 unrounded columns) |
| R3 | **Timesheets (PDF)** | PDF | per user / all users emailed | Header with user & period, per-day table, up to 4 attachments, employee/manager notes, signatures, punch device, punch location address |
| R4 | **Shift Report** | xlsx / PDF | one row per shift | Date, User, Job, Start, End, Total, Notes, Attachments/mileage — doesn't split overnight shifts |
| R5 | **Custom export (template)** | xlsx | choose type + columns | Toggle columns, rename headers, reorder, formatting: none / UPPERCASE / lowercase / no spaces; number format (decimal places, time vs decimal); saved; used by Auto Reports |
| R6 | **Job Insights export** | xlsx/PDF | per job / user | job hours, pay, shifts |
| R7 | **Breaks Exceptions report** (Sept 2026) | UI + export (**inferred**) | break violations | employee, date, rule, issue (Missed/Late/Short/Outside hours/Waived), action (ignored/premium) |
| R8 | **Time Off** | xlsx | `Export Time Off Hours` (requests/approved hours per user), `Export Totals`, **Current balances snapshot**, **Balance log** `time_off_balance_log_[start]-[end].xlsx` | user fields chosen by admin, policy, accrued, used, carryover, balance |
| R9 | **Schedule export** | xlsx / print / live link | week schedule | rows per user/job, shifts text, labor cost |
| R10 | **Scheduled vs actual** | in R2 / UI | – | scheduled, worked, difference |
| R11 | **Breadcrumbs report** (API) | JSON | per user day | points: lat, lng, timestamp |
| R12 | **Pay-rule payroll export** | xlsx | **Columns** (pay rule per column) or **Rows** | rule name / code / hours |
| R13 | **Integration export** | direct push | per provider | see §10 |
| R14 | **Auto Reports email** | any of above | cadence | recurrence, time, recipients, filters |
| R15 | **Forms entries / Tasks export** | xlsx/PDF | | not core |
| R16 | **Admin "Sales & Labor" view** | dashboard | labor % vs sales (POS) | secondary |

**Attributes common:** export respects current filters and date range (max 45-day for API timesheet; UI up to payroll/custom range), selected users via checkbox or "all in filter", locked/approved filters available, export format Decimal vs H:MM; unrounded and rounded both appear when rounding enabled; **job codes appear in Excel exports, not in PDFs**.

---

## 9. Business rules and edge cases

### 9.1 Time & rounding
- Rounding (5/10/15/30 min) rounds **each clock-in and clock-out** to nearest interval (not total); applies retroactively to **all** timesheets (past included); hover shows original time; exports show rounded plus 4 unrounded columns.
- All periods end **midnight in account time zone**; the clock-in limitation and daily-limit follow it.
- **Timestamps retroactive via API:** Unix seconds, not future, ≤ 12 h in past, punch day cannot be locked/approved.
- Timesheet API: max 45-day window; time-activities API: 92-day.

### 9.2 Pay period / overnight
- Overnight shifts: if allocation = **day shift started**, the whole shift counts to start day for daily overtime; otherwise split at midnight. Next day shows overnight indicator (moon); overtime hours red; hover shows condition.
- **Partial Day** rule for night differentials: select days & time window (e.g. Mon–Fri 9 PM–6 AM).
- Weekly overtime respects **Week starts on**; period overtime respects payroll cycle; consecutive-days rule (e.g. 7th day 2x); holiday rule from holiday calendar.
- "Incomplete week" shown when range < 1 week (weekly total not comparable).

### 9.3 Overtime & pay rules
- Multiple overtime tiers per day (e.g. 1.5× after 8 h, 2× after 10 h); highest applicable rule wins; "Exclude from other conditions"; "Limit to specific jobs"; count PTO toward OT eligibility (optional); **Weighted overtime** for multiple pay rates in one period (new 2026); special rate hours are **deducted from regular**; additional rate = fixed $/h or % **on top** (no deduction); flat pay = fixed amount per day entered per day on timesheet (June 2026); premiums (breaks premium, spread of hours) can be dismissed/reapplied from break violation.
- No separate "approve overtime" step; admins review in timesheet (review gap from G2/Capterra).

### 9.4 Breaks
- Automatic unpaid breaks deducted from totals; manual breaks recorded; paid breaks count toward totals; unpaid break overlapping shifts produce **split**/conflict; automatic break deducts only after shift passes **threshold** (threshold tiers e.g. 30 min after 6 h, 60 after 9 h).
- Meal/rest compliance: Missed (no break taken) / Late (taken after window) / Short (shorter than required) / Outside hours (outside window) issues; employees get daily reminder in Time & Attendance Chat the following day; admin can add the missing break, adjust, or **Ignore**.
- Waive break (June 2026): users tick "I agree to waive this break" (California rules supported); waived → `Waived break` issue visibility optional.
- Per-employee break assignment & break premium; breaks policies also apply by effective date.
- Employees can add a break within Add Shift modal.

### 9.5 Locking / approval / pay periods
- Locked day: no clock-in, no edits by employees; admins with Edit permission **can't edit** until unlock/reopen (UI shows lock icon; edit attempts prompt unlock — **inferred**).
- Approve before period ends → warning; approve locks all days. Whether **Reopen** also unlocks the days is not stated in public docs — **(inferred)** mock-up: reopen clears approval and unlocks the period's days.
- Close pay period prevents any further changes across all users incl. time off decisions; requires Payroll Manager.
- Self-approval prevention per clock.
- Employees can edit after submit → submission undone.

### 9.6 Conflicts
Types: overlapping shifts (resolve **Cut start/end** → Confirm cut), overlapping unpaid breaks (**Split containing shift** → Confirm Split), time-off overlapping a shift (**Delete** or **Reject** time off). Conflict history list; conflict blocks approval? (**inferred**: shows as issue but approval still possible). Plan: Expert.

### 9.7 Issues engine
Daily resolution flow; Empty working days checked in order: scheduled shift → Regular working hours policy → General work days; **ignored issues** hidden but counted in history; un-ignore requires Approve Timesheet permission; conflicts cannot be ignored; Review opens modal with Fix actions; Payroll Prep counts reflect only enabled issue types.

### 9.8 Location
- Geofence evaluation uses device accuracy: accuracy ≤10 m → 50 m buffer; 10–300 m → 100 m buffer; >300 m ignored; clocked out only when the entire accuracy circle lies outside buffer; samples ≈ every 20 m. Reasons recorded: disabled GPS, disabled GPS permission, left fence.
- Without GPS required, clock-in permitted without coordinates; location stored "Not available".
- Admin map web only; breadcrumbs only while clocked in; battery caveat.

### 9.9 Limits & plan edge cases
- Downgrade: extra clocks deactivated; geofences beyond 10 hidden; auto reports beyond cap paused; timesheets older than 30 days hidden on Limited.
- Limited job cap 5; >5 jobs at downgrade archived (**inferred**).
- Timesheet export locks: maximum rows (**unknown**).
- Kiosk codes unique; cannot be edited; if user's PIN needs change, contact support (**inferred**).
- NFC: needs internet; tag ID case-sensitive; "CT-" prefix requirement for custom tags.
- **Offline:** mobile/kiosk/desktop/NFC do **not** support offline clock-in (connection required) — important to *not* mock offline queueing; only API-built clocks can submit `timestamp`.
- Users with **multiple time clocks** are assigned via groups; punching into a clock the user isn't assigned to is impossible; Jobs must be assigned to clock.
- "Users can't see timesheets" setups: clock-only mode.
- Time-off approval auto-split when overlapping locked period; Team availability limit blocks request creation or flags for approval (**inferred** — doc says "limit number of users off at once").

### 9.10 Notifications & chat integrity
- Push reminders **cannot be disabled by employees**; admin notifications configurable per admin and channel; web push needs browser permission; email requires verified address.
- Emails of weekly timesheets sent to every user with email address.

---

## 10. Integrations, import/export, API, mobile/kiosk, offline

### 10.1 Payroll & accounting integrations (Time Clock → Settings → Integrations; Basic+; **not** on Small Business)
| Provider | Region | What is exported | Notes |
| --- | --- | --- | --- |
| **QuickBooks Online** | US/global | total hours + jobs | **no** PTO or overtime breakdown; jobs map to Customer / Sub-customer / Item; employees auto-matched |
| **Gusto** | US | regular, OT, double OT, jobs, PTO | hourly employees only (contractors via CSV); job options: *Don't include jobs* / *by job* / *by job and sub-job*; PTO policy mapping: Sick leave, Paid time off, Public holiday |
| **Xero** | AU, UK, NZ | hours + earnings rates | pay-item mapping |
| **Paychex Flex** | US | regular, OT, double OT, PTO, jobs, optional pay rates | W-2 and 1099 |
| **ADP Workforce Now / WFN Next Gen / WFN Canada / ADP Run** | US/CA | hours by earnings code | templates for Run & Workforce |
| **PrismHR** | US | hours | PEO |
| **MYOB Business** | AU/NZ | hours | |
| **QuickBooks Desktop (template)** | US | IIF-style template | export file |
| **Sage 50/200 (template)** | UK | export file | |
Flow: Settings → Integrations → connect (OAuth) → **match users** (auto + manual; "Don't include") → **match jobs** → **match PTO/pay rules** → Timesheets → **Export → Export to <provider>** → status `Exported`. Disconnect/reconnect available.

### 10.2 Other integrations
Zapier (triggers: clock in/out, NFC clock-in, timesheet approved; actions: create shift/time-off etc.), **Automations** (Advanced+: triggers like clock-in/out, send chat/Update), SSO (Google, Okta, Azure AD — Enterprise), **BambooHR** user sync, **HRIS user database API** (Enterprise), POS (Square, Clover, Shopify, Lightspeed K-series) for sales vs labor, **Microsoft Teams**, Wix Bookings, Google/Outlook calendar sync, Clair (EWA), Slack-type notifications via Zapier. Email, SMS (inferred) invite flows.

### 10.3 Import/Export
- **User import** (xlsx template), **Jobs / Sub-jobs import**, **Schedule shifts/categories import** (Basic+), **Time-off balances import** (flexible import Oct 2026), **Holiday import**, export of every table via **Export** buttons.

### 10.4 API (Expert+) — developer.connecteam.com
Base `https://api.connecteam.com`, header `X-API-KEY`, per-key scopes; rate-limited (higher on Enterprise).
**Time Clock endpoints:** `GET /time-clock/v1/time-clocks`, `GET …/{id}`, `GET/POST/PUT/DELETE …/{id}/time-activities`, `POST …/{id}/clock-in`, `POST …/{id}/clock-out`, `POST …/{id}/manual-breaks/{breakId}/clock-in`, `POST …/manual-breaks/clock-out`, `GET …/{id}/timesheet`, `GET …/geofences`, `GET …/shift-attachments`, `GET …/manual-breaks`, breadcrumbs report. **Users, Jobs, Scheduler, Forms, Tasks, Time Off, Chat** APIs exist.
- `timesheet` returns `dailyRecords[]` {date, dailyTotalHours, dailyTotalWorkHours, dailyTotalPaidBreakHours, dailyTotalUnpaidBreakHours, isApproved, isSubmitted, isLocked, payItems[] {hours, payRule{id, code, type}, actualPayRate, totalPay}, records[] {timeActivityId, start, end, basePayRate, resources[]}}; filters userIds, groupIds, jobIds, isApproved/isSubmitted/isLocked; `includePlanVsActual`.
- Shift object: id, start/end {timestamp, timezone, locationData{address, latitude, longitude}, source{type}}, jobId, subJobId, schedulerShiftId, employeeNote, managerNote, createdAt, modifiedAt, isAutoClockOut, autoClockOutReason, shiftAttachments.
- Enums: source types `mobile | pc | kiosk | nfc | api | admin | autoClockOut`; auto-clock-out modes `dailyLimit | hourLimit | schedulerShiftEnded | geofenceExit | disabledGps | disabledGpsPermission`; activity types `shift | manual_break | time_off`.
- **Webhooks:** `user_timesheet_*` (submitted, approved, …), `admin_day_locked`, `admin_day_unlocked`, NFC events, user/shift events.

### 10.5 Mobile / Kiosk / Desktop
- **Mobile apps:** iOS & Android; push, biometrics/app lock (Enterprise), location "Always" for breadcrumbs, selfie camera on kiosk only.
- **Kiosk:** one shared tablet/phone; admin/owner logs in with phone + SMS; station name; two modes; Kiosk Code PIN; portrait only; secure selfie; kiosk-only clocking possible. Offline unsupported.
- **Desktop (employee web):** clock via browser (**PC** device), Requests, Timesheet.
- **Browser support:** Chrome, Firefox for web push.

### 10.6 Offline behavior (verified)
Connecteam does **not** support offline clock-ins in mobile, kiosk, desktop or NFC (NFC requires internet). If no signal the clock button errors; user must submit a **shift request** afterwards. (Only API-built custom hardware can queue with `timestamp`.) Mock-up: simulate "No internet connection" toast + disable Start Shift (optional edge).

### 10.7 Security & compliance
SOC 2, ISO 27001, GDPR; optional HIPAA registration (fee); admin 2FA, SSO, app lock (Enterprise); kiosk selfie; password/SMS login; data isolation per account; "Compliance in Connecteam" and "AI Features" collections in help center (2026).

---

## 11. Terminology glossary and exact status / badge wording

| Term | Meaning |
| --- | --- |
| **Time Clock** | the feature; each instance = "a time clock" with its own users/settings |
| **Today** | live attendance tab |
| **Timesheets** | summary + per-user timesheet tab |
| **Payroll Prep** | 2026 tab: checklist before payroll export |
| **Shift** / **Break** / **Time off** | entry types ("Type" column: Shift / Break) |
| **Job / Sub-job / Resource** | work item chosen at clock-in; "Resource" is the generic admin term; user-defined label |
| **Shift Entries / Shift Attachments** | fields captured during/ before end of shift; "Shift attachments" in plan table |
| **Employee notes / Manager notes** | per-shift notes (manager notes admin-only; employee note appears on clock-out) |
| **Pay period / Payroll period** | cycle defined in Payroll tab |
| **Lock / Unlock** | freeze a day; **Approve** locks period; **Reopen** reverses approval |
| **Close Pay Period** | freeze whole period (Payroll Manager) |
| **Submitted / Open** | employee submission status |
| **Approved / Open** | admin approval status |
| **Exported** | payroll progression status |
| **Pending requests** | edit/add/time-off requests awaiting approval |
| **Conflicts** | overlapping entries |
| **Issues** | red flags: Missed/Late/Short/Outside hours breaks, Missing pay rate, Auto clock out, Pending time off, Empty working day, Waived break |
| **Auto clock out** | system ended shift (daily limit/hour limit/shift end/geofence/GPS) — red "!" |
| **Overtime & Pay rules** | rule types: Regular, Overtime, Special rate, Additional rate, Flat pay, Premium |
| **Breadcrumbs** | live GPS trail |
| **Geofence / Site / Fence size** | allowed clock area |
| **Kiosk Code** | 4-digit unique PIN |
| **Smart Group** | rule-based group; **Segment** = category of groups |
| **Layers (shift layers)** | scheduler dimension (positions/departments/shift types) |
| **Qualified** | users/groups allowed to work a job |
| **Open shift** | no assigned user; claimable |
| **Shift template / week template** | reusable shifts |
| **Smart assign / Auto-assign** | Expert auto-scheduling |
| **Excused / Not excused** | attendance qualifier |
| **Callout / No Show / Late In / On Time** | attendance statuses |
| **EWA** | Earned Wage Access via Clair |

### Exact status / badge strings (verified)
`Start Shift` · `End Shift` · `Clock In` · `Start Break` · `End break` · `Switch Job` · `Edit Shift` · `Confirm Hours` · `Send for Approval` · `Submit timesheets` · `Submitted` · `Employee Submitted` · `Approve` · `Approve anyway` · `Reopen` · `Pay period isn't over yet` · `Can't clock in. This day was locked by your admins` · `These changes will undo your timesheet submission.` (`Make Changes` / `Save Anyway`) · `No jobs found` · `Running late` · `Late clock-ins` · `Clocked in now` · `On time off` · `Total attendance` · `Currently clocked in` · `Pending Requests` · `Add shift` · `Add break` · `Add time off` · `Cut start/end` · `Confirm cut` · `Split containing` · `Confirm Split` · `Ignore Issue` · `Un-ignore` · `Review` · `Review all` · `Fix` · `Ignore` · `Missing info` · `Didn't submit timesheet` · `Timesheet issues` · `Timesheets waiting for approval` · `Hired & terminated` · `Export to payroll` · `All days / Locked days / Unlocked days / Unresolved issues` · `After Approval / Original Times / Scheduled` · `Outside hours` · `Missed / Late / Short break` · `I agree to waive this break` · `Hours & Minutes` / `Decimal` · `Jobs that aren't assigned to this clock` · `Shifts without users` · `Find a Replacement` · `Offer Shift` / `Swap Shift` · `Add a Shift Request` · `Add Time Off request` · `All day off` · `Send for approval` · `Excused` / `Not excused` · `On Time / Late In / Callout / No Show` · `Utilize all app tools and features` / `Utilize full Time Clock capabilities only` · `Confirm and login` · `Add site` · `Order NFC` · `Add NFC` · `Create Geofence for this location`.
Tooltips: "This shift ended automatically because Sara left the working zone" · "Sara turned off her GPS" · "Sara turned off location permissions".

### Colors for statuses (verified where stated)
Submitted = light blue label; Approved = check/solid; Locked = grey lock; Issues = red; Overtime/daily limit exceeded = red text; Modified = orange dot; Created-by = blue dot; Time off = green; Confirmed shift = light green dot; Rejected = red dot; Checked-in = light blue dot; Completed = dark green dot; Running late = red/orange (**inferred**); Open shift count = blue square; Breadcrumb = blue path icon.

---

## 12. Numbered feature checklist

Format: `CT-### [plan][platform][priority] description`.
Plans: `L` Limited, `B` Basic, `A` Advanced, `E` Expert, `T` Enterprise, `ALL`. Platforms: `W` web admin, `M` mobile (employee/admin), `K` kiosk, `D` desktop employee, `API`. Priority: `core` / `secondary` / `edge`.

### 12.1 Shell & navigation
- CT-001 [ALL][W][core] Left sidebar with Overview, Users, Time Clock, Job Scheduling, Time Off etc.; items renameable/recolorable/draggable
- CT-002 [ALL][W][core] Avatar menu top-right with Settings, Logo and Colors, Pay Rate Settings, Security
- CT-003 [ALL][W][secondary] Collapsible sidebar via arrow; "Add a Section"
- CT-004 [ALL][W][core] Time Clock lobby listing each clock with Access clock + three-dot menu
- CT-005 [A][W][secondary] Duplicate Time Clock with checkbox list of settings
- CT-006 [A][W][secondary] Archive Time Clock (restorable); Delete removes data
- CT-007 [ALL][W][secondary] Edit Assignments (All Users / Smart Group) with notify step
- CT-008 [ALL][W][core] Time Clock tabs: Today, Timesheets, Payroll Prep
- CT-009 [ALL][W][core] Top-right toolbar: Settings, Jobs, Pending Requests, Export
- CT-010 [ALL][W][secondary] Plan lock overlays ("Available on Advanced plan") on gated features
- CT-011 [ALL][W][secondary] Customizable primary color / logo applied to buttons
- CT-012 [ALL][M][core] Mobile Home feed with Quick Actions and ongoing-shift banner
- CT-013 [ALL][M][core] Admin tab bottom-right on mobile for managers
- CT-014 [ALL][M][core] Time Clock sub-tabs: Today's clock, Timesheets, My requests
- CT-015 [ALL][D][core] Desktop employee Time Clock: Today's Clock, Requests, Timesheet
- CT-016 [ALL][K][core] Kiosk PIN screen with station name, portrait-only
- CT-017 [ALL][W][secondary] Overview page Attendance widget (Running Late / Clocked In / On Time Off)
- CT-018 [ALL][W][secondary] Notification bell/inbox for admin events (inferred)
- CT-019 [ALL][W][secondary] Plan banner / trial counter (14-day Expert trial)
- CT-020 [ALL][W][edge] "Jobs" sidebar tab only appears with >2 clocks + schedulers

### 12.2 Employee clocking
- CT-021 [ALL][M][core] Start Shift button (blue) on scheduled shift
- CT-022 [ALL][M][core] Clock In with job selection when unscheduled allowed
- CT-023 [ALL][M][core] Running timer / ongoing shift banner
- CT-024 [ALL][M][core] End Shift → required Shift Entries → Confirm Hours / Edit Shift / Send for Approval
- CT-025 [B][M][core] Start Break (purple) with break type picker; End break; return-to-job options
- CT-026 [A][M][core] Switch Job button creating separate timesheet lines
- CT-027 [A][M][secondary] "Switch Shift" variant when scheduled-only
- CT-028 [ALL][D][core] PC clock-in from desktop employee dashboard
- CT-029 [ALL][K][core] Kiosk clock in/out with 4-digit Kiosk Code
- CT-030 [ALL][K][secondary] Kiosk mode "Utilize all app tools" vs "Utilize full Time Clock capabilities only"
- CT-031 [ALL][K][secondary] Kiosk selfie security: PIN → selfie → Confirm and login
- CT-032 [ALL][K][secondary] Kiosk station login via phone + SMS code; station naming
- CT-033 [B][M][secondary] NFC button top-right; tap tag to clock in/out
- CT-034 [B][W][secondary] NFC tag management (Add NFC, Order NFC, job per tag) owner-only
- CT-035 [ALL][M][core] "No jobs found" error when no qualified job
- CT-036 [A][M][secondary] Clock-in countdown & disabled button when too early (Limitations)
- CT-037 [E][M][secondary] "Remind me" option when clocking in too early
- CT-038 [ALL][M][core] Forgot to clock in → My requests → Add a Shift Request → Send for Approval
- CT-039 [ALL][M][core] Add time off request from My requests
- CT-040 [ALL][M][edge] Clock-in blocked on locked day with exact message
- CT-041 [ALL][M][edge] No offline clocking; error state when no connection
- CT-042 [B][M][core] Location capture at clock-in/out; required location sharing blocking clock-in
- CT-043 [A][M][core] Geofence blocking clock-in outside area
- CT-044 [ALL][M][secondary] Shift notes at clock-out (employee note)
- CT-045 [A][M][secondary] Shift entries: dropdown, text, number, image, file, signature
- CT-046 [A][M][core] Required shift entry blocks End Shift with red highlight
- CT-047 [ALL][M][secondary] Copy from previous entry / Clear All in shift entries
- CT-048 [ALL][M][secondary] Earned Wage Access widget (Clair) in profile (inferred placement)
- CT-049 [ALL][M][secondary] Job address clickable → maps
- CT-050 [ALL][M][secondary] Job description shown to employee when selecting
- CT-051 [A][M][secondary] Shift tasks visible in clock screen (scheduler shift tasks)
- CT-052 [ALL][M][secondary] Break reminders (take / end) push
- CT-053 [B][M][secondary] Clock in/out reminders by day
- CT-054 [A][M][edge] Daily limit exceeded reminder
- CT-055 [A][M][edge] Auto clock-out banner/notification after shift ended automatically

### 12.3 Employee timesheet & requests
- CT-056 [ALL][M][core] Employee Timesheets list by pay period with totals
- CT-057 [A][M][core] Submit timesheets action; Submitted light-blue label
- CT-058 [A][M][core] Edit after submit warning (Make Changes / Save Anyway); resubmit required
- CT-059 [B][M][core] Edit/delete own shift & breaks (with Requires admin approval)
- CT-060 [B][M][core] Add manual shift/break (with approval)
- CT-061 [ALL][M][secondary] Add shift/break for future dates toggle
- CT-062 [ALL][M][core] My requests list with statuses (pending/approved/declined)
- CT-063 [ALL][M][secondary] Add break inside Add Shift modal
- CT-064 [A][M][edge] Show own pay rate/total pay when "admins and users" setting
- CT-065 [A][M][secondary] Submit reminders ("Remind users to review their timesheets")
- CT-066 [A][M][edge] Timesheets-app mode (no clock, only add shift)
- CT-067 [ALL][M][secondary] Employee sees issues (breaks) and daily chat reminder in Time & Attendance Chat
- CT-068 [E][M][edge] I agree to waive this break checkbox
- CT-069 [E][M][edge] Auto-end paid break message with Clock In button
- CT-070 [ALL][M][secondary] Employee weekly timesheet email

### 12.4 Today tab
- CT-071 [ALL][W][core] Today table with name, status, job, clock-in/out, total
- CT-072 [ALL][W][core] Quick filters: Running late, Scheduled, Late clock-ins, Clocked in now, On time off, Total attendance
- CT-073 [ALL][W][core] Date scroller for historical day
- CT-074 [A][W][secondary] Chat with multiple users / create team chat from Today
- CT-075 [ALL][W][secondary] Add missed shift for selected users
- CT-076 [ALL][W][secondary] Scheduled-shift column vs actual
- CT-077 [ALL][W][secondary] Overnight link symbol; day boundary 12 AM
- CT-078 [ALL][W][secondary] Columns picker incl. scheduler layers
- CT-079 [B][W][secondary] Map view with initials bubbles, activity filters, Full Map
- CT-080 [E][W][secondary] Breadcrumb routes (blue path icon), refresh cadence
- CT-081 [A][W][secondary] Map indicators: jobs, geofence sites, points of interest
- CT-082 [ALL][W][secondary] Activity view log
- CT-083 [ALL][W][secondary] Advanced filters And/Or; Quick filters based on Smart Groups, Department, Location, Direct Manager
- CT-084 [ALL][W][edge] Hover location tooltips (address)
- CT-085 [E][W][edge] Issues column in Today

### 12.5 Timesheets (summary)
- CT-086 [B][W][core] Payroll period selector + custom range
- CT-087 [ALL][W][core] Summary table: Total, Regular, Overtime, PTO, Total pay
- CT-088 [A][W][core] User Submission (Open/Submitted) and Admin Approval (Open/Approved) columns
- CT-089 [E][W][core] Issues column with red icon
- CT-090 [A][W][secondary] Daily totals columns + Color scale
- CT-091 [A][W][core] Approval progress bar with filter + chat icon
- CT-092 [ALL][W][core] Pending Requests button
- CT-093 [B][W][secondary] Quick & Advanced filters, search
- CT-094 [A][W][core] Bulk Actions: Add Shift, Add Break, Export PDF, multiple PDFs zip, Approve, chat, team chat, create task
- CT-095 [A][W][core] Select-all-N-users banner
- CT-096 [E][W][secondary] Unresolved issues only toggle
- CT-097 [B][W][secondary] Job Insights card (by Jobs / by Users)
- CT-098 [A][W][secondary] Scheduled vs worked diff column with highlight
- CT-099 [ALL][W][secondary] Columns picker
- CT-100 [ALL][W][edge] Pay-rate dependent columns hidden if no permission

### 12.6 Individual timesheet
- CT-101 [ALL][W][core] Overview strip: total paid hours, days worked, breaks, unpaid time off, total pay
- CT-102 [ALL][W][core] Entry table with Type/Job/Sub-item/Start/End/Total/Daily/Weekly
- CT-103 [B][W][core] Start/End location & device columns, selfie columns
- CT-104 [ALL][W][core] Inline edit click Start/End
- CT-105 [ALL][W][core] Add shift / Add break / Add time off buttons + modals
- CT-106 [ALL][W][core] Delete via trash icon
- CT-107 [ALL][W][secondary] Hover Daily/Weekly total to add hours
- CT-108 [ALL][W][core] Orange dot modified-by, blue dot created-by with hover
- CT-109 [ALL][W][core] Red "!" for auto-clock-out with reason tooltip
- CT-110 [ALL][W][secondary] Red daily total over limit; strikethrough of unpaid break
- CT-111 [ALL][W][secondary] Green time-off rows; Reject/Delete
- CT-112 [ALL][W][secondary] Blue crossed circle for incomplete week
- CT-113 [ALL][W][secondary] Moon icon overnight shift
- CT-114 [A][W][core] Lock/unlock day icon on hover
- CT-115 [A][W][core] Day filter: All/Locked/Unlocked/Unresolved
- CT-116 [A][W][core] Approve button top-right (period only)
- CT-117 [A][W][core] "Pay period isn't over yet" warning with Approve anyway
- CT-118 [A][W][core] Reopen via three dots
- CT-119 [A][W][secondary] Employee Submitted hover time
- CT-120 [ALL][W][secondary] Chat icon; Next employee arrows
- CT-121 [ALL][W][secondary] Right-hand shift entries panel (employee/manager notes, attachments)
- CT-122 [ALL][W][secondary] Manager notes per shift
- CT-123 [E][W][core] Conflicts button and resolution (cut / split / delete-reject)
- CT-124 [E][W][secondary] Conflict history
- CT-125 [E][W][core] Issues review modal, Ignore/Un-ignore
- CT-126 [A][W][secondary] Rounding hover original time
- CT-127 [ALL][W][secondary] Hour breakdown by pay rule with hover for overtime condition
- CT-128 [A][W][secondary] Day Log, Break Hours columns
- CT-129 [A][W][secondary] Export dropdown (PDF, Excel, shift report)
- CT-130 [A][W][edge] Bulk multi-select days for lock/delete

### 12.7 Pending requests
- CT-131 [B][W][core] Pending requests list (shift, edit, break)
- CT-132 [B][W][core] Approve/Decline buttons
- CT-133 [B][W][secondary] Request preview day-timeline (After Approval / Original / Scheduled)
- CT-134 [B][W][secondary] Employee note displayed
- CT-135 [B][M][secondary] Approve requests from mobile admin
- CT-136 [B][W][secondary] Admin notification when request created
- CT-137 [B][W][edge] Approve only with Approve Requests permission
- CT-138 [ALL][W][edge] Request conflicting with locked day blocked

### 12.8 Payroll Prep
- CT-139 [A][W][core] Payroll Prep tab with period picker and payday countdown
- CT-140 [A][W][core] Before exporting payroll panel with 6 counters
- CT-141 [A][W][core] Review all stepper
- CT-142 [A][W][secondary] Missing info resolution
- CT-143 [A][W][secondary] Fix/Ignore issue grouping
- CT-144 [A][W][secondary] Approvals grouped by approver + Remind
- CT-145 [A][W][secondary] Hired & terminated review
- CT-146 [A][W][core] User payroll progression: Submitted / Approved / Exported
- CT-147 [A][W][core] Payroll totals tiles
- CT-148 [A][W][core] Export to payroll / Export buttons; export only users without issues
- CT-149 [A][W][secondary] Search/filter in Payroll Prep
- CT-150 [A][W][edge] Didn't submit timesheet row only when submission required

### 12.9 Settings: general / tracking / payroll
- CT-151 [ALL][W][core] General settings: work days, work hours, default day hours
- CT-152 [A][W][core] Daily limit & auto clock-out hours
- CT-153 [A][W][secondary] Scheduled vs worked highlight threshold
- CT-154 [A][W][secondary] Show pay rates visibility
- CT-155 [A][W][core] Timesheet rounding 5/10/15/30
- CT-156 [B][W][core] Export format Hours&Minutes vs Decimal
- CT-157 [ALL][W][secondary] Time zone selection
- CT-158 [ALL][W][core] Clock-in devices selection
- CT-159 [A][W][core] Clock in from scheduled shifts vs without schedule options
- CT-160 [ALL][W][core] Users can view timesheet; edit/delete; add; future dates toggles
- CT-161 [B][W][core] Requires admin approval checkboxes
- CT-162 [B][W][core] Payroll cycle dropdown (6 options) + closing date
- CT-163 [B][W][secondary] Week starts on
- CT-164 [B][W][secondary] Overnight shifts allocated to start day
- CT-165 [A][W][secondary] Scheduled pay date
- CT-166 [A][W][core] Timesheets approval toggle; Require users submit
- CT-167 [A][W][core] Who can approve; who can reopen
- CT-168 [A][W][secondary] Prevent self-approval (owners exempt)
- CT-169 [A][W][secondary] Close Pay Periods + Payroll Manager permission
- CT-170 [A][W][secondary] Payroll reminders (users/admins)
- CT-171 [E][W][secondary] Limitations tab clock-in window/auto clock-out/custom days
- CT-172 [B][W][secondary] Reminders tab (clock in/out, breaks)
- CT-173 [B][W][secondary] Admin Notifications tab with channels (all default on)
- CT-174 [E][W][core] Timesheet issues toggles tab (empty working days off by default)
- CT-175 [E][W][secondary] Auto Reports tab (create, recipients, filters, weekly default on)
- CT-176 [B][W][secondary] Integrations tab provider tiles

### 12.10 Policies: breaks, overtime, pay
- CT-177 [B][W][core] Company Policies page with six tabs
- CT-178 [B][W][core] Break rules: name, display name, manual/automatic, paid/unpaid, duration
- CT-179 [B][W][secondary] Recurring vs Threshold timing with tiers
- CT-180 [A][W][core] Break policies assigned to employees; per-user override with effective date
- CT-181 [B][W][secondary] Limit when employees can take a break (from–to hours)
- CT-182 [B][W][secondary] Restrict early returns
- CT-183 [E][W][secondary] Allow waive + California rules
- CT-184 [E][W][secondary] Auto End paid break (clock out or switch to unpaid)
- CT-185 [E][W][secondary] Break premium rule; dismiss/reapply
- CT-186 [E][W][secondary] Breaks Exceptions report
- CT-187 [A][W][core] Break issues: Missed/Late/Short/Outside hours
- CT-188 [B][W][core] Overtime policy: name, default, rules, users, effective date
- CT-189 [B][W][core] Rule types: Regular, Overtime, Special Rate, Additional rate, Flat pay, Premium
- CT-190 [B][W][core] Conditions: Daily, Weekly, Pay period, Partial day, Consecutive days, Holiday
- CT-191 [B][W][secondary] Multiple daily tiers
- CT-192 [B][W][secondary] Rule code, exclude from other conditions, limit to jobs
- CT-193 [B][W][secondary] Count time off toward overtime eligibility
- CT-194 [E][W][edge] Weighted overtime for multiple rates
- CT-195 [A][W][core] Pay rates: hourly/monthly/yearly, job rates, effective date
- CT-196 [A][W][secondary] Pay Rate Settings: enable, currency, admin permission View / View & Edit
- CT-197 [B][W][secondary] Working Hours policy
- CT-198 [A][W][secondary] Scheduling rules policy (max hours etc.)
- CT-199 [A][W][secondary] Assignment Rules policy auto-assign
- CT-200 [A][W][edge] Location-based automatic pay rule setup / rates by hours worked

### 12.11 Geolocation, NFC, shift entries, jobs
- CT-201 [B][W][core] Location tracking modes: Clock in & out / Breadcrumbs
- CT-202 [B][W][core] Required location sharing toggle
- CT-203 [A][W][core] Geofences list/map, Add site (3 types) with fence size slider
- CT-204 [E][W][secondary] On-leave action: nothing / remind / auto clock out
- CT-205 [B][W][secondary] Require admin approval if clock-out outside fence
- CT-206 [A][W][edge] Geofence radius max 30,000 ft; plan caps 10/unlimited
- CT-207 [E][W][secondary] Breadcrumbs with device exemptions
- CT-208 [B][W][secondary] NFC tags: custom vs by job, CT- prefix
- CT-209 [A][W][core] Shift entries settings: at clock-in vs during shift sections
- CT-210 [A][W][secondary] Flexible vs fixed job per device (NFC)
- CT-211 [ALL][W][core] Jobs list with name, code, description, qualified, address, assignments
- CT-212 [A][W][secondary] Sub-jobs with inherit settings checkbox
- CT-213 [ALL][W][secondary] Job geofence creation shortcut
- CT-214 [ALL][W][secondary] Import Jobs / sub-jobs
- CT-215 [ALL][W][secondary] Manage Fields (custom job fields)
- CT-216 [ALL][W][edge] Add job from timesheet job dropdown footer
- CT-217 [L][W][edge] Limited plan 5 jobs cap
- CT-218 [ALL][W][secondary] Resource label customization
- CT-219 [ALL][W][edge] Job-level shift description files
- CT-220 [ALL][W][edge] Job visible only to qualified users

### 12.12 Exports and integrations
- CT-221 [B][W][core] Export menu: Payroll Totals, Timesheets xlsx/PDF, Shift Report
- CT-222 [B][W][secondary] Payroll Totals Columns vs Rows
- CT-223 [B][W][secondary] Timesheet export option checkboxes (attachments, layers, rates, job codes…)
- CT-224 [B][W][secondary] PDF export with up to 4 attachments, signature, notes, punch address
- CT-225 [A][W][secondary] Export multiple PDFs (zip)
- CT-226 [E][W][secondary] Create custom export template (columns, rename, reorder, formats)
- CT-227 [E][W][secondary] Auto Reports to emails (frequency, time)
- CT-228 [B][W][core] Export to Gusto/QuickBooks/Xero/Paychex/ADP etc.
- CT-229 [B][W][core] Integration setup: match users, jobs, PTO, pay rules
- CT-230 [B][W][secondary] Rounded + 4 unrounded columns in export
- CT-231 [B][W][secondary] Scheduled vs actual columns in export
- CT-232 [E][API][secondary] API (time-activities, timesheet, clock-in/out)
- CT-233 [E][API][secondary] Webhooks for timesheet submit/approve/lock
- CT-234 [A][W][secondary] Zapier triggers/actions
- CT-235 [T][W][secondary] SSO (Google/Okta/Azure AD) + HRIS API
- CT-236 [B][W][secondary] BambooHR sync; POS integrations; Teams
- CT-237 [ALL][W][secondary] Weekly timesheet email to users and admins

### 12.13 Admin, users, permissions
- CT-238 [ALL][W][core] Users table with profile fields, Kiosk Code under Usage Info
- CT-239 [ALL][W][core] Admins tab: Managed Groups, Permissions columns
- CT-240 [A][W][core] Time Clock permissions: View, Approve Requests, Edit Timesheets, Edit Settings, Add & Delete
- CT-241 [A][W][secondary] Smart Groups: segments + groups with rules
- CT-242 [E][W][secondary] Deep permissions
- CT-243 [A][W][secondary] Managers see only managed groups' timesheets
- CT-244 [ALL][W][edge] Owner-only actions (NFC, EWA, logo)
- CT-245 [ALL][W][secondary] User Employment tab with per-user policy override
- CT-246 [ALL][W][secondary] Archive user retaining timesheet
- CT-247 [ALL][W][secondary] Users added with import; invite SMS/email
- CT-248 [ALL][W][edge] Payroll Manager permission
- CT-249 [ALL][W][edge] Un-ignore requires Approve Timesheet permission
- CT-250 [ALL][W][secondary] Admin mobile Approve timesheet via three-dots

### 12.14 Time Off
- CT-251 [B][W][core] Time Off dashboard with users, balances, pending requests button
- CT-252 [B][W][core] Policy creation wizard (details, accrual, limitations, requests, assign, balances)
- CT-253 [B][W][core] Paid/Unpaid policies; Hours or Days
- CT-254 [B][W][secondary] Accrual cycle: calendar year / custom / anniversary
- CT-255 [B][W][secondary] Fixed amount accrual w/ preview; earned-per-hour accrual
- CT-256 [A][W][secondary] Carryover, yearly accrual limit, negative balance, max balance, yearly usage
- CT-257 [E][W][secondary] Notice, min/max duration, waiting period, attachment, team availability limit
- CT-258 [B][W][core] Approve/Decline requests with balance impact
- CT-259 [B][W][secondary] Request modal showing coworkers off + scheduled shifts
- CT-260 [B][W][core] Add time off on behalf (user, policy, dates, all day, note)
- CT-261 [B][W][secondary] Bulk add time off; edit balance
- CT-262 [B][W][secondary] Export Time Off Hours / Totals / Balances / balance log
- CT-263 [B][M][core] Employee Add time off request (policy, dates, all day off, explanation)
- CT-264 [B][W][secondary] Approved time off appears green in timesheet
- CT-265 [B][W][edge] Request overlapping locked period splits
- CT-266 [B][W][edge] Auto-approval when approval off
- CT-267 [B][W][edge] Import balances (total or carryover/accrued/used)
- CT-268 [B][M][secondary] Admin mobile Time Off area

### 12.15 Scheduling
- CT-269 [ALL][W][core] Week schedule grid by user/job/layer
- CT-270 [ALL][W][core] Shift modal fields (date, times, title, job, color, users, tasks, note, location)
- CT-271 [ALL][W][core] Publish / draft states and Publish button
- CT-272 [ALL][W][core] Shifts without users row; open shift claim with spots
- CT-273 [A][W][core] Repeating shifts
- CT-274 [A][W][secondary] Shift templates and week templates, replicate previous week
- CT-275 [A][W][secondary] Bulk add shifts
- CT-276 [B][W][secondary] Import shifts from Excel; export to Excel; print
- CT-277 [ALL][W][secondary] Shareable live link, calendar sync
- CT-278 [A][W][secondary] Availability: unavailability, prefer to work
- CT-279 [A][W][secondary] Shift replacement: offer/swap + approvals
- CT-280 [ALL][W][secondary] Reject/Confirm shift with dots
- CT-281 [ALL][W][secondary] Check-in / Completed shift with GPS and note
- CT-282 [A][W][secondary] Shift attendance statuses with Excused/Not excused, auto-mark grace
- CT-283 [ALL][W][secondary] Issues bar and issue types list
- CT-284 [A][W][secondary] Labor cost row scheduled vs actual
- CT-285 [E][W][secondary] Auto-assign, schedule limitations, custom shift fields, hide fields from users
- CT-286 [ALL][W][secondary] Scheduler settings: week start, work hours, timezone, date/time format
- CT-287 [ALL][W][secondary] Shift tasks within shifts (1/5/unlimited)
- CT-288 [A][W][secondary] Import published shifts to timesheet in one click
- CT-289 [ALL][W][secondary] Quick filters, search, saved filters
- CT-290 [ALL][W][edge] Clear week / un-assign / un-publish reversible actions

### 12.16 Notifications, chat, other hubs
- CT-291 [ALL][M][secondary] Push notifications for shift publish, request outcomes
- CT-292 [ALL][W][secondary] Time & Attendance Chat system channel
- CT-293 [ALL][W][secondary] Chat from timesheet/Today
- CT-294 [A][W][secondary] Create task from timesheets bulk action
- CT-295 [ALL][W][secondary] Quick Tasks module basic (task, assignee, due)
- CT-296 [ALL][W][secondary] Forms module with submissions export
- CT-297 [ALL][W][secondary] Updates feed
- CT-298 [ALL][W][secondary] Directory
- CT-299 [ALL][W][secondary] Documents/e-sign (HR hub) (inferred scope)
- CT-300 [ALL][W][secondary] Overview dashboard widgets
- CT-301 [ALL][M][secondary] Quick Actions row configurable
- CT-302 [ALL][W][edge] Chat cannot be deleted from sidebar
- CT-303 [ALL][W][edge] EWA (Clair) toggle default on
- CT-304 [ALL][W][edge] Kiosk selfie security toggle
- CT-305 [ALL][W][edge] Empty states for each major list (inferred copy)
- CT-306 [ALL][W][edge] Plan upgrade modal flow
- CT-307 [ALL][W][edge] Mobile "No internet" error
- CT-308 [ALL][W][edge] Localization/time zone display for timesheets
- CT-309 [ALL][W][secondary] Search users everywhere
- CT-310 [ALL][W][secondary] Rate-limited API key management (Expert+)

---

## 13. Sample data and iconic UI strings

### 13.1 Suggested seed data
- **Company:** "Harbor & Pine Hospitality" (restaurant + two cafés), time zone America/New_York, pay cycle **2 Weeks** (week starts Monday, last closing date 2026-11-29), scheduled pay date 5 days after period end, rounding 15 min off by default.
- **Time clocks:** "Downtown Restaurant" (all users), "Field Crew" (smart group).
- **Employees (12):** Sara Cohen (barista), Mike Alvarez (line cook), Priya Nair (server), Jamal Reed (field tech, hourly $24.50), Elena Rossi (supervisor/admin), Tom Becker (kitchen manager/admin), Noa Levi (owner), Daniel Kim (night security, overnight), Ava Brooks (part-time), Luis Ortega (overtime heavy), Hannah Fox (new hire, missing pay rate → issue), Omar Haddad (on time off).
- **Jobs:** "Main Dining" (code MD-001), "Catering – Riverside" (CAT-014, geofence 300 ft, address), "Café Uptown" (CAF-02) with sub-jobs "Opening", "Closing"; "Delivery" (vehicle).
- **Shift entries:** Required Number "Record your mileage"; dropdown "Delivery status — Confirmed / Unable to Confirm"; Signature "Customer signature"; image "Photo of site".
- **Breaks:** "Lunch (30 min unpaid, automatic after 6 h)", "Rest (10 min paid, manual)"; Threshold example: 30 min after 6 h, 60 min after 9 h.
- **Overtime policy "US Standard":** Regular; OT 1.5× Daily >8 h; OT 2× Daily >12 h; OT 1.5× Weekly >40 h; "Night" Additional rate +$2/h Partial day 22:00–06:00; "Holiday" 2×.
- **Timesheet states to cover:** (a) clean approved, (b) submitted waiting, (c) open not submitted, (d) auto clock-out red "!", (e) conflict overlap, (f) missing pay rate issue, (g) missed lunch break issue, (h) overnight shift with moon, (i) PTO green, (j) locked days, (k) pending edit request with timeline preview, (l) kiosk selfie row, (m) geofence exit auto-clock-out.
- **Time off policies:** "Vacation" (paid, 1.5 days/month, carryover 5 days), "Sick leave" (paid, 40 h/yr, earned 1 h per 30 worked), "Unpaid leave".
- **Scheduler:** week of 2026-12-07 with open shifts "Closing Shift ×2 spots", repeating Monday opener, shift template "Weekend brunch", attendance statuses (Late In 6 min Not excused).
- **Payroll Prep counts (demo):** Missing info 2, Pending requests 4, Didn't submit 3, Timesheet issues 7, Waiting approval 5, Hired & terminated 1.
- **Integration:** Gusto connected with 11/12 users matched, "Hannah Fox — not matched"; jobs mapped; PTO policies mapped.

### 13.2 Iconic strings to reuse
- "Start Shift" · "End Shift" · "Confirm Hours" · "Send for Approval" · "Submit timesheets" · "Pending Requests" · "Pay period isn't over yet" · "Approve anyway" · "Can't clock in. This day was locked by your admins" · "No jobs found" · "Running late" · "Clocked in now" · "Before exporting payroll" · "Review all" · "User payroll progression" · "Export to payroll" · "Shifts without users" · "Find a Replacement" · "Excused / Not excused" · "Timesheets waiting for approval" · "Hired & terminated" · "Jobs that aren't assigned to this clock" · "I agree to waive this break" · "These changes will undo your timesheet submission." · "Utilize full Time Clock capabilities only" · "Confirm and login" · "All days / Locked days / Unlocked days / Unresolved issues".
- Marketing: "Track precise hours, without losing time or money" · "One smooth flow from clock-in to payday" · "Track → Control → Approve → Pay".

---

## 14. Sources consulted (what each yielded)

| # | URL | Yielded |
| --- | --- | --- |
| 1 | https://connecteam.com/pricing/ | full plan prices, user pricing, gating tables for Time Clock, Scheduler, Time Off, hubs, FAQ billing |
| 2 | https://connecteam.com/employee-time-clock-app/ | marketing flow, claims, clock-in methods, ratings |
| 3 | https://connecteam.com/ (homepage HTML/CSS) | brand colors, fonts, hub structure |
| 4 | https://brandfetch.com/connecteam.com | #0B3858 / #94CBFF / #0B0B0B palette |
| 5 | https://help.connecteam.com/llms.txt | entire help-center index (used to find article IDs) |
| 6 | help.connecteam.com/en/collections/5349686-time-clock | Time Clock article list |
| 7 | help.connecteam.com/en/articles/… general Time Clock settings (9e78d0e6 cache) | General tab settings, rounding, export format |
| 8 | overtime & pay rules articles (two caches) | rule types, conditions, tiers |
| 9 | breaks articles (two caches) | break rules/policies, waive, auto-end |
| 10 | approving timesheets article | approve/lock/reopen, bulk, self-approval, close pay period |
| 11 | understanding the timesheet article | columns, icons, cues, conflicts |
| 12 | Payroll Prep article | tab layout, counts, progression, export |
| 13 | Payroll A to Z article | payroll tab settings |
| 14 | Timesheet issues article | issue types, ignore, reminders |
| 15 | Time Off starting guide + policy articles | policy wizard, requests, exports |
| 16 | Paychex integration article | export mapping |
| 17 | Gusto, QuickBooks, Xero integration articles | mapping, limits |
| 18 | Time Clock Limitations article | clock-in window, auto clock-out |
| 19 | Geofence + Geolocation articles | sites, buffers, auto clock-out, 30k ft |
| 20 | NFC articles | ID rules, setup |
| 21 | Kiosk articles | station, modes, selfie, Kiosk Code |
| 22 | Shift Entries / Attachments article | field types, required behavior |
| 23 | Jobs / Resources / sub-jobs articles | job fields, sub-job rules |
| 24 | Switch Jobs article | job switching |
| 25 | Admin permissions articles | permission categories, Time Clock permissions |
| 26 | Smart Groups articles | segments/groups |
| 27 | Employee clock-in/out mobile & desktop articles | employee flows and messages |
| 28 | Employee timesheet submit article | submit flow & edit warning |
| 29 | Notifications & reminders articles | admin notifications, reminders |
| 30 | Today tab / Map / Breadcrumbs articles | quick filters, map, breadcrumbs cadence |
| 31 | Overtime for overnight shifts (7953603) | allocation checkbox, Partial Day rule, moon/indicator visuals |
| 32 | Job Schedule Issues (9745134) | scheduler issue types, toggles, short notice |
| 33 | Job types when editing timesheets (10714410) | unassigned-job dropdown footer, Jobs permission |
| 34 | Mileage tracking article (9306271) | Number shift entry approach; mileage not automatic (roadmap) |
| 35 | Time Clock must-have capabilities (6489625) | quick actions list, Job Insights, auto reports |
| 36 | Scheduler articles (shift fields, templates, availability, replacements, shift attendance) | scheduling matrix & UI |
| 37 | releases.connecteam.com 2026 monthly notes | Jun–Nov 2026 additions |
| 38 | developer.connecteam.com (Time Clock API, timesheet, clocking, breadcrumbs, webhooks) | endpoints, enums, limits |
| 39 | Capterra / G2 / Google Play listings | rating figures, review themes |
| 40 | Earned Wage Access (Clair) article | defaults, owner control |
| 41 | Customizing app / Logo and Colors article | color/logo, Poppins mention |
| 42 | Offline FAQ article | offline unsupported |
| 43 | Pay rates articles | rate types, effective dates |
| 44 | Time Clock plan FAQ (plans vs. features) | gating confirmations |
| 45 | Auto Reports / Custom export articles | export templates, formats |
| 46 | Scheduled pay date article | cycle and pay date rules |
| 47–100 | Additional help-center articles, search snippets, Zapier/POS/HRIS integration pages, review sites | cross-checks of UI labels, plan gating, 2026 changes |

(≈100 searches/fetches total; ~60+ distinct pages read in full or in substantial part.)

### Known gaps (explicitly not verifiable from public sources)
1. In-app UI hex values/fonts (only brand palette & marketing CSS public).
2. Verbatim export column headers for Payroll Totals / Timesheets (reconstructed).
3. Exact empty-state and error copy beyond quoted strings.
4. Bottom-nav tab labels on the employee mobile app beyond Time Clock / Admin tab.
5. Precise Reopen semantics on locked days, and whether conflicts block approval.
6. Employee Expert-tier monthly per-user price and some plan limits (e.g. export row caps).
7. Forms/Quick Tasks/Chat/Updates only covered where they touch time features.
8. Screenshots were not captured (text-only fetch); spacing/shape details are inferred.

**Note on §14:** rows 7–35 and 38–46 name the article topic rather than every URL; the help-center IDs are resolvable via `https://help.connecteam.com/llms.txt`. Rows 47–100 are grouped.



