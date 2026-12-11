/*
 * QuickBooks Time mock-up: constants and the sample company (extends TS.seed.build).
 * Unofficial, offline reconstruction. Not affiliated with Intuit.
 */
(function (root) {
  "use strict";
  var D = TS.d;
  var QB = (root.QB = { v: {}, acts: {}, chg: {}, inp: {}, ui: {}, calc: {}, clock: {}, ts: {}, appr: {}, auto: {}, rep: {}, plan: {}, lbl: {}, fmt: {}, I: {}, mob: {}, kiosk: {}, mapx: {}, qbo: {}, to: {}, sch: {}, team: {}, jobs: {} });

  QB.PLANS = {
    Premium: { base: 20, perUser: 10, tag: "Easily track time and attendance for your team, no matter where they work." },
    Elite: { base: 40, perUser: 12, tag: "Meet deadlines with real-time project collaboration and time tracking." },
  };
  QB.QBO_TIERS = ["Essentials", "Plus", "Advanced", "Workforce Premium", "Workforce Elite"];

  QB.COLORS = [
    ["Light Red", "#FAB3AE"], ["Red", "#F44336"], ["Light Orange", "#F8C499"], ["Beet", "#BF1959"], ["Pink", "#E91E63"], ["Crimson", "#8A2731"],
    ["Grey", "#888888"], ["Light Green", "#B3D9B5"], ["Green", "#43A047"], ["Teal", "#009688"], ["Slate", "#486B7A"], ["Blue Grey", "#78909C"],
    ["Light Blue", "#A6D5FA"], ["Blue", "#2196F3"], ["Indigo", "#3F51B5"], ["Deep Purple", "#673AB7"], ["Light Purple", "#D7A8DF"], ["Purple", "#9C27B0"],
    ["Black", "#010101"], ["Brown", "#785548"], ["Orange", "#EF6C00"], ["Light Olive", "#CDC8A2"], ["Olive", "#827717"], ["Bloomy Plum", "#6A5E72"],
  ];

  QB.USER_TYPES = [
    { id: "admin", label: "Administrator" },
    { id: "payroll", label: "Payroll Manager" },
    { id: "custom", label: "Custom" },
    { id: "worker", label: "Worker" },
  ];

  QB.PERMS = [
    { k: "admin", label: "Account management", help: "Change company settings, add-ons and integrations", adminOnly: true },
    { k: "mobile", label: "Mobile time entry", help: "Clock in and out with the QuickBooks Workforce app" },
    { k: "pin_login", label: "Kiosk time entry", help: "Clock in and out at a Time Kiosk with a PIN" },
    { k: "manage_my_timesheets", label: "Manage my timesheets", help: "Add, edit and delete own time on the web and the app" },
    { k: "status_box", label: "See \"Who's Working\"", help: "See who is on the clock and where" },
    { k: "reports", label: "View timesheet reports for all team members", help: "Run every report except Approvals" },
    { k: "approve_timesheets", label: "Approve or reject timesheets for all team members", help: "Use the Approvals report" },
    { k: "manage_timesheets", label: "Manage timesheets for all team members", help: "View, edit and delete any timesheet" },
    { k: "manage_authorization", label: "Manage authorization", help: "Authorize computers and IP addresses", adminOnly: true },
    { k: "manage_users", label: "Manage team members and groups", help: "Add, edit and archive team members" },
    { k: "manage_jobcodes", label: "Manage jobs/customers, custom fields for company", help: "Create and edit customers and custom fields" },
    { k: "manage_timeoff", label: "Manage time off", help: "Approve requests and adjust balances" },
    { k: "external_access", label: "External access", help: "API and single sign-on access", adminOnly: true },
  ];
  QB.VIEW_SCHEDULE = [["own", "Own"], ["group", "Group"], ["company", "Company"]];
  QB.MANAGE_SCHEDULE = [["none", "None"], ["own", "Own"], ["group", "Group"], ["company", "Company"]];

  QB.defaultPerms = function (type) {
    var all = {};
    QB.PERMS.forEach(function (p) { all[p.k] = false; });
    var p = TS.clone(all);
    if (type === "admin") {
      QB.PERMS.forEach(function (x) { p[x.k] = true; });
      p.view_schedule = "company";
      p.manage_schedule = "company";
    } else if (type === "payroll") {
      ["mobile", "pin_login", "manage_my_timesheets", "status_box", "reports", "approve_timesheets", "manage_timeoff"].forEach(function (k) { p[k] = true; });
      p.view_schedule = "company";
      p.manage_schedule = "none";
    } else if (type === "custom") {
      ["mobile", "manage_my_timesheets", "status_box"].forEach(function (k) { p[k] = true; });
      p.view_schedule = "group";
      p.manage_schedule = "group";
    } else {
      ["mobile", "manage_my_timesheets"].forEach(function (k) { p[k] = true; });
      p.view_schedule = "own";
      p.manage_schedule = "none";
    }
    return p;
  };

  QB.ADDONS = [
    { id: "approvals", name: "Approvals", cat: "Approvals", desc: "Team members submit timesheets, managers approve, reject and lock time." },
    { id: "breaks", name: "Breaks", cat: "Time Entry", desc: "Manual and automatic paid or unpaid breaks." },
    { id: "customFields", name: "Custom Fields", cat: "Time Entry", desc: "Add your own fields to timesheets, jobs, team members and shifts." },
    { id: "overtimeAlerts", name: "Overtime Alerts", cat: "Payroll", desc: "Warn employees, managers and admins before overtime starts." },
    { id: "timeOffCodes", name: "Time Off Codes", cat: "Payroll", desc: "Paid and unpaid time off codes, accruals and requests." },
    { id: "rounding", name: "Timesheet Rounding", cat: "Payroll", desc: "Round clock in and clock out punches up, down or to the nearest increment." },
    { id: "kiosk", name: "Time Clock Kiosk", cat: "Time Entry", desc: "Punch clock for a shared tablet or computer with PIN and photo capture." },
    { id: "schedule", name: "Schedule", cat: "Time Entry", desc: "Shifts, open shifts, templates and published schedules." },
    { id: "timeCardSelector", name: "Time Card Selector", cat: "Time Entry", desc: "Choose which time entry tools your team can use." },
    { id: "payRateEngine", name: "Pay Rate Engine", cat: "Payroll", desc: "Advanced overtime: day, week, pay period, holiday, time of day and consecutive day rules." },
    { id: "invoicing", name: "Invoicing", cat: "Reporting", desc: "Bill customers for tracked time. Unavailable when an accounting or payroll integration is connected.", notIfIntegrated: true },
    { id: "mileage", name: "Mileage Tracking", cat: "Time Entry", desc: "Track miles on timesheets with GPS auto-calculate.", elite: true },
    { id: "dcaa", name: "DCAA", cat: "Approvals", desc: "Signatures, mandatory reason for edits and a full audit trail." },
    { id: "attachments", name: "Attachments", cat: "Time Entry", desc: "Attach up to 8 photos or files to a timesheet." },
    { id: "punchImport", name: "Punch Time Import", cat: "Integration", desc: "Import clock-in and clock-out punches from a CSV file." },
    { id: "manualImport", name: "Manual Time Import", cat: "Integration", desc: "Import durations from a CSV file." },
    { id: "customExports", name: "Punch / Manual Time Export", cat: "Reporting", desc: "Custom Punch Time Export and Manual Time Export." },
    { id: "qbo", name: "QuickBooks Online Integration", cat: "Integration", desc: "Import customers, service items and classes. Export approved time." },
    { id: "qbd", name: "QuickBooks Desktop Integration", cat: "Integration", desc: "Web Connector based weekly timesheet sync." },
    { id: "gusto", name: "Gusto", cat: "Integration", desc: "Export regular, overtime, vacation and sick hours for completed pay periods." },
    { id: "adp", name: "ADP RUN", cat: "Integration", desc: "Export approved hours using Payroll IDs." },
    { id: "paychex", name: "Paychex Flex", cat: "Integration", desc: "Export approved hours to Paychex Flex." },
    { id: "square", name: "Square Payroll", cat: "Integration", desc: "Export approved hours to Square Payroll." },
    { id: "xero", name: "Xero", cat: "Integration", desc: "Sync timesheets with Xero." },
    { id: "namely", name: "Namely", cat: "Integration", desc: "Export approved hours as a spreadsheet." },
    { id: "justworks", name: "Justworks", cat: "Integration", desc: "Export approved hours to Justworks." },
    { id: "api", name: "API Access (OAuth 2.0)", cat: "Integration", desc: "Build your own integration with the REST API." },
  ];

  QB.PAYROLL_CONNECTORS = ["gusto", "adp", "paychex", "square", "xero", "namely", "justworks"];

  QB.HELP_TOPICS = [
    ["Get started with QuickBooks Time", "Set company settings, add team members, assign customers and share the Company Code."],
    ["Approve, unapprove and reject timesheets", "Approving time locks everything up to the end date of the report. Unapprove unlocks it again."],
    ["Run and use the payroll report", "Pick dates and filters, run the report, then download Payroll Totals, Payroll by Day or Individual Timesheets."],
    ["Set up time off accruals", "Choose None, Manual, Yearly, Every Pay Period or Based on Hours Worked and set the balance cap."],
    ["Use GPS tracking", "Points are saved only while a team member is on the clock and not on a break."],
    ["Set up a Time Kiosk", "Add a device, enter the authorization code on the kiosk, then set preferences."],
  ];

  /* ------------------------------------------------------------------ */
  /* Seed                                                               */
  /* ------------------------------------------------------------------ */

  var SERVICE_ITEMS = [
    ["si1", "Design", 95], ["si2", "Development", 135], ["si3", "QA", 110], ["si4", "Release", 120], ["si5", "Mapping", 150], ["si6", "Migration scripts", 150],
    ["si7", "Validation", 140], ["si8", "Ticket handling", 80], ["si9", "Onboarding calls", 80], ["si10", "Site survey", 95], ["si11", "Install", 95],
    ["si12", "Commissioning", 105], ["si13", "Conduit", 105], ["si14", "Cabling", 105], ["si15", "Inspection", 105], ["si16", "Meetings", 0], ["si17", "Admin", 0],
    ["si18", "Course", 0], ["si19", "Mentoring", 0], ["si20", "Installation Labor", 95], ["si21", "Emergency Call-out", 140],
  ];

  QB.seed = function (today) {
    var base = TS.seed.build(today);
    var now = TS.clock.isoMin();
    var cw = D.weekStart(today, 1);
    var st = {};
    st.company = {
      name: "Northwind Labs", legalName: "Northwind Labs LLC", address: "200 Market St, Austin, TX 78701", phone: "(512) 555-0100", website: "northwindlabs.test",
      adminContact: "Maya Chen",
      logo: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="150" height="50" viewBox="0 0 150 50"><rect width="150" height="50" rx="6" fill="#2ca01c"/><text x="75" y="31" text-anchor="middle" fill="#fff" font-family="Nunito Sans,Arial,sans-serif" font-size="15" font-weight="700">Northwind Labs</text></svg>'),
      companyCode: "northwind-7421", timezone: "America/Chicago", tzLabel: "Central Time (US & Canada)", weekStart: 1,
      dateFormat: "MM/DD/YYYY", timeFormat: "12", hoursFormat: "hhmm", currency: "USD", timeClockLabel: "Time Clock", jobLabel: "Customers", employeeCount: 12,
    };
    st.billing = { plan: "Elite", qboTier: "Plus", trialEndsOn: D.addDays(today, 12), trialDismissed: false, whatsNewDismissed: false, paymentMethod: "Visa ending 4242", nextBill: D.addDays(today, 19), classicMigrated: false, history: [] };
    st.addons = {};
    QB.ADDONS.forEach(function (a) { st.addons[a.id] = false; });
    ["approvals", "breaks", "customFields", "overtimeAlerts", "timeOffCodes", "rounding", "kiosk", "schedule", "timeCardSelector", "payRateEngine", "attachments", "mileage", "qbo", "api"].forEach(function (k) { st.addons[k] = true; });
    st.addons.dcaa = false;
    st.settings = {
      timeEntry: { manageOwn: true, mobileTrack: true, notes: true, requireNotes: false, adjustClockOut: true, clockOutOverrideHrs: 10, emailMgrOnAdjust: true, notifyAdminOnAdjust: false, emailMgrOnNotes: false, hideHours: false, splitMidnight: true, signOutAfterPunch: false, signatures: true, allowFuture: false },
      timeOff: { adminsManagersEnter: true, allowedDays: [1, 2, 3, 4, 5], allMembers: true, approvalRequired: true, includeInOT: false, outsideAccrualYear: false },
      payroll: { paySchedule: "biweekly", periodEndAnchor: D.addDays(cw, 6), overtime: { calculate: true, weekly: 40, daily: 8, dtOn: true, dt: 12, california: false } },
      rounding: { direction: "nearest", increment: 1, roundIn: true, roundOut: true },
      overtimeAlerts: { warnHours: 2, notifyEmployee: true, notifyManager: true, notifyAdmin: true, channels: ["push", "email"] },
      location: { tracking: "optional", geofencing: true, allowNearby: true, geofenceNotifyHours: "all", allowAwayFromFence: true, gpsIntervalMin: 15 },
      notifications: {
        clockIn: { enabled: true, time: "08:00", channels: ["push", "email"] },
        clockOut: { enabled: true, time: "17:00", channels: ["push", "email"] },
        days: [1, 2, 3, 4, 5], notifyAdjust: "admins_managers", notifyNotes: "admins_managers",
        schedule: { published: true, changed: true, removed: true, reminderHrs: 2, lateClockIn: true, missed: true, channels: ["push", "email"] },
        timeOff: { adminEnter: ["web", "email"], managerEnter: ["web", "email"], decided: ["web", "mobile", "email"] },
        approvals: { submitReminderDay: 1, submitReminderTime: "09:00", approverReminderDay: 2, approverReminderTime: "09:00", message: "Your timesheet has been submitted for approval", period: "payperiod" },
      },
      security: { authorization: "none", ips: [], computers: [], passwordMin: 8, sso: true },
      approvals: { requireSubmit: true },
      timeCardSelector: { tools: { clock: true, manual: true, slider: true, timesheets: true }, defaultTool: "clock" },
      schedulePrefs: { publishBy: "managers", openShifts: true, showTotals: true, claimOpenShifts: true },
      mobile: { requireLocation: false, hideHours: false, autoTz: true },
      breakRules: [
        { id: "br1", name: "Lunch", kind: "auto", paid: false, lengthMin: 30, afterHours: 6, placeAfterHours: 4, days: [1, 2, 3, 4, 5], groups: ["g3"], users: [], autoReturn: false },
        { id: "br2", name: "Rest", kind: "manual", paid: true, lengthMin: 15, afterHours: 0, placeAfterHours: 0, days: [0, 1, 2, 3, 4, 5, 6], groups: [], users: [], cantEndEarly: false, autoReturn: false },
        { id: "br3", name: "Lunch", kind: "manual", paid: false, lengthMin: 30, afterHours: 0, placeAfterHours: 0, days: [0, 1, 2, 3, 4, 5, 6], groups: [], users: [], cantEndEarly: false, autoReturn: true },
      ],
      pre: {
        rules: [
          { id: "pr1", name: "Weekly overtime", type: "week", threshold: 40, mult: 1.5, fixed: 0, days: [], dates: [], from: "", to: "" },
          { id: "pr2", name: "Saturday premium", type: "day", threshold: 0, mult: 1.25, fixed: 0, days: [6], dates: [], from: "", to: "" },
          { id: "pr3", name: "Holiday pay", type: "holiday", threshold: 0, mult: 2, fixed: 0, days: [], dates: [], from: "", to: "" },
          { id: "pr4", name: "Night differential", type: "timeOfDay", threshold: 0, mult: 0, fixed: 2, days: [], dates: [], from: "20:00", to: "06:00" },
          { id: "pr5", name: "Seventh consecutive day", type: "consecutive", threshold: 7, mult: 2, fixed: 0, days: [], dates: [], from: "", to: "" },
        ],
        sets: [
          { id: "ps1", name: "Standard (no premiums)", ruleIds: ["pr1"], isDefault: true },
          { id: "ps2", name: "Field crews", ruleIds: ["pr1", "pr2", "pr3", "pr4"], isDefault: false },
        ],
        assignedSets: { u4: "ps2", u7: "ps2", u9: "ps2" },
      },
      kioskDefaults: { inactivitySec: 10 },
    };
    st.customFields = [
      { id: "cf1", name: "Work Type", scope: "timesheet", type: "dropdown", options: ["Regular", "Emergency", "Warranty"], required: false, active: true, jobs: [] },
      { id: "cf2", name: "Equipment", scope: "timesheet", type: "dropdown", options: ["Bucket Truck", "Scissor Lift", "Cable Puller", "Service Van #3", "Trencher"], required: false, active: true, jobs: ["p5", "p6"] },
      { id: "cf3", name: "Job Ticket #", scope: "timesheet", type: "text", options: [], required: true, active: true, jobs: ["p5", "p6"] },
      { id: "cf4", name: "Site Contact", scope: "jobcode", type: "text", options: [], required: false, active: true, jobs: [] },
      { id: "cf5", name: "Badge ID", scope: "user", type: "text", options: [], required: false, active: true, jobs: [] },
      { id: "cf6", name: "Vehicle", scope: "schedule", type: "dropdown", options: ["Truck 1", "Truck 2", "Van 3", "Personal vehicle"], required: false, active: true, jobs: [] },
    ];
    st.classes = [["cl1", "Residential"], ["cl2", "Commercial"], ["cl3", "Municipal"], ["cl4", "Internal"]].map(function (c) { return { id: c[0], name: c[1], active: true }; });
    st.serviceItems = SERVICE_ITEMS.map(function (s) { return { id: s[0], name: s[1], rate: s[2], active: true }; });
    var siByName = {};
    st.serviceItems.forEach(function (s) { siByName[s.name] = s.id; });
    var taskName = {};
    base.tasks.forEach(function (t) { taskName[t.id] = t.name; });
    var classByClient = { c0: "cl4", c1: "cl2", c2: "cl2", c3: "cl2", c4: "cl3", c5: "cl2" };

    // Groups
    var gName = { Operations: "g1", Engineering: "g2", "Field Services": "g3", Design: "g4", Support: "g5", Finance: "g6" };
    st.groups = [
      { id: "g1", name: "Operations", managerIds: ["u1"] },
      { id: "g2", name: "Engineering", managerIds: ["u2"] },
      { id: "g3", name: "Field Services", managerIds: ["u5"] },
      { id: "g4", name: "Design", managerIds: ["u2"] },
      { id: "g5", name: "Support", managerIds: ["u1"] },
      { id: "g6", name: "Finance", managerIds: ["u1"] },
    ];

    // Users
    var userType = { u1: "admin", u10: "payroll", u2: "custom", u5: "custom" };
    var salaried = { u1: true, u2: true, u5: true, u10: true };
    st.users = base.people.map(function (p) {
      var type = userType[p.id] || "worker";
      var perms = QB.defaultPerms(type);
      if (type === "custom") {
        perms.reports = false; perms.approve_timesheets = false; perms.manage_timesheets = false; perms.manage_users = false; perms.manage_jobcodes = false;
        perms.view_schedule = "group"; perms.manage_schedule = "group";
      }
      var nm = p.name.split(" ");
      var u = {
        id: p.id, name: p.name, firstName: nm[0], lastName: nm.slice(1).join(" "), email: p.email, username: (nm[0][0] + nm.slice(1).join("")).toLowerCase(),
        title: p.title, group: gName[p.dept], userType: type, perms: perms, access: true, active: true, empNo: p.empNo, payrollId: "NWL" + p.empNo, hired: p.hired,
        payRate: p.payRate, per: "hour", salaried: !!salaried[p.id], exempt: !!salaried[p.id], phone: p.phone, kioskPin: String(1000 + (parseInt(p.empNo, 10) * 37) % 9000), pinSet: true,
        tz: "America/Chicago", role: "employee", trackTimeOnly: false, locationTracking: "inherit", overtime: { mode: "company", custom: { weekly: 40, daily: 8, dtOn: false, dt: 12, california: false } },
        notif: { override: false, clockIn: true, clockOut: true, channels: ["push", "email"] }, customFieldValues: { cf5: "NW-" + p.empNo }, lastActive: today + "T08:" + (10 + (parseInt(p.empNo, 10) % 40)),
        homeSite: p.location, color: null, favorites: [], qboEmployeeId: p.id === "u11" ? null : "QBO-E" + p.empNo, qboType: p.id === "u11" ? "vendor" : "employee", timeOffOverrides: {},
        invitePending: false,
      };
      return u;
    });
    function U(id) { return TS.byId(st.users, id); }
    // Mobile-only, kiosk-only, contractor
    var marcus = U("u7");
    marcus.perms.manage_my_timesheets = false; marcus.perms.pin_login = false; marcus.perms.mobile = true; marcus.favorites = ["p5"];
    ["u8", "u12"].forEach(function (id) { var k = U(id); k.perms.mobile = false; k.perms.manage_my_timesheets = false; k.perms.pin_login = true; });
    var owen = U("u11"); owen.role = "contractor"; owen.trackTimeOnly = true; owen.perms.pin_login = false; owen.exempt = true; owen.timeOffOverrides = {}; owen.payRate = 52;
    U("u4").favorites = ["p6", "p5"]; U("u3").favorites = ["p1"];
    U("u10").perms.manage_jobcodes = false;
    U("u2").perms.approve_timesheets = false;

    // Jobcodes (customers = parents, jobs = children)
    st.jobcodes = [];
    var cust = { c1: [30.3011, -97.7033, "88 Industrial Way, Austin, TX"], c2: [32.7767, -96.797, "1 Globex Plaza, Dallas, TX"], c3: [30.3855, -97.7203, "4120 Freidrich Ln, Austin, TX"], c4: [30.2244, -97.7702, "12 Clinic Rd, Austin, TX"], c5: [30.3205, -97.7415, "5100 Burnet Rd, Austin, TX"] };
    base.clients.forEach(function (c) {
      var ci = cust[c.id];
      st.jobcodes.push({ id: c.id, parentId: null, name: c.name.replace(" (internal)", ""), shortCode: c.id === "c0" ? "INT" : c.name.slice(0, 4).toUpperCase(), type: "regular", billable: c.id !== "c0", billableRate: 0, assignedToAll: c.id === "c0", assignedUserIds: [], active: true, address: ci ? ci[2] : "", lat: ci ? ci[0] : null, lng: ci ? ci[1] : null, geofence: { enabled: false, radius: 200 }, qboCustomerId: c.id === "c0" ? null : "QBO-C" + c.id.slice(1), customFields: {}, email: c.email, kind: "customer", isProject: false });
    });
    var assign = {};
    base.projects.forEach(function (p) {
      var par = TS.byId(st.jobcodes, p.clientId);
      var fence = { p1: [30.3011, -97.7033, 200], p3: [32.7767, -96.797, 250], p5: [30.2244, -97.7702, 200], p6: [30.3205, -97.7415, 300] }[p.id];
      var proj = { id: p.id, parentId: p.clientId, name: p.name, shortCode: p.code, type: "regular", billable: p.billable, billableRate: p.rate, assignedToAll: p.id === "p7" || p.id === "p8", assignedUserIds: p.memberIds.slice(), active: true, address: fence ? par.address : "", lat: fence ? fence[0] : null, lng: fence ? fence[1] : null, geofence: { enabled: !!fence, radius: fence ? fence[2] : 200 }, qboCustomerId: par.qboCustomerId ? par.qboCustomerId + ":J" + p.id.slice(1) : null, customFields: p.id === "p5" ? { cf4: "Dr. Elena Ruiz (555-0142)" } : {}, color: p.color, kind: "job", isProject: ["p1", "p2", "p3", "p5", "p6"].indexOf(p.id) !== -1 };
      st.jobcodes.push(proj);
      p.memberIds.forEach(function (m) { assign[m] = 1; });
    });
    ["u4", "u9", "u7"].forEach(function (id) { var j = TS.byId(st.jobcodes, "p6"); if (j.assignedUserIds.indexOf(id) === -1) j.assignedUserIds.push(id); });
    // extra jobs: unassigned planning job, inactive closed job
    st.jobcodes.push({ id: "j_visit", parentId: "c1", name: "Acme Site Visit (planning)", shortCode: "ACM-VST", type: "regular", billable: true, billableRate: 95, assignedToAll: false, assignedUserIds: [], active: true, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, qboCustomerId: "QBO-C1:JVST", customFields: {}, kind: "job", isProject: false });
    st.jobcodes.push({ id: "j_pilot", parentId: "c3", name: "Initech Pilot (closed)", shortCode: "INI-PLT", type: "regular", billable: true, billableRate: 80, assignedToAll: false, assignedUserIds: ["u8", "u12"], active: false, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, qboCustomerId: "QBO-C3:JPLT", customFields: {}, kind: "job", isProject: false });
    // time off codes, breaks (system jobcodes)
    var ptoCodes = [["jt_vac", "Vacation", true], ["jt_sick", "Sick", true], ["jt_hol", "Holiday", true], ["jt_pers", "Personal", true], ["jt_jury", "Jury Duty", false], ["jt_ber", "Bereavement", true]];
    ptoCodes.forEach(function (c) { st.jobcodes.push({ id: c[0], parentId: null, name: c[1], shortCode: c[1].slice(0, 4).toUpperCase(), type: "pto", paid: c[2], billable: false, billableRate: 0, assignedToAll: true, assignedUserIds: [], active: true, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, customFields: {}, kind: "system" }); });
    st.jobcodes.push({ id: "jb_paid", parentId: null, name: "Paid break", shortCode: "PBRK", type: "paid_break", paid: true, billable: false, billableRate: 0, assignedToAll: true, assignedUserIds: [], active: true, customFields: {}, kind: "system" });
    st.jobcodes.push({ id: "jb_unpaid", parentId: null, name: "Unpaid break", shortCode: "UBRK", type: "unpaid_break", paid: false, billable: false, billableRate: 0, assignedToAll: true, assignedUserIds: [], active: true, customFields: {}, kind: "system" });

    // Time off codes (accrual policies)
    var ci = function (m, o) { return Object.assign({ method: m, hours: 0, perHours: 30, accrueHours: 1, maxBalance: 0, minBalance: 0, loseIt: false, resetDate: "01-01", carryover: 0, startFrom: "calendar", delayDays: 5, waitDays: 0, anniversary: false }, o || {}); };
    st.timeOffCodes = [
      { id: "to_vac", name: "Vacation", jobcodeId: "jt_vac", paid: true, accrual: ci("yearly", { hours: 80, maxBalance: 120, minBalance: 0, loseIt: true, carryover: 40, resetDate: "01-01", startFrom: "calendar" }) },
      { id: "to_sick", name: "Sick", jobcodeId: "jt_sick", paid: true, accrual: ci("hoursWorked", { accrueHours: 1, perHours: 30, maxBalance: 40, minBalance: 0 }) },
      { id: "to_hol", name: "Holiday", jobcodeId: "jt_hol", paid: true, accrual: ci("none") },
      { id: "to_pers", name: "Personal", jobcodeId: "jt_pers", paid: true, accrual: ci("manual", { maxBalance: 24 }) },
      { id: "to_jury", name: "Jury Duty", jobcodeId: "jt_jury", paid: false, accrual: ci("none") },
      { id: "to_ber", name: "Bereavement", jobcodeId: "jt_ber", paid: true, accrual: ci("manual", { maxBalance: 24, minBalance: -8 }) },
    ];
    st.timeOffLedger = [];
    st.timeOffAccruedThrough = null;
    st.timeOffRequests = [];
    var codeByType = { vacation: "to_vac", sick: "to_sick", personal: "to_pers" };

    // Timesheets (from the shared sample)
    var entryN = 0;
    var ts = [];
    var fieldTicket = 1040;
    var ptoJob = { to_vac: "jt_vac", to_sick: "jt_sick", to_pers: "jt_pers" };
    var rnd = TS.rng(9917);
    base.entries.forEach(function (e) {
      var proj = TS.byId(st.jobcodes, e.projectId);
      var u = U(e.userId);
      var via = u.id === "u8" || u.id === "u12" ? "Kiosk" : u.schedule === "field" || u.homeSite === "acme" || e.source === "mobile" ? "iOS or Android" : e.source === "manual" ? "Website" : "Website";
      var cf = {};
      var field = proj.id === "p5" || proj.id === "p6";
      if (field) { cf.cf3 = "JT-" + (fieldTicket += 3); if (rnd.chance(0.6)) cf.cf2 = rnd.pick(["Bucket Truck", "Scissor Lift", "Cable Puller", "Service Van #3", "Trencher"]); }
      if (e.tags && e.tags[0] === "urgent") cf.cf1 = "Emergency";
      entryN += 1;
      var t = {
        id: "t" + entryN, userId: e.userId, type: "regular", date: D.date(e.start), start: e.start, end: e.end, jobcodeId: e.projectId, serviceItemId: siByName[taskName[e.taskId]] || null, classId: classByClient[proj.parentId] || "cl4",
        billable: e.billable, billableRate: e.billable ? proj.billableRate : 0, notes: e.note || "", customFields: cf, attachments: [], via: via, flags: [], miles: 0, tz: "America/Chicago",
      };
      if (via === "iOS or Android" && proj.lat != null) t.locIn = { lat: proj.lat + 0.0003, lng: proj.lng + 0.0004, acc: 9, place: proj.id };
      ts.push(t);
    });
    st.nextT = entryN + 1;
    // breaks from lunch gaps
    var byUD = {};
    ts.forEach(function (t) { (byUD[t.userId + "|" + t.date] = byUD[t.userId + "|" + t.date] || []).push(t); });
    Object.keys(byUD).forEach(function (k) {
      var list = byUD[k].sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      for (var i = 1; i < list.length; i++) {
        var gap = D.diffMin(list[i - 1].end, list[i].start);
        if (gap >= 30 && gap <= 60) {
          st.nextT += 1;
          ts.push({ id: "t" + (st.nextT - 1), userId: list[i].userId, type: "regular", date: list[i].date, start: list[i - 1].end, end: list[i].start, jobcodeId: "jb_unpaid", serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: "Lunch", customFields: {}, attachments: [], via: U(list[i].userId).schedule === "field" || list[i].via === "iOS or Android" ? "Automated" : list[i].via, flags: [], miles: 0, tz: "America/Chicago" });
        }
      }
    });
    // approved time off -> manual time off timesheets, requests, ledger "Use"
    base.timeOff.forEach(function (r) {
      var codeId = codeByType[r.type];
      var days = D.range(r.from, r.to).filter(function (d) { return !D.isWeekend(d); });
      var req = { id: r.id, userId: r.userId, codeId: codeId, days: days.map(function (d) { return { date: d, hours: r.hoursPerDay || 8, startTime: "" }; }), note: r.note || "", status: r.status, createdAt: D.addDays(days[0], -10) + "T10:00", decidedBy: r.status === "approved" ? "u1" : null, decidedAt: r.status === "approved" ? D.addDays(days[0], -7) + "T09:30" : null, managerNote: "", tsIds: [] };
      if (r.status === "approved") {
        days.forEach(function (d) {
          st.nextT += 1;
          var tid = "t" + (st.nextT - 1);
          ts.push({ id: tid, userId: r.userId, type: "manual", date: d, start: d + "T00:00", end: null, durationMin: (r.hoursPerDay || 8) * 60, jobcodeId: ptoJob[codeId], serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: "Time off: " + TS.byId(st.timeOffCodes, codeId).name, customFields: {}, attachments: [], via: "Website", flags: [], miles: 0, timeOffReqId: req.id });
          req.tsIds.push(tid);
          st.timeOffLedger.push({ id: "tl_" + tid, userId: r.userId, codeId: codeId, date: d, type: "Use", hours: -(r.hoursPerDay || 8), note: "Time off request " + req.id });
        });
      }
      st.timeOffRequests.push(req);
    });
    st.timeOffRequests.push({ id: "to_p2", userId: "u3", codeId: "to_vac", days: [{ date: D.addDays(cw, 17), hours: 8, startTime: "" }, { date: D.addDays(cw, 18), hours: 8, startTime: "" }], note: "Long weekend", status: "pending", createdAt: D.addDays(today, -1) + "T16:20", decidedBy: null, decidedAt: null, managerNote: "", tsIds: [] });
    st.timeOffRequests.push({ id: "to_d1", userId: "u9", codeId: "to_pers", days: [{ date: D.addDays(cw, -2), hours: 4, startTime: "" }], note: "Dentist", status: "denied", createdAt: D.addDays(cw, -12) + "T11:00", decidedBy: "u5", decidedAt: D.addDays(cw, -11) + "T09:00", managerNote: "Crew is short that day", tsIds: [] });

    // Seeded story ---------------------------------------------------
    // Marcus Webb (mobile-only, heavy overtime): Monday to Thursday this week at 9h so he is 2h from weekly overtime.
    ts = ts.filter(function (t) { return !(t.userId === "u7" && t.date >= cw && t.date < today); });
    for (var di = 0; di < 7; di++) {
      var dd = D.addDays(cw, di);
      if (dd >= today) break;
      if (D.isWeekend(dd)) continue;
      [["07:00", "11:30"], ["12:00", "16:30"]].forEach(function (b, bi) {
        st.nextT += 1;
        ts.push({ id: "t" + (st.nextT - 1), userId: "u7", type: "regular", date: dd, start: dd + "T" + b[0], end: dd + "T" + b[1], jobcodeId: "p5", serviceItemId: "si11", classId: "cl3", billable: true, billableRate: 95, notes: bi ? "Fixtures level 2" : "Mount racks", customFields: { cf3: "JT-" + (1200 + di * 2 + bi) }, attachments: [], via: "iOS or Android", flags: [], miles: 0, tz: "America/Chicago", locIn: { lat: 30.2246, lng: -97.7699, acc: 10, place: "p5" } });
      });
      st.nextT += 1;
      ts.push({ id: "t" + (st.nextT - 1), userId: "u7", type: "regular", date: dd, start: dd + "T11:30", end: dd + "T12:00", jobcodeId: "jb_unpaid", serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: "Lunch", customFields: {}, attachments: [], via: "Automated", flags: [], miles: 0, tz: "America/Chicago" });
    }
    // Clocked in now (running timesheets)
    function startFor(hhmm) {
      var s = today + "T" + hhmm;
      return s > D.addMin(now, -20) ? D.addMin(now, -45 - rnd.int(0, 30)) : s;
    }
    function running(uid, hhmm, job, si, extra) {
      var j = TS.byId(st.jobcodes, job);
      var s = startFor(hhmm);
      if (D.date(s) !== today) return;
      st.nextT += 1;
      var t = Object.assign({ id: "t" + (st.nextT - 1), userId: uid, type: "regular", date: today, start: s, end: null, jobcodeId: job, serviceItemId: si, classId: classByClient[j.parentId] || "cl4", billable: j.billable, billableRate: j.billableRate, notes: "", customFields: {}, attachments: [], via: "iOS or Android", flags: [], miles: 0, tz: "America/Chicago" }, extra || {});
      ts.push(t);
      return t;
    }
    running("u7", "07:00", "p5", "si11", { notes: "Rack install, level 3", customFields: { cf3: "JT-1210" }, locIn: { lat: 30.2246, lng: -97.7699, acc: 8, place: "p5" } });
    running("u9", "07:15", "p6", "si14", { notes: "Terminate patch panel", customFields: { cf3: "JT-1211", cf2: "Cable Puller" }, locIn: { lat: 30.3262, lng: -97.7415, acc: 14, place: "p6" }, flags: ["geofence"], geoNote: "Clocked in 628 m from the Stark Warehouse Wiring geofence" });
    running("u3", "08:30", "p1", "si2", { via: "Website", notes: "Booking form", customFields: {} });
    var lenaWork = startFor("08:00");
    if (D.date(lenaWork) === today) {
      st.nextT += 1;
      var lenaEnd = D.addMin(now, -12) > lenaWork ? D.addMin(now, -12) : D.addMin(lenaWork, 30);
      ts.push({ id: "t" + (st.nextT - 1), userId: "u6", type: "regular", date: today, start: lenaWork, end: lenaEnd, jobcodeId: "p2", serviceItemId: "si1", classId: "cl2", billable: true, billableRate: 140, notes: "Icon set cleanup", customFields: {}, attachments: [], via: "Website", flags: [], miles: 0, tz: "America/Chicago" });
      st.nextT += 1;
      ts.push({ id: "t" + (st.nextT - 1), userId: "u6", type: "regular", date: today, start: lenaEnd, end: null, jobcodeId: "jb_unpaid", serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: "Coffee break", customFields: {}, attachments: [], via: "Website", flags: [], miles: 0, tz: "America/Chicago", breakRuleId: "br3" });
    }
    st.timesheets = ts;
    // Manager-edited and clock-out adjusted samples
    st.history = [];
    var edited = ts.filter(function (t) { return t.userId === "u4" && t.end && t.jobcodeId === "p6"; }).slice(2, 5).concat(ts.filter(function (t) { return t.userId === "u3" && t.end && t.date < cw - 7; }).slice(0, 2));
    edited.forEach(function (t, i) {
      var oldEnd = D.addMin(t.end, 45 + i * 15);
      t.editedByManager = true;
      st.history.push({ id: "h" + (st.history.length + 1), tsId: t.id, at: D.addDays(t.date, 1) + "T09:12", actor: t.userId === "u4" ? "u5" : "u2", action: "Edited", details: "Clock out " + D.fmtTime(oldEnd) + " \u2192 " + D.fmtTime(t.end), via: "Website", loc: "Website" });
    });
    var adj = ts.filter(function (t) { return t.userId === "u8" && t.end && t.date < cw - 10; })[0];
    if (adj) { adj.flags.push("adjusted"); st.history.push({ id: "h" + (st.history.length + 1), tsId: adj.id, at: D.addDays(adj.date, 1) + "T08:31", actor: "u8", action: "Clock-out adjusted", details: "Clock out 10:40 PM \u2192 " + D.fmtTime(adj.end) + " (after 10 hours on the clock)", via: "Kiosk", loc: "Kiosk" }); }
    st.logs = [];
    st.logSeq = 1;

    // Approvals: lock periods, submissions, exports
    var P = function (k) { return { from: D.addDays(cw, -7 + 14 * k), to: D.addDays(cw, 6 + 14 * k) }; };
    var pCur = P(0), pPrev = P(-1), pPrev2 = P(-2);
    st.lockedThrough = {};
    st.users.forEach(function (u) { st.lockedThrough[u.id] = pPrev2.to; });
    ["u1", "u10", "u6", "u11"].forEach(function (id) { st.lockedThrough[id] = pPrev.to; });
    st.submissions = [];
    ["u3", "u4", "u9", "u12"].forEach(function (id, i) {
      st.submissions.push({ id: "sb" + (i + 1), userId: id, from: pPrev.from, to: pPrev.to, at: D.addDays(pPrev.to, 1) + "T" + (9 + i) + ":05", message: "Your timesheet has been submitted for approval", status: "submitted", reason: "" });
    });
    st.submissions.push({ id: "sb5", userId: "u8", from: pPrev.from, to: pPrev.to, at: D.addDays(pPrev.to, 1) + "T10:40", message: "", status: "rejected", reason: "Missing lunch break on Tue " + D.fmt(D.addDays(pPrev.from, 1), "MMM D") + ". Please correct and resubmit.", rejectedBy: "u1", rejectedAt: D.addDays(pPrev.to, 2) + "T08:55" });
    st.approvalLog = [];
    ["u1", "u10", "u6", "u11"].forEach(function (id) { st.approvalLog.push({ id: "al" + (st.approvalLog.length + 1), at: D.addDays(pPrev.to, 2) + "T09:20", actor: "u1", action: "Approved", userId: id, from: pPrev.from, to: pPrev.to }); });
    st.users.forEach(function (u) { st.approvalLog.push({ id: "al" + (st.approvalLog.length + 1), at: D.addDays(pPrev2.to, 2) + "T10:05", actor: "u10", action: "Approved", userId: u.id, from: pPrev2.from, to: pPrev2.to }); });
    st.exportBatches = [];
    var exportedAt = D.addDays(pPrev2.to, 3) + "T11:30";
    ts.forEach(function (t) {
      if (t.type === "regular" && t.end === null) return;
      if (t.date >= pPrev2.from && t.date <= pPrev2.to) t.exported = { batch: "xb1", at: exportedAt, to: "QuickBooks Online" };
      else if (t.date < pPrev2.from) t.exported = { batch: "xb0", at: D.addDays(pPrev2.from, 2) + "T11:00", to: "QuickBooks Online" };
    });
    st.exportBatches.push({ id: "xb1", at: exportedAt, by: "u10", target: "QuickBooks Online", kind: "Time Activities", from: pPrev2.from, to: pPrev2.to, count: ts.filter(function (t) { return t.exported && t.exported.batch === "xb1"; }).length, status: "Completed", errors: 0 });

    // QuickBooks Online integration
    st.qbo = {
      connected: true, company: "Northwind Labs LLC", realm: "9341-4533-2201-7741", connectedAt: D.addDays(today, -90) + "T10:02", connectedBy: "u1", lastSync: now, autoExport: false, closingDate: D.addDays(cw, -40), excluded: [],
      prefs: { exportAs: "timeActivities", exportFrom: D.addDays(cw, -35), matchBy: "name", usePayroll: false, billableSettings: "itemized", allowOverrides: { customer: true, service: true, class: false }, letEmployeesChoose: false, importEmployees: true, importVendors: true, importCustomers: true, importServiceItems: true, importClasses: true, skipInactive: true },
      payrollItems: [["QBP-REG", "Regular Pay"], ["QBP-OT", "Overtime Pay (1.5x)"], ["QBP-DT", "Double Time Pay (2x)"], ["QBP-VAC", "Vacation Pay"], ["QBP-SICK", "Sick Pay"], ["QBP-HOL", "Holiday Pay"]],
      mapping: { employees: {}, overrides: [] },
      timeActivities: [],
      invoices: [],
      syncLog: [
        { id: "sl1", at: D.addDays(pPrev2.to, 3) + "T11:30", dir: "Export", level: "success", msg: "Exported " + ts.filter(function (t) { return t.exported && t.exported.batch === "xb1"; }).length + " timesheets as Time Activities.", fix: null, resolved: true },
        { id: "sl2", at: D.addDays(today, -1) + "T07:00", dir: "Import", level: "success", msg: "Imported 0 new customers, 0 service items and 0 classes (no changes).", fix: null, resolved: true },
        { id: "sl_err_map", at: D.addDays(today, -2) + "T14:22", dir: "Export", level: "error", msg: "Could not export time for Jamal Carter — no QuickBooks employee mapping.", fix: "mapping", resolved: false, userId: "u8" },
        { id: "sl_err_close", at: D.addDays(today, -1) + "T16:05", dir: "Export", level: "error", msg: "Error 6200: Transaction date is on or before the account closing date in QuickBooks Online.", fix: "closing", resolved: false },
      ],
      customersCount: 6,
    };
    st.users.forEach(function (u) { st.qbo.mapping.employees[u.id] = { qboId: u.qboEmployeeId, payType: u.salaried ? "salaried" : "hourly", regular: "QBP-REG", ot: "QBP-OT", dt: "QBP-DT", vacation: "QBP-VAC", sick: "QBP-SICK" }; });
    ts.forEach(function (t) { if (t.exported && t.exported.batch === "xb1" && U(t.userId).qboEmployeeId && t.type !== "x") st.qbo.timeActivities.push({ id: "ta" + t.id, tsId: t.id, date: t.date, user: t.userId, jobcodeId: t.jobcodeId, hours: 0 }); });
    st.qbo.timeActivities.forEach(function (a) { var t = TS.byId(ts, a.tsId); a.hours = QB.calc && QB.calc.tsMinutes ? QB.calc.tsMinutes(t) / 60 : D.diffMin(t.start, t.end || t.start) / 60; });
    st.integrations = { qbd: { connected: false }, gusto: { connected: false }, adp: { connected: false, companyCode: "" }, paychex: { connected: false }, square: { connected: false }, xero: { connected: false }, namely: { connected: false }, justworks: { connected: false } };
    st.exports2 = [];

    // Schedule
    st.schedule = { events: [], templates: [], seq: 1, calendarToken: "nw-" + (parseInt(today.replace(/-/g, ""), 10) % 99991).toString(36) };
    function shift(uids, day, s, e, job, o) {
      var j = TS.byId(st.jobcodes, job);
      var ev = Object.assign({ id: "sh" + st.schedule.seq++, userIds: uids, date: day, start: s, end: e, allDay: false, jobcodeId: job || null, title: "", notes: "", location: j ? j.address : "", color: j && j.color ? j.color : "#2196F3", draft: false, repeat: "none", repeatUntil: "", seriesId: null, remindMin: 0, customFields: {}, claimed: false }, o || {});
      st.schedule.events.push(ev);
      return ev;
    }
    for (var w = -1; w <= 1; w++) {
      for (var d = 0; d < 5; d++) {
        var day = D.addDays(cw, w * 7 + d);
        var draft = w === 1;
        shift(["u4"], day, "07:00", "15:30", d % 2 ? "p6" : "p5", { draft: draft, color: "#43A047" });
        shift(["u7"], day, "07:00", "16:30", "p5", { draft: draft, color: "#2196F3" });
        shift(["u9"], day, "07:30", "16:00", "p6", { draft: draft, color: "#EF6C00" });
        shift(["u3"], day, "08:30", "17:00", "p1", { draft: draft, color: "#3F51B5" });
        shift(["u6"], day, "08:00", "16:30", "p2", { draft: draft, color: "#9C27B0" });
        shift(["u8"], day, "09:00", "17:30", "p4", { draft: draft, color: "#009688" });
        shift(["u12"], day, "09:00", "17:30", "p4", { draft: draft, color: "#009688" });
        if (d === 1 || d === 3) shift([], day, "08:00", "12:00", "p5", { draft: draft, color: "#F44336", title: "Install helper (open shift)" });
      }
    }
    st.schedule.templates.push({ id: "tp1", name: "Standard field week", events: st.schedule.events.filter(function (e) { return e.date >= cw && e.date < D.addDays(cw, 7) && ["u4", "u7", "u9"].indexOf(e.userIds[0]) !== -1; }).map(function (e) { return { dow: D.dow(e.date), userIds: e.userIds, start: e.start, end: e.end, jobcodeId: e.jobcodeId, color: e.color, title: e.title, notes: e.notes }; }) });
    st.schedulePrefs = {};

    // Projects (Elite)
    st.projects = [];
    [["p1", "in_progress", "hours", 480], ["p2", "in_progress", "hours", 640], ["p3", "in_progress", "tasks", 320], ["p5", "in_progress", "serviceItems", 560], ["p6", "not_started", "hours", 420]].forEach(function (x, i) {
      var j = TS.byId(st.jobcodes, x[0]);
      var est = { hours: x[3], tasks: [], serviceItems: [] };
      if (x[2] === "tasks") est.tasks = [{ name: "Mapping", hours: 80 }, { name: "Migration scripts", hours: 160 }, { name: "Validation", hours: 80 }];
      if (x[2] === "serviceItems") est.serviceItems = [{ id: "si10", hours: 60 }, { id: "si11", hours: 380 }, { id: "si12", hours: 120 }];
      st.projects.push({ id: "pj" + (i + 1), jobcodeId: x[0], name: j.name, status: x[1], estimateType: x[2], estimate: est, startDate: D.addDays(cw, -90 + i * 10), endDate: D.addDays(cw, 90 + i * 12), description: "Scope of work for " + j.name + ".", location: j.address || "", access: {}, posts: [], seq: 1 });
    });
    st.projects.forEach(function (p) { var j = TS.byId(st.jobcodes, p.jobcodeId); (j.assignedUserIds || []).forEach(function (u) { p.access[u] = U(u).userType === "worker" ? "view" : "edit"; }); });
    st.projects[3].posts.push({ id: "pp1", userId: "u5", at: D.addDays(today, -2) + "T14:10", text: "Level 2 racks mounted. @Marcus Webb please bring the extra anchors Thursday.", attachments: [{ name: "level2-racks.jpg", size: 214000 }], replies: [{ userId: "u7", at: D.addDays(today, -2) + "T15:02", text: "Got it, loading the van." }] });

    // Misc
    st.notifications = [];
    st.notifSeq = 1;
    st.notifKeys = {};
    st.prefs = {};
    st.kiosks = [{ id: "k1", name: "Warehouse Front Desk", authorized: true, lastActive: now, code: null, prefs: { members: [], requirePhoto: true, language: "English", recordLocation: true, showList: true, showStatus: true, inactivitySec: 10, facialRecognition: false } }];
    st.kioskCodes = [];
    st.remote = [];
    st.holidays = base.holidays;
    st.invoices = [];
    st.invSeq = 1001;
    st.dismissed = {};
    st.syncPending = [];
    st.setup = { why: "both", tasks: { why: true, qbtype: true, team: true, pay: false, kiosk: false, payroll: false } };
    st.seedDate = today;
    return st;
  };
})(window);
