/*
 * Clockify mock-up: product data. Extends TS.seed.build (Northwind Labs) with workspace settings,
 * roles, rates, projects, approvals, time off, schedule, expenses, invoices, kiosks, reports.
 */
(function () {
  "use strict";
  var D = TS.d;

  function rate(amount) {
    return amount ? [{ from: "0000-01-01", amount: amount }] : [];
  }
  function defaultPrefs(over) {
    return Object.assign(
      {
        theme: "light", dateFormat: "MM/DD/YYYY", timeFormat: "12", weekStart: null, language: "English", durationFormat: "compact",
        groupSimilar: true, compact: false, showTasks: true, trackerMode: "timer", gpsAgreed: false,
        emailNotif: { weeklyReport: true, dailyReminder: true, longTimer: true, approvals: true, timeoff: true, invoices: true, estimates: true, reports: true, newsletter: false },
        pumbleNotif: { approvals: true, timeoff: true, reminders: true, timer: false, invoices: false, estimates: true },
        ext: {
          reminders: { enabled: true, days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00", interval: 60 },
          idle: { enabled: true, minutes: 20 },
          pomodoro: { enabled: true, work: 25, short: 5, long: 15, cycles: 4, autoStart: false, sound: true },
          autoStartStop: false, shortcut: "Ctrl+Shift+U", focusMode: false,
        },
        calendars: { google: false, outlook: false },
        dashboardGroup: "project",
        coach: true,
      },
      over || {}
    );
  }

  CK.seed = function (today) {
    var base = TS.seed.build(today);
    var curWeek = D.weekStart(today, 1);
    var s = {};
    var prevStore = CK.runtime.store;
    CK.runtime.store = {
      get: function () {
        return s;
      },
      save: function () {},
    };
    try {
      build(s, base, today, curWeek);
    } finally {
      CK.runtime.store = prevStore;
    }
    return s;
  };

  function build(s, base, today, curWeek) {
    var S = TS.seed;
    var wk = function (n) {
      return D.addDays(curWeek, n * 7);
    };
    s.seedDate = today;
    s.session = { personaId: "owner", userId: "u1", surface: "web" };
    s.nextEntryN = 200000;

    /* ---------- settings ---------- */
    s.ws = {
      id: "ws1", name: "Northwind Labs", currency: "USD", timezone: "America/Chicago", browserTz: "America/Chicago", plan: "pro", trial: null,
      ownerId: "u1", created: "2024-03-01", region: "USA", sampleData: false,
      workspaces: [
        { id: "ws1", name: "Northwind Labs", role: "Owner" },
        { id: "ws2", name: "Northwind Studio (sandbox)", role: "Admin" },
      ],
      billing: {
        cycle: "annual", card: { brand: "Visa", last4: "4242", exp: "08/28" },
        details: { company: "Northwind Labs, Inc.", address: "200 Market St, Austin, TX 78701", taxId: "US-98-7654321", email: "billing@northwindlabs.test" },
        history: [
          { id: "b1", date: "2026-03-01", desc: "Pro plan, annual, 13 seats", amount: 1246.44, status: "Paid" },
          { id: "b2", date: "2025-03-01", desc: "Pro plan, annual, 11 seats", amount: 1054.68, status: "Paid" },
        ],
      },
      settings: {
        general: { defaultBillable: true, defaultVisibility: "public", organizeBy: { client: "Client", project: "Project", task: "Task" }, weekStart: 1, durationFormat: "compact", timeDataDisplay: "original", teamActivity: true, logoColor: "#03A9F4" },
        timesheet: { enabled: true, hideTrackerView: false },
        timeTracking: { forceTimer: false, breaks: true, breakProjectId: "p7", favorites: true, split: true, pomodoro: true, autoTracker: true, editOwn: true },
        required: { project: false, task: false, tag: false, description: false },
        approval: { enabled: true, period: "weekly", levels: [["tm"]] },
        lock: { mode: "fixed", date: "2026-11-16", auto: "weekly" },
        rounding: { mode: "off", interval: 15 },
        finances: { workspaceRate: rate(75), workspaceCostRate: [], historicRates: true, currencies: ["USD", "EUR", "GBP"], budgetIncludesExpenses: false, showAmountsTo: "admins_pm" },
        planning: { scheduleEnabled: true, timeOffEnabled: true, defaultCapacity: 8, workingDays: [1, 2, 3, 4, 5], defaultHoursPerDay: 8, regularSeesAllAssignments: false, viewTimeOffOutsideTeam: false, publishNotify: true, autoImportHolidays: { enabled: true, country: "US" } },
        activity: { gps: true, audit: true, screenshots: { enabled: true, interval: 300, blur: true }, auditCategories: ["Time entries", "Projects", "Tasks", "Clients", "Tags", "Expenses", "Users", "Approvals", "Time off", "Workspace settings", "Invoices"] },
        kiosk: { enabled: true, switchProjects: true, requireLogin: true, auth: "pin6", breaks: true, photo: true, universalPin: "", autologin: false },
        security: { subdomain: "", login: { email: true, google: true, microsoft: true, apple: true, sso: false }, sso: { enabled: false, type: "SAML", idp: "Okta", entityId: "", ssoUrl: "", cert: "", autoCreate: true, tested: false }, scim: { enabled: false, token: "" }, region: "USA" },
        permissions: {
          seeRates: "admins_pm", billableStatus: "everyone", createProjects: "admins_pm", createClients: "admins_pm", createTasks: "admins_pm", createTags: "everyone",
          regularSees: "public", teamDashboard: "admins_tm_pm", projectStatus: "admins_pm", hidePages: [], approveTimesheets: "tm", approveExpenses: "tm",
          editOthers: "admins_tm", invoices: "admins", assignments: "admins", activityMonitoring: "admins", regularSeesAllAssignments: false, viewTimeOffOutsideTeam: false,
        },
      },
    };

    /* ---------- users and groups ---------- */
    var rateMap = { u2: 165, u3: 135, u4: 95, u5: 120, u6: 125, u7: 85, u8: 70, u9: 105, u11: 140, u12: 70 };
    s.users = base.people.map(function (p, i) {
      var u = {
        id: p.id, name: p.name, email: p.email, status: "ACTIVE", owner: p.id === "u1", admin: p.id === "u10", tmOf: [], title: p.title,
        billRate: p.id === "u3" ? [{ from: "0000-01-01", amount: 120 }, { from: "2026-10-01", amount: 135 }] : rate(rateMap[p.id] || 0),
        costRate: rate(p.payRate), capacity: p.id === "u11" ? 6 : 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, partTime: p.id === "u11",
        tz: p.id === "u4" ? "America/New_York" : "America/Chicago", userCode: p.empNo, invitedAt: p.hired, customFields: {}, flags: { coachDone: true, sampleDismissed: true },
        prefs: defaultPrefs(p.id === "u4" ? { gpsAgreed: true, calendars: { google: true, outlook: false } } : p.id === "u3" ? { calendars: { google: true, outlook: true } } : {}), mobile: {}, avatarIdx: i,
      };
      return u;
    });
    var seedGps = {};
    s.users.push({ id: "u13", name: "", email: "new.hire@northwind.test", status: "INVITED", owner: false, admin: false, tmOf: [], billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: "America/Chicago", invitedAt: today, customFields: {}, flags: { coachDone: false }, prefs: defaultPrefs(), avatarIdx: 12 });
    s.users.push({ id: "u14", name: "Old Contractor", email: "old.contractor@northwind.test", status: "INACTIVE", owner: false, admin: false, tmOf: [], billRate: rate(90), costRate: rate(50), capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: "America/Chicago", invitedAt: "2023-01-10", customFields: {}, flags: { coachDone: true }, prefs: defaultPrefs(), avatarIdx: 13 });
    s.users.push({ id: "l1", name: "Front Desk", email: "", status: "LIMITED", owner: false, admin: false, tmOf: [], billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: "America/Chicago", invitedAt: "2025-02-01", customFields: {}, flags: {}, prefs: defaultPrefs(), avatarIdx: 14 });
    s.users.push({ id: "l2", name: "Warehouse Kiosk 1", email: "", status: "LIMITED", owner: false, admin: false, tmOf: [], billRate: [], costRate: [], capacity: 8, workingDays: [1, 2, 3, 4, 5], weekStart: null, tz: "America/Chicago", invitedAt: "2025-02-01", customFields: {}, flags: {}, prefs: defaultPrefs(), avatarIdx: 15 });
    s.groups = [
      { id: "g_mgmt", name: "Management", memberIds: ["u1", "u10"], managerIds: [] },
      { id: "g_dev", name: "Engineering", memberIds: ["u2", "u3"], managerIds: ["u2"] },
      { id: "g_design", name: "Design", memberIds: ["u6", "u11"], managerIds: ["u2"] },
      { id: "g_field", name: "Field Services", memberIds: ["u4", "u5", "u7", "u9"], managerIds: ["u5"] },
      { id: "g_support", name: "Support", memberIds: ["u8", "u12"], managerIds: [] },
    ];
    s.pins = { u4: "482913", u5: "115820", u7: "630274", u9: "905511", l1: "000123", l2: "000456", u8: "774412", u12: "208831" };

    /* ---------- clients, tags, projects, tasks ---------- */
    s.clients = base.clients
      .filter(function (c) { return c.id !== "c0"; })
      .map(function (c) { return { id: c.id, name: c.name, email: c.email, address: c.address, archived: false, currency: c.id === "c2" ? "EUR" : "" }; });
    s.clients.push({ id: "c6", name: "Old Client LLC", email: "", address: "", archived: true, currency: "" });
    s.tags = S.TAGS.map(function (name, i) { return { id: "tg" + (i + 1), name: name, archived: false }; });
    s.tags.push({ id: "tg9", name: "legacy", archived: true });
    var tagId = {};
    s.tags.forEach(function (t) { tagId[t.name] = t.id; });

    var colors = { p1: "#009688", p2: "#03A9F4", p3: "#FF9800", p4: "#9C27B0", p5: "#E91E63", p6: "#4CAF50", p7: "#607D8B", p8: "#795548" };
    s.projects = base.projects.map(function (p) {
      var members = p.memberIds.map(function (uid) { return { userId: uid, rate: null, costRate: null, manager: uid === p.managerId }; });
      if (p.managerId && !members.some(function (m) { return m.userId === p.managerId; })) members.push({ userId: p.managerId, rate: null, costRate: null, manager: true });
      return {
        id: p.id, name: p.name, clientId: p.clientId === "c0" ? "" : p.clientId, color: colors[p.id] || p.color, archived: false, billable: p.billable, public: p.id !== "p4",
        template: false, note: "", estimate: { type: "none", basis: "manual", amount: 0, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true },
        rate: p.rate ? rate(p.rate) : [], members: members, groupIds: [], customFields: {}, code: p.code,
      };
    });
    function pr(id) { return TS.byId(s.projects, id); }
    // member rate override, a pure PM, group access, notes
    pr("p1").members.filter(function (m) { return m.userId === "u2"; })[0].rate = rate(150);
    pr("p2").members.filter(function (m) { return m.userId === "u6"; })[0].manager = true;
    pr("p4").groupIds = ["g_support"];
    pr("p4").members = [{ userId: "u1", rate: null, costRate: null, manager: true }];
    pr("p1").note = "## Acme website redesign\n\n- Kick-off: 2026-10-26\n- Client contact: ap@acme.test\n- Staging: https://staging.acme.test\n\nAll billable work needs a task.";
    pr("p7").note = "Internal meetings and admin. Not billable.";
    s.projects.push({ id: "p9", name: "Legacy Intranet", clientId: "c3", color: "#9E9E9E", archived: true, billable: true, public: true, template: false, note: "", estimate: { type: "none", basis: "manual", amount: 0, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true }, rate: rate(80), members: [], groupIds: [], customFields: {}, code: "INI-LEG" });
    s.projects.push({ id: "p10", name: "Website Project Template", clientId: "", color: "#00BCD4", archived: false, billable: true, public: true, template: true, note: "Standard website build: design, development, QA.", estimate: { type: "none", basis: "manual", amount: 0, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true }, rate: rate(120), members: [], groupIds: [], customFields: {}, code: "TPL-WEB" });

    s.tasks = base.tasks.map(function (t) { return { id: t.id, projectId: t.projectId, name: t.name, status: "ACTIVE", assigneeIds: [], estimate: 0, billable: true, rate: null, costRate: null }; });
    function tk(id) { return TS.byId(s.tasks, id); }
    tk("t1").rate = rate(160);
    tk("t3").estimate = 60;
    tk("t12").estimate = 40;
    tk("t13").estimate = 220;
    tk("t14").estimate = 80;
    tk("t21").status = "DONE";
    tk("t2").assigneeIds = ["u3", "u2"];
    [["t30", "Design"], ["t31", "Development"], ["t32", "QA"]].forEach(function (x) {
      s.tasks.push({ id: x[0], projectId: "p10", name: x[1], status: "ACTIVE", assigneeIds: [], estimate: 0, billable: true, rate: null, costRate: null });
    });

    /* ---------- entries ---------- */
    var w1Fri = D.addDays(wk(-1), 4);
    s.entries = base.entries
      .filter(function (e) { return !(e.userId === "u3" && D.date(e.start) === w1Fri); })
      .map(function (e) {
        var p = TS.byId(base.projects, e.projectId);
        return {
          id: e.id, userId: e.userId, start: e.start, end: e.end, projectId: e.projectId, taskId: e.taskId, billable: !!(e.billable && p && p.billable),
          note: e.note, tags: (e.tags || []).map(function (n) { return tagId[n]; }).filter(Boolean), source: e.source, type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "",
        };
      });
    var idN = 100000;
    function newId() { idN += 1; return "e" + idN; }
    // field-worker GPS stamps for the last 14 days (Activity -> Locations)
    var locOf = { u4: "acme", u7: "umbrella", u9: "acme" };
    s.entries.forEach(function (e, i) {
      if (e.source === "mobile" && locOf[e.userId] && D.diffDays(D.date(e.start), today) <= 14) {
        var loc = TS.byId(S.LOCATIONS, locOf[e.userId]);
        e.gps = { lat: +(loc.lat + ((i % 7) - 3) * 0.0004).toFixed(5), lng: +(loc.lng + ((i % 5) - 2) * 0.0004).toFixed(5), name: loc.name, at: e.start };
      }
    });
    // kiosk entries for Marcus (Mon-Wed of last week)
    s.entries.forEach(function (e) {
      var d = D.date(e.start);
      if (e.userId === "u7" && d >= wk(-1) && d <= D.addDays(wk(-1), 2)) {
        e.source = "kiosk";
        e.kioskId = "k1";
      }
    });
    // break entries between close blocks for two field workers over the last two weeks
    var breaks = [];
    ["u7", "u9"].forEach(function (uid) {
      var byDay = {};
      s.entries.forEach(function (e) {
        if (e.userId === uid && D.date(e.start) >= wk(-2)) (byDay[D.date(e.start)] = byDay[D.date(e.start)] || []).push(e);
      });
      Object.keys(byDay).forEach(function (d) {
        var list = byDay[d].sort(function (a, b) { return a.start < b.start ? -1 : 1; });
        for (var i = 1; i < list.length; i++) {
          var gap = D.diffMin(list[i - 1].end, list[i].start);
          if (gap >= 25 && gap <= 60) {
            breaks.push({ id: newId(), userId: uid, start: list[i - 1].end, end: list[i].start, projectId: "p7", taskId: "", billable: false, note: "Lunch break", tags: [], source: "kiosk", type: "BREAK", kioskId: "k1", gps: null, customFields: {}, invoiceId: "" });
            break;
          }
        }
      });
    });
    s.entries = s.entries.concat(breaks);
    // edge cases for the time audit and overnight display
    var thu = D.addDays(wk(-1), 3);
    s.entries.push({ id: newId(), userId: "u4", start: thu + "T22:30", end: D.addDays(thu, 1) + "T01:15", projectId: "p5", taskId: "t13", billable: true, note: "Emergency call-out: breaker failure", tags: [tagId.urgent], source: "mobile", type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "" });
    s.entries.push({ id: newId(), userId: "u7", start: D.addDays(wk(-2), 5) + "T08:00", end: D.addDays(wk(-2), 5) + "T19:30", projectId: "p5", taskId: "t13", billable: true, note: "Weekend emergency install, level 2", tags: [tagId.urgent, tagId["on-site"]], source: "mobile", type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "" });
    [D.addDays(wk(-1), 1), D.addDays(wk(-1), 2), D.addDays(wk(-1), 3)].forEach(function (d, i) {
      s.entries.push({ id: newId(), userId: "u8", start: d + "T16:" + (i ? "30" : "00"), end: d + "T17:" + (i ? "00" : "30"), projectId: "", taskId: "", billable: false, note: i === 0 ? "Inbox triage" : "Customer call follow-up", tags: [], source: "manual", type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "" });
    });
    s.entries.push({ id: newId(), userId: "u12", start: D.addDays(wk(-1), 2) + "T15:00", end: D.addDays(wk(-1), 2) + "T15:01", projectId: "p4", taskId: "t10", billable: true, note: "Quick password reset", tags: [], source: "timer", type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "" });
    // running timers today (mobile with GPS, desktop, kiosk) and one person on break
    var nowMin = D.hm(TS.clock.isoMin().slice(11, 16));
    function ago(min) { return D.addMin(TS.clock.isoMin(), -min); }
    function runStart(min) { var st = ago(min); return D.date(st) === today ? st : today + "T00:01"; }
    var accLoc = TS.byId(S.LOCATIONS, "acme");
    s.entries.push({ id: newId(), userId: "u4", start: runStart(95), end: null, projectId: "p6", taskId: "t16", billable: true, note: "Terminate patch panel, bay 3", tags: [tagId["on-site"]], source: "mobile", type: "REGULAR", kioskId: "", gps: { lat: accLoc.lat, lng: accLoc.lng, name: accLoc.name, at: runStart(95) }, customFields: {}, invoiceId: "" });
    s.entries.push({ id: newId(), userId: "u6", start: runStart(43), end: null, projectId: "p2", taskId: "t4", billable: true, note: "Onboarding flow wireframes", tags: [], source: "timer", type: "REGULAR", kioskId: "", gps: null, customFields: {}, invoiceId: "" });
    s.entries.push({ id: newId(), userId: "u9", start: runStart(120), end: null, projectId: "p5", taskId: "t13", billable: true, note: "Pull cable runs, level 1", tags: [], source: "kiosk", type: "REGULAR", kioskId: "k1", gps: null, customFields: {}, invoiceId: "" });
    s.entries.push({ id: newId(), userId: "u7", start: runStart(18), end: null, projectId: "p7", taskId: "", billable: false, note: "Break", tags: [], source: "kiosk", type: "BREAK", kioskId: "k1", gps: null, customFields: {}, invoiceId: "" });
    s.entries.push({ id: newId(), userId: "u7", start: runStart(190), end: runStart(18), projectId: "p5", taskId: "t12", billable: true, note: "Site survey: level 2 panels", tags: [], source: "kiosk", type: "REGULAR", kioskId: "k1", gps: null, customFields: {}, invoiceId: "" });
    void nowMin;
    s.nextEntryN = idN + 1000;

    /* ---------- estimates sized against real tracked time (computed with the live calculator) ---------- */
    function trackedH(pid, from) {
      return TS.sum(s.entries.filter(function (e) { return e.projectId === pid && e.type !== "BREAK" && e.end && D.date(e.start) >= (from || "0000-01-01"); }), function (e) { return CK.calc.sec(e); }) / 3600;
    }
    pr("p1").estimate = { type: "time", basis: "manual", amount: Math.round(trackedH("p1") / 0.64 / 10) * 10, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true };
    pr("p3").estimate = { type: "time", basis: "manual", amount: Math.max(20, Math.round(trackedH("p3") / 1.12)), reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true };
    pr("p5").estimate = { type: "time", basis: "task", amount: 0, reset: "never", includeNonBillable: true, includeExpenses: false, alertPct: 85, active: true };
    pr("p4").estimate = { type: "time", basis: "manual", amount: Math.max(10, Math.round(trackedH("p4", D.monthStart(today)) / 0.86)), reset: "monthly", includeNonBillable: true, includeExpenses: false, alertPct: 80, active: true };
    var p2Amt = TS.sum(s.entries.filter(function (e) { return e.projectId === "p2" && e.billable && e.end; }), function (e) { return (CK.calc.sec(e) / 3600) * CK.calc.rateFor(e).amount; });
    pr("p2").estimate = { type: "budget", basis: "manual", amount: Math.round(p2Amt / 0.88 / 500) * 500, reset: "never", includeNonBillable: false, includeExpenses: true, alertPct: 80, active: true };

    /* ---------- time off ---------- */
    s.policies = [
      { id: "pol_vac", name: "Vacation", color: "#4CAF50", symbol: "sun", assignees: { all: true }, unit: "days", halfDay: true, requiresApproval: true, approvers: { admins: true, tm: true, userIds: [] }, expiry: { mode: "never" }, accrual: { enabled: true, period: "monthly", amount: 1.67 }, negative: { allowed: false, limit: 0, resetYear: false }, limitPerPeriod: 0, autoEntries: { enabled: false, projectId: "", taskId: "" }, archived: false },
      { id: "pol_sick", name: "Sick leave", color: "#F44336", symbol: "plus", assignees: { all: true }, unit: "hours", halfDay: false, requiresApproval: true, approvers: { admins: true, tm: true, userIds: [] }, expiry: { mode: "never" }, accrual: { enabled: true, period: "monthly", amount: 8 }, negative: { allowed: true, limit: 16, resetYear: true }, limitPerPeriod: 0, autoEntries: { enabled: true, projectId: "p7", taskId: "t19" }, archived: false },
      { id: "pol_personal", name: "Personal day", color: "#9C27B0", symbol: "user", assignees: { all: true }, unit: "days", halfDay: true, requiresApproval: true, approvers: { admins: true, tm: true, userIds: [] }, expiry: { mode: "dates", months: 12 }, accrual: { enabled: true, period: "yearly", amount: 3 }, negative: { allowed: false, limit: 0, resetYear: false }, limitPerPeriod: 0, autoEntries: { enabled: false, projectId: "", taskId: "" }, archived: false },
      { id: "pol_unpaid", name: "Unpaid leave", color: "#607D8B", symbol: "clock", assignees: { all: true }, unit: "days", halfDay: true, requiresApproval: true, approvers: { admins: true, tm: false, userIds: [] }, expiry: { mode: "never" }, accrual: { enabled: false, period: "monthly", amount: 0 }, negative: { allowed: true, limit: 30, resetYear: false }, limitPerPeriod: 0, autoEntries: { enabled: false, projectId: "", taskId: "" }, archived: false },
    ];
    var polOf = { vacation: "pol_vac", sick: "pol_sick", personal: "pol_personal" };
    s.timeOff = base.timeOff.map(function (r) {
      return { id: r.id, userId: r.userId, policyId: polOf[r.type], type: TS.byId(s.policies, polOf[r.type]).name, from: r.from, to: r.to, halfDay: false, status: r.status.toUpperCase(), note: r.note, hoursPerDay: 8, requestedAt: D.addDays(r.from, -10) + "T09:00", decidedBy: r.status === "approved" ? "u10" : "", decidedAt: r.status === "approved" ? D.addDays(r.from, -8) + "T11:00" : "" };
    });
    s.timeOff.push({ id: "to_rej", userId: "u8", policyId: "pol_vac", type: "Vacation", from: D.addDays(curWeek, 14), to: D.addDays(curWeek, 15), halfDay: false, status: "REJECTED", note: "Holiday trip", hoursPerDay: 8, requestedAt: D.addDays(today, -6) + "T10:00", decidedBy: "u10", decidedAt: D.addDays(today, -4) + "T09:30", decisionNote: "Peak support week; please pick another date." });
    s.timeOff.push({ id: "to_pri", userId: "u3", policyId: "pol_vac", type: "Vacation", from: "2026-12-28", to: "2026-12-30", halfDay: false, status: "PENDING", note: "Year-end break", hoursPerDay: 8, requestedAt: D.addDays(today, -2) + "T14:00" });
    s.timeOff.push({ id: "to_half", userId: "u6", policyId: "pol_personal", type: "Personal day", from: D.addDays(curWeek, 10), to: D.addDays(curWeek, 10), halfDay: true, status: "APPROVED", note: "Dentist", hoursPerDay: 8, requestedAt: D.addDays(today, -7) + "T09:00", decidedBy: "u2", decidedAt: D.addDays(today, -6) + "T09:00" });
    s.balanceAdj = [{ id: "ba1", userId: "u3", policyId: "pol_vac", date: today.slice(0, 4) + "-01-02", amount: 3, note: "Carry-over from last year", by: "u10" }];
    s.holidays = base.holidays.map(function (h, i) { return { id: "hol" + i, name: h.name, date: h.date, annual: true, assignees: { all: true }, autoEntries: false }; });
    s.holidays.push({ id: "hol_co", name: "Northwind Company Day", date: "2026-12-24", annual: true, assignees: { all: true }, autoEntries: false });
    s.holidays.push({ id: "hol_field", name: "Field crew safety stand-down", date: "2026-12-18", annual: false, assignees: { groupIds: ["g_field"], userIds: [] }, autoEntries: false });

    /* ---------- approvals ---------- */
    s.approvals = [];
    var approverOf = function (uid) {
      var u = TS.byId(s.users, uid);
      if (u.id === "u1") return "u10";
      if (u.id === "u10") return "u1";
      if (["u4", "u7", "u9", "u5"].indexOf(uid) !== -1) return uid === "u5" ? "u1" : "u5";
      if (["u3", "u6", "u11", "u2"].indexOf(uid) !== -1) return uid === "u2" ? "u1" : "u2";
      return "u10";
    };
    var w1 = { u3: "REJECTED", u4: "PENDING", u7: "PENDING", u9: "PENDING", u6: "PENDING", u2: "PENDING", u5: "PENDING", u8: "APPROVED" };
    var arN = 0;
    s.users.forEach(function (u) {
      if (u.status !== "ACTIVE") return;
      for (var w = -6; w <= -1; w++) {
        var ws0 = wk(w);
        var we = D.addDays(ws0, 6);
        var has = s.entries.some(function (e) { return e.userId === u.id && D.date(e.start) >= ws0 && D.date(e.start) <= we && e.type !== "BREAK"; });
        if (!has) continue;
        var state = "APPROVED";
        if (w === -1) {
          state = w1[u.id];
          if (!state) continue;
        }
        var by = approverOf(u.id);
        var subAt = D.addDays(we, 1) + "T09:" + CK.pad(10 + (arN % 40));
        var req = { id: "ar" + ++arN, kind: "TIMESHEET", userId: u.id, start: ws0, end: we, periodType: "WEEKLY", state: state, level: 1, submittedBy: u.id, submittedAt: subAt, updatedAt: subAt, updatedBy: u.id, note: "", history: [{ at: subAt, by: u.id, action: "Submitted", note: "" }] };
        if (state === "APPROVED") {
          req.updatedAt = D.addDays(we, 2) + "T10:15";
          req.updatedBy = by;
          req.history.push({ at: req.updatedAt, by: by, action: "Approved", note: "" });
        } else if (state === "REJECTED") {
          req.updatedAt = D.addDays(we, 2) + "T08:40";
          req.updatedBy = by;
          req.note = "Missing Friday hours. Please add them and resubmit.";
          req.history.push({ at: req.updatedAt, by: by, action: "Rejected", note: req.note });
        }
        s.approvals.push(req);
      }
    });
    // an older approval that was withdrawn, so the Archive shows every state
    s.approvals.push({ id: "ar_wd", kind: "TIMESHEET", userId: "u12", start: wk(-3), end: D.addDays(wk(-3), 6), periodType: "WEEKLY", state: "WITHDRAWN_APPROVAL", level: 1, submittedBy: "u12", submittedAt: D.addDays(wk(-3), 7) + "T09:00", updatedAt: D.addDays(wk(-3), 9) + "T14:00", updatedBy: "u10", note: "Re-opened to correct the project on Wednesday.", history: [{ at: D.addDays(wk(-3), 7) + "T09:00", by: "u12", action: "Submitted", note: "" }, { at: D.addDays(wk(-3), 8) + "T10:00", by: "u10", action: "Approved", note: "" }, { at: D.addDays(wk(-3), 9) + "T14:00", by: "u10", action: "Approval withdrawn", note: "Re-opened to correct the project on Wednesday." }] });
    // u12's week-3 was re-approved after the withdrawal
    s.approvals.push({ id: "ar_wd2", kind: "TIMESHEET", userId: "u12", start: wk(-3), end: D.addDays(wk(-3), 6), periodType: "WEEKLY", state: "APPROVED", level: 1, submittedBy: "u12", submittedAt: D.addDays(wk(-3), 9) + "T15:00", updatedAt: D.addDays(wk(-3), 10) + "T09:00", updatedBy: "u10", note: "", history: [{ at: D.addDays(wk(-3), 9) + "T15:00", by: "u12", action: "Submitted", note: "" }, { at: D.addDays(wk(-3), 10) + "T09:00", by: "u10", action: "Approved", note: "" }] });
    s.approvals = s.approvals.filter(function (r) {
      return !(r.userId === "u12" && r.start === wk(-3) && r.id !== "ar_wd" && r.id !== "ar_wd2");
    });

    /* ---------- expenses ---------- */
    s.expenseCategories = [
      { id: "ec1", name: "Mileage", hasUnit: true, unit: "mile", unitPrice: 0.67, billable: true, archived: false },
      { id: "ec2", name: "Meals", hasUnit: false, unit: "", unitPrice: 0, billable: false, archived: false },
      { id: "ec3", name: "Software", hasUnit: false, unit: "", unitPrice: 0, billable: false, archived: false },
      { id: "ec4", name: "Travel", hasUnit: false, unit: "", unitPrice: 0, billable: true, archived: false },
      { id: "ec5", name: "Equipment", hasUnit: false, unit: "", unitPrice: 0, billable: true, archived: false },
      { id: "ec6", name: "Subscriptions (old)", hasUnit: false, unit: "", unitPrice: 0, billable: false, archived: true },
    ];
    var ex = function (id, user, d, proj, task, cat, amount, qty, note, bill, receipt) {
      return { id: id, userId: user, date: d, projectId: proj, taskId: task, categoryId: cat, amount: amount, quantity: qty, note: note, billable: bill, receipt: receipt ? { name: receipt, size: 184320, type: "image/jpeg" } : null, invoiceId: "" };
    };
    s.expenses = [
      ex("x1", "u4", D.addDays(wk(-2), 1), "p6", "t16", "ec1", 33.5, 50, "Drive to Stark site, round trip", true, "mileage-log.pdf"),
      ex("x2", "u4", D.addDays(wk(-2), 2), "p6", "", "ec2", 18.75, 0, "Lunch on site", false, "receipt-lunch.jpg"),
      ex("x3", "u9", D.addDays(wk(-2), 3), "p5", "t13", "ec5", 142.9, 0, "Cable crimper set", true, "receipt-hardware.jpg"),
      ex("x4", "u2", D.addDays(wk(-1), 0), "p1", "", "ec3", 29, 0, "Design plugin licence", false, "invoice-plugin.pdf"),
      ex("x5", "u2", D.addDays(wk(-1), 2), "p3", "", "ec4", 412.3, 0, "Flight to Dallas for Globex workshop", true, "flight-itinerary.pdf"),
      ex("x6", "u5", D.addDays(wk(-1), 1), "p5", "", "ec1", 80.4, 120, "Site visits, Umbrella Clinic", true, ""),
      ex("x7", "u4", D.addDays(wk(-1), 3), "p6", "t17", "ec1", 26.8, 40, "Inspection visit", true, ""),
      ex("x8", "u3", D.addDays(curWeek, 1), "p1", "", "ec2", 24.5, 0, "Client lunch", true, "lunch.jpg"),
      ex("x9", "u3", D.addDays(wk(-3), 2), "p2", "", "ec3", 15, 0, "Icon pack", false, "icons.pdf"),
    ];
    var xr = function (id, user, w, state, by) {
      var st = wk(w);
      var en = D.addDays(st, 6);
      var at = D.addDays(en, 1) + "T11:00";
      s.approvals.push({ id: id, kind: "EXPENSE", userId: user, start: st, end: en, periodType: "WEEKLY", state: state, level: 1, submittedBy: user, submittedAt: at, updatedAt: state === "PENDING" ? at : D.addDays(en, 2) + "T09:00", updatedBy: state === "PENDING" ? user : by, note: "", history: [{ at: at, by: user, action: "Submitted", note: "" }].concat(state === "APPROVED" ? [{ at: D.addDays(en, 2) + "T09:00", by: by, action: "Approved", note: "" }] : []) });
    };
    xr("xr1", "u4", -2, "APPROVED", "u5");
    xr("xr2", "u9", -2, "APPROVED", "u5");
    xr("xr3", "u2", -1, "PENDING");
    xr("xr4", "u5", -1, "PENDING");
    xr("xr5", "u3", -3, "APPROVED", "u2");

    /* ---------- invoices ---------- */
    s.invoiceSettings = {
      defaults: { subject: "Services rendered", notes: "Thank you for your business. Payment is due within 30 days.", dueDays: 30, taxPct: 8.25, tax2Pct: 0, taxMode: "simple", labels: { tax: "Tax", tax2: "Tax 2", discount: "Discount", subtotal: "Subtotal", total: "Total", paid: "Paid", due: "Balance due", description: "Description", qty: "Quantity", unitPrice: "Unit price", amount: "Amount" } },
      appearance: { hideQty: false, hideUnit: false, rtl: false, showTaxColumns: true },
      emails: { invoiceSubject: "Invoice {number} from {company}", invoiceBody: "Hello,\n\nPlease find invoice {number} for {total} attached. It is due on {due}.\n\nThank you,\n{company}", reminderSubject: "Payment reminder: invoice {number}", reminderBody: "Invoice {number} is past due. Please arrange payment.", autoReminders: true, reminderAfterDays: 3 },
      billFrom: [{ id: "bf1", name: "Northwind Labs, Inc.", address: "200 Market St, Austin, TX 78701", email: "billing@northwindlabs.test", isDefault: true }],
      recurring: [{ id: "ri1", clientId: "c3", name: "Initech monthly retainer", every: "monthly", days: 30, next: D.addDays(today, 18), enabled: true, items: [{ desc: "Support retainer, monthly", unitPrice: 4800, qty: 1 }], notify: true }],
      next: 7,
    };
    function itemsFor(pid, from, to, only) {
      var by = {};
      s.entries.forEach(function (e) {
        var d = D.date(e.start);
        if (e.projectId !== pid || !e.billable || !e.end || d < from || d > to || e.invoiceId) return;
        var k = e.taskId;
        (by[k] = by[k] || { sec: 0, ids: [], rate: CK.calc.rateFor(e).amount }).sec += CK.calc.sec(e);
        by[k].ids.push(e.id);
      });
      return Object.keys(by).map(function (k) {
        var t = TS.byId(s.tasks, k);
        return { id: CK.id("it"), desc: pr(pid).name + (t ? ": " + t.name : ""), unitPrice: by[k].rate, qty: CK.round2(by[k].sec / 3600), tax: true, tax2: false, source: { type: "time", ids: by[k].ids } };
      });
    }
    var inv = function (id, number, client, status, issue, due, items, payments, extra) {
      var o = { id: id, number: number, clientId: client, currency: client === "c2" ? "EUR" : "USD", issue: issue, due: due, status: status, subject: "Services rendered", notes: s.invoiceSettings.defaults.notes, billFromId: "bf1", items: items, taxPct: 8.25, tax2Pct: 0, taxMode: "simple", discountPct: 0, payments: payments || [], sentAt: status === "UNSENT" ? "" : issue + "T09:00", recipients: [], createdBy: "u10" };
      return Object.assign(o, extra || {});
    };
    var i1 = itemsFor("p1", wk(-6), D.addDays(wk(-4), 6));
    var i2 = itemsFor("p3", wk(-6), D.addDays(wk(-3), 6));
    var i3 = itemsFor("p4", wk(-6), D.addDays(wk(-4), 6));
    var i4 = itemsFor("p5", wk(-6), D.addDays(wk(-4), 6));
    s.invoices = [
      inv("inv1", "Invoice1", "c1", "PAID", D.addDays(today, -40), D.addDays(today, -10), i1, [], { discountPct: 5 }),
      inv("inv2", "Invoice2", "c2", "SENT", D.addDays(today, -12), D.addDays(today, 18), i2),
      inv("inv3", "Invoice3", "c3", "PARTIALLY_PAID", D.addDays(today, -35), D.addDays(today, -5), i3),
      inv("inv4", "Invoice4", "c4", "SENT", D.addDays(today, -50), D.addDays(today, -20), i4),
      inv("inv5", "Invoice5", "c5", "UNSENT", today, D.addDays(today, 30), [{ id: CK.id("it"), desc: "Stark Warehouse Wiring: Conduit (milestone 1)", unitPrice: 105, qty: 24, tax: true, tax2: false, source: null }]),
      inv("inv6", "Invoice6", "c1", "VOID", D.addDays(today, -70), D.addDays(today, -40), [{ id: CK.id("it"), desc: "Duplicate of Invoice1", unitPrice: 135, qty: 10, tax: true, tax2: false, source: null }]),
    ];
    var t1 = CK.calc.invoiceTotals(s.invoices[0]);
    s.invoices[0].payments = [{ id: CK.id("pay"), date: D.addDays(today, -22), amount: t1.total, note: "ACH transfer" }];
    var t3 = CK.calc.invoiceTotals(s.invoices[2]);
    s.invoices[2].payments = [{ id: CK.id("pay"), date: D.addDays(today, -15), amount: CK.round2(t3.total * 0.4), note: "Deposit" }];
    s.invoices.forEach(function (iv) {
      if (iv.status === "VOID") return;
      iv.items.forEach(function (it) {
        if (it.source && it.source.ids) it.source.ids.forEach(function (eid) { var en = TS.byId(s.entries, eid); if (en) en.invoiceId = iv.id; });
      });
    });

    /* ---------- schedule ---------- */
    var as = function (id, pid, uid, a, b, h, pub, extra) {
      return Object.assign({ id: id, projectId: pid, taskId: "", userId: uid, start: a, end: b, hoursPerDay: h, startTime: "09:00", billable: true, note: "", published: pub !== false, repeat: { type: "none", until: "" } }, extra || {});
    };
    s.assignments = [
      as("as1", "p1", "u3", wk(1), D.addDays(wk(1), 4), 4),
      as("as2", "p2", "u3", wk(1), D.addDays(wk(1), 4), 6),
      as("as3", "p2", "u6", wk(0), D.addDays(wk(2), 4), 6),
      as("as4", "p1", "u11", wk(0), D.addDays(wk(1), 4), 4),
      as("as5", "p3", "u2", wk(0), D.addDays(wk(0), 4), 3, true, { repeat: { type: "weekly", until: D.addDays(wk(5), 4) } }),
      as("as6", "p5", "u7", wk(0), D.addDays(wk(2), 4), 8),
      as("as7", "p6", "u9", wk(0), D.addDays(wk(1), 4), 8),
      as("as8", "p5", "u4", wk(1), D.addDays(wk(2), 4), 6),
      as("as9", "p6", "u4", wk(0), D.addDays(wk(0), 4), 6),
      as("as10", "p4", "u8", wk(0), D.addDays(wk(3), 4), 5, true, { repeat: { type: "none", until: "" } }),
      as("as11", "p4", "u12", wk(0), D.addDays(wk(3), 4), 4, false),
      as("as12", "p3", "u3", wk(0), D.addDays(wk(0), 4), 5),
      as("as13", "p1", "u6", wk(2), D.addDays(wk(3), 4), 5, false),
      as("as14", "p6", "u5", wk(1), D.addDays(wk(1), 4), 2, true, { repeat: { type: "biweekly", until: D.addDays(wk(7), 4) } }),
    ];
    s.milestones = [
      { id: "ms1", projectId: "p1", date: D.addDays(wk(1), 4), name: "Design sign-off" },
      { id: "ms2", projectId: "p2", date: D.addDays(wk(3), 3), name: "Beta release" },
    ];

    /* ---------- kiosks, reports, misc ---------- */
    s.kiosks = [
      { id: "k1", name: "Front Desk", assignees: { userIds: ["l1", "l2"], groupIds: ["g_field"] }, defaultProjectId: "p5", auth: true, status: "ACTIVE", createdAt: "2026-02-10" },
      { id: "k2", name: "Warehouse Door", assignees: { userIds: ["u8"], groupIds: [] }, defaultProjectId: "p6", auth: true, status: "ARCHIVED", createdAt: "2025-07-02" },
    ];
    s.kioskLocks = {};
    s.shared = [
      { id: "sh1", name: "Weekly team summary", type: "summary", visibility: "public", userIds: [], range: { from: wk(-1), to: D.addDays(wk(-1), 6), preset: "last_week" }, lockDates: false, openAs: "summary", groupBy: ["project", "user"], filters: {}, createdBy: "u1", createdAt: wk(-1) + "T08:00", token: "x7Kq29aB" },
      { id: "sh2", name: "Field Services detailed (private)", type: "detailed", visibility: "private", userIds: ["u5", "u10"], range: { from: wk(-2), to: D.addDays(wk(-1), 6), preset: "custom" }, lockDates: true, openAs: "detailed", groupBy: [], filters: { team: { mode: "groups", ids: ["g_field"] } }, createdBy: "u10", createdAt: wk(-2) + "T10:00", token: "m3Zp81Qw" },
    ];
    s.scheduled = [
      { id: "sc1", name: "Monday team summary", reportType: "summary", frequency: "weekly", day: 1, time: "08:00", recipients: ["maya.chen@northwindlabs.test", "chloe.dubois@northwindlabs.test"], format: "pdf", range: "Last week", enabled: true, createdBy: "u1", lastSent: wk(0) + "T08:00", nextRun: D.addDays(wk(1), 0) + "T08:00", sentCount: 5 },
    ];
    s.tsRows = {};
    s.tsTemplates = [
      { id: "tpl1", userId: "u3", name: "Typical sprint week", rows: [{ projectId: "p1", taskId: "t2" }, { projectId: "p7", taskId: "t18" }], cells: [0, 1, 2, 3, 4].map(function (d) { return { projectId: "p1", taskId: "t2", day: d, minutes: 420 }; }).concat([0, 1, 2, 3, 4].map(function (d) { return { projectId: "p7", taskId: "t18", day: d, minutes: 60 }; })) },
      { id: "tpl2", userId: "u1", name: "Usual week - with time", rows: [{ projectId: "p7", taskId: "t19" }, { projectId: "p7", taskId: "t18" }, { projectId: "p8", taskId: "t20" }], cells: [0, 1, 2, 3, 4].map(function (d) { return { projectId: "p7", taskId: "t18", day: d, minutes: 120 }; }).concat([0, 1, 2, 3].map(function (d) { return { projectId: "p7", taskId: "t19", day: d, minutes: 60 }; })).concat([{ projectId: "p8", taskId: "t20", day: 2, minutes: 480 }]) },
    ];
    s.favorites = {
      u3: [{ id: "fav1", name: "Daily stand-up", note: "Daily stand-up", projectId: "p7", taskId: "t18", tags: [tagId.meeting], billable: false }, { id: "fav2", name: "Code review", note: "Code review", projectId: "p1", taskId: "t2", tags: [tagId.review], billable: true }],
      u4: [{ id: "fav3", name: "Site travel", note: "Travel to site", projectId: "p6", taskId: "", tags: [tagId.travel], billable: true }],
    };
    s.reminders = [
      { id: "rem1", name: "Daily timesheet reminder", repeat: "daily", basis: "capacity", thresholdH: 8, recipients: { everyone: true, userIds: [], groupIds: [] }, day: 1, time: "17:00", enabled: true, lastRun: "" },
      { id: "rem2", name: "Weekly check, field crew", repeat: "weekly", basis: "custom", thresholdH: 40, recipients: { everyone: false, userIds: [], groupIds: ["g_field"] }, day: 5, time: "15:00", enabled: true, lastRun: "" },
    ];
    s.customFields = [
      { id: "cf1", name: "Ticket number", type: "TXT", status: "VISIBLE", required: false, editableBy: "everyone", description: "Reference to the support ticket", placeholder: "e.g. SUP-1042", defaultValue: "", options: [] },
      { id: "cf2", name: "Environment", type: "DROPDOWN_SINGLE", status: "VISIBLE", required: false, editableBy: "everyone", description: "", placeholder: "", defaultValue: "", options: ["Production", "Staging", "Development"] },
      { id: "cf3", name: "Needs follow-up", type: "CHECKBOX", status: "INVISIBLE", required: false, editableBy: "admins", description: "", placeholder: "", defaultValue: "", options: [] },
    ];
    s.userFields = [
      { id: "uf1", name: "Employee ID", type: "TXT", status: "VISIBLE", placeholder: "E-0000", defaultValue: "" },
      { id: "uf2", name: "Shirt size", type: "DROPDOWN_SINGLE", status: "VISIBLE", placeholder: "", defaultValue: "", options: ["S", "M", "L", "XL"] },
    ];
    s.users.forEach(function (u) { if (u.status !== "LIMITED") u.customFields = { uf1: "E-" + (u.userCode || "0000"), uf2: ["S", "M", "L", "XL"][u.avatarIdx % 4] }; });
    s.webhooks = [
      { id: "wh1", name: "Slack: new time entry", url: "https://hooks.northwind.test/clockify/entries", event: "NEW_TIME_ENTRY", source: "WORKSPACE_ID", enabled: true, token: "whsec_" + "a91b7c", createdBy: "u10", deliveries: [{ at: D.addDays(today, -1) + "T16:02", event: "NEW_TIME_ENTRY", status: 200, payload: "{\"id\":\"e1021\",\"userId\":\"u3\"}" }] },
      { id: "wh2", name: "Payroll export: timer stopped", url: "https://payroll.northwind.test/hooks/timer", event: "TIMER_STOPPED", source: "WORKSPACE_ID", enabled: true, token: "whsec_" + "5d02e8", createdBy: "u10", deliveries: [] },
      { id: "wh3", name: "New project alert", url: "https://hooks.northwind.test/clockify/projects", event: "NEW_PROJECT", source: "WORKSPACE_ID", enabled: false, token: "whsec_" + "c44f10", createdBy: "u1", deliveries: [] },
    ];
    s.addons = [
      { id: "slack", name: "Slack", cat: "Communication", state: "enabled", desc: "Post timer and approval updates to a channel." },
      { id: "jira", name: "Jira", cat: "Project management", state: "enabled", desc: "Track time on Jira issues from the issue page." },
      { id: "trello", name: "Trello", cat: "Project management", state: "available", desc: "Start a timer from a Trello card." },
      { id: "asana", name: "Asana", cat: "Project management", state: "available", desc: "Track time on Asana tasks." },
      { id: "github", name: "GitHub", cat: "Developer", state: "available", desc: "Timer button on issues and pull requests." },
      { id: "gcal", name: "Google Calendar", cat: "Calendar", state: "available", desc: "Show events beside your time entries." },
      { id: "outlook", name: "Outlook Calendar", cat: "Calendar", state: "available", desc: "Show Outlook events on the Calendar page." },
      { id: "quickbooks", name: "QuickBooks Payroll", cat: "Accounting and payroll", state: "available", desc: "Sync approved hours to payroll. The native integration retires on 2027-03-01." },
      { id: "xero", name: "Xero", cat: "Accounting and payroll", state: "available", desc: "Send invoices and expenses to Xero." },
      { id: "freshbooks", name: "FreshBooks", cat: "Accounting and payroll", state: "available", desc: "Sync clients and invoices." },
      { id: "zapier", name: "Zapier", cat: "Automation", state: "enabled", desc: "Triggers: new time entry, new project, timer started. Actions: start timer, create task." },
      { id: "hubspot", name: "HubSpot", cat: "CRM", state: "available", desc: "Log time against deals and tickets." },
      { id: "claude", name: "Claude", cat: "AI", state: "available", desc: "Ask questions about your tracked time." },
      { id: "pumble", name: "Pumble", cat: "Communication", state: "enabled", desc: "Send Clockify notifications to Pumble." },
    ];
    s.apiKeys = { u1: "ZmY2OGEyZDEtOGIz", u10: "NDMxMGU5YjAtYWQ1" };
    s.imports = [];
    s.notifications = [];
    s.emails = [];
    s.audit = [];
    s.monitoring = {
      screenshots: [
        { id: "ss1", userId: "u3", at: D.addDays(today, -1) + "T10:05", app: "VS Code", title: "modhr — tracker.tsx", blurred: true },
        { id: "ss2", userId: "u3", at: D.addDays(today, -1) + "T10:35", app: "Chrome", title: "Clockify - Timesheet", blurred: true },
        { id: "ss3", userId: "u6", at: D.addDays(today, -2) + "T15:20", app: "Figma", title: "Checkout wireframes", blurred: false },
      ],
      locations: [
        { id: "loc1", userId: "u4", date: D.addDays(today, -1), points: [{ t: "08:00", lat: 30.27, lng: -97.74, label: "Office" }, { t: "12:30", lat: 30.28, lng: -97.76, label: "Site" }, { t: "17:00", lat: 30.27, lng: -97.74, label: "Office" }] },
      ],
      rules: [
        { id: "pr1", name: "Productive", apps: ["VS Code", "Figma", "Clockify"], pct: 72 },
        { id: "pr2", name: "Neutral", apps: ["Chrome", "Slack"], pct: 20 },
        { id: "pr3", name: "Unproductive", apps: ["YouTube"], pct: 8 },
      ],
      utilization: [
        { userId: "u3", activeSec: 7.5 * 3600, capacityH: 8 },
        { userId: "u8", activeSec: 2 * 3600, capacityH: 0 },
        { userId: "u2", activeSec: 50 * 3600, capacityH: 8 },
      ],
    };
    s.imports.push({ id: "imp1", type: "users", at: D.addDays(today, -40) + "T10:00", by: "u10", rows: 3, revertUntil: D.addDays(today, -38), reverted: false });

    /* ---------- notifications, emails, audit seeds ---------- */
    var nt = function (uid, mins, text, link, kind) {
      s.notifications.push({ id: CK.id("n"), userId: uid, at: D.addMin(TS.clock.isoMin(), -mins), text: text, link: link, kind: kind || "info", read: false });
    };
    nt("u3", 1300, "Your timesheet for " + D.fmt(wk(-1), "MMM D") + " - " + D.fmt(D.addDays(wk(-1), 6), "MMM D") + " was rejected: Missing Friday hours. Please add them and resubmit.", "/timesheet?week=" + wk(-1), "approval");
    nt("u5", 240, "Alex Rivera submitted a timesheet for " + D.fmt(wk(-1), "MMM D") + " - " + D.fmt(D.addDays(wk(-1), 6), "MMM D"), "/approvals", "approval");
    nt("u5", 230, "Marcus Webb submitted a timesheet for " + D.fmt(wk(-1), "MMM D") + " - " + D.fmt(D.addDays(wk(-1), 6), "MMM D"), "/approvals", "approval");
    nt("u2", 600, "Priya Shah requested Vacation 12/28/2026 - 12/30/2026", "/time-off", "timeoff");
    nt("u10", 1500, "Invoice Invoice4 is overdue", "/invoices/inv4", "invoice");
    nt("u10", 3000, "Globex Data Migration is over its time estimate", "/projects/p3/status", "estimate");
    nt("u1", 500, "Globex Data Migration is over its time estimate", "/projects/p3/status", "estimate");
    nt("u1", 700, "Jordan Hale submitted a timesheet for " + D.fmt(wk(-1), "MMM D") + " - " + D.fmt(D.addDays(wk(-1), 6), "MMM D"), "/approvals", "approval");
    s.emails.push({ id: CK.id("m"), to: "priya.shah@northwindlabs.test", at: D.addMin(TS.clock.isoMin(), -1300), subject: "Your timesheet was rejected", body: "Rejected by Jordan Hale: Missing Friday hours. Please add them and resubmit.", kind: "approval" });
    s.emails.push({ id: CK.id("m"), to: "ap@acme.test", at: D.addDays(today, -40) + "T09:00", subject: "Invoice Invoice1 from Northwind Labs", body: "Hello,\n\nPlease find invoice Invoice1 attached.", kind: "invoice" });
    var au = function (days, uid, cat, action, target, prev, next) {
      s.audit.push({ id: CK.id("a"), at: D.addDays(today, -days) + "T" + CK.pad(8 + (days % 9)) + ":" + CK.pad((days * 7) % 60), userId: uid, category: cat, action: action, target: target, prev: prev || "", next: next || "" });
    };
    au(1, "u10", "Projects", "Updated project estimate", "Globex Data Migration", "320h", String(pr("p3").estimate.amount) + "h");
    au(2, "u1", "Users", "Changed role", "Chloe Dubois", "Member", "Admin");
    au(3, "u10", "Approvals", "Approved", "Hana Sato", "PENDING", "APPROVED");
    au(4, "u10", "Clients", "Created client", "Stark Logistics", "", "");
    au(5, "u1", "Workspace settings", "Changed lock date", "Time tracking", "2026-11-09", "2026-11-16");
    au(6, "u10", "Users", "Invited user", "new.hire@northwind.test", "", "Invited");
    au(7, "u2", "Time entries", "Deleted time entry", "Wireframes for checkout flow", "2:00", "");
    au(9, "u10", "Tags", "Archived tag", "legacy", "", "");
    au(12, "u1", "Workspace settings", "Changed plan", "Subscription", "Standard", "Pro");
    au(15, "u10", "Projects", "Created project", "Stark Warehouse Wiring", "", "");
    s.audit.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    void seedGps;
  }
})();
