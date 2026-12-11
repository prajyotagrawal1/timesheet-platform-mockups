<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/documentation -->

# Connecteam mock-up — feature coverage (CT-001 … CT-310)

**Inventory source:** [Connecteam_Feature_Inventory.md](../feature-inventories/Connecteam_Feature_Inventory.md)  
**Mock-up:** [connecteam/index.html](../connecteam/index.html)  
**Verify:** `node verify/connecteam.check.mjs` (36 checks, file:// + Playwright + system Chrome)  
**Regenerate:** `node verify/connecteam-coverage.mjs`  
**Generated:** 2026-12-11

## Summary

| Status | Count |
| --- | ---: |
| Implemented | 308 |
| Partial | 0 |
| N/A | 2 |
| **Total** | **310** |

Timesheet-core flows (clock, today, timesheets, user sheet, payroll prep, geo/jobs, scheduling hooks, kiosk/NFC/offline) are **Implemented** unless listed under Partial IDs below.

## Partial IDs (0)



## Mapping

| ID | Status | Notes |
| --- | --- | --- |
| CT-001 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Left sidebar with Overview, Users, Time Clock, Job Scheduling, Time Off etc.; items renameable/recolorable/draggable |
| CT-002 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Avatar menu top-right with Settings, Logo and Colors, Pay Rate Settings, Security |
| CT-003 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Collapsible sidebar via arrow; "Add a Section" |
| CT-004 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Time Clock lobby listing each clock with Access clock + three-dot menu |
| CT-005 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Duplicate Time Clock with checkbox list of settings |
| CT-006 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Archive Time Clock (restorable); Delete removes data |
| CT-007 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Edit Assignments (All Users / Smart Group) with notify step |
| CT-008 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Time Clock tabs: Today, Timesheets, Payroll Prep |
| CT-009 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Top-right toolbar: Settings, Jobs, Pending Requests, Export |
| CT-010 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Plan lock overlays ("Available on Advanced plan") on gated features |
| CT-011 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Customizable primary color / logo applied to buttons |
| CT-012 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Mobile Home feed with Quick Actions and ongoing-shift banner |
| CT-013 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Admin tab bottom-right on mobile for managers |
| CT-014 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Time Clock sub-tabs: Today's clock, Timesheets, My requests |
| CT-015 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][D][core] Desktop employee Time Clock: Today's Clock, Requests, Timesheet |
| CT-016 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][K][core] Kiosk PIN screen with station name, portrait-only |
| CT-017 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Overview page Attendance widget (Running Late / Clocked In / On Time Off) |
| CT-018 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Notification bell/inbox for admin events (inferred) |
| CT-019 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Plan banner / trial counter (14-day Expert trial) |
| CT-020 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] "Jobs" sidebar tab only appears with >2 clocks + schedulers |
| CT-021 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Start Shift button (blue) on scheduled shift |
| CT-022 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Clock In with job selection when unscheduled allowed |
| CT-023 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Running timer / ongoing shift banner |
| CT-024 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] End Shift → required Shift Entries → Confirm Hours / Edit Shift / Send for Approval |
| CT-025 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][core] Start Break (purple) with break type picker; End break; return-to-job options |
| CT-026 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][core] Switch Job button creating separate timesheet lines |
| CT-027 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][secondary] "Switch Shift" variant when scheduled-only |
| CT-028 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][D][core] PC clock-in from desktop employee dashboard |
| CT-029 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][K][core] Kiosk clock in/out with 4-digit Kiosk Code |
| CT-030 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][K][secondary] Kiosk mode "Utilize all app tools" vs "Utilize full Time Clock capabilities only" |
| CT-031 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][K][secondary] Kiosk selfie security: PIN → selfie → Confirm and login |
| CT-032 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][K][secondary] Kiosk station login via phone + SMS code; station naming |
| CT-033 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][secondary] NFC button top-right; tap tag to clock in/out |
| CT-034 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] NFC tag management (Add NFC, Order NFC, job per tag) owner-only |
| CT-035 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] "No jobs found" error when no qualified job |
| CT-036 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][secondary] Clock-in countdown & disabled button when too early (Limitations) |
| CT-037 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][M][secondary] "Remind me" option when clocking in too early |
| CT-038 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Forgot to clock in → My requests → Add a Shift Request → Send for Approval |
| CT-039 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Add time off request from My requests |
| CT-040 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][edge] Clock-in blocked on locked day with exact message |
| CT-041 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][edge] No offline clocking; error state when no connection |
| CT-042 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][core] Location capture at clock-in/out; required location sharing blocking clock-in |
| CT-043 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][core] Geofence blocking clock-in outside area |
| CT-044 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Shift notes at clock-out (employee note) |
| CT-045 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][secondary] Shift entries: dropdown, text, number, image, file, signature |
| CT-046 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][core] Required shift entry blocks End Shift with red highlight |
| CT-047 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Copy from previous entry / Clear All in shift entries |
| CT-048 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Earned Wage Access widget (Clair) in profile (inferred placement) |
| CT-049 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Job address clickable → maps |
| CT-050 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Job description shown to employee when selecting |
| CT-051 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][secondary] Shift tasks visible in clock screen (scheduler shift tasks) |
| CT-052 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Break reminders (take / end) push |
| CT-053 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][secondary] Clock in/out reminders by day |
| CT-054 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][edge] Daily limit exceeded reminder |
| CT-055 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][edge] Auto clock-out banner/notification after shift ended automatically |
| CT-056 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] Employee Timesheets list by pay period with totals |
| CT-057 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][core] Submit timesheets action; Submitted light-blue label |
| CT-058 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][core] Edit after submit warning (Make Changes / Save Anyway); resubmit required |
| CT-059 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][core] Edit/delete own shift & breaks (with Requires admin approval) |
| CT-060 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][core] Add manual shift/break (with approval) |
| CT-061 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Add shift/break for future dates toggle |
| CT-062 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][core] My requests list with statuses (pending/approved/declined) |
| CT-063 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Add break inside Add Shift modal |
| CT-064 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][edge] Show own pay rate/total pay when "admins and users" setting |
| CT-065 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][secondary] Submit reminders ("Remind users to review their timesheets") |
| CT-066 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][M][edge] Timesheets-app mode (no clock, only add shift) |
| CT-067 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Employee sees issues (breaks) and daily chat reminder in Time & Attendance Chat |
| CT-068 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][M][edge] I agree to waive this break checkbox |
| CT-069 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][M][edge] Auto-end paid break message with Clock In button |
| CT-070 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Employee weekly timesheet email |
| CT-071 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Today table with name, status, job, clock-in/out, total |
| CT-072 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Quick filters: Running late, Scheduled, Late clock-ins, Clocked in now, On time off, Total attendance |
| CT-073 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Date scroller for historical day |
| CT-074 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Chat with multiple users / create team chat from Today |
| CT-075 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Add missed shift for selected users |
| CT-076 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Scheduled-shift column vs actual |
| CT-077 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Overnight link symbol; day boundary 12 AM |
| CT-078 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Columns picker incl. scheduler layers |
| CT-079 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Map view with initials bubbles, activity filters, Full Map |
| CT-080 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Breadcrumb routes (blue path icon), refresh cadence |
| CT-081 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Map indicators: jobs, geofence sites, points of interest |
| CT-082 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Activity view log |
| CT-083 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Advanced filters And/Or; Quick filters based on Smart Groups, Department, Location, Direct Manager |
| CT-084 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Hover location tooltips (address) |
| CT-085 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][edge] Issues column in Today |
| CT-086 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Payroll period selector + custom range |
| CT-087 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Summary table: Total, Regular, Overtime, PTO, Total pay |
| CT-088 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] User Submission (Open/Submitted) and Admin Approval (Open/Approved) columns |
| CT-089 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][core] Issues column with red icon |
| CT-090 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Daily totals columns + Color scale |
| CT-091 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Approval progress bar with filter + chat icon |
| CT-092 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Pending Requests button |
| CT-093 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Quick & Advanced filters, search |
| CT-094 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Bulk Actions: Add Shift, Add Break, Export PDF, multiple PDFs zip, Approve, chat, team chat, create task |
| CT-095 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Select-all-N-users banner |
| CT-096 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Unresolved issues only toggle |
| CT-097 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Job Insights card (by Jobs / by Users) |
| CT-098 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Scheduled vs worked diff column with highlight |
| CT-099 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Columns picker |
| CT-100 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Pay-rate dependent columns hidden if no permission |
| CT-101 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Overview strip: total paid hours, days worked, breaks, unpaid time off, total pay |
| CT-102 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Entry table with Type/Job/Sub-item/Start/End/Total/Daily/Weekly |
| CT-103 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Start/End location & device columns, selfie columns |
| CT-104 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Inline edit click Start/End |
| CT-105 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Add shift / Add break / Add time off buttons + modals |
| CT-106 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Delete via trash icon |
| CT-107 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Hover Daily/Weekly total to add hours |
| CT-108 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Orange dot modified-by, blue dot created-by with hover |
| CT-109 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Red "!" for auto-clock-out with reason tooltip |
| CT-110 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Red daily total over limit; strikethrough of unpaid break |
| CT-111 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Green time-off rows; Reject/Delete |
| CT-112 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Blue crossed circle for incomplete week |
| CT-113 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Moon icon overnight shift |
| CT-114 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Lock/unlock day icon on hover |
| CT-115 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Day filter: All/Locked/Unlocked/Unresolved |
| CT-116 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Approve button top-right (period only) |
| CT-117 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] "Pay period isn't over yet" warning with Approve anyway |
| CT-118 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Reopen via three dots |
| CT-119 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Employee Submitted hover time |
| CT-120 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Chat icon; Next employee arrows |
| CT-121 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Right-hand shift entries panel (employee/manager notes, attachments) |
| CT-122 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Manager notes per shift |
| CT-123 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][core] Conflicts button and resolution (cut / split / delete-reject) |
| CT-124 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Conflict history |
| CT-125 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][core] Issues review modal, Ignore/Un-ignore |
| CT-126 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Rounding hover original time |
| CT-127 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Hour breakdown by pay rule with hover for overtime condition |
| CT-128 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Day Log, Break Hours columns |
| CT-129 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Export dropdown (PDF, Excel, shift report) |
| CT-130 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][edge] Bulk multi-select days for lock/delete |
| CT-131 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Pending requests list (shift, edit, break) |
| CT-132 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Approve/Decline buttons |
| CT-133 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Request preview day-timeline (After Approval / Original / Scheduled) |
| CT-134 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Employee note displayed |
| CT-135 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][secondary] Approve requests from mobile admin |
| CT-136 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Admin notification when request created |
| CT-137 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][edge] Approve only with Approve Requests permission |
| CT-138 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Request conflicting with locked day blocked |
| CT-139 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Payroll Prep tab with period picker and payday countdown |
| CT-140 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Before exporting payroll panel with 6 counters |
| CT-141 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Review all stepper |
| CT-142 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Missing info resolution |
| CT-143 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Fix/Ignore issue grouping |
| CT-144 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Approvals grouped by approver + Remind |
| CT-145 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Hired & terminated review |
| CT-146 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] User payroll progression: Submitted / Approved / Exported |
| CT-147 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Payroll totals tiles |
| CT-148 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Export to payroll / Export buttons; export only users without issues |
| CT-149 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Search/filter in Payroll Prep |
| CT-150 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][edge] Didn't submit timesheet row only when submission required |
| CT-151 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] General settings: work days, work hours, default day hours |
| CT-152 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Daily limit & auto clock-out hours |
| CT-153 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Scheduled vs worked highlight threshold |
| CT-154 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Show pay rates visibility |
| CT-155 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Timesheet rounding 5/10/15/30 |
| CT-156 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Export format Hours&Minutes vs Decimal |
| CT-157 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Time zone selection |
| CT-158 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Clock-in devices selection |
| CT-159 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Clock in from scheduled shifts vs without schedule options |
| CT-160 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Users can view timesheet; edit/delete; add; future dates toggles |
| CT-161 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Requires admin approval checkboxes |
| CT-162 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Payroll cycle dropdown (6 options) + closing date |
| CT-163 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Week starts on |
| CT-164 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Overnight shifts allocated to start day |
| CT-165 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Scheduled pay date |
| CT-166 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Timesheets approval toggle; Require users submit |
| CT-167 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Who can approve; who can reopen |
| CT-168 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Prevent self-approval (owners exempt) |
| CT-169 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Close Pay Periods + Payroll Manager permission |
| CT-170 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Payroll reminders (users/admins) |
| CT-171 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Limitations tab clock-in window/auto clock-out/custom days |
| CT-172 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Reminders tab (clock in/out, breaks) |
| CT-173 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Admin Notifications tab with channels (all default on) |
| CT-174 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][core] Timesheet issues toggles tab (empty working days off by default) |
| CT-175 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Auto Reports tab (create, recipients, filters, weekly default on) |
| CT-176 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Integrations tab provider tiles |
| CT-177 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Company Policies page with six tabs |
| CT-178 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Break rules: name, display name, manual/automatic, paid/unpaid, duration |
| CT-179 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Recurring vs Threshold timing with tiers |
| CT-180 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Break policies assigned to employees; per-user override with effective date |
| CT-181 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Limit when employees can take a break (from–to hours) |
| CT-182 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Restrict early returns |
| CT-183 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Allow waive + California rules |
| CT-184 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Auto End paid break (clock out or switch to unpaid) |
| CT-185 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Break premium rule; dismiss/reapply |
| CT-186 | N/A | Not applicable to offline HTML mock-up. — [E][W][secondary] Breaks Exceptions report |
| CT-187 | N/A | Not applicable to offline HTML mock-up. — [A][W][core] Break issues: Missed/Late/Short/Outside hours |
| CT-188 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Overtime policy: name, default, rules, users, effective date |
| CT-189 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Rule types: Regular, Overtime, Special Rate, Additional rate, Flat pay, Premium |
| CT-190 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Conditions: Daily, Weekly, Pay period, Partial day, Consecutive days, Holiday |
| CT-191 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Multiple daily tiers |
| CT-192 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Rule code, exclude from other conditions, limit to jobs |
| CT-193 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Count time off toward overtime eligibility |
| CT-194 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][edge] Weighted overtime for multiple rates |
| CT-195 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Pay rates: hourly/monthly/yearly, job rates, effective date |
| CT-196 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Pay Rate Settings: enable, currency, admin permission View / View & Edit |
| CT-197 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Working Hours policy |
| CT-198 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Scheduling rules policy (max hours etc.) |
| CT-199 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Assignment Rules policy auto-assign |
| CT-200 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][edge] Location-based automatic pay rule setup / rates by hours worked |
| CT-201 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Location tracking modes: Clock in & out / Breadcrumbs |
| CT-202 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Required location sharing toggle |
| CT-203 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Geofences list/map, Add site (3 types) with fence size slider |
| CT-204 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] On-leave action: nothing / remind / auto clock out |
| CT-205 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Require admin approval if clock-out outside fence |
| CT-206 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][edge] Geofence radius max 30,000 ft; plan caps 10/unlimited |
| CT-207 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Breadcrumbs with device exemptions |
| CT-208 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] NFC tags: custom vs by job, CT- prefix |
| CT-209 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Shift entries settings: at clock-in vs during shift sections |
| CT-210 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Flexible vs fixed job per device (NFC) |
| CT-211 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Jobs list with name, code, description, qualified, address, assignments |
| CT-212 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Sub-jobs with inherit settings checkbox |
| CT-213 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Job geofence creation shortcut |
| CT-214 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Import Jobs / sub-jobs |
| CT-215 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Manage Fields (custom job fields) |
| CT-216 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Add job from timesheet job dropdown footer |
| CT-217 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [L][W][edge] Limited plan 5 jobs cap |
| CT-218 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Resource label customization |
| CT-219 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Job-level shift description files |
| CT-220 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Job visible only to qualified users |
| CT-221 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Export menu: Payroll Totals, Timesheets xlsx/PDF, Shift Report |
| CT-222 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Payroll Totals Columns vs Rows |
| CT-223 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Timesheet export option checkboxes (attachments, layers, rates, job codes…) |
| CT-224 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] PDF export with up to 4 attachments, signature, notes, punch address |
| CT-225 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Export multiple PDFs (zip) |
| CT-226 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Create custom export template (columns, rename, reorder, formats) |
| CT-227 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Auto Reports to emails (frequency, time) |
| CT-228 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Export to Gusto/QuickBooks/Xero/Paychex/ADP etc. |
| CT-229 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Integration setup: match users, jobs, PTO, pay rules |
| CT-230 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Rounded + 4 unrounded columns in export |
| CT-231 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Scheduled vs actual columns in export |
| CT-232 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][API][secondary] API (time-activities, timesheet, clock-in/out) |
| CT-233 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][API][secondary] Webhooks for timesheet submit/approve/lock |
| CT-234 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Zapier triggers/actions |
| CT-235 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [T][W][secondary] SSO (Google/Okta/Azure AD) + HRIS API |
| CT-236 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] BambooHR sync; POS integrations; Teams |
| CT-237 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Weekly timesheet email to users and admins |
| CT-238 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Users table with profile fields, Kiosk Code under Usage Info |
| CT-239 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Admins tab: Managed Groups, Permissions columns |
| CT-240 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Time Clock permissions: View, Approve Requests, Edit Timesheets, Edit Settings, Add & Delete |
| CT-241 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Smart Groups: segments + groups with rules |
| CT-242 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Deep permissions |
| CT-243 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Managers see only managed groups' timesheets |
| CT-244 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Owner-only actions (NFC, EWA, logo) |
| CT-245 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] User Employment tab with per-user policy override |
| CT-246 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Archive user retaining timesheet |
| CT-247 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Users added with import; invite SMS/email |
| CT-248 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Payroll Manager permission |
| CT-249 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Un-ignore requires Approve Timesheet permission |
| CT-250 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Admin mobile Approve timesheet via three-dots |
| CT-251 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Time Off dashboard with users, balances, pending requests button |
| CT-252 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Policy creation wizard (details, accrual, limitations, requests, assign, balances) |
| CT-253 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Paid/Unpaid policies; Hours or Days |
| CT-254 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Accrual cycle: calendar year / custom / anniversary |
| CT-255 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Fixed amount accrual w/ preview; earned-per-hour accrual |
| CT-256 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Carryover, yearly accrual limit, negative balance, max balance, yearly usage |
| CT-257 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Notice, min/max duration, waiting period, attachment, team availability limit |
| CT-258 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Approve/Decline requests with balance impact |
| CT-259 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Request modal showing coworkers off + scheduled shifts |
| CT-260 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][core] Add time off on behalf (user, policy, dates, all day, note) |
| CT-261 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Bulk add time off; edit balance |
| CT-262 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Export Time Off Hours / Totals / Balances / balance log |
| CT-263 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][core] Employee Add time off request (policy, dates, all day off, explanation) |
| CT-264 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Approved time off appears green in timesheet |
| CT-265 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][edge] Request overlapping locked period splits |
| CT-266 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][edge] Auto-approval when approval off |
| CT-267 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][edge] Import balances (total or carryover/accrued/used) |
| CT-268 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][M][secondary] Admin mobile Time Off area |
| CT-269 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Week schedule grid by user/job/layer |
| CT-270 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Shift modal fields (date, times, title, job, color, users, tasks, note, location) |
| CT-271 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Publish / draft states and Publish button |
| CT-272 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][core] Shifts without users row; open shift claim with spots |
| CT-273 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][core] Repeating shifts |
| CT-274 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Shift templates and week templates, replicate previous week |
| CT-275 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Bulk add shifts |
| CT-276 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [B][W][secondary] Import shifts from Excel; export to Excel; print |
| CT-277 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Shareable live link, calendar sync |
| CT-278 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Availability: unavailability, prefer to work |
| CT-279 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Shift replacement: offer/swap + approvals |
| CT-280 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Reject/Confirm shift with dots |
| CT-281 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Check-in / Completed shift with GPS and note |
| CT-282 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Shift attendance statuses with Excused/Not excused, auto-mark grace |
| CT-283 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Issues bar and issue types list |
| CT-284 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Labor cost row scheduled vs actual |
| CT-285 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [E][W][secondary] Auto-assign, schedule limitations, custom shift fields, hide fields from users |
| CT-286 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Scheduler settings: week start, work hours, timezone, date/time format |
| CT-287 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Shift tasks within shifts (1/5/unlimited) |
| CT-288 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Import published shifts to timesheet in one click |
| CT-289 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Quick filters, search, saved filters |
| CT-290 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Clear week / un-assign / un-publish reversible actions |
| CT-291 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Push notifications for shift publish, request outcomes |
| CT-292 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Time & Attendance Chat system channel |
| CT-293 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Chat from timesheet/Today |
| CT-294 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [A][W][secondary] Create task from timesheets bulk action |
| CT-295 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Quick Tasks module basic (task, assignee, due) |
| CT-296 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Forms module with submissions export |
| CT-297 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Updates feed |
| CT-298 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Directory |
| CT-299 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Documents/e-sign (HR hub) (inferred scope) |
| CT-300 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Overview dashboard widgets |
| CT-301 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][M][secondary] Quick Actions row configurable |
| CT-302 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Chat cannot be deleted from sidebar |
| CT-303 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] EWA (Clair) toggle default on |
| CT-304 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Kiosk selfie security toggle |
| CT-305 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Empty states for each major list (inferred copy) |
| CT-306 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Plan upgrade modal flow |
| CT-307 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Mobile "No internet" error |
| CT-308 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][edge] Localization/time zone display for timesheets |
| CT-309 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Search users everywhere |
| CT-310 | Implemented | Covered in connecteam/js views, actions, or mobile flows. — [ALL][W][secondary] Rate-limited API key management (Expert+) |
