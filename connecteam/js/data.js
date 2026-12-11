/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: static catalogues (plans and gating, permissions, issue types, integrations, labels).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var K = (CT.K = {});

  K.TIERS = ["limited", "basic", "advanced", "expert", "enterprise"];
  /** Rank used for gating. Small Business behaves like Expert with a few caps (see CT.plan). */
  K.RANK = { limited: 0, basic: 1, advanced: 2, small: 3, expert: 3, enterprise: 4 };
  K.TIER_LABEL = { limited: "Limited", small: "Small Business", basic: "Basic", advanced: "Advanced", expert: "Expert", enterprise: "Enterprise" };

  /** feature -> minimum tier (Operations Hub unless hub is given). */
  K.FEATURES = {
    payrollPeriod: { min: "basic", label: "Pay periods" },
    overtime: { min: "basic", label: "Overtime rules" },
    history: { min: "basic", label: "Timesheets older than 30 days" },
    reminders: { min: "basic", label: "Push reminders" },
    adminNotifications: { min: "basic", label: "Custom admin notifications" },
    export: { min: "basic", label: "Exportable timesheets" },
    nfc: { min: "basic", label: "NFC clock-ins" },
    geoAutoNfc: { min: "expert", label: "Auto clock out from fence for NFC clock-ins" },
    gps: { min: "basic", label: "GPS geolocation stamps" },
    maps: { min: "basic", label: "Maps display of clock locations" },
    modifyApprovals: { min: "basic", label: "Modify approvals" },
    tsApproval: { min: "advanced", label: "Timesheet submission and approval" },
    payrollIntegration: { min: "basic", label: "Payroll integrations", notSmall: true },
    payrollNotifications: { min: "advanced", label: "Payroll period notifications" },
    lockDays: { min: "advanced", label: "Lock days in timesheets" },
    tsIssues: { min: "expert", label: "Timesheet issues" },
    conflicts: { min: "expert", label: "Timesheet conflicts" },
    kioskOnly: { min: "advanced", label: "Kiosk-only clock in/out" },
    trackOptions: { min: "advanced", label: "Modify options to track time" },
    autoClockOut: { min: "advanced", label: "Auto clock out" },
    dailyLimit: { min: "advanced", label: "Daily work limit" },
    breaks: { min: "basic", label: "Breaks" },
    autoBreaks: { min: "advanced", label: "Automatic breaks" },
    filterScheduled: { min: "advanced", label: "Filter who is scheduled" },
    chatMulti: { min: "advanced", label: "Chat with multiple users from Today" },
    bulkActions: { min: "advanced", label: "Bulk actions" },
    geofence: { min: "advanced", label: "Geofences" },
    geoAutoClockOut: { min: "expert", label: "Auto clock-out based on geofence" },
    shiftEntries: { min: "advanced", label: "Shift entries" },
    breadcrumbs: { min: "expert", label: "Breadcrumbs (live GPS route)" },
    limitations: { min: "expert", label: "Clocking limitations" },
    customExport: { min: "expert", label: "Custom report export" },
    schedVsActual: { min: "advanced", label: "Scheduled vs actual hours" },
    automations: { min: "advanced", label: "Automations" },
    autoReports: { min: "expert", label: "Automated reports" },
    rounding: { min: "advanced", label: "Timesheet rounding" },
    payRates: { min: "advanced", label: "Pay rates" },
    waiveBreak: { min: "expert", label: "Waived breaks and California rules" },
    autoEndPaidBreak: { min: "expert", label: "Auto end a paid break" },
    breakPremium: { min: "expert", label: "Break premiums" },
    weightedOT: { min: "expert", label: "Weighted overtime" },
    subJobs: { min: "advanced", label: "Sub-jobs" },
    deepPermissions: { min: "expert", label: "Deep permissions" },
    managerPermissions: { min: "advanced", label: "Manager permissions" },
    api: { min: "expert", label: "API access and webhooks" },
    sso: { min: "enterprise", label: "SSO and HRIS API" },
    archiveUsers: { min: "advanced", label: "Archive users" },
    employeeSubmit: { min: "advanced", label: "Timesheet submission" },
    closePeriods: { min: "advanced", label: "Close pay periods" },
    schedRepeat: { min: "advanced", label: "Repeating shifts" },
    schedTemplates: { min: "advanced", label: "Shift templates and week templates" },
    schedBulk: { min: "advanced", label: "Bulk shift add" },
    schedAvailability: { min: "advanced", label: "Employee availability" },
    schedReplacements: { min: "advanced", label: "Shift replacements" },
    schedAutoAssign: { min: "expert", label: "Auto-assign shifts" },
    schedAttendance: { min: "advanced", label: "Shift attendance status" },
    schedLabor: { min: "advanced", label: "Labor cost row" },
    schedCustomFields: { min: "expert", label: "Custom shift fields" },
    schedLimits: { min: "expert", label: "Scheduling limitations" },
    schedImportTs: { min: "advanced", label: "Import published shifts into timesheets" },
    toCarryover: { min: "advanced", label: "Carryover, yearly accrual limit and negative balance", hub: "hr" },
    toLimitations: { min: "expert", label: "Time off request limitations", hub: "hr" },
    toApproval: { min: "basic", label: "Time off approval", hub: "hr" },
  };

  /** Numeric caps by tier (Infinity = unlimited). */
  K.LIMITS = {
    clocks: { limited: 1, basic: 1, advanced: 3, expert: 6, small: 1, enterprise: Infinity },
    jobs: { limited: 5, basic: Infinity, advanced: Infinity, expert: Infinity, small: Infinity, enterprise: Infinity },
    subJobs: { limited: 0, basic: 0, advanced: 3, expert: Infinity, small: Infinity, enterprise: Infinity },
    geofences: { limited: 0, basic: 0, advanced: 10, expert: Infinity, small: Infinity, enterprise: Infinity },
    shiftFields: { limited: 0, basic: 0, advanced: 2, expert: Infinity, small: Infinity, enterprise: Infinity },
    autoReports: { limited: 0, basic: 0, advanced: 0, expert: 3, small: 3, enterprise: Infinity },
    schedulers: { limited: 1, basic: 1, advanced: 6, expert: 12, small: 1, enterprise: Infinity },
    breakPolicies: { limited: 0, basic: 2, advanced: Infinity, expert: Infinity, small: Infinity, enterprise: Infinity },
    timeOffPolicies: { limited: 0, basic: 6, advanced: 9, expert: Infinity, small: 9, enterprise: Infinity },
    shiftTasks: { limited: 1, basic: 1, advanced: 5, expert: Infinity, small: 5, enterprise: Infinity },
    liveLinks: { limited: 1, basic: 1, advanced: 6, expert: Infinity, small: 1, enterprise: Infinity },
  };

  K.PRICES = {
    ops: {
      limited: { yearly: 0, monthly: 0, seat: null, tag: "Essentials only. Free for up to 30 users." },
      small: { yearly: 0, monthly: 0, seat: null, tag: "All hubs and all features, free for up to 10 users." },
      basic: { yearly: 29, monthly: 35, seat: "$0.8 / $1.0", tag: "Kick-start with the essentials" },
      advanced: { yearly: 49, monthly: 59, seat: "$2.5 / $3.0", tag: "Work faster and save time" },
      expert: { yearly: 99, monthly: 119, seat: "$4.2 / $5.0", tag: "Automate your processes" },
      enterprise: { yearly: null, monthly: null, seat: null, tag: "A pricing plan customized for your business" },
    },
    other: {
      limited: { yearly: 0, monthly: 0, seat: null },
      basic: { yearly: 29, monthly: 35, seat: "$0.5 / $0.6" },
      advanced: { yearly: 49, monthly: 59, seat: "$1.5 / $1.8" },
      expert: { yearly: 99, monthly: 119, seat: "$3 / $3.6" },
      enterprise: { yearly: null, monthly: null, seat: null },
    },
  };
  K.HUBS = [
    { id: "ops", name: "Operations Hub", sub: "Time Clock, Job Scheduling, Forms, Quick Tasks" },
    { id: "comm", name: "Communications Hub", sub: "Chat, Updates, Directory" },
    { id: "hr", name: "HR & Skills Hub", sub: "Time Off, Documents" },
  ];

  /* ---------------- permissions ---------------- */
  K.TC_PERMS = [
    { key: "view", label: "View", locked: true },
    { key: "approveRequests", label: "Approve Requests" },
    { key: "editTimesheets", label: "Edit Timesheets" },
    { key: "editSettings", label: "Edit Settings" },
    { key: "addDelete", label: "Add & Delete Time Clocks" },
  ];
  K.DEEP_PERMS = [
    { key: "lockDays", label: "Lock and unlock days" },
    { key: "deleteEntries", label: "Delete shifts and breaks" },
    { key: "exportTimesheets", label: "Export timesheets" },
    { key: "ignoreIssues", label: "Ignore timesheet issues" },
  ];
  K.PERM_CATEGORIES = ["System & General", "Users Information", "Operations", "Communication", "HR"];

  /* ---------------- issue types ---------------- */
  K.ISSUE_TYPES = {
    conflict: { label: "Conflict", tone: "red" },
    breakMissed: { label: "Missed break", tone: "red" },
    breakLate: { label: "Late break", tone: "amber" },
    breakShort: { label: "Short break", tone: "amber" },
    breakOutside: { label: "Outside hours", tone: "amber" },
    breakWaived: { label: "Waived break", tone: "gray" },
    missingRate: { label: "Missing pay rate", tone: "red" },
    autoClockOut: { label: "Auto clock out", tone: "red" },
    pendingTimeOff: { label: "Pending time off request", tone: "amber" },
    emptyDay: { label: "Empty working day", tone: "gray" },
    outsideFence: { label: "Clocked outside geofence", tone: "amber" },
  };

  K.NOTIFY_KINDS = [
    { id: "empAddsShift", label: "Employee adds a shift" },
    { id: "empEditsShift", label: "Employee edits a shift" },
    { id: "exceedsLimit", label: "Employee exceeds work-hour limits" },
    { id: "autoClockedOut", label: "Employee is auto-clocked-out" },
    { id: "pendingRequests", label: "Requests pending approval" },
    { id: "submitted", label: "Employee submits a timesheet" },
    { id: "clockInOut", label: "Employee clocks in or out" },
    { id: "adminDecision", label: "Another admin approved or declined a shift" },
    { id: "geofence", label: "Employee leaves a geofence" },
    { id: "overtime", label: "Employee is approaching overtime" },
    { id: "timeOffRequest", label: "Time off request" },
    { id: "shiftSwap", label: "Shift swap, offer or claim request" },
  ];

  K.DEVICES = { mobile: "Mobile", pc: "PC", kiosk: "Kiosk", nfc: "NFC", api: "API", admin: "Admin", autoClockOut: "Auto clock out" };
  K.AUTO_REASONS = {
    dailyLimit: "This shift ended automatically because the daily limit was reached",
    hourLimit: "This shift ended automatically after the maximum shift length",
    schedulerShiftEnded: "This shift ended automatically at the end of the scheduled shift",
    geofenceExit: "This shift ended automatically because {name} left the working zone",
    disabledGps: "{name} turned off their GPS",
    disabledGpsPermission: "{name} turned off location permissions",
  };

  K.CYCLES = [
    { value: "none", label: "No predefined cycle" },
    { value: "1w", label: "1 Week" },
    { value: "2w", label: "2 Weeks" },
    { value: "4w", label: "4 Weeks" },
    { value: "twice", label: "Twice a month" },
    { value: "1m", label: "1 Month" },
  ];
  K.WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  /* ---------------- integrations ---------------- */
  K.PAYROLL_PROVIDERS = [
    { id: "gusto", name: "Gusto", region: "US", color: "#F45D48", exports: "Regular, OT, double OT, PTO, jobs", note: "Hourly employees only. Contractors via CSV.", jobModes: ["Don't include jobs", "By job", "By job and sub-job"], pto: ["Sick leave", "Paid time off", "Public holiday"], file: "json" },
    { id: "qbo", name: "QuickBooks Online", region: "US / global", color: "#2CA01C", exports: "Total hours and jobs", note: "No PTO or overtime breakdown. Jobs map to Customer / Sub-customer / Item.", jobModes: ["Don't include jobs", "By job", "By job and sub-job"], pto: [], file: "json" },
    { id: "xero", name: "Xero", region: "AU, UK, NZ", color: "#13B5EA", exports: "Hours and earnings rates", note: "Pay-item mapping required.", jobModes: [], pto: ["Annual leave", "Sick leave"], file: "json" },
    { id: "paychex", name: "Paychex Flex", region: "US", color: "#0072CE", exports: "Regular, OT, double OT, PTO, jobs, optional pay rates", note: "W-2 and 1099.", jobModes: ["Don't include jobs", "By job"], pto: ["PTO", "Sick"], file: "json" },
    { id: "adp_wfn", name: "ADP Workforce Now", region: "US / CA", color: "#D0271D", exports: "Hours by earnings code", note: "Earnings codes REG, OT, DT, PTO.", jobModes: [], pto: ["PTO", "SICK"], file: "csv" },
    { id: "adp_run", name: "ADP Run", region: "US", color: "#D0271D", exports: "Hours by earnings code (template file)", note: "Export template for ADP Run.", jobModes: [], pto: [], file: "csv" },
    { id: "prismhr", name: "PrismHR", region: "US", color: "#00857C", exports: "Hours", note: "PEO.", jobModes: [], pto: [], file: "csv" },
    { id: "myob", name: "MYOB Business", region: "AU / NZ", color: "#6100A5", exports: "Hours", note: "", jobModes: [], pto: [], file: "csv" },
    { id: "qb_desktop", name: "QuickBooks Desktop (template)", region: "US", color: "#2CA01C", exports: "IIF-style template file", note: "Import the file in QuickBooks Desktop.", jobModes: [], pto: [], file: "iif" },
    { id: "sage", name: "Sage 50 / 200 (template)", region: "UK", color: "#00D639", exports: "Template file", note: "", jobModes: [], pto: [], file: "csv" },
  ];

  K.OTHER_INTEGRATIONS = [
    { id: "zapier", name: "Zapier", group: "Automation", text: "Triggers: clock in, clock out, NFC clock-in, timesheet approved. Actions: create shift, create time off.", min: "advanced" },
    { id: "bamboo", name: "BambooHR", group: "HRIS", text: "Sync users from BambooHR into Connecteam.", min: "basic" },
    { id: "square", name: "Square", group: "POS", text: "Import sales to compare labor cost against sales.", min: "advanced" },
    { id: "clover", name: "Clover", group: "POS", text: "Import sales to compare labor cost against sales.", min: "advanced" },
    { id: "shopify", name: "Shopify", group: "POS", text: "Import sales to compare labor cost against sales.", min: "advanced" },
    { id: "lightspeed", name: "Lightspeed K-series", group: "POS", text: "Import sales to compare labor cost against sales.", min: "advanced" },
    { id: "teams", name: "Microsoft Teams", group: "Messaging", text: "Send clock-in and approval notifications to a Teams channel.", min: "basic" },
    { id: "gcal", name: "Google Calendar", group: "Calendar", text: "Sync published shifts to your personal calendar.", min: "basic" },
    { id: "outlook", name: "Outlook Calendar", group: "Calendar", text: "Sync published shifts to your personal calendar.", min: "basic" },
    { id: "clair", name: "Earned Wage Access (Clair)", group: "Pay", text: "Employees can advance earned wages. On by default. Owner only.", min: "limited" },
  ];

  K.BAMBOO_FIXTURE = [
    { name: "Ravi Kapoor", email: "ravi.kapoor@northwindlabs.test", title: "Field Technician", dept: "Field Services", branch: "acme" },
    { name: "Isabel Moreno", email: "isabel.moreno@northwindlabs.test", title: "Support Specialist", dept: "Support", branch: "hq" },
  ];

  /** Payroll Totals / Timesheets export option labels. */
  K.TS_EXPORT_OPTIONS = [
    { id: "userFields", label: "Include more user fields (employee ID, department)" },
    { id: "attachments", label: "Include shift attachments (shift entries)" },
    { id: "layers", label: "Include shift layers" },
    { id: "rates", label: "Include hourly rates" },
    { id: "schedTitles", label: "Include scheduled shift titles" },
    { id: "shortCodes", label: "Use short codes for dropdown attachments" },
    { id: "device", label: "Include punch device" },
    { id: "noEntries", label: "Include users with no entries" },
    { id: "dayName", label: "Show day name in date column" },
    { id: "nameEvery", label: "User name on every row" },
    { id: "attEvery", label: "Shift attachments on every row" },
    { id: "jobCodes", label: "Include job codes" },
    { id: "conditions", label: "Include pay rule conditions breakdown" },
    { id: "subJobs", label: "Include job sub items" },
  ];

  K.HOLIDAY_EXTRA = [];
  K.ICON_CHOICES = ["clock", "calendar", "users", "briefcase", "clipboard", "message", "book", "star", "tag", "flag", "zap", "layers", "wallet", "pin"];
  K.SECTION_COLORS = ["#2D6CF6", "#7B4DFF", "#0B8A6F", "#E07B00", "#D6336C", "#0B3858"];
})();
