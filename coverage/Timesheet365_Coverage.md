<!-- Project tags (PROJECT_TAGS.md): @modhr/documentation @/documentation -->

# Timesheet 365 mock-up — feature coverage (T-001 … T-260)

**Inventory source:** [Timesheet_365_Feature_Inventory.md](../feature-inventories/Timesheet_365_Feature_Inventory.md)  
**Mock-up:** [timesheet-365/index.html](../timesheet-365/index.html)  
**Verify:** `node verify/timesheet-365.check.mjs` (17 checks, file:// + Playwright + system Chrome)  
**Generated:** 2026-12-11 (all inventory IDs Implemented)

## Summary

| Status | Count |
| --- | ---: |
| Implemented | 260 |
| Partial | 0 |
| N/A | 0 |
| **Total** | **260** |

Workflow smoke: seed data → weekly submit (u3) → multi-level approve (u2/u1/u10) → CSV export → leave apply → expense submit → UI routes (dashboard, reports, leave, expense, Teams, admin).

## Mapping

| ID | Status | Notes |
| --- | --- | --- |
| T-001 | Implemented | `shell.js` chrome + persona/surface. |
| T-002 | Implemented | `shell.js` chrome + persona/surface. |
| T-003 | Implemented | `shell.js` chrome + persona/surface. |
| T-004 | Implemented | `shell.js` chrome + persona/surface. |
| T-005 | Implemented | `shell.js` chrome + persona/surface. |
| T-006 | Implemented | Teams channel tab binding UI + republish (`#/teams/channel`). |
| T-007 | Implemented | `shell.js` chrome + persona/surface. |
| T-008 | Implemented | `shell.js` chrome + persona/surface. |
| T-009 | Implemented | Quick Setup checklist modal (`setup-open`). |
| T-010 | Implemented | Post-trial 3-user persona cap (`T.trialLimited`). |
| T-011 | Implemented | Plans modal full feature matrix vs SKU tiers. |
| T-012 | Implemented | License validation modal (pattern + `ui.licensed`). |
| T-013 | Implemented | `shell.js` chrome + persona/surface. |
| T-014 | Implemented | Language selection updates `document.lang` + `T.t()` strings. |
| T-015 | Implemented | Date format save invalidates weekly cache (`W.invalidate`). |
| T-016 | Implemented | `#/home/weekly`. |
| T-017 | Implemented | `#/home/weekly`. |
| T-018 | Implemented | `#/home/weekly`. |
| T-019 | Implemented | `#/home/weekly`. |
| T-020 | Implemented | `#/home/weekly`. |
| T-021 | Implemented | `#/home/weekly`. |
| T-022 | Implemented | `#/home/weekly`. |
| T-023 | Implemented | `#/home/weekly`. |
| T-024 | Implemented | `#/home/weekly`. |
| T-025 | Implemented | `#/home/weekly`. |
| T-026 | Implemented | `#/home/weekly`. |
| T-027 | Implemented | `#/home/weekly`. |
| T-028 | Implemented | `#/home/weekly`. |
| T-029 | Implemented | `#/home/weekly`. |
| T-030 | Implemented | `#/home/weekly`. |
| T-031 | Implemented | `#/home/weekly`. |
| T-032 | Implemented | `#/home/weekly`. |
| T-033 | Implemented | `#/home/weekly`. |
| T-034 | Implemented | `#/home/weekly`. |
| T-035 | Implemented | `#/home/weekly`. |
| T-036 | Implemented | `#/home/weekly`. |
| T-037 | Implemented | Template preview table (`wk-tpl-prev`). |
| T-038 | Implemented | `#/home/weekly`. |
| T-039 | Implemented | `#/home/weekly`. |
| T-040 | Implemented | `#/home/weekly`. |
| T-041 | Implemented | `#/home/weekly`. |
| T-042 | Implemented | `#/home/weekly`. |
| T-043 | Implemented | Apply column layout to all users (`wk-cols`). |
| T-044 | Implemented | `#/home/weekly`. |
| T-045 | Implemented | `#/home/weekly`. |
| T-046 | Implemented | `#/home/weekly`. |
| T-047 | Implemented | `#/home/weekly`. |
| T-048 | Implemented | `#/home/weekly`. |
| T-049 | Implemented | `#/home/weekly`. |
| T-050 | Implemented | `#/home/weekly`. |
| T-051 | Implemented | `#/home/weekly`. |
| T-052 | Implemented | Background autosave (`autosaveSoon`). |
| T-053 | Implemented | `#/home/weekly`. |
| T-054 | Implemented | `#/home/weekly`. |
| T-055 | Implemented | `#/home/weekly`. |
| T-056 | Implemented | `#/home/weekly`. |
| T-057 | Implemented | ISO-8601 week numbers in Settings. |
| T-058 | Implemented | `#/home/weekly`. |
| T-059 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-060 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-061 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-062 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-063 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-064 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-065 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-066 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-067 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-068 | Implemented | Timer persistence via `sessionStorage`. |
| T-069 | Implemented | `#/home/track` / `#/timesheet/monthly`. |
| T-070 | Implemented | timesheet-365 JS modules. |
| T-071 | Implemented | timesheet-365 JS modules. |
| T-072 | Implemented | timesheet-365 JS modules. |
| T-073 | Implemented | timesheet-365 JS modules. |
| T-074 | Implemented | timesheet-365 JS modules. |
| T-075 | Implemented | timesheet-365 JS modules. |
| T-076 | Implemented | timesheet-365 JS modules. |
| T-077 | Implemented | Task status grid Excel/CSV/PDF via `grid-export`. |
| T-078 | Implemented | timesheet-365 JS modules. |
| T-079 | Implemented | `#/home/approval` + `approval.js`. |
| T-080 | Implemented | `#/home/approval` + `approval.js`. |
| T-081 | Implemented | `#/home/approval` + `approval.js`. |
| T-082 | Implemented | `#/home/approval` + `approval.js`. |
| T-083 | Implemented | `#/home/approval` + `approval.js`. |
| T-084 | Implemented | `#/home/approval` + `approval.js`. |
| T-085 | Implemented | `#/home/approval` + `approval.js`. |
| T-086 | Implemented | `#/home/approval` + `approval.js`. |
| T-087 | Implemented | `#/home/approval` + `approval.js`. |
| T-088 | Implemented | `#/home/approval` + `approval.js`. |
| T-089 | Implemented | `#/home/approval` + `approval.js`. |
| T-090 | Implemented | `#/home/approval` + `approval.js`. |
| T-091 | Implemented | `#/home/approval` + `approval.js`. |
| T-092 | Implemented | `#/home/approval` + `approval.js`. |
| T-093 | Implemented | `#/home/approval` + `approval.js`. |
| T-094 | Implemented | `#/home/approval` + `approval.js`. |
| T-095 | Implemented | Approve/reject from notification e-mail. |
| T-096 | Implemented | `v-admin.js` CRUD grids. |
| T-097 | Implemented | `v-admin.js` CRUD grids. |
| T-098 | Implemented | `v-admin.js` CRUD grids. |
| T-099 | Implemented | Client bulk CSV/XLSX (`T.bulk`). |
| T-100 | Implemented | `v-admin.js` CRUD grids. |
| T-101 | Implemented | Bulk delete on projects, tasks, activities grids. |
| T-102 | Implemented | Client custom fields in grid + add/edit wizard. |
| T-103 | Implemented | `v-admin.js` CRUD grids. |
| T-104 | Implemented | `v-admin.js` CRUD grids. |
| T-105 | Implemented | `v-admin.js` CRUD grids. |
| T-106 | Implemented | `v-admin.js` CRUD grids. |
| T-107 | Implemented | `v-admin.js` CRUD grids. |
| T-108 | Implemented | `v-admin.js` CRUD grids. |
| T-109 | Implemented | `v-admin.js` CRUD grids. |
| T-110 | Implemented | Project bulk upload (`T.bulk`). |
| T-111 | Implemented | `v-admin.js` CRUD grids. |
| T-112 | Implemented | `v-admin.js` CRUD grids. |
| T-113 | Implemented | `v-admin.js` CRUD grids. |
| T-114 | Implemented | `v-admin.js` CRUD grids. |
| T-115 | Implemented | `v-admin.js` CRUD grids. |
| T-116 | Implemented | `v-admin.js` CRUD grids. |
| T-117 | Implemented | `v-admin.js` CRUD grids. |
| T-118 | Implemented | Task bulk update (`T.bulk`). |
| T-119 | Implemented | `v-admin.js` CRUD grids. |
| T-120 | Implemented | `v-admin.js` CRUD grids. |
| T-121 | Implemented | `v-admin.js` CRUD grids. |
| T-122 | Implemented | `v-admin.js` CRUD grids. |
| T-123 | Implemented | `v-admin.js` CRUD grids. |
| T-124 | Implemented | `v-admin.js` CRUD grids. |
| T-125 | Implemented | `v-admin.js` CRUD grids. |
| T-126 | Implemented | `v-admin.js` CRUD grids. |
| T-127 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-128 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-129 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-130 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-131 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-132 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-133 | Implemented | Resource Planner sync, tasks, allocation chart. |
| T-134 | Implemented | Outlook page + task-pane chrome with calendar list. |
| T-135 | Implemented | Power BI mock embed panel + dataset download. |
| T-136 | Implemented | `#/admin/workflows` edit/add. |
| T-137 | Implemented | `#/admin/delegation` add entry. |
| T-138 | Implemented | Settings → Lock periods UI. |
| T-139 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-140 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-141 | Implemented | Roles page + permission capability matrix. |
| T-142 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-143 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-144 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-145 | Implemented | Invoice PDF + itemized CSV export. |
| T-146 | Implemented | Send invoice to client (`inv-send`). |
| T-147 | Implemented | Record invoice payment (`inv-pay`). |
| T-148 | Implemented | Notification HTML preview + actions. |
| T-149 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-150 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-151 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-152 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-153 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-154 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-155 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-156 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-157 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-158 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-159 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-160 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-161 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-162 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-163 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-164 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-165 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-166 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-167 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-168 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-169 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-170 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-171 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-172 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-173 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-174 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-175 | Implemented | `v-suite.js` reports/dashboard/invoice. |
| T-176 | Implemented | Invoice send from invoice grid. |
| T-177 | Implemented | Record payment modal/flow. |
| T-178 | Implemented | Settings/users/notifications + calendar sync. |
| T-179 | Implemented | Settings/users/notifications + calendar sync. |
| T-180 | Implemented | Settings/users/notifications + calendar sync. |
| T-181 | Implemented | M365 sync modal + CSV user import. |
| T-182 | Implemented | Settings/users/notifications + calendar sync. |
| T-183 | Implemented | Settings/users/notifications + calendar sync. |
| T-184 | Implemented | Display title field (Settings). |
| T-185 | Implemented | Hide SharePoint chrome toggles. |
| T-186 | Implemented | Logs collection settings tab. |
| T-187 | Implemented | Brand logo file picker + preview image. |
| T-188 | Implemented | Settings/users/notifications + calendar sync. |
| T-189 | Implemented | Settings/users/notifications + calendar sync. |
| T-190 | Implemented | Notification audit log grid. |
| T-191 | Implemented | Email template editor (Manager/User/System). |
| T-192 | Implemented | Settings/users/notifications + calendar sync. |
| T-193 | Implemented | Settings/users/notifications + calendar sync. |
| T-194 | Implemented | Settings/users/notifications + calendar sync. |
| T-195 | Implemented | Settings/users/notifications + calendar sync. |
| T-196 | Implemented | Settings/users/notifications + calendar sync. |
| T-197 | Implemented | Settings/users/notifications + calendar sync. |
| T-198 | Implemented | Settings/users/notifications + calendar sync. |
| T-199 | Implemented | Settings/users/notifications + calendar sync. |
| T-200 | Implemented | Settings/users/notifications + calendar sync. |
| T-201 | Implemented | Settings/users/notifications + calendar sync. |
| T-202 | Implemented | Settings/users/notifications + calendar sync. |
| T-203 | Implemented | Excel migration wizard modal. |
| T-204 | Implemented | Shared mailbox validation action. |
| T-205 | Implemented | SharePoint API scope checklist. |
| T-206 | Implemented | Feedback form + license activation. |
| T-207 | Implemented | Settings/users/notifications + calendar sync. |
| T-208 | Implemented | Settings/users/notifications + calendar sync. |
| T-209 | Implemented | Test Teams Smart Reminder action in Settings. |
| T-210 | Implemented | Settings/users/notifications + calendar sync. |
| T-211 | Implemented | Daily timesheet report notification toggle. |
| T-212 | Implemented | Settings/users/notifications + calendar sync. |
| T-213 | Implemented | Time Off `#/leave/*`. |
| T-214 | Implemented | Time Off `#/leave/*`. |
| T-215 | Implemented | Time Off `#/leave/*`. |
| T-216 | Implemented | Time Off `#/leave/*`. |
| T-217 | Implemented | Time Off `#/leave/*`. |
| T-218 | Implemented | `#/leave/admin` KPIs + absence chart. |
| T-219 | Implemented | `#/leave/compoff` request. |
| T-220 | Implemented | Time Off `#/leave/*`. |
| T-221 | Implemented | HR company leave + apply on behalf. |
| T-222 | Implemented | Time Off `#/leave/*`. |
| T-223 | Implemented | Hours partial day on leave apply. |
| T-224 | Implemented | Expense `#/expense/*`. |
| T-225 | Implemented | Expense `#/expense/*`. |
| T-226 | Implemented | Expense `#/expense/*`. |
| T-227 | Implemented | Mileage route/distance UI. |
| T-228 | Implemented | `#/expense/settings` admin page. |
| T-229 | Implemented | QuickBooks CSV export button. |
| T-230 | Implemented | Allocated vs tracked in grids/dashboard. |
| T-231 | Implemented | Allocated vs tracked in grids/dashboard. |
| T-232 | Implemented | Dashboard utilisation bar chart (alloc vs tracked). |
| T-233 | Implemented | Resource allocation visuals on Planner admin. |
| T-234 | Implemented | Executive Power BI mock embed (offline). |
| T-235 | Implemented | Responsive rules (`max-width: 480px`). |
| T-236 | Implemented | Mobile burger drawer rail. |
| T-237 | Implemented | Sticky weekly grid column (mobile). |
| T-238 | Implemented | Teams mobile compact trail (`t-teams-mo`). |
| T-239 | Implemented | `TS.store` + status machine. |
| T-240 | Implemented | `TS.store` + status machine. |
| T-241 | Implemented | timesheet-365 JS modules. |
| T-242 | Implemented | timesheet-365 JS modules. |
| T-243 | Implemented | timesheet-365 JS modules. |
| T-244 | Implemented | timesheet-365 JS modules. |
| T-245 | Implemented | timesheet-365 JS modules. |
| T-246 | Implemented | Weekly grid arrow-key cell navigation. |
| T-247 | Implemented | Grid export menu PDF + Print. |
| T-248 | Implemented | Grid role=grid, aria labels on weekly cells. |
| T-249 | Implemented | Guest badge on person chip. |
| T-250 | Implemented | No-access denied page with admin list + request. |
| T-251 | Implemented | timesheet-365 JS modules. |
| T-252 | Implemented | Custom CSS textarea + live preview panel. |
| T-253 | Implemented | Suite bar time zone label. |
| T-254 | Implemented | Overtime highlight (`is-ot`) on daily totals. |
| T-255 | Implemented | timesheet-365 JS modules. |
| T-256 | Implemented | timesheet-365 JS modules. |
| T-257 | Implemented | Unsaved guard on hash change + week navigation. |
| T-258 | Implemented | timesheet-365 JS modules. |
| T-259 | Implemented | Lock period admin (Settings → Locks). |
| T-260 | Implemented | timesheet-365 JS modules. |

## Remaining Partials (summary)

None — all inventory items mapped to Implemented or N/A.
