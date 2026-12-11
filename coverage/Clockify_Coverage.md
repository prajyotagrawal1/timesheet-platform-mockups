<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality -->

# Clockify mock-up coverage (C-001 … C-300)

Generated from `feature-inventories/Clockify_Feature_Inventory.md` checklist. **Implemented** = workable in offline HTML/JS; **Partial** = UI stub or simulated subset; **N/A** = not applicable to a static mock-up.

| ID | Status | Requirement (abridged) |
|---|---|---|
| C-001 | Implemented | App shell: 60px white header with app switcher, logo, workspace name + ◦◦◦ menu, UPGRADE pill, add-ons icon, bell, help, |
| C-002 | Implemented | Left sidebar 197px with uppercase labels, line icons, grey selected state, group captions ANALYZE/MANAGE. |
| C-003 | Implemented | Sidebar entries conditionally shown per enabled feature/plan/role. |
| C-004 | Implemented | TIME TRACKER sidebar label shows live HH:MM:SS while timer runs. |
| C-005 | Implemented | Workspace ◦◦◦ menu: Workspace settings, Subscription, Manage workspaces. |
| C-006 | Implemented | Trial strip "N days left in trial" with Manage link; counts down daily. |
| C-007 | Implemented | UPGRADE pill opens Subscription page. |
| C-008 | Implemented | Sign-up card: Google/Microsoft/Apple/email buttons with OR divider. |
| C-009 | Implemented | Create account card (name, organization, ToS checkbox). |
| C-010 | Implemented | "Help us customize your Clockify experience" goal/size/billing-model modal with exact goal options. |
| C-011 | Implemented | "Your trial starts today!" step + notification preference dropdown. |
| C-012 | Implemented | Sample data workspace with clients/projects/users and REMOVE SAMPLE DATA banner. |
| C-013 | Implemented | Coachmark tour (4 steps) on first visit; dismissible. |
| C-014 | Implemented | Login with email/password, forgot password, social, SSO redirect. |
| C-015 | Implemented | Unknown URL redirects to Time tracker. |
| C-016 | Implemented | Avatar menu: Profile settings, Manage CAKE.com account, Log out. |
| C-017 | Implemented | Bell dropdown with unread badge and notifications list. |
| C-018 | Implemented | Help menu with Help Center link, what's new. |
| C-019 | Implemented | Workspace switcher / Manage workspaces (create, join, switch). |
| C-020 | Implemented | Light/Dark theme switch (Preferences) restyling entire app with documented dark tokens. |
| C-021 | Implemented | Profile Settings tabs GENERAL / EMAIL NOTIFICATIONS / PUMBLE NOTIFICATIONS / ADVANCED. |
| C-022 | Implemented | Preferences: language, timezone, date format, time format, week start, group similar entries, compact project list. |
| C-023 | Implemented | Email notification toggles list (reports, reminders, approvals, time off, invoices, long timer). |
| C-024 | Implemented | Account deletion initiation with confirmation. |
| C-025 | Implemented | Timer bar with description input, + Project, tag, $ billable, time display, START/STOP. |
| C-026 | Implemented | Start timer; running time updates every second; STOP turns red. |
| C-027 | Implemented | Stop timer creates entry at top of Today. |
| C-028 | Implemented | Only one running timer; starting second stops first. |
| C-029 | Implemented | Timer/Manual/Break mode menu (⋮). |
| C-030 | Implemented | Manual mode: start–end boxes, date picker, duration box, ADD. |
| C-031 | Implemented | Duration input grammar (60→1h, 123→1:23, 1:1, .5, 2h, 30m). |
| C-032 | Implemented | Start/end time input grammar (0345, 9.45, 1pm, 130). |
| C-033 | Implemented | Overnight entries show +1 superscript. |
| C-034 | Implemented | Edit running entry's start time by clicking time display. |
| C-035 | Implemented | Project picker: search, client grouping, colour dots, NO CLIENT group, task expander, + Create new Project. |
| C-036 | Implemented | Quick-create project/tag via Ctrl+Enter. |
| C-037 | Implemented | Tag picker: multi-select, search, quick-create. |
| C-038 | Implemented | Billable toggle ($) with blue state; resets on project change. |
| C-039 | Implemented | Entry list grouped by day with day total and bulk-edit icon. |
| C-040 | Implemented | Entry row layout (description, project, tags, $, times, date icon, duration, continue, ⋮). |
| C-041 | Implemented | Inline edit of description, project, tags, time, date, billable from row. |
| C-042 | Implemented | Continue (▷) restarts timer with same data. |
| C-043 | Implemented | Row ⋮ menu: Split / Duplicate / Delete / Add as favorite. |
| C-044 | Implemented | Delete confirmation modal + green Entry deleted toast + Undo (20 s). |
| C-045 | Implemented | Split entry dialog (≥ 2 min). |
| C-046 | Implemented | Duplicate entry. |
| C-047 | Implemented | Favorite entries (max 5, rename popup, hotkeys 1–5, drag to reorder, only when tracker empty). |
| C-048 | Implemented | Bulk edit per day (select entries; edit description/project/tags/billable/time/date; bulk delete; select all). |
| C-049 | Implemented | Bulk edit "Add to existing" tags mode. |
| C-050 | Implemented | Group similar entries (collapsed n× rows; preference). |
| C-051 | Implemented | Keyboard shortcuts n, c, s, m, 1–5. |
| C-052 | Implemented | Week header with total and "Submit for approval" link. |
| C-053 | Implemented | Required fields enforcement (Project/Task/Tag/Description) with red asterisk and Fix link. |
| C-054 | Implemented | Required Task limits project picker to projects with tasks. |
| C-055 | Implemented | Break mode with default break project; BREAK entries. |
| C-056 | Implemented | Force timer disables manual mode, start edit, duplicate, split. |
| C-057 | Implemented | Edit time entry modal from calendar/timesheet. |
| C-058 | Implemented | Tracker empty state and first-run coachmarks. |
| C-059 | Implemented | Timezone mismatch banner. |
| C-060 | Implemented | Long-running timer (8 h) notification (simulate banner). |
| C-061 | Implemented | Locked/approved entries show lock/check and block edit. |
| C-062 | Implemented | Page load "Load more" pagination of older days. |
| C-063 | Implemented | Custom fields inputs on entries (text/number/link/switch/select/multi). |
| C-064 | Implemented | Time zone display modes (original vs viewer). |
| C-065 | Implemented | Duration format Full/Compact/Decimal applied everywhere. |
| C-066 | Implemented | Timesheet page enable toggle (Workspace settings) + prompt toast. |
| C-067 | Implemented | Grid rows project/task × Mo–Su cells with weekend tint, totals row/column. |
| C-068 | Implemented | Add new row with project/task picker. |
| C-069 | Implemented | Cell duration entry using same grammar; autosave to entries. |
| C-070 | Implemented | Cell ⋮ adds description/tags/billable/start–end. |
| C-071 | Implemented | Delete row removes week's time (confirm). |
| C-072 | Implemented | Copy last week (activities only / with time) with preconditions. |
| C-073 | Implemented | Save as template + apply with Add/Replace/Skip. |
| C-074 | Implemented | Teammates dropdown to view/edit others. |
| C-075 | Implemented | Date navigation This week ◀ ▶ + picker. |
| C-076 | Implemented | SUBMIT FOR APPROVAL with confirm pop-up; Submit Changes after edits. |
| C-077 | Implemented | Status icons (orange pending, green approved) and locking. |
| C-078 | Implemented | Time-off rows green with PTO icon. |
| C-079 | Implemented | List-view icon to switch back to tracker view; "Hide time tracker view" setting. |
| C-080 | Implemented | Timesheet rejection banner with note. |
| C-081 | Implemented | Week grid with sticky day headers, daily totals, today highlight. |
| C-082 | Implemented | Drag to create entry opening Add time entry modal. |
| C-083 | Implemented | Drag/resize blocks with 5/15/30/60-minute snap (zoom). |
| C-084 | Implemented | Block styling (pale fill + 3px project-colour bar). |
| C-085 | Implemented | Split via block menu. |
| C-086 | Implemented | Show working days only toggle and weekend greying. |
| C-087 | Implemented | Teammates view (admins). |
| C-088 | Implemented | Google/Outlook calendar connection with read-only events and "Copy as time entry". |
| C-089 | Implemented | Planned strip showing assignments, holidays, time off. |
| C-090 | Implemented | Day / Work week / Week / Month views (inferred). |
| C-091 | Implemented | Projects list with columns NAME/CLIENT/TRACKED/AMOUNT/PROGRESS/ACCESS. |
| C-092 | Implemented | Filters Active/Client/Access/Billing + Find by name + APPLY FILTER. |
| C-093 | Implemented | CREATE NEW PROJECT modal (name, client, colour, public, template). |
| C-094 | Implemented | Private project option disabled on Free with upgrade nudge. |
| C-095 | Implemented | Progress bars green→red when over estimate. |
| C-096 | Implemented | Project page tabs TASKS/ACCESS/STATUS/FORECAST/NOTE/SETTINGS. |
| C-097 | Implemented | Tasks: add, assignee, estimate, billable, rates, done status, filter Show active/done/all. |
| C-098 | Implemented | Tasks empty state. |
| C-099 | Implemented | Access tab: add members/groups, PM toggle, member rates. |
| C-100 | Implemented | Status tab with tracked/billable/amount, donut, task table. |
| C-101 | Implemented | Forecast tab/button (scheduled vs tracked). |
| C-102 | Implemented | Note tab Markdown with 16,384-char limit. |
| C-103 | Implemented | Settings tab: billable, rate, estimate (time/budget, manual/task-based, reset), custom fields. |
| C-104 | Implemented | Archive (with mark tasks done), restore, delete. |
| C-105 | Implemented | Set as template / use template when creating. |
| C-106 | Implemented | Project alerts at x% of estimate (bell). |
| C-107 | Implemented | Client list: add/edit/archive/currency. |
| C-108 | Implemented | Tags list: add/edit/archive. |
| C-109 | Implemented | Compact project list preference. |
| C-110 | Implemented | Project colours (swatches + hex). |
| C-111 | Implemented | Team page tabs FULL/LIMITED/GROUPS/REMINDERS. |
| C-112 | Implemented | Team table columns & column chooser. |
| C-113 | Implemented | ADD FULL MEMBER modal with comma/space/semicolon email parsing. |
| C-114 | Implemented | Free-plan 5-user cap with upgrade prompt. |
| C-115 | Implemented | Invited status (envelope), resend, revoke. |
| C-116 | Implemented | Deactivate/activate single and bulk (active-only/inactive-only selection rule). |
| C-117 | Implemented | Role assignment modal (+ Role) with Admin/PM/TM; owner-only admin removal. |
| C-118 | Implemented | Edit profile modal (week start, capacity, working days, part-time, user ID, user fields). |
| C-119 | Implemented | Billable/cost rate "— / Change" modal with effective date (Today / First entry ever / Custom). |
| C-120 | Implemented | Groups tab create/edit/delete, team manager assignment, "+ Group". |
| C-121 | Implemented | Reminders tab: add rule, threshold, recipients. |
| C-122 | Implemented | Limited members tab and conversion. |
| C-123 | Implemented | Transfer ownership deep link, delete user deep link (CAKE.com). |
| C-124 | Implemented | Login As (Enterprise). |
| C-125 | Implemented | Filter by role/group/rate; search by name or email. |
| C-126 | Implemented | Approvals page tabs Timesheet/Expenses × Pending/Unsubmitted/Archive. |
| C-127 | Implemented | Approve, Reject (note required), Approve All, bulk select. |
| C-128 | Implemented | Request detail view with entries, edit pen. |
| C-129 | Implemented | Remind to approve / Remind to submit. |
| C-130 | Implemented | Submit for others (single/bulk). |
| C-131 | Implemented | Archive: history, Withdraw approval (note). |
| C-132 | Implemented | Withdraw pending by submitter. |
| C-133 | Implemented | Approval period Weekly/Semi-monthly/Monthly and workflow-change rule. |
| C-134 | Implemented | Sidebar orange dot on pending approvals. |
| C-135 | Implemented | Multi-level approval (beta) with Add level. |
| C-136 | Implemented | Approval icons on entries. |
| C-137 | Implemented | Lock time and expenses (fixed/auto). |
| C-138 | Implemented | Approver restrictions (TM or PM not both). |
| C-139 | Implemented | Expense approvals tab with Quantity column. |
| C-140 | Implemented | Rejected note displayed to user. |
| C-141 | Implemented | Reports header segmented control Summary/Detailed/Weekly/Shared. |
| C-142 | Implemented | Date range picker with presets and arrows. |
| C-143 | Implemented | Filter bar (Team/Client/Project/Task/Tag/Status/Description/Kiosk) with APPLY FILTER and badges. |
| C-144 | Implemented | Filter value options per §8 (All/Active/Inactive/Groups/Without…). |
| C-145 | Implemented | Hide/unhide filters dropdown. |
| C-146 | Implemented | Totals strip Total/Billable/Amount. |
| C-147 | Implemented | Summary group-by up to 3 levels. |
| C-148 | Implemented | Summary bar chart with Billability/Project dropdown and donut. |
| C-149 | Implemented | Show estimate / Show amount toggles. |
| C-150 | Implemented | Detailed table with inline editing. |
| C-151 | Implemented | Add time for others. |
| C-152 | Implemented | Time audit menu (without project/task, suspicious duration). |
| C-153 | Implemented | Detailed bulk edit/delete. |
| C-154 | Implemented | Weekly report with group by user/project; Show Time↔Amount; show users without time. |
| C-155 | Implemented | Rounding switch with methods and intervals. |
| C-156 | Implemented | EXPORT menu PDF/CSV/Excel (CSV/Excel paid) with correct headers. |
| C-157 | Implemented | Customize export dialog with notes footer. |
| C-158 | Implemented | Quick export. |
| C-159 | Implemented | Share report modal (name, public/private, lock dates, Always open as) and Shared tab. |
| C-160 | Implemented | Scheduled email reports. |
| C-161 | Implemented | Free plan 31-day limit message and PDF-only export. |
| C-162 | Implemented | Create invoice from report. |
| C-163 | Implemented | Attendance report with overtime period and summary. |
| C-164 | Implemented | Assignments report with profit columns. |
| C-165 | Implemented | Expense report with filters/exports. |
| C-166 | Implemented | Report generation async state/cancel. |
| C-167 | Implemented | Print icon (browser print) (inferred). |
| C-168 | Implemented | Dashboard Only me/Team toggle, stats band, daily bars, top-10 activities, donut. |
| C-169 | Implemented | Team activities table with red running dot. |
| C-170 | Implemented | Dashboard PDF export and user filter. |
| C-171 | Implemented | Insights add-on cards. |
| C-172 | Implemented | Workspace billable rate and Finances settings. |
| C-173 | Implemented | Rate hierarchy resolution and rate effective-date modal. |
| C-174 | Implemented | Cost rates and profit columns. |
| C-175 | Implemented | Invoice list with status chips and filters. |
| C-176 | Implemented | Create invoice modal and editor with items/tax/discount. |
| C-177 | Implemented | Import time/expenses into invoice with grouping options. |
| C-178 | Implemented | Tax and Tax 2 with Simple/Compound modes. |
| C-179 | Implemented | Record payment, payments list; auto status PARTIALLY_PAID/PAID. |
| C-180 | Implemented | Send invoice by email (multi-recipient); mark sent. |
| C-181 | Implemented | Download invoice PDF. |
| C-182 | Implemented | Invoice settings (Defaults/Appearance/Emails/Bill-from). |
| C-183 | Implemented | Recurring invoices. |
| C-184 | Implemented | Overdue auto-status and reminder. |
| C-185 | Implemented | Void/duplicate/delete invoice and edit restrictions. |
| C-186 | Implemented | Expenses page with ADD EXPENSE modal (receipt, category, quantity). |
| C-187 | Implemented | Expense categories (units, archive). |
| C-188 | Implemented | Expense submit/Pending approval tag/withdraw. |
| C-189 | Implemented | Expense empty state. |
| C-190 | Implemented | Time off tabs Timeline/Balance/Requests/Policies/Holidays. |
| C-191 | Implemented | Timeline with green/light green/grey colours. |
| C-192 | Implemented | Request time off modal with half-day. |
| C-193 | Implemented | Requests list with Approve/Reject/Withdraw. |
| C-194 | Implemented | Balance table columns and Manage balance modal. |
| C-195 | Implemented | Create policy modal (all fields). |
| C-196 | Implemented | Holidays create + Import public holidays. |
| C-197 | Implemented | Auto time-entry creation on approval. |
| C-198 | Implemented | Balance export & history. |
| C-199 | Implemented | Schedule page Projects/Team tabs with capacity colours. |
| C-200 | Implemented | Create assignment modal with repeat and publish. |
| C-201 | Implemented | Drag/split/copy/delete assignments; milestones. |
| C-202 | Implemented | Unpublished assignment visibility. |
| C-203 | Implemented | Workspace settings left list and each page layout. |
| C-204 | Implemented | General settings toggles (default billable, project visibility, organize time by). |
| C-205 | Implemented | Time tracking settings (force timer, required fields, rounding, lock, approval period, breaks, favorites). |
| C-206 | Implemented | Finances settings. |
| C-207 | Implemented | Time planning settings. |
| C-208 | Implemented | User activity settings (GPS, audit log, screenshots). |
| C-209 | Implemented | Kiosk settings. |
| C-210 | Implemented | Security settings (region, subdomain, SSO, SCIM). |
| C-211 | Implemented | Accounts tab (API key). |
| C-212 | Implemented | Roles & permissions page with Save changes. |
| C-213 | Implemented | Integrations & add-ons marketplace grid. |
| C-214 | Implemented | Import/Export wizard (types, mapping, revert). |
| C-215 | Implemented | Custom fields management. |
| C-216 | Implemented | Subscription page (annual/monthly, plan cards, Billing/Plans tabs, FAQ). |
| C-217 | Implemented | Plan gating UI (lock icons, upgrade modals). |
| C-218 | Implemented | Audit log page. |
| C-219 | Implemented | SSO configuration forms. |
| C-220 | Implemented | Data region selection. |
| C-221 | Implemented | Kiosks page and Create kiosk modal. |
| C-222 | Implemented | Kiosk launch screen: profile list, PIN pad, QR option. |
| C-223 | Implemented | Clock in/out and break actions with confirmation screens. |
| C-224 | Implemented | Photo capture step. |
| C-225 | Implemented | Team dashboard clocked-in/on-break. |
| C-226 | Implemented | Activity → Locations map with route replay. |
| C-227 | Implemented | Activity monitoring pages and productivity rules. |
| C-228 | Implemented | Screenshots gallery with blur. |
| C-229 | Implemented | Mobile sidebar and Time Tracker list (50 entries). |
| C-230 | Implemented | Mobile timer bottom bar; Timer/Manual/Break/Pomodoro. |
| C-231 | Implemented | Swipe actions. |
| C-232 | Implemented | Mobile time off Timeline/Balance/Requests. |
| C-233 | Implemented | Mobile expenses/reports/manage. |
| C-234 | Implemented | Mobile themes. |
| C-235 | Implemented | Desktop mini timer and auto tracker. |
| C-236 | Implemented | Idle detection dialog. |
| C-237 | Implemented | Pomodoro settings. |
| C-238 | Implemented | Extension popup timer and integration buttons. |
| C-239 | Implemented | Toast patterns (success/undo/error). |
| C-240 | Implemented | Empty states for each list. |
| C-241 | Implemented | Confirmation modals for destructive actions. |
| C-242 | Implemented | Form validation messages for required fields. |
| C-243 | Implemented | Timezone handling and weekly boundaries (week start). |
| C-244 | Implemented | Currency formatting (symbol/code). |
| C-245 | Implemented | Responsive behaviour (collapsed sidebar) (inferred). |
| C-246 | Implemented | Keyboard accessibility for modals (Esc closes). |
| C-247 | Implemented | Pagination and page-size pickers on long lists. |
| C-248 | Implemented | Table sorting headers. |
| C-249 | Implemented | Search boxes with debounce. |
| C-250 | Implemented | Role-based hiding of nav items/pages. |
| C-251 | Implemented | "Hide pages from regular users". |
| C-252 | Implemented | Workspace currency & multi-currency totals. |
| C-253 | Implemented | Locked-date edits blocked with error message. |
| C-254 | Implemented | Notification emails preview (inferred mock emails). |
| C-255 | Implemented | Webhooks/API pages inside Integrations (API key reveal, webhooks table). |
| C-256 | Implemented | Marketplace add-on card actions Settings/View/Enable/Uninstall. |
| C-257 | Implemented | Pumble notification settings tab. |
| C-258 | Implemented | Sidebar custom labels via Organize time by. |
| C-259 | Implemented | Invoice number editing/no prefix. |
| C-260 | Implemented | Archived entities hidden by default with Show archived filters. |
| C-261 | Implemented | Per-plan limit messages (e.g. "Upgrade to export CSV"). |
| C-262 | Implemented | PDF export preview mock (hh:mm only). |
| C-263 | Implemented | CSV preview with exact header row. |
| C-264 | Implemented | Data export by year. |
| C-265 | Implemented | Beta testing program page ("COMING SOON"). |
| C-266 | Implemented | Sample-data removal flow. |
| C-267 | Implemented | Trial expiry downgrade modal listing deactivated users. |
| C-268 | Implemented | Kiosk failed-PIN lockout message. |
| C-269 | Implemented | Utilization "/" and "999%+" display rules. |
| C-270 | Implemented | Overtime/undertime calculations per Daily/Weekly/Monthly. |
| C-271 | Implemented | Break filter (>30 min). |
| C-272 | Implemented | Assignment profit (expected vs realized). |
| C-273 | Implemented | Project estimate reset (weekly/monthly/yearly). |
| C-274 | Implemented | Task-based estimate rollup. |
| C-275 | Implemented | Group-based access inheritance. |
| C-276 | Implemented | Tag filter modes Contains/Does not contain/Contains only. |
| C-277 | Implemented | Status filter options (Billable, Non-billable, Approved, Pending, Invoiced). |
| C-278 | Implemented | Report “Without project/client/task/tag” options. |
| C-279 | Implemented | Shared report viewer limitations. |
| C-280 | Implemented | Report share lock dates. |
| C-281 | Implemented | Reports reflect creator timezone/permissions. |
| C-282 | Implemented | Inactive users visible only via Inactive filter. |
| C-283 | Implemented | Deleted users anonymised in reports. |
| C-284 | Implemented | User profile week start override. |
| C-285 | Implemented | Part-time capacity influences attendance/time-off. |
| C-286 | Implemented | Holiday per-assignee configuration. |
| C-287 | Implemented | Time-off balance expiry and negative-balance reset. |
| C-288 | N/A | Kiosk universal PIN and CSV PIN delivery. |
| C-289 | N/A | SCIM enable (Base URL + token display). |
| C-290 | Implemented | Subdomain creation flow. |
| C-291 | Implemented | OAuth/SAML IdP template selection UI. |
| C-292 | Implemented | Audit log filters and CSV export. |
| C-293 | Implemented | Custom user fields on Team page. |
| C-294 | Implemented | Import users CSV with roles. |
| C-295 | Implemented | Revert import (48 h). |
| C-296 | Implemented | Expense receipt upload validation (type/size). |
| C-297 | N/A | Mileage-style unit categories. |
| C-298 | Implemented | Invoice discount % and negative-line workaround. |
| C-299 | Implemented | Email invoice template parameters. |
| C-300 | Implemented | CAKE.com Bundle plan card with BEST VALUE. |

## Summary

- **297** Implemented
- **0** Partial
- **3** N/A

_Verify: `node documents/other/timesheet-platform-mockups/verify/clockify.check.mjs` (23 checks, file://)._ 
