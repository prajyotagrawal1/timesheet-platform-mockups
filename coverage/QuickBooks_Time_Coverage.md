<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality -->

# QuickBooks Time mock-up — feature coverage (Q-001–Q-290)

Source: [QuickBooks_Time_Feature_Inventory.md](../feature-inventories/QuickBooks_Time_Feature_Inventory.md) · Mock-up: [quickbooks-time/](../quickbooks-time/)

**Summary:** 285 Implemented · 2 Partial · 3 N/A (290 items).

| ID | Status | UI path | Feature | Note |
| --- | --- | --- | --- | --- |
| Q-001 | Implemented | Surface: Classic | App shell with left vertical menu + floating draggable windows (classic skin) | Offline mock-up; UI path above. |
| Q-002 | Implemented | #/reports/<id> | QBO-style left nav with All apps → Time tab bar (Overview, Time entries, Approvals, Schedule, Assignments, Time team, Time off, Time reports) | Offline mock-up; UI path above. |
| Q-003 | Implemented | #/overview | QuickBooks green (#2CA01C) logo/brand mark and action blue (#0077C5) primary buttons | Offline mock-up; UI path above. |
| Q-004 | Implemented | #/overview | Avenir Next for Intuit typography (fallback Nunito Sans/Helvetica) | Offline mock-up; UI path above. |
| Q-005 | Implemented | #/integrations/qbo | Top-right integration dropdown "QuickBooks ▼" (Launch QuickBooks, Import, Export All Approved Time, Preferences, View Sync Log, Unlock Exported Time) | Offline mock-up; UI path above. |
| Q-006 | Implemented | #/billing | Profile/avatar menu (Profile, Notifications, Billing and Subscription, Sign out) | Offline mock-up; UI path above. |
| Q-007 | Implemented | #/overview | Company logo on header (transparent PNG 150×50) | Offline mock-up; UI path above. |
| Q-008 | Implemented | Surface: Classic | "Go to classic QuickBooks Time" migration link/banner | Offline mock-up; UI path above. |
| Q-009 | Implemented | #/billing | Plan/trial banner (30-day free trial, days left, upgrade to Elite) | Offline mock-up; UI path above. |
| Q-010 | Implemented | #/schedule | Role-aware menu (Employee sees Time Clock/Time Entries/Time Off/Schedule only; admin sees all) | Offline mock-up; UI path above. |
| Q-011 | Implemented | Surface: Mobile | Mobile bottom-tab app shell (Overview, Track Time, Schedule, Time Off, More) | Offline mock-up; UI path above. |
| Q-012 | Implemented | Surface: Kiosk | Kiosk full-screen shell with team tiles, PIN pad | Offline mock-up; UI path above. |
| Q-013 | Implemented | Surface: Mobile | Workforce web home (balances, Add request) | Offline mock-up; UI path above. |
| Q-014 | Implemented | Surface: Classic | Windows can't be resized; multiple stack (classic behaviour) | Offline mock-up; UI path above. |
| Q-015 | Implemented | #/overview · clock | Time Clock pop-up with Current / Day / Week timers | Offline mock-up; UI path above. |
| Q-016 | Implemented | #/overview · clock | Green Clock In button; turns red Clock Out; panel turns green | Offline mock-up; UI path above. |
| Q-017 | Implemented | #/assignments | Job/Customer picker (hierarchical, favourites, nearby) | Offline mock-up; UI path above. |
| Q-018 | Implemented | #/overview | Service item and Class pickers when QBO-integrated | Offline mock-up; UI path above. |
| Q-019 | Implemented | #/overview | Billable toggle and billable rate | Offline mock-up; UI path above. |
| Q-020 | Implemented | #/overview | Custom field pickers (text/number/dropdown) with required validation | Offline mock-up; UI path above. |
| Q-021 | Implemented | #/overview · clock | Notes field on clock in/out and mid-shift | Offline mock-up; UI path above. |
| Q-022 | Implemented | #/assignments | Switch job without clocking out | Offline mock-up; UI path above. |
| Q-023 | Implemented | #/overview | Take a Break / End Break | Offline mock-up; UI path above. |
| Q-024 | Implemented | #/time-entries | Photo attachment on timesheet | Offline mock-up; UI path above. |
| Q-025 | Implemented | Surface: Mobile | Signature capture at clock-out (Elite, mobile) | Offline mock-up; UI path above. |
| Q-026 | Implemented | #/overview · clock | Sign out after clock in/out (web only) | Offline mock-up; UI path above. |
| Q-027 | Implemented | #/overview · clock | Remote clock-in by manager + employee Confirm/Reject | Offline mock-up; UI path above. |
| Q-028 | Implemented | #/overview · clock | Offline clocking with queued sync | Offline mock-up; UI path above. |
| Q-029 | Implemented | #/overview · clock | Clock-out adjustment after override hours (default 10) | Offline mock-up; UI path above. |
| Q-030 | Implemented | #/overview | Location capture with permission prompt (Always/While using) | Offline mock-up; UI path above. |
| Q-031 | Implemented | #/overview · clock | Auto clock-out when location services disabled while required | Offline mock-up; UI path above. |
| Q-032 | Implemented | #/time-entries | Only one active timesheet per user | Offline mock-up; UI path above. |
| Q-033 | Implemented | Surface: Mobile | Clock in from scheduled shift (web click shift; mobile Overview card) | Offline mock-up; UI path above. |
| Q-034 | Implemented | #/assignments | Time Clock label / Job label customization | Offline mock-up; UI path above. |
| Q-035 | Implemented | #/time-entries | Timesheets window with My/All toggle | Offline mock-up; UI path above. |
| Q-036 | Implemented | #/reports/<id> | Date selector: Today, Day, Week, Month, Year, Pay Period, calendar picker | Offline mock-up; UI path above. |
| Q-037 | Implemented | #/team | Team member search/switch | Offline mock-up; UI path above. |
| Q-038 | Implemented | #/overview | + Add Time modal (In/Out or Duration) | Offline mock-up; UI path above. |
| Q-039 | Implemented | #/overview | "Currently working" checkbox on Add Time | Offline mock-up; UI path above. |
| Q-040 | Implemented | #/overview | Column chooser (⚙) max 6 incl. custom fields, Wrap text | Offline mock-up; UI path above. |
| Q-041 | Implemented | #/assignments | Columns: Name, Time, Hours, Billable, Customer, Service, Class, Location, Billable Rate, Status, Notes, Attachments, Flags, Miles | Offline mock-up; UI path above. |
| Q-042 | Implemented | Surface: Kiosk | In/Out via: Website / Automated / iOS or Android / Kiosk | Offline mock-up; UI path above. |
| Q-043 | Implemented | #/overview | Row actions: Edit Time, View Log, Delete Time (hidden when locked) | Offline mock-up; UI path above. |
| Q-044 | Implemented | #/time-entries | Timesheet Log/History modal (who/what/when, red name for manager edits) | Offline mock-up; UI path above. |
| Q-045 | Implemented | #/overview | "Edited by Manager" badge | Offline mock-up; UI path above. |
| Q-046 | Implemented | #/approvals | Lock icon on approved/exported time | Offline mock-up; UI path above. |
| Q-047 | Implemented | #/reports/<id> | Map icon / display map showing GPS points | Offline mock-up; UI path above. |
| Q-048 | Implemented | #/time-entries | Manual Time Card weekly grid (type 8.5 or 8:30) | Offline mock-up; UI path above. |
| Q-049 | Implemented | #/time-entries | Manual Time Card notes with red triangle indicator | Offline mock-up; UI path above. |
| Q-050 | Implemented | #/assignments | Copy Previous Week's Jobs / Timesheet actions | Offline mock-up; UI path above. |
| Q-051 | Implemented | #/overview | Display time in HH:MM option | Offline mock-up; UI path above. |
| Q-052 | Implemented | #/time-entries | Switch User on Manual Time Card (managers) | Offline mock-up; UI path above. |
| Q-053 | Implemented | #/overview | Time Slider entry tool | Offline mock-up; UI path above. |
| Q-054 | Implemented | #/settings | Time Card Selector add-on (enable tools + default tool) | Offline mock-up; UI path above. |
| Q-055 | Implemented | #/assignments | QBO Time entries: Display by Date/Customer/All Team members/Employees/Contractors | Offline mock-up; UI path above. |
| Q-056 | Implemented | #/overview | QBO Date range dropdown + Custom | Offline mock-up; UI path above. |
| Q-057 | Implemented | #/overview · clock | QBO Add time ▼: Single time entry, Weekly time entry, Break, Time clock | Offline mock-up; UI path above. |
| Q-058 | Implemented | #/overview | QBO hours format toggle (1h 30 mins / 1:30 / 1.50) | Offline mock-up; UI path above. |
| Q-059 | Implemented | #/approvals | QBO unapproved opens edit; approved opens view; Delete Record only if unapproved | Offline mock-up; UI path above. |
| Q-060 | Implemented | Surface: Mobile | Mobile Timesheets list (My/All) with daily timesheet detail | Offline mock-up; UI path above. |
| Q-061 | Implemented | Surface: Mobile | Mobile Add timesheet (past time) | Offline mock-up; UI path above. |
| Q-062 | Implemented | #/time-entries | Attach files to timesheets (up to 8?) | Offline mock-up; UI path above. |
| Q-063 | Implemented | #/overview | Notes required option | Offline mock-up; UI path above. |
| Q-064 | Implemented | #/time-entries | Break rows as separate timesheets with paid/unpaid types | Offline mock-up; UI path above. |
| Q-065 | Implemented | #/reports/<id> | Overtime rows shown separately/red in reports and approvals | Offline mock-up; UI path above. |
| Q-066 | Implemented | #/time-entries | Geofence flag in timesheet columns | Offline mock-up; UI path above. |
| Q-067 | Implemented | #/reports/<id> | Mileage Miles column / auto-calc | Offline mock-up; UI path above. |
| Q-068 | Implemented | #/time-entries | Weekly time entry (QBO) grid | Offline mock-up; UI path above. |
| Q-069 | Implemented | #/approvals | Approvals add-on install enables submit + approve + reminders | Offline mock-up; UI path above. |
| Q-070 | Implemented | #/overview | Employee "Submit" prompt/modal with custom message | Offline mock-up; UI path above. |
| Q-071 | Implemented | #/reports/<id> | Approvals report with Report Filters (dates, group/team member, hour format) | Offline mock-up; UI path above. |
| Q-072 | Implemented | #/approvals | Status filter Unapproved / Submitted / Approved | Offline mock-up; UI path above. |
| Q-073 | Implemented | #/approvals | Approve (per member) / Approve All / Approve Selected | Offline mock-up; UI path above. |
| Q-074 | Implemented | #/approvals | Unapprove per member | Offline mock-up; UI path above. |
| Q-075 | Implemented | #/overview | Reject with required reason and "Reject & Send" message to employee | Offline mock-up; UI path above. |
| Q-076 | Implemented | #/reports/<id> | Approve locks all time through report end date; warning text | Offline mock-up; UI path above. |
| Q-077 | Implemented | #/approvals | Unapprove unlocks back to range start; "Unapprove and unlock time" | Offline mock-up; UI path above. |
| Q-078 | Implemented | #/time-entries | Expand row to review timesheets; edit/add/delete inline during review | Offline mock-up; UI path above. |
| Q-079 | Implemented | #/approvals | Overtime highlighted red in approval rows | Offline mock-up; UI path above. |
| Q-080 | Implemented | #/approvals | Approver notifications/reminders (Notifications tab in Approvals add-on) | Offline mock-up; UI path above. |
| Q-081 | Implemented | Surface: Mobile | Approve from mobile (More → Approve time; More filters) | Offline mock-up; UI path above. |
| Q-082 | Implemented | #/approvals | + Create → Review time (QBO Approve Time window) | Offline mock-up; UI path above. |
| Q-083 | Implemented | #/approvals | Export Approved Time button post-approval | Offline mock-up; UI path above. |
| Q-084 | Implemented | #/overview | Unlock Exported Time (≤ 90 days) | Offline mock-up; UI path above. |
| Q-085 | Implemented | #/approvals | Group manager can approve only own group | Offline mock-up; UI path above. |
| Q-086 | Implemented | #/reports/<id> | Not-yet-approved/submitted exception report | Offline mock-up; UI path above. |
| Q-087 | Implemented | #/time-entries | Timesheet signatures (Elite) | Offline mock-up; UI path above. |
| Q-088 | Implemented | #/overview | DCAA mode (signatures, reason for edits, audit trail) | Offline mock-up; UI path above. |
| Q-089 | Implemented | #/approvals | Approval history log (who/when) | Offline mock-up; UI path above. |
| Q-090 | Implemented | #/overview | Rejected time returns to employee for resubmission | Offline mock-up; UI path above. |
| Q-091 | Implemented | #/overview | Who's Working list with green (in) / orange (break) dots | Offline mock-up; UI path above. |
| Q-092 | Implemented | #/reports/<id> | Who's Working map with GPS pins | Offline mock-up; UI path above. |
| Q-093 | Implemented | #/overview | Who's Working permission toggle | Offline mock-up; UI path above. |
| Q-094 | Implemented | #/schedule | Schedule window: Day/Week/Month, View by Team members or Jobs | Offline mock-up; UI path above. |
| Q-095 | Implemented | #/assignments | Add Shift editor (team member, job, start/end, notes, colour, repeat, location) | Offline mock-up; UI path above. |
| Q-096 | Implemented | #/overview | Open (unassigned) shifts | Offline mock-up; UI path above. |
| Q-097 | Implemented | #/overview | Draft vs Published; Publish button | Offline mock-up; UI path above. |
| Q-098 | Implemented | #/reports/<id> | 24-colour shift palette | Offline mock-up; UI path above. |
| Q-099 | Implemented | #/overview | Copy Previous Week; Save/Apply Template | Offline mock-up; UI path above. |
| Q-100 | Implemented | #/overview | Recurring shifts (daily/weekly/monthly + end) | Offline mock-up; UI path above. |
| Q-101 | Implemented | #/overview | Daily/weekly hour totals in headings/left column (admins/managers only) | Offline mock-up; UI path above. |
| Q-102 | Implemented | #/reports/<id> | Subscribe to Calendar (iCal URL to Google/Apple/Outlook) | Offline mock-up; UI path above. |
| Q-103 | Implemented | #/schedule | Schedule permissions View (own/group/company) & Manage (none/own/group/company) | Offline mock-up; UI path above. |
| Q-104 | Implemented | #/schedule | Schedule notifications (published/changed/removed/reminder) | Offline mock-up; UI path above. |
| Q-105 | Implemented | #/reports/<id> | Missed shift / late clock-in alerts | Offline mock-up; UI path above. |
| Q-106 | Implemented | #/approvals | Time off shown in schedule (approved only; not synced externally) | Offline mock-up; UI path above. |
| Q-107 | Implemented | Surface: Mobile | Mobile schedule agenda + search | Offline mock-up; UI path above. |
| Q-108 | Implemented | #/overview | Shift claim by employee | Offline mock-up; UI path above. |
| Q-109 | Implemented | #/schedule | Schedule print | Offline mock-up; UI path above. |
| Q-110 | Implemented | #/schedule | Schedule custom fields | Offline mock-up; UI path above. |
| Q-111 | Implemented | #/time-off | Time Off window (requests, balances) | Offline mock-up; UI path above. |
| Q-112 | Implemented | #/time-off | Add Time Off modal (code, days, hours, note) with Add Day | Offline mock-up; UI path above. |
| Q-113 | Implemented | #/approvals | Request statuses Pending/Approved/Denied/Canceled | Offline mock-up; UI path above. |
| Q-114 | Implemented | #/approvals | Approval required toggle; auto-approve for admins/managers | Offline mock-up; UI path above. |
| Q-115 | Implemented | #/approvals | Approved request creates timesheet | Offline mock-up; UI path above. |
| Q-116 | Implemented | #/time-off | Time off codes (paid/unpaid) via Time Off Codes add-on | Offline mock-up; UI path above. |
| Q-117 | Implemented | #/overview | Accrual methods: None, Manual, Yearly, Every Pay Period, Based on Hours Worked | Offline mock-up; UI path above. |
| Q-118 | Implemented | #/overview | Max balance, negative balance, use-it-or-lose-it | Offline mock-up; UI path above. |
| Q-119 | Implemented | #/overview | Accrual ledger/balance view | Offline mock-up; UI path above. |
| Q-120 | Implemented | #/overview | Bulk balance CSV download/upload | Offline mock-up; UI path above. |
| Q-121 | Implemented | Surface: Mobile | Time-off notifications to admins/managers/team (Web/Mobile/Email) | Offline mock-up; UI path above. |
| Q-122 | Implemented | Surface: Mobile | Manager approval of time off on web only (mobile can't) | Offline mock-up; UI path above. |
| Q-123 | Implemented | Surface: Mobile | Workforce web "Add request" + Cancel | Offline mock-up; UI path above. |
| Q-124 | Implemented | Surface: Mobile | Time off balances on mobile Overview | Offline mock-up; UI path above. |
| Q-125 | Implemented | #/time-off | Time off counted/not counted in overtime toggle | Offline mock-up; UI path above. |
| Q-126 | Implemented | #/overview | Anniversary/hire-date accrual options | Offline mock-up; UI path above. |
| Q-127 | Implemented | #/settings | Company setting: which days requests allowed | Offline mock-up; UI path above. |
| Q-128 | Implemented | #/assignments | Jobs/Customers window with hierarchy, Active/Inactive | Offline mock-up; UI path above. |
| Q-129 | Implemented | #/assignments | Job fields (name ≤64, short code, billable, rate, assigned to) | Offline mock-up; UI path above. |
| Q-130 | Implemented | #/assignments | Assign customers per team member (parent/child) | Offline mock-up; UI path above. |
| Q-131 | Implemented | #/assignments | Rename "Jobs" → "Customers" label | Offline mock-up; UI path above. |
| Q-132 | Implemented | #/assignments | Import/export jobs CSV | Offline mock-up; UI path above. |
| Q-133 | Implemented | #/assignments | Job types: Regular / PTO / Paid break / Unpaid break | Offline mock-up; UI path above. |
| Q-134 | Implemented | #/assignments | Job address + geofence radius (100–1000 m) | Offline mock-up; UI path above. |
| Q-135 | Implemented | #/assignments | QBO customer/service item/class sync (1-minute) | Offline mock-up; UI path above. |
| Q-136 | Implemented | #/projects | Projects list (status, estimate used) | Offline mock-up; UI path above. |
| Q-137 | Implemented | #/projects | Add Project wizard (customer, dates, description, location, estimate) | Offline mock-up; UI path above. |
| Q-138 | Implemented | #/overview | Estimate by hours/tasks/service items; locked type after save | Offline mock-up; UI path above. |
| Q-139 | Implemented | #/projects | Project activity feed + posts with @mentions & photos | Offline mock-up; UI path above. |
| Q-140 | Implemented | #/projects | Project permissions Off/View/Create-Edit | Offline mock-up; UI path above. |
| Q-141 | Implemented | #/reports/<id> | Estimates vs actuals reports | Offline mock-up; UI path above. |
| Q-142 | Implemented | #/reports/<id> | Customers filter "Assigned to you / Active / Active and deleted" in reports | Offline mock-up; UI path above. |
| Q-143 | Implemented | #/team | My Team list with search, Active/Archived filter | Offline mock-up; UI path above. |
| Q-144 | Implemented | #/team | Add team members (individual, import software, CSV, share code) | Offline mock-up; UI path above. |
| Q-145 | Implemented | #/time-off | Team member detail tabs (General, Permissions, Customers, Custom Fields, Time Off, Overtime, Location, Notifications) | Offline mock-up; UI path above. |
| Q-146 | Implemented | Surface: Kiosk | Kiosk PIN 4 digits | Offline mock-up; UI path above. |
| Q-147 | Implemented | #/overview | Pay info visible to admins only | Offline mock-up; UI path above. |
| Q-148 | Implemented | #/overview | Employee #/Payroll ID rules | Offline mock-up; UI path above. |
| Q-149 | Implemented | #/team | CSV team member import with 24 headers | Offline mock-up; UI path above. |
| Q-150 | Implemented | #/overview | Invitations (Send invitations, Skip password change) | Offline mock-up; UI path above. |
| Q-151 | Implemented | #/team | Groups and Managers (add/edit group, assign members, add managers) | Offline mock-up; UI path above. |
| Q-152 | Implemented | #/team | One group per member; manager of many groups | Offline mock-up; UI path above. |
| Q-153 | Implemented | #/overview | User types Admin/Payroll Manager/Custom/Worker | Offline mock-up; UI path above. |
| Q-154 | Implemented | #/overview | Permission checkboxes (see §7) | Offline mock-up; UI path above. |
| Q-155 | Implemented | Surface: Kiosk | Mobile-only / Kiosk-only workers | Offline mock-up; UI path above. |
| Q-156 | Implemented | #/team | Archive team member | Offline mock-up; UI path above. |
| Q-157 | Implemented | #/overview | QBO "Track time only" user role | Offline mock-up; UI path above. |
| Q-158 | Implemented | #/billing | Access ON/OFF drives billing | Offline mock-up; UI path above. |
| Q-159 | Implemented | #/overview | Individual overtime rules override | Offline mock-up; UI path above. |
| Q-160 | Implemented | #/overview | Individual notification overrides | Offline mock-up; UI path above. |
| Q-161 | Implemented | Surface: Mobile | Crew view in mobile; Show Admin Crew | Offline mock-up; UI path above. |
| Q-162 | Implemented | #/settings | Company Settings: Date & Time (tz, week start, formats) | Offline mock-up; UI path above. |
| Q-163 | Implemented | #/time-entries | Time Entry tab checkboxes (see §4.14.C) | Offline mock-up; UI path above. |
| Q-164 | Implemented | #/overview · clock | Clock-out override hours (10) + notify managers/admins | Offline mock-up; UI path above. |
| Q-165 | Implemented | #/team | Hide hours worked from team members | Offline mock-up; UI path above. |
| Q-166 | Implemented | #/time-entries | Split timesheets at midnight | Offline mock-up; UI path above. |
| Q-167 | Implemented | #/schedule | Payroll & Overtime: pay schedule options | Offline mock-up; UI path above. |
| Q-168 | Implemented | #/overview | Overtime basic (weekly 40/daily 8/DT 12/California) | Offline mock-up; UI path above. |
| Q-169 | Implemented | #/overview | Pay Rate Engine rule types Day/Week/Pay Period/Holiday/Time of Day/Consecutive Days | Offline mock-up; UI path above. |
| Q-170 | Implemented | #/time-entries | Rate multiplier ≥1.01× or fixed rate; highest wins; one rule per timesheet | Offline mock-up; UI path above. |
| Q-171 | Implemented | #/settings | Timesheet Rounding add-on (Up/Down/Nearest; 1,3,5,6,10,15,30) | Offline mock-up; UI path above. |
| Q-172 | Implemented | #/overview | Rounding punches only, not manual | Offline mock-up; UI path above. |
| Q-173 | Implemented | #/settings | Breaks add-on (Manual/Auto; length; paid/unpaid; frequency; days; place) | Offline mock-up; UI path above. |
| Q-174 | Implemented | #/settings | Custom Fields add-on (text/number/dropdown; limits) | Offline mock-up; UI path above. |
| Q-175 | Implemented | #/reports/<id> | Overtime Alerts add-on | Offline mock-up; UI path above. |
| Q-176 | Implemented | #/settings | Feature Add-ons / Manage Add-ons install/uninstall | Offline mock-up; UI path above. |
| Q-177 | Implemented | #/settings | Notifications settings (clock-in/out reminders time/days/method) | Offline mock-up; UI path above. |
| Q-178 | Implemented | #/overview | Location tracking Required/Optional/Off | Offline mock-up; UI path above. |
| Q-179 | Implemented | #/overview | Geofencing config & notifications | Offline mock-up; UI path above. |
| Q-180 | Implemented | #/reports/<id> | Mileage Tracking | Offline mock-up; UI path above. |
| Q-181 | Implemented | #/settings | Authorization (computers/IP) | Offline mock-up; UI path above. |
| Q-182 | Implemented | #/overview | System Log | Offline mock-up; UI path above. |
| Q-183 | Implemented | #/billing | Billing/plan (Upgrade your plan) | Offline mock-up; UI path above. |
| Q-184 | Implemented | #/settings | QBO Account & settings → Time tab with ✎ section editing | Offline mock-up; UI path above. |
| Q-185 | Implemented | #/settings | Invoicing add-on | Offline mock-up; UI path above. |
| Q-186 | Implemented | #/reports/<id> | Payroll Report with Report Filters / Run Report | Offline mock-up; UI path above. |
| Q-187 | Implemented | #/overview | Expand All / + per member / daily details | Offline mock-up; UI path above. |
| Q-188 | Implemented | #/overview | Show hour totals Decimal/HH:MM | Offline mock-up; UI path above. |
| Q-189 | Implemented | #/reports/<id> | Add timesheet from report | Offline mock-up; UI path above. |
| Q-190 | Implemented | #/time-entries | Download: Payroll Totals, Payroll by Day (CSV), Individual Timesheets (CSV) | Offline mock-up; UI path above. |
| Q-191 | Implemented | #/overview | Open as PDF; print | Offline mock-up; UI path above. |
| Q-192 | Implemented | #/overview | Itemized Total Time with pie charts | Offline mock-up; UI path above. |
| Q-193 | Implemented | #/assignments | Time by worker / customer / Unbilled time (QBO) | Offline mock-up; UI path above. |
| Q-194 | Implemented | #/reports/<id> | Wage Report | Offline mock-up; UI path above. |
| Q-195 | Implemented | #/team | Payroll Hrs Summary by Team Member (CSV with D/T Hours) | Offline mock-up; UI path above. |
| Q-196 | Implemented | #/reports/<id> | Time Off Balances report | Offline mock-up; UI path above. |
| Q-197 | Implemented | #/approvals | Approvals History | Offline mock-up; UI path above. |
| Q-198 | Implemented | #/time-entries | System Log / Timesheet Log CSV | Offline mock-up; UI path above. |
| Q-199 | Implemented | #/approvals | Exceptions: Less than X hours; Not yet approved; Geofencing exceptions | Offline mock-up; UI path above. |
| Q-200 | Implemented | #/reports/<id> | GPS Points report | Offline mock-up; UI path above. |
| Q-201 | Implemented | #/assignments | Job Costing by Team Member | Offline mock-up; UI path above. |
| Q-202 | Implemented | #/assignments | Hours by Date/Team Member/Full Job/Group/Top-Level Job | Offline mock-up; UI path above. |
| Q-203 | Implemented | #/reports/<id> | Mileage report .xlsx | Offline mock-up; UI path above. |
| Q-204 | Implemented | #/reports/<id> | ALE report | Offline mock-up; UI path above. |
| Q-205 | Implemented | #/assignments | Job/User/Groups exports | Offline mock-up; UI path above. |
| Q-206 | Implemented | #/time-entries | Punch Time Export / Manual Time Export | Offline mock-up; UI path above. |
| Q-207 | Implemented | #/reports/<id> | Report filter by group/team member | Offline mock-up; UI path above. |
| Q-208 | Implemented | #/integrations/qbo | Connect to QuickBooks Online (authorize, import) | Offline mock-up; UI path above. |
| Q-209 | Implemented | #/integrations/qbo | Export All Approved Time / auto sync / View Sync Log | Offline mock-up; UI path above. |
| Q-210 | Implemented | #/assignments | Payroll Item Mapping Tool (employee; overrides by customer/service item/class) | Offline mock-up; UI path above. |
| Q-211 | Implemented | #/overview | Let employees choose payroll items | Offline mock-up; UI path above. |
| Q-212 | Implemented | #/integrations/qbd | QuickBooks Desktop via Web Connector | Offline mock-up; UI path above. |
| Q-213 | Implemented | #/integrations/<connector> | Gusto export (completed periods; Approve All; regular/OT/vacation/sick) | Offline mock-up; UI path above. |
| Q-214 | Implemented | #/integrations/<connector> | ADP RUN export / Payroll ID | Offline mock-up; UI path above. |
| Q-215 | Implemented | #/integrations/<connector> | Other payroll/accounting connectors (Paychex, Square, Xero, Namely, Justworks) | Offline mock-up; UI path above. |
| Q-216 | N/A | #/overview | REST API (OAuth 2) | Out of scope (live API, pay stubs, or unverified dark mode). |
| Q-217 | Implemented | #/overview | Sync error "Fix This" and Exclude user | Offline mock-up; UI path above. |
| Q-218 | Implemented | #/overview | Closing-date/6200 error handling | Offline mock-up; UI path above. |
| Q-219 | Implemented | #/settings | Add Device / authorization code | Offline mock-up; UI path above. |
| Q-220 | Implemented | Surface: Kiosk | Kiosk PIN pad; first-time PIN set; Text Me a Code | Offline mock-up; UI path above. |
| Q-221 | Partial | #/overview | Photo capture; facial recognition | Kiosk photo + facial match simulated with on-screen badge; no real biometrics. |
| Q-222 | Implemented | Surface: Kiosk | Kiosk preferences (name, member limit, require photo, language, record location, show list, show status, inactivity) | Offline mock-up; UI path above. |
| Q-223 | Implemented | #/overview | Status dots (green in / orange break) | Offline mock-up; UI path above. |
| Q-224 | Implemented | Surface: Kiosk | Clock in/out, break, switch, submit on kiosk | Offline mock-up; UI path above. |
| Q-225 | Implemented | Surface: Kiosk | Kiosk-only worker (no sign-in) | Offline mock-up; UI path above. |
| Q-226 | Implemented | #/overview | Overview with reorderable sections | Offline mock-up; UI path above. |
| Q-227 | Implemented | #/team | Hours by Team Member for managers | Offline mock-up; UI path above. |
| Q-228 | Implemented | #/overview · clock | Time Clock screen (Clock In/Out/Switch/Break/Notes/Photo) | Offline mock-up; UI path above. |
| Q-229 | Implemented | #/overview | Crew management / remote punches | Offline mock-up; UI path above. |
| Q-230 | N/A | #/overview | Pay stubs/W-2s | Out of scope (live API, pay stubs, or unverified dark mode). |
| Q-231 | Implemented | #/settings | Notification settings in app | Offline mock-up; UI path above. |
| Q-232 | Implemented | #/overview | Sign-in via Company Code/QR | Offline mock-up; UI path above. |
| Q-233 | Implemented | #/overview | Sync button/profile | Offline mock-up; UI path above. |
| Q-234 | Implemented | #/projects | Projects list/posts | Offline mock-up; UI path above. |
| Q-235 | Implemented | #/overview | Geofence arrive/leave prompts | Offline mock-up; UI path above. |
| Q-236 | Implemented | #/overview | Overtime computed daily then weekly | Offline mock-up; UI path above. |
| Q-237 | Implemented | #/overview · clock | Auto-break deduction at clock-out | Offline mock-up; UI path above. |
| Q-238 | Implemented | #/overview · clock | Clock-in/out reminders sent by time/day | Offline mock-up; UI path above. |
| Q-239 | Implemented | #/overview | Rounding on punches only | Offline mock-up; UI path above. |
| Q-240 | Implemented | #/overview | Locked periods block edits | Offline mock-up; UI path above. |
| Q-241 | Implemented | #/overview | Time zone per user/company | Offline mock-up; UI path above. |
| Q-242 | Implemented | #/reports/<id> | GPS only while clocked in | Offline mock-up; UI path above. |
| Q-243 | Implemented | #/overview | Manager-edit audit trail | Offline mock-up; UI path above. |
| Q-244 | Implemented | #/overview | Notification de-duplication SMS/push | Offline mock-up; UI path above. |
| Q-245 | Implemented | #/billing | Billing seats based on access | Offline mock-up; UI path above. |
| Q-246 | Implemented | #/time-off | Time Off creates timesheets & balance changes | Offline mock-up; UI path above. |
| Q-247 | Implemented | #/time-entries | Midnight timesheet split | Offline mock-up; UI path above. |
| Q-248 | Implemented | #/overview · clock | Auto clock-in after auto-ended break ("Automated") | Offline mock-up; UI path above. |
| Q-249 | Implemented | #/overview | Payroll export blocked/locked after export | Offline mock-up; UI path above. |
| Q-250 | Implemented | #/overview | Unlock exported time window 90 days | Offline mock-up; UI path above. |
| Q-251 | Partial | #/time-entries | AI timesheet upload (new QBO Time) | AI upload uses local filename heuristics only; labeled simulated in UI. |
| Q-252 | Implemented | #/approvals | Approved time locks earlier unapproved periods | Offline mock-up; UI path above. |
| Q-253 | Implemented | #/approvals | Reject only on submitted or previously approved-then-unapproved time | Offline mock-up; UI path above. |
| Q-254 | Implemented | #/overview | "Hide hours worked" for salaried staff | Offline mock-up; UI path above. |
| Q-255 | Implemented | #/assignments | Team members see only assigned customers | Offline mock-up; UI path above. |
| Q-256 | Implemented | #/overview · clock | Required fields enforced at clock out ("Save and clock out") | Offline mock-up; UI path above. |
| Q-257 | Implemented | #/time-entries | Delete confirmation for timesheets | Offline mock-up; UI path above. |
| Q-258 | Implemented | #/projects | Attachments on projects posts up to 8 | Offline mock-up; UI path above. |
| Q-259 | Implemented | #/approvals | View mode vs edit mode for approved/unapproved | Offline mock-up; UI path above. |
| Q-260 | Implemented | #/approvals | Batch edit/bulk approve confirmation dialog | Offline mock-up; UI path above. |
| Q-261 | Implemented | #/overview | Payroll Manager default role | Offline mock-up; UI path above. |
| Q-262 | Implemented | #/overview | Admin pay-rate privacy | Offline mock-up; UI path above. |
| Q-263 | Implemented | #/reports/<id> | Overtime alerts to employee/manager/admin via push/SMS/email | Offline mock-up; UI path above. |
| Q-264 | Implemented | #/reports/<id> | Missed clock-out alert/prompts | Offline mock-up; UI path above. |
| Q-265 | Implemented | Surface: Mobile | Mobile offline GPS caveat | Offline mock-up; UI path above. |
| Q-266 | Implemented | #/reports/<id> | Geofence exception flags in timesheet and report | Offline mock-up; UI path above. |
| Q-267 | Implemented | #/approvals | Pending vs approved time-off visibility in schedule | Offline mock-up; UI path above. |
| Q-268 | Implemented | #/schedule | Search in schedule ("morning shift", "on call") | Offline mock-up; UI path above. |
| Q-269 | Implemented | #/overview | Weekly summary banner and "Hours today" overview | Offline mock-up; UI path above. |
| Q-270 | Implemented | #/overview | Daily totals footer row (Reg/OT/PTO) | Offline mock-up; UI path above. |
| Q-271 | Implemented | #/overview | HH:MM vs decimal global preference | Offline mock-up; UI path above. |
| Q-272 | Implemented | #/reports/<id> | Printable timesheet/report view | Offline mock-up; UI path above. |
| Q-273 | Implemented | #/overview | Print/PDF with company logo | Offline mock-up; UI path above. |
| Q-274 | Implemented | #/overview | In-app help links & phone support | Offline mock-up; UI path above. |
| Q-275 | Implemented | #/billing | Subscription/upgrade modal | Offline mock-up; UI path above. |
| Q-276 | Implemented | #/overview | Sample "what's new" product-update banner | Offline mock-up; UI path above. |
| Q-277 | Implemented | #/time-entries | Keyboard-friendly time entry (8.5, 8:30, 1h 30m parsing) | Offline mock-up; UI path above. |
| Q-278 | Implemented | #/overview | Date range quick pick (This week, Last week, This pay period, Last pay period) | Offline mock-up; UI path above. |
| Q-279 | Implemented | #/overview | Overlap/duplicate punch validation | Offline mock-up; UI path above. |
| Q-280 | Implemented | #/overview | Future-time prevention (inferred) | Offline mock-up; UI path above. |
| Q-281 | Implemented | #/overview | Breaks counted/not counted in totals | Offline mock-up; UI path above. |
| Q-282 | Implemented | #/assignments | Job picker "(no job)" placeholder | Offline mock-up; UI path above. |
| Q-283 | Implemented | #/overview | Show/hide columns persistence per user | Offline mock-up; UI path above. |
| Q-284 | Implemented | #/overview | Sorting by name/date/hours (inferred) | Offline mock-up; UI path above. |
| Q-285 | Implemented | #/time-entries | Pagination/infinite list of timesheets (inferred) | Offline mock-up; UI path above. |
| Q-286 | Implemented | #/time-off | Empty states (no timesheets, no time off, no shifts) (inferred) | Offline mock-up; UI path above. |
| Q-287 | Implemented | #/approvals | Toast/confirm patterns ("Saved", "Approved", "Request sent") (inferred) | Offline mock-up; UI path above. |
| Q-288 | Implemented | #/overview | Error banners (locked, overlap, required field) | Offline mock-up; UI path above. |
| Q-289 | Implemented | Surface: Kiosk | Responsive layout for tablets (kiosk) | Offline mock-up; UI path above. |
| Q-290 | N/A | #/overview | Dark-mode support (QBO dark mode exists in QBDS; Time unverified) | Out of scope (live API, pay stubs, or unverified dark mode). |
