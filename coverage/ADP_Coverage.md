<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality -->

# ADP mock-up — feature coverage (A-001 … A-270)

**Inventory source:** [ADP_Feature_Inventory.md](../feature-inventories/ADP_Feature_Inventory.md)  
**Mock-up:** [adp/index.html](../adp/index.html)  
**Generated:** 2026-12-11 via `verify/adp-coverage.mjs`

## Summary

| Status | Count |
| ------ | ----: |
| Implemented | 266 |
| Partial | 1 |
| N/A | 3 |

**Remaining Partial IDs:** A-088


## Coverage table

| ID | Status | Feature (abridged) | Notes |
| --- | --- | --- | --- |
| A-001 | Implemented | Top horizontal nav: Home, My Team, People, Process, Time, Talent, Reports, Setup, Resources | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Top horizontal nav: Home, My Team, People, Process, Time, Talent, Reports, Setup, Resources |
| A-002 | Implemented | Role Selector (Employee / Manager / Practitioner) at left of menu; switching changes menu items | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Role Selector (Employee / Manager / Practitioner) at left of menu; switching changes menu items |
| A-003 | Implemented | Warn when switching roles with unsaved changes | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Warn when switching roles with unsaved changes |
| A-004 | Implemented | Myself menu (profile, sign out) (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Myself menu (profile, sign out) (inferred) |
| A-005 | Implemented | Left rail with Home, Profile, Pay, Time, Benefits tabs | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Left rail with Home, Profile, Pay, Time, Benefits tabs |
| A-006 | Implemented | Dashboard tiles: Your Time, Time Off, Things to Do | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Dashboard tiles: Your Time, Time Off, Things to Do |
| A-007 | Implemented | Starting-point breadcrumb convention (My Team > Time & Attendance > Individual Timecard) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Starting-point breadcrumb convention (My Team > Time & Attendance > Individual Timecard) |
| A-008 | Implemented | Global search / help icon (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Global search / help icon (inferred) |
| A-009 | Implemented | Notification / inbox bell with unread count (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Notification / inbox bell with unread count (inferred) |
| A-010 | Implemented | ADP brand: red wordmark, navy/gray palette, blue primary buttons | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] ADP brand: red wordmark, navy/gray palette, blue primary buttons |
| A-011 | Implemented | "Your Time" tile with CLOCK IN button | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] "Your Time" tile with CLOCK IN button |
| A-012 | Implemented | After clock-in show green indicator, time, check mark | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] After clock-in show green indicator, time, check mark |
| A-013 | Implemented | CLOCK OUT becomes blue button | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] CLOCK OUT becomes blue button |
| A-014 | Implemented | Multiple clock in/out cycles per day for unpaid breaks | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Multiple clock in/out cycles per day for unpaid breaks |
| A-015 | Implemented | Error message when clocking into an approved timecard | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Error message when clocking into an approved timecard |
| A-016 | Implemented | Live elapsed-time display on tile (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Live elapsed-time display on tile (inferred) |
| A-017 | Implemented | Home buttons Late Arrival and Absence | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Home buttons Late Arrival and Absence |
| A-018 | Implemented | Inbox on employee Home with attendance and time-off items | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Inbox on employee Home with attendance and time-off items |
| A-019 | Implemented | Salaried employees see no punch requirement | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Salaried employees see no punch requirement |
| A-020 | Implemented | Time Off tile with balances and REQUEST TIME OFF | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Time Off tile with balances and REQUEST TIME OFF |
| A-021 | Implemented | Time tab with Timecard \| Schedule toggle, Timecard default | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Time tab with Timecard \| Schedule toggle, Timecard default |
| A-022 | Implemented | Pay-period dropdown (current and prior periods) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Pay-period dropdown (current and prior periods) |
| A-023 | Implemented | Total Time green circle | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Total Time green circle |
| A-024 | Implemented | Week Summary (per-week hours) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Week Summary (per-week hours) |
| A-025 | Implemented | Pay Code Summary (hours by code) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Pay Code Summary (hours by code) |
| A-026 | Implemented | Weekly Calendar with per-day hours | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Weekly Calendar with per-day hours |
| A-027 | Implemented | Yellow flag on days under/over scheduled hours | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Yellow flag on days under/over scheduled hours |
| A-028 | Implemented | "+" add control on open day | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] "+" add control on open day |
| A-029 | Implemented | Edit (pencil) control on day with data | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Edit (pencil) control on day with data |
| A-030 | Implemented | Add/edit dialog with Pay Code dropdown, HOURS box, Save and Close | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Add/edit dialog with Pay Code dropdown, HOURS box, Save and Close |
| A-031 | Implemented | Non-worked pay codes selectable (PTO, Sick, Mileage, Holiday) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Non-worked pay codes selectable (PTO, Sick, Mileage, Holiday) |
| A-032 | Implemented | Mileage entered via HOURS box quirk | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Mileage entered via HOURS box quirk |
| A-033 | Implemented | Approve Timecard button and message on Time homepage | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Approve Timecard button and message on Time homepage |
| A-034 | Implemented | Confirmation dialog with OK | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Confirmation dialog with OK |
| A-035 | Implemented | Post-approval confirmation message | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Post-approval confirmation message |
| A-036 | Implemented | Remove Timecard Approval button | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Remove Timecard Approval button |
| A-037 | Implemented | Manager approval must be removed before employee can remove | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][edge] Manager approval must be removed before employee can remove |
| A-038 | Implemented | Employees cannot edit/add clock punches (policy flag) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Employees cannot edit/add clock punches (policy flag) |
| A-039 | Implemented | Salaried timecard hides regular 80 hours | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Salaried timecard hides regular 80 hours |
| A-040 | Implemented | Schedule view read-only for employees | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Schedule view read-only for employees |
| A-041 | Implemented | Employee comments on entries (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Employee comments on entries (inferred) |
| A-042 | Implemented | Pay date range fields to change period | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Pay date range fields to change period |
| A-043 | Implemented | Show Pay Class link summarizing rounding and OT rules | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Show Pay Class link summarizing rounding and OT rules |
| A-044 | Implemented | Unlock/lock icon for editability | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Unlock/lock icon for editability |
| A-045 | Implemented | Grid columns: Date, Time In, Time Out, Out Type, Hours, Earnings Code | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Grid columns: Date, Time In, Time Out, Out Type, Hours, Earnings Code |
| A-046 | Implemented | Labor charge columns (Department/Job/Location) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Labor charge columns (Department/Job/Location) |
| A-047 | Implemented | Rate Modifier column (optional) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Rate Modifier column (optional) |
| A-048 | Implemented | Shift Override column (optional) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Shift Override column (optional) |
| A-049 | Implemented | Edit Reason column / mandatory edit reason | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Edit Reason column / mandatory edit reason |
| A-050 | Implemented | Status icon per row with click-through Time Pair Detail | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Status icon per row with click-through Time Pair Detail |
| A-051 | Implemented | Status types: validation error, unprocessed, processed, warning, error, payroll adjustment | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Status types: validation error, unprocessed, processed, warning, error, payroll adjustment |
| A-052 | Implemented | Scheduled times shown light gray on unrecorded days | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Scheduled times shown light gray on unrecorded days |
| A-053 | Implemented | Default labor codes shown light gray | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Default labor codes shown light gray |
| A-054 | Implemented | Add-row icon for second time pair on a date | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Add-row icon for second time pair on a date |
| A-055 | Implemented | Weekly totals row | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Weekly totals row |
| A-056 | Implemented | Pay period totals fixed row | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Pay period totals fixed row |
| A-057 | Implemented | Tabs: Totals, Schedule, Supplemental Pay Codes, Time Off Balances | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Tabs: Totals, Schedule, Supplemental Pay Codes, Time Off Balances |
| A-058 | Implemented | Exception indicators with hover tooltip | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Exception indicators with hover tooltip |
| A-059 | Implemented | Legend link listing indicators | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Legend link listing indicators |
| A-060 | Implemented | Out Type: Lunch Punch / blank / No Lunch | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Out Type: Lunch Punch / blank / No Lunch |
| A-061 | Implemented | Hours-Based entry mode (hours per day, no in/out) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Hours-Based entry mode (hours per day, no in/out) |
| A-062 | Implemented | View Only employees | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] View Only employees |
| A-063 | Implemented | Save and Save & Calculate buttons | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Save and Save & Calculate buttons |
| A-064 | Implemented | Edits recorded in audit trail | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Edits recorded in audit trail |
| A-065 | Implemented | Editing approved timecard clears manager and employee approvals | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Editing approved timecard clears manager and employee approvals |
| A-066 | Implemented | Edit window limited to current and next pay period | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Edit window limited to current and next pay period |
| A-067 | Implemented | Timecard Manager Preferences (default view, default date, additional fields) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Timecard Manager Preferences (default view, default date, additional fields) |
| A-068 | Implemented | Multiple-employee (group) timecard view | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Multiple-employee (group) timecard view |
| A-069 | Implemented | Processed-check icon on group labor view | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Processed-check icon on group labor view |
| A-070 | Implemented | Unsaved-edit indicator (orange Save icon in WFM) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Unsaved-edit indicator (orange Save icon in WFM) |
| A-071 | Implemented | Mobile dashboard Clock entry | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Mobile dashboard Clock entry |
| A-072 | Implemented | Start Work / End Work icons | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Start Work / End Work icons |
| A-073 | Implemented | Start Meal icon and return Start Work | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Start Meal icon and return Start Work |
| A-074 | Implemented | Change Work (Transfer) with department expansion list | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Change Work (Transfer) with department expansion list |
| A-075 | Implemented | Recent Punches list | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Recent Punches list |
| A-076 | Implemented | View all Clock Options | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] View all Clock Options |
| A-077 | Implemented | Biometric sign-on enable | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Biometric sign-on enable |
| A-078 | Implemented | GPS/location stamp on punch (setting names inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] GPS/location stamp on punch (setting names inferred) |
| A-079 | Implemented | Badge ID keypad entry | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][core] Badge ID keypad entry |
| A-080 | Implemented | Face recognition oval turning green | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][core] Face recognition oval turning green |
| A-081 | Implemented | Head-tilt prompts by security level | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][secondary] Head-tilt prompts by security level |
| A-082 | Implemented | QR code login | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][secondary] QR code login |
| A-083 | Implemented | Optional fingerprint reader | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][secondary] Optional fingerprint reader |
| A-084 | Implemented | Auto logout after action or 30 seconds | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][core] Auto logout after action or 30 seconds |
| A-085 | Implemented | Supervisor menu → Employee Management → Enroll Biometrics → Enroll Face | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][secondary] Supervisor menu → Employee Management → Enroll Biometrics → Enroll Face |
| A-086 | Implemented | Offline operation and later sync | Covered in adp/js views, engine, mobile, kiosk, or reports. — [KIOSK][Kiosk][edge] Offline operation and later sync |
| A-087 | Implemented | IVR phone punch with labor transfer prompts | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Phone][edge] IVR phone punch with labor transfer prompts |
| A-088 | Partial | ADP 700 function keys: transfer, lunch, tips, last punch | Clock700 and Time Kiosk screens are explicitly labeled simulations; punches are stored in mock state only (no physical clock firmware or device bus). — [Clock][Hardware][secondary] ADP 700 function keys: transfer, lunch, tips, last punch |
| A-089 | Implemented | Double-punch prevention | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Clock][Hardware][edge] Double-punch prevention |
| A-090 | Implemented | Punch source recorded (Web/Mobile/Clock/Phone) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Punch source recorded (Web/Mobile/Clock/Phone) |
| A-091 | Implemented | Meal attestation prompt on meal punch (inferred behavior) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][All][secondary] Meal attestation prompt on meal punch (inferred behavior) |
| A-092 | Implemented | Unpaid break requires clock-out/in; paid break does not | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][All][edge] Unpaid break requires clock-out/in; paid break does not |
| A-093 | Implemented | Manager Home Exceptions By Employee section | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Manager Home Exceptions By Employee section |
| A-094 | Implemented | Links Employees in Current Pay Period / Next Pay Period (hidden if none) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Links Employees in Current Pay Period / Next Pay Period (hidden if none) |
| A-095 | Implemented | Employees with Exceptions table with Time Pair Exceptions count link | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Employees with Exceptions table with Time Pair Exceptions count link |
| A-096 | Implemented | Timecard for Employee with Exceptions page | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Timecard for Employee with Exceptions page |
| A-097 | Implemented | Per-exception Solution dropdown: Note, Approve, Use Schedule | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Per-exception Solution dropdown: Note, Approve, Use Schedule |
| A-098 | Implemented | Note is irreversible and removes from Home list | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Note is irreversible and removes from Home list |
| A-099 | Implemented | Use Schedule shows scheduled times in parentheses; disabled when no schedule | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Use Schedule shows scheduled times in parentheses; disabled when no schedule |
| A-100 | Implemented | Current/Next pay period radio toggle | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Current/Next pay period radio toggle |
| A-101 | Implemented | Submit applies solutions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Submit applies solutions |
| A-102 | Implemented | Exception severity Error/Warning/Message; only Errors block payroll | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Exception severity Error/Warning/Message; only Errors block payroll |
| A-103 | Implemented | Exception types: Missed Punch, Clocked Out Early, Late In, Unscheduled Shift, Excess Hours (inferred names beyond Clocked Out Early) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Exception types: Missed Punch, Clocked Out Early, Late In, Unscheduled Shift, Excess Hours (inferred names beyond Clocked Out Early) |
| A-104 | Implemented | Reprocessing after fix may create new exceptions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Reprocessing after fix may create new exceptions |
| A-105 | Implemented | Red cell for missed punch | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Red cell for missed punch |
| A-106 | Implemented | Tooltip on cells with exception detail | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Tooltip on cells with exception detail |
| A-107 | Implemented | Timecard Exception Report lists noted exceptions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Timecard Exception Report lists noted exceptions |
| A-108 | Implemented | Team Dashboard with Things To Do | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Team Dashboard with Things To Do |
| A-109 | Implemented | Totals Summary approval grid | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Totals Summary approval grid |
| A-110 | Implemented | Approve by time pair, row, week, whole timecard, multiple | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Approve by time pair, row, week, whole timecard, multiple |
| A-111 | Implemented | Approval stamp with approver name and timestamp | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Approval stamp with approver name and timestamp |
| A-112 | Implemented | Lock/unlock timecard by practitioner | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Lock/unlock timecard by practitioner |
| A-113 | Implemented | Approval order: employee then manager | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Approval order: employee then manager |
| A-114 | Implemented | Manager approves on behalf of absent employee | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Manager approves on behalf of absent employee |
| A-115 | Implemented | Approve / Remove Approval actions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Approve / Remove Approval actions |
| A-116 | Implemented | Approvals & Sign Offs tab appears after approval | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Approvals & Sign Offs tab appears after approval |
| A-117 | Implemented | Sign Off / Remove Sign-Off action | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Sign Off / Remove Sign-Off action |
| A-118 | Implemented | Sign-off turns timecard gray crosshatch | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Sign-off turns timecard gray crosshatch |
| A-119 | Implemented | Cannot remove approval after sign-off | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Cannot remove approval after sign-off |
| A-120 | Implemented | Approval status Full / Partial / None | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Approval status Full / Partial / None |
| A-121 | Implemented | Remove all manager approvals option | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Remove all manager approvals option |
| A-122 | Implemented | Multiple approvers per timecard | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][edge] Multiple approvers per timecard |
| A-123 | Implemented | Pending Changes approve/deny queue | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Pending Changes approve/deny queue |
| A-124 | Implemented | Pay Period Close Genie with Manager Approval column | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Pay Period Close Genie with Manager Approval column |
| A-125 | Implemented | Group Edit results with Details link on failures | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Group Edit results with Details link on failures |
| A-126 | Implemented | Approve with confirmation toast | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Approve with confirmation toast |
| A-127 | Implemented | Add time pair (Time In/Out, Out Type, Hours, Earnings Code, Labor, Edit Reason) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Add time pair (Time In/Out, Out Type, Hours, Earnings Code, Labor, Edit Reason) |
| A-128 | Implemented | Edit and delete time pairs | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Edit and delete time pairs |
| A-129 | Implemented | Edit reason list and defaults | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Edit reason list and defaults |
| A-130 | Implemented | Add non-worked time via earnings code | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Add non-worked time via earnings code |
| A-131 | Implemented | Manager mobile add entry with Earnings Code Type Worked | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][core] Manager mobile add entry with Earnings Code Type Worked |
| A-132 | Implemented | Manager mobile edit/delete entry | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Manager mobile edit/delete entry |
| A-133 | Implemented | Calculate Totals action | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Calculate Totals action |
| A-134 | Implemented | Refresh with unsaved-changes confirm | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] Refresh with unsaved-changes confirm |
| A-135 | Implemented | GoTo menu: Schedule, People Information, Attendance Details, Reports | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][core] GoTo menu: Schedule, People Information, Attendance Details, Reports |
| A-136 | Implemented | Accruals tab with move/reset accruals | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Accruals tab with move/reset accruals |
| A-137 | Implemented | Audits tab | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Audits tab |
| A-138 | Implemented | Historical Corrections tab | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Historical Corrections tab |
| A-139 | Implemented | Target Hours tab | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Target Hours tab |
| A-140 | Implemented | Rule Analysis Report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Rule Analysis Report |
| A-141 | Implemented | Table vs list timecard views | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Table vs list timecard views |
| A-142 | Implemented | Totals columns: Shift Total, Daily Total, Cumulative, All | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Totals columns: Shift Total, Daily Total, Cumulative, All |
| A-143 | Implemented | Request type dropdown | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Request type dropdown |
| A-144 | Implemented | Calendar start/end date selection | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Calendar start/end date selection |
| A-145 | Implemented | Optional comment | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Optional comment |
| A-146 | Implemented | REVIEW summary then SEND FOR APPROVAL | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] REVIEW summary then SEND FOR APPROVAL |
| A-147 | Implemented | Pending confirmation and manager email | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Pending confirmation and manager email |
| A-148 | Implemented | Email on approve/reject | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Email on approve/reject |
| A-149 | Implemented | VIEW TIME OFF REQUESTS with Pending/Approved | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] VIEW TIME OFF REQUESTS with Pending/Approved |
| A-150 | Implemented | CANCEL REQUEST → YES, CANCEL THIS | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] CANCEL REQUEST → YES, CANCEL THIS |
| A-151 | Implemented | Cannot request more than accrued, projected accrual for future dates | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Cannot request more than accrued, projected accrual for future dates |
| A-152 | Implemented | Any hour increment allowed | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Any hour increment allowed |
| A-153 | Implemented | Approved PTO auto-populates timecard when open | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][core] Approved PTO auto-populates timecard when open |
| A-154 | Implemented | PTO approved after timecard approved does not populate | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][edge] PTO approved after timecard approved does not populate |
| A-155 | Implemented | Balance formula fields Carry Over, Earned/Adjusted, Taken, Scheduled, Future Projections, Balance | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MYADP][Web][secondary] Balance formula fields Carry Over, Earned/Adjusted, Taken, Scheduled, Future Projections, Balance |
| A-156 | Implemented | "Scheduled requests are not included in the balance" message | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] "Scheduled requests are not included in the balance" message |
| A-157 | Implemented | Manager Time Off page with Requests tab and Approve/Deny | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Manager Time Off page with Requests tab and Approve/Deny |
| A-158 | Implemented | Partial approval of multi-day request | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Partial approval of multi-day request |
| A-159 | Implemented | Negative balance allowed with admin review | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Negative balance allowed with admin review |
| A-160 | Implemented | 24-hour posting rule for time off | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] 24-hour posting rule for time off |
| A-161 | Implemented | Team time-off calendar (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Team time-off calendar (inferred) |
| A-162 | Implemented | Employee schedule view | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Employee schedule view |
| A-163 | Implemented | Schedule Templates and patterns | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Schedule Templates and patterns |
| A-164 | Implemented | Assign schedule to employees | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Assign schedule to employees |
| A-165 | Implemented | Shift templates with Regular/Transfer/Break segments | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Shift templates with Regular/Transfer/Break segments |
| A-166 | Implemented | Request a Shift Swap flow | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Request a Shift Swap flow |
| A-167 | Implemented | Swap acceptance by coworker | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Swap acceptance by coworker |
| A-168 | Implemented | Supervisor approve/reject swap in Things to Do | Covered in adp/js views, engine, mobile, kiosk, or reports. — [MOBILE][Mobile][secondary] Supervisor approve/reject swap in Things to Do |
| A-169 | Implemented | Predictive scheduling tags on late changes | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][edge] Predictive scheduling tags on late changes |
| A-170 | Implemented | Predictive penalty pay code | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][edge] Predictive penalty pay code |
| A-171 | Implemented | Timekeeping Plus Scheduling add-on | Covered in adp/js views, engine, mobile, kiosk, or reports. — [RUN][Web][secondary] Timekeeping Plus Scheduling add-on |
| A-172 | Implemented | Open shifts and availability (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Open shifts and availability (inferred) |
| A-173 | Implemented | Publish schedule (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Publish schedule (inferred) |
| A-174 | Implemented | My Attendance page | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] My Attendance page |
| A-175 | Implemented | Attendance Notifications list with Specify Type filter | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Attendance Notifications list with Specify Type filter |
| A-176 | Implemented | Attendance Exceptions table with tracking code, hours, points, occurrences, excused | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Attendance Exceptions table with tracking code, hours, points, occurrences, excused |
| A-177 | Implemented | Infraction level indicator | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Infraction level indicator |
| A-178 | Implemented | Manager excuse exception | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Manager excuse exception |
| A-179 | Implemented | Corrective actions record | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Corrective actions record |
| A-180 | Implemented | Read/unread status for manager notifications | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Read/unread status for manager notifications |
| A-181 | Implemented | Prepare for Payroll icon on practitioner Home | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Prepare for Payroll icon on practitioner Home |
| A-182 | Implemented | Start Preparation checks missing time pairs / approvals / reconciliation errors | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Start Preparation checks missing time pairs / approvals / reconciliation errors |
| A-183 | Implemented | On-screen fix instructions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] On-screen fix instructions |
| A-184 | Implemented | Create payroll export file | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Create payroll export file |
| A-185 | Implemented | Finished confirmation | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Finished confirmation |
| A-186 | Implemented | Timecard Exception Report and Payroll Detail Report before closing | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Timecard Exception Report and Payroll Detail Report before closing |
| A-187 | Implemented | Move to Next Period | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Move to Next Period |
| A-188 | Implemented | Pay cycle status Open/Locked/Move Pending/Move Failed | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Pay cycle status Open/Locked/Move Pending/Move Failed |
| A-189 | Implemented | End-of-period reminder notification | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] End-of-period reminder notification |
| A-190 | Implemented | Projected Payroll and Reconciliation (Accept All/Reject All) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Projected Payroll and Reconciliation (Accept All/Reject All) |
| A-191 | Implemented | Payroll Cycle: Start, Paydata, Verify Input, Preview, Process | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][core] Payroll Cycle: Start, Paydata, Verify Input, Preview, Process |
| A-192 | Implemented | Paydata codes (01 Regular, Overtime) and hours column | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][core] Paydata codes (01 Regular, Overtime) and hours column |
| A-193 | Implemented | Preview payroll shows regular/OT/DT/PTO hours and gross | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][core] Preview payroll shows regular/OT/DT/PTO hours and gross |
| A-194 | Implemented | Automatic Pay for salaried/exception-hourly | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][secondary] Automatic Pay for salaried/exception-hourly |
| A-195 | Implemented | Locked cycle: access to locked pay cycles permission | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][edge] Locked cycle: access to locked pay cycles permission |
| A-196 | Implemented | Payroll adjustment for closed period | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][edge] Payroll adjustment for closed period |
| A-197 | Implemented | Run flow: Resolve Exceptions → Preview Payroll → Approve → Close period | Covered in adp/js views, engine, mobile, kiosk, or reports. — [RUN][Web][core] Run flow: Resolve Exceptions → Preview Payroll → Approve → Close period |
| A-198 | Implemented | FLSA work week number in pay data input | Covered in adp/js views, engine, mobile, kiosk, or reports. — [PAY][Web][secondary] FLSA work week number in pay data input |
| A-199 | Implemented | Pay Class editor (rounding, OT policies) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Pay Class editor (rounding, OT policies) |
| A-200 | Implemented | Earnings/Pay Code list | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Earnings/Pay Code list |
| A-201 | Implemented | Supplemental pay codes (units/money) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Supplemental pay codes (units/money) |
| A-202 | Implemented | Pay Cycle definitions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Pay Cycle definitions |
| A-203 | Implemented | Holiday calendar | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Holiday calendar |
| A-204 | Implemented | Labor categories & defaults | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Labor categories & defaults |
| A-205 | Implemented | Security groups, users, Is Supervisor, Administrator, Access Role | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Security groups, users, Is Supervisor, Administrator, Access Role |
| A-206 | Implemented | Time-entry type (Clocking/Time-Based/Hours-Based/View Only) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Time-entry type (Clocking/Time-Based/Hours-Based/View Only) |
| A-207 | Implemented | Edit reasons | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Edit reasons |
| A-208 | Implemented | Time clocks management | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Time clocks management |
| A-209 | Implemented | Punch Round Rules (In/Out, change point, inside/outside round & grace) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Punch Round Rules (In/Out, change point, inside/outside round & grace) |
| A-210 | Implemented | Zones (shift diff, weekend, holiday, consecutive day OT) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Zones (shift diff, weekend, holiday, consecutive day OT) |
| A-211 | Implemented | Overtimes with reset options | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Overtimes with reset options |
| A-212 | Implemented | Work Rules with default pay code and Pay As options | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Work Rules with default pay code and Pay As options |
| A-213 | Implemented | Paycode distribution & combination rule auto-generation | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Paycode distribution & combination rule auto-generation |
| A-214 | Implemented | Access profiles (FAP/ACP) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Access profiles (FAP/ACP) |
| A-215 | Implemented | Attestation templates | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Attestation templates |
| A-216 | Implemented | Time Off policies (accrual, cap, carry-over, tiers) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Time Off policies (accrual, cap, carry-over, tiers) |
| A-217 | Implemented | System Options balance display | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] System Options balance display |
| A-218 | Implemented | Notification setup (reminders) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Notification setup (reminders) |
| A-219 | Implemented | Predictive scheduling criteria/bonus/rule setup | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][edge] Predictive scheduling criteria/bonus/rule setup |
| A-220 | Implemented | Auto state overtime by work location | Covered in adp/js views, engine, mobile, kiosk, or reports. — [RUN][Web][secondary] Auto state overtime by work location |
| A-221 | Implemented | PTO plan wizard with carry-over options | Covered in adp/js views, engine, mobile, kiosk, or reports. — [RUN][Web][secondary] PTO plan wizard with carry-over options |
| A-222 | Implemented | Reports > Standard Reports > Time & Attendance | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Reports > Standard Reports > Time & Attendance |
| A-223 | Implemented | Timecard Exception Report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Timecard Exception Report |
| A-224 | Implemented | Timecard report with supervisor approval | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Timecard report with supervisor approval |
| A-225 | Implemented | Supervisor Approval Status report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Supervisor Approval Status report |
| A-226 | Implemented | Payroll Summary / Payroll Detail with Dept | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Payroll Summary / Payroll Detail with Dept |
| A-227 | Implemented | Edit Audit report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Edit Audit report |
| A-228 | Implemented | Punch Source report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Punch Source report |
| A-229 | Implemented | Approaching Weekly Overtime report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Approaching Weekly Overtime report |
| A-230 | Implemented | Actual vs Scheduled Hours variants | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Actual vs Scheduled Hours variants |
| A-231 | Implemented | Time Off Request / Balance reports | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Time Off Request / Balance reports |
| A-232 | Implemented | Posting Transaction Audit report | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Posting Transaction Audit report |
| A-233 | Implemented | Timecard with Notes, with Payroll, with Signature | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Timecard with Notes, with Payroll, with Signature |
| A-234 | Implemented | Report parameters (date range, pay cycle, supervisor, department) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Report parameters (date range, pay cycle, supervisor, department) |
| A-235 | Implemented | Export formats (PDF/Excel) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Export formats (PDF/Excel) |
| A-236 | Implemented | Employee role menu | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Employee role menu |
| A-237 | Implemented | Manager role menu | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Manager role menu |
| A-238 | Implemented | Practitioner role menu | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][core] Practitioner role menu |
| A-239 | Implemented | Security group membership vs access distinction | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Security group membership vs access distinction |
| A-240 | Implemented | Report Group gating | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Report Group gating |
| A-241 | Implemented | Per-capability permissions (edit pay codes, hours worked) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFM][Web][secondary] Per-capability permissions (edit pay codes, hours worked) |
| A-242 | Implemented | Super User (EL_ALL) role | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][secondary] Super User (EL_ALL) role |
| A-243 | Implemented | Practitioner grant for locked pay cycles | Covered in adp/js views, engine, mobile, kiosk, or reports. — [WFN][Web][edge] Practitioner grant for locked pay cycles |
| A-244 | Implemented | Weekly OT >40 at 1.5× | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][core] Weekly OT >40 at 1.5× |
| A-245 | Implemented | CA daily OT >8 / DT >12 / 7th day | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][core] CA daily OT >8 / DT >12 / 7th day |
| A-246 | Implemented | Optional rounding (5/6/15) with CA exclusion | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Optional rounding (5/6/15) with CA exclusion |
| A-247 | Implemented | DOL 7-minute rule example | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] DOL 7-minute rule example |
| A-248 | Implemented | Automatic meal deduction with No Lunch override | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Automatic meal deduction with No Lunch override |
| A-249 | Implemented | Meal break penalty pay code | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Meal break penalty pay code |
| A-250 | Implemented | Zone precedence (Holiday > Day of Week > Consecutive Day OT > Weekend > Shift Differential) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Zone precedence (Holiday > Day of Week > Consecutive Day OT > Weekend > Shift Differential) |
| A-251 | Implemented | Overtime reset precedence | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Overtime reset precedence |
| A-252 | Implemented | Weighted-average regular rate | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Weighted-average regular rate |
| A-253 | Implemented | Accrual engines (per pay / hours worked / annual) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Accrual engines (per pay / hours worked / annual) |
| A-254 | Implemented | Waiting period and caps | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][secondary] Waiting period and caps |
| A-255 | Implemented | Rate-in-effect restriction states | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][edge] Rate-in-effect restriction states |
| A-256 | Implemented | Biometric consent compliance | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][edge] Biometric consent compliance |
| A-257 | Implemented | Predictive scheduling premium | Covered in adp/js views, engine, mobile, kiosk, or reports. — [Engine][All][edge] Predictive scheduling premium |
| A-258 | Implemented | Confirmation dialogs with OK / YES for destructive actions | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] Confirmation dialogs with OK / YES for destructive actions |
| A-259 | Implemented | Success toast/banner after approval | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] Success toast/banner after approval |
| A-260 | Implemented | Empty state for no exceptions ("no timecards need attention") | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] Empty state for no exceptions ("no timecards need attention") |
| A-261 | Implemented | Salaried-employee empty-regular-hours state | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][secondary] Salaried-employee empty-regular-hours state |
| A-262 | Implemented | Security checkpoint for sensitive changes (SMS/email code) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] Security checkpoint for sensitive changes (SMS/email code) |
| A-263 | Implemented | Inline field validation with red text (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][secondary] Inline field validation with red text (inferred) |
| A-264 | Implemented | Light-gray ghost values for defaults | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][secondary] Light-gray ghost values for defaults |
| A-265 | Implemented | Pay-period selector with Previous/Next arrows (inferred) | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][secondary] Pay-period selector with Previous/Next arrows (inferred) |
| A-266 | Implemented | Totals footers bold | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][core] Totals footers bold |
| A-267 | Implemented | Printable timecard / Timecard Detail with Signature | Covered in adp/js views, engine, mobile, kiosk, or reports. — [All][Web][secondary] Printable timecard / Timecard Detail with Signature |
| A-268 | N/A | ADP Assist anomaly callouts for missing punches / excess OT | Not applicable to offline HTML mock-up. — [All][Web][secondary] ADP Assist anomaly callouts for missing punches / excess OT |
| A-269 | N/A | Language/culture setting | Not applicable to offline HTML mock-up. — [All][Web][edge] Language/culture setting |
| A-270 | N/A | EVV dual clocking note (home care) | Not applicable to offline HTML mock-up. — [All][Web][edge] EVV dual clocking note (home care) |
