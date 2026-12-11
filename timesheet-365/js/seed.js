/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: seed. Extends TS.seed.build (Northwind Labs) with Timesheet 365 records and the opening story.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;

  const ACT_BY_TASK = { Design: "a2", Development: "a1", QA: "a3", Release: "a4", Mapping: "a2", "Migration scripts": "a1", Validation: "a3", "Ticket handling": "a8", "Onboarding calls": "a7", "Site survey": "a2", Install: "a10", Commissioning: "a10", Conduit: "a10", Cabling: "a10", Inspection: "a11", Meetings: "a5", Admin: "a6", Course: "a7", Mentoring: "a7" };
  const ROLE_OF = { u1: "Program Manager", u2: "Project Manager", u5: "Project Manager", u8: "Project Coordinator", u10: "Admin", u11: "Project Observer" };
  const TEAM_ROLE = { u1: "Program Lead", u2: "Engineering Manager", u3: "Developer", u4: "Technician", u5: "Field Lead", u6: "Designer", u7: "Installer", u8: "Support", u9: "Electrician", u11: "Designer", u12: "Support" };

  function skeleton() {
    return {
      plan: "enterprise",
      trial: { startedAt: "", days: 14 },
      settings: T.defaultSettings(),
      users: [], departments: [], locations: [], offDays: [], customFields: [], emailTemplates: [],
      clients: [], projects: [], tasks: [], activities: [], workflows: [], delegations: [], locks: [],
      timesheets: [], daily: [], loginLogout: [], templates: [], calendarEvents: [], syncedEvents: {}, allocations: [],
      invoices: [], notifications: [], flowRuns: [], flowState: {}, audit: [], reminderLog: {}, imports: [],
      timeoff: { types: [], requests: [], compOff: [], companyLeaves: [], publicHolidays: [], carry: {}, settings: { includeWeekends: false, backdate: false } },
      expense: { types: [], costCenters: [], workflows: [], claims: [], counter: 0, forex: [], cards: [], mileage: { rate: 0.67, unit: "mi" }, budgets: {}, settings: {}, grades: [], integrations: {} },
      planner: { plans: [], synced: {} },
      ui: { railCollapsed: false, welcomeSeen: false, trialDismissed: false, licensed: false, licenseKey: "", columns: {}, columnsAll: null, setupPublished: false, dashFilter: {} },
    };
  }

  T.seed = function (today) {
    const base = TS.seed.build(today);
    const S = skeleton();
    T.__seeding = S;
    T.__mute = true;
    try {
      populate(S, base, today);
    } finally {
      T.__seeding = null;
      T.__mute = false;
    }
    return S;
  };

  function populate(S, base, today) {
    const rnd = TS.rng(parseInt(today.replace(/-/g, ""), 10) % 99991);
    const curWeek = D.weekStart(today, 1);
    const at0 = (d, hm) => d + "T" + (hm || "09:00");
    S.trial.startedAt = D.addDays(today, -5);

    /* ---------- org structure ---------- */
    S.users = base.people.map((p) => ({ id: p.id, empNo: p.empNo, name: p.name, email: p.email, title: p.title, role: ROLE_OF[p.id] || "User", dept: p.dept, managerId: p.managerId, location: p.location, rate: p.billRate, onsiteRate: p.schedule === "field" ? p.billRate + 20 : 0, costRate: p.payRate, autoApprove: false, status: "Active", guest: false, hired: p.hired, phone: p.phone, custom: {} }));
    S.users.push({ id: "u13", empNo: "9001", name: "Riley Morgan", email: "riley.morgan@fabrikam-partner.test", title: "Partner consultant (guest)", role: "No access", dept: "Engineering", managerId: "u2", location: "hq", rate: 0, onsiteRate: 0, costRate: 0, autoApprove: false, status: "Active", guest: true, hired: "2026-11-30", phone: "", custom: {} });
    S.departments = TS.seed.DEPTS.map((n, i) => ({ id: "d" + (i + 1), name: n, code: n.slice(0, 3).toUpperCase() }));
    S.locations = base.locations.map((l) => ({ id: l.id, name: l.name, address: l.address, status: "Active" }));
    S.offDays = [{ id: "od1", date: D.addDays(curWeek, 11), name: "Northwind planning offsite", projectIds: [] }];
    S.locks = [{ id: "lk1", from: "2026-10-01", to: "2026-10-31", reason: "October payroll closed", createdBy: "u10" }];
    S.customFields = [
      { id: "cf1", category: "Weekly Timesheets", name: "PO / Ticket #", type: "Text", isGlobal: true, required: false, showInTimesheet: true, editableBy: "User", options: [] },
      { id: "cf2", category: "Projects", name: "Contract Type", type: "Dropdown", isGlobal: true, required: false, showInTimesheet: false, editableBy: "Admin", options: ["Time & Material", "Fixed Price", "Retainer"] },
      { id: "cf3", category: "Clients", name: "Account Tier", type: "Dropdown", isGlobal: true, required: false, showInTimesheet: false, editableBy: "Admin", options: ["Gold", "Silver", "Bronze"] },
      { id: "cf4", category: "Users", name: "Employment Type", type: "Dropdown", isGlobal: true, required: false, showInTimesheet: false, editableBy: "Admin", options: ["Employee", "Contractor"] },
    ];
    S.emailTemplates = T.EMAIL_DEFAULTS.map((t) => Object.assign({}, t, { active: true, cc: "" }));
    S.flowState = { "f-mail": { enabled: true }, "f-teams": { enabled: true }, "f-approval": { enabled: true }, "f-digest": { enabled: true } };

    /* ---------- clients, activities, workflows ---------- */
    const cx = { c1: ["ACM", "Dana Whitfield", "(512) 555-0141", "Gold"], c2: ["GLB", "Henrik Voss", "(214) 555-0166", "Silver"], c3: ["INI", "Peter Gibbons", "(512) 555-0120", "Bronze"], c4: ["UMB", "Dr. Alana Ortiz", "(512) 555-0188", "Gold"], c5: ["STK", "Tony Marsh", "(713) 555-0172", "Silver"], c0: ["INT", "Maya Chen", "", ""] };
    S.clients = base.clients.map((c) => ({ id: c.id, name: c.id === "c0" ? "Internal" : c.name, code: cx[c.id][0], contact: cx[c.id][1], email: c.email || "finance@northwindlabs.test", phone: cx[c.id][2], country: "United States", description: c.id === "c0" ? "Internal projects" : "", website: "", address: c.address, address2: "", city: (c.address.split(",")[1] || "").trim(), state: "TX", postal: "", currency: c.id === "c2" ? "EUR" : "USD", paymentTerms: c.id === "c4" ? 15 : 30, status: "Active", archived: false, custom: c.id !== "c0" ? { cf3: cx[c.id][3] } : {}, docs: c.id === "c1" ? [{ name: "Acme MSA 2026.pdf", size: 218400 }] : [] }));
    S.activities = [
      ["a1", "Development"], ["a2", "Consulting"], ["a3", "Testing"], ["a4", "Project Management"], ["a5", "Meetings"], ["a6", "Documentation"], ["a7", "Training"], ["a8", "Support"], ["a9", "Travel"], ["a10", "Installation"], ["a11", "Inspection"],
    ].map((a) => ({ id: a[0], name: a[1], type: "Global", projectId: null, taskId: null, allocated: 0, assignees: "all", status: "Active" }));
    S.activities.push({ id: "a12", name: "Site Safety Briefing", type: "Project Specific", projectId: "p5", taskId: null, allocated: 600, assignees: "all", status: "Active" }, { id: "a13", name: "Cable Certification", type: "Project Specific", projectId: "p6", taskId: null, allocated: 1200, assignees: "all", status: "Active" }, { id: "a14", name: "Code Review", type: "Task Specific", projectId: "p1", taskId: "t2", allocated: 2400, assignees: ["u2", "u3"], status: "Active" }, { id: "a15", name: "Stand-up", type: "Global Task Specific", projectId: null, taskId: "g1", allocated: 0, assignees: "all", status: "Active" });
    S.workflows = [
      { id: "wf1", name: "Billable Client Flow", desc: "People manager, then project manager, then finance sign-off", clientId: "", dept: "", projectIds: ["p1", "p2", "p3", "p5", "p6"], status: "Active", levels: [{ id: "l1", mode: "Any", approvers: [{ type: "people-manager" }] }, { id: "l2", mode: "Any", approvers: [{ type: "project-manager" }] }, { id: "l3", mode: "Any", approvers: [{ type: "user", userId: "u10" }] }] },
      { id: "wf2", name: "Users Manager flow", desc: "The person's manager approves", clientId: "", dept: "", projectIds: ["p7"], status: "Active", levels: [{ id: "l1", mode: "Any", approvers: [{ type: "people-manager" }] }] },
      { id: "wf3", name: "Flow with any and all", desc: "Project or program manager, then both finance and operations", clientId: "", dept: "", projectIds: ["p4"], status: "Active", levels: [{ id: "l1", mode: "Any", approvers: [{ type: "project-manager" }, { type: "program-manager" }] }, { id: "l2", mode: "All", approvers: [{ type: "user", userId: "u10" }, { type: "user", userId: "u1" }] }] },
      { id: "wf4", name: "Project Manager", desc: "Single level project manager approval", clientId: "", dept: "", projectIds: [], status: "Active", levels: [{ id: "l1", mode: "Any", approvers: [{ type: "project-manager" }] }] },
    ];
    S.delegations = [
      { id: "dg1", title: "Sam leave cover", delegatorId: "u5", delegateeId: "u9", start: D.addDays(curWeek, 0), end: D.addDays(curWeek, 17), type: "Active", status: true, reason: "Sam is travelling to the Houston site; Diego covers approvals for the field crew.", createdBy: "u5" },
      { id: "dg2", title: "Winter break", delegatorId: "u2", delegateeId: "u1", start: "2026-12-28", end: "2027-01-04", type: "Active", status: true, reason: "Annual leave", createdBy: "u2" },
    ];

    /* ---------- projects ---------- */
    const teamRole = (id) => TEAM_ROLE[id] || "Member";
    const P = {
      p1: { code: "ACM-WEB", pm: "u2", pgm: "u1", dept: "Engineering", end: "2027-02-26", wf: "wf1", billing: { method: "flat", rate: 135, currency: "USD" }, f: 0.62 },
      p2: { code: "ACM-APP", pm: "u1", pgm: null, dept: "Engineering", end: "2027-03-31", wf: "wf1", billing: { method: "individual", rate: 140, currency: "USD", userRates: { u2: { regular: 150, onsite: 0 }, u3: { regular: 140, onsite: 0 }, u6: { regular: 125, onsite: 0 } } }, f: 0.5 },
      p3: { code: "GLB-MIG", pm: "u2", pgm: "u1", dept: "Engineering", end: "2027-01-29", wf: "wf1", billing: { method: "flat", rate: 138, currency: "EUR" }, f: 1.22 },
      p4: { code: "INI-SUP", pm: "u1", pgm: null, dept: "Support", end: "2027-06-30", wf: "wf3", billing: { method: "flat", rate: 80, currency: "USD" }, f: 0.88 },
      p5: { code: "UMB-INS", pm: "u5", pgm: "u1", dept: "Field Services", end: "2027-02-12", wf: "wf1", billing: { method: "individualOnsite", rate: 95, currency: "USD", userRates: { u5: { regular: 120, onsite: 140 }, u7: { regular: 85, onsite: 105 }, u9: { regular: 105, onsite: 125 }, u4: { regular: 95, onsite: 115 } } }, f: 0.52 },
      p6: { code: "STK-WIR", pm: "u2", pgm: "u1", dept: "Field Services", end: D.addDays(today, 28), wf: "wf1", billing: { method: "activity", rate: 105, currency: "USD", activityRates: { a10: 105, a11: 115, a8: 90, a9: 60, a13: 120 } }, f: 0.7 },
      p7: { code: "NWL-ADM", pm: "u1", pgm: null, dept: "Operations", end: null, wf: "wf2", billing: { method: "flat", rate: 0, currency: "USD" }, f: 0 },
      p8: { code: "NWL-TRN", pm: "u1", pgm: null, dept: "Operations", end: null, wf: "", billing: { method: "flat", rate: 0, currency: "USD" }, f: 0 },
    };
    const allActive = S.users.filter((u) => u.role !== "No access").map((u) => u.id);
    S.projects = base.projects.map((b) => {
      const x = P[b.id];
      const members = b.id === "p7" || b.id === "p8" ? allActive : b.memberIds;
      const billing = Object.assign({ userRates: {}, activityRates: {}, roleRates: {}, tm: false }, x.billing);
      return { id: b.id, code: x.code, name: b.name, clientId: b.clientId, desc: "", start: "2026-08-31", end: x.end, allocated: 0, budgetAmount: 0, dept: x.dept, programManagerId: x.pgm, pmId: x.pm, observers: b.id === "p1" ? ["u11"] : [], approvers: [x.wf ? "Workflow" : "Project Manager"], workflowId: x.wf, autoApprove: b.id === "p8", globalTask: true, billable: b.billable, status: "Active", archived: false, kind: b.kind, color: b.color, team: members.map((id) => ({ userId: id, role: teamRole(id), status: "Active" })), billing, attachments: [], custom: b.id === "p1" ? { cf2: "Time & Material" } : b.id === "p4" ? { cf2: "Retainer" } : {}, alerts: {} };
    });
    if (!S.projects.find((p) => p.id === "p6").team.some((t) => t.userId === "u2")) S.projects.find((p) => p.id === "p6").team.push({ userId: "u2", role: "Engineering Manager", status: "Active" });

    /* ---------- tasks ---------- */
    S.tasks = base.tasks.map((t, i) => {
      const p = S.projects.find((x) => x.id === t.projectId);
      return { id: t.id, projectId: t.projectId, clientId: p.clientId, code: "TSK-" + ("000" + (i + 1)).slice(-4), name: t.name, status: t.id === "t21" ? "Closed" : t.id === "t11" ? "Open" : "Ongoing", start: "2026-08-31", end: p.end && p.end > today ? p.end : "", allocated: 0, assignees: t.projectId === "p7" || t.projectId === "p8" ? [] : p.team.map((m) => m.userId), departments: [], memo: "", billable: p.billable, remark: "", disallowExceed: t.id === "t9", global: false, source: "manual", custom: {} };
    });
    [["g1", "Internal Meetings"], ["g2", "Pre-Sales Support"], ["g3", "Bench / Training"]].forEach((g) =>
      S.tasks.push({ id: g[0], projectId: null, clientId: "c0", code: "GTK-00" + g[0].slice(1), name: g[1], status: "Ongoing", start: "2026-08-31", end: "", allocated: 0, assignees: [], departments: [], memo: "", billable: false, remark: "", disallowExceed: false, global: true, source: "manual", custom: {} })
    );

    /* ---------- timesheets from the shared entries ---------- */
    const wpOf = (uid, pid) => (["u4", "u5", "u7", "u9"].includes(uid) && ["p5", "p6"].includes(pid) ? "Onsite" : uid === "u11" ? "WFH" : "Office");
    const map = {};
    base.entries.forEach((e) => {
      const date = D.date(e.start);
      const ws = D.weekStart(date, 1);
      const tk = e.userId + "|" + ws;
      const ts = (map[tk] = map[tk] || { id: "ts_" + e.userId + "_" + ws, userId: e.userId, weekStart: ws, rows: [], flows: {}, history: [], createdAt: at0(ws, "09:00"), _k: {} });
      const task = S.tasks.find((t) => t.id === e.taskId);
      const act = ACT_BY_TASK[task.name] || null;
      const wp = wpOf(e.userId, e.projectId);
      const key = [e.projectId, e.taskId, act, wp].join("|");
      let row = ts._k[key];
      if (!row) {
        row = ts._k[key] = { id: "r_" + ts.rows.length + "_" + e.userId + "_" + ws.slice(5), projectId: e.projectId, taskId: e.taskId, activityId: act, workplace: wp, taskStatus: null, billable: false, hours: {}, comments: {}, note: "", attachments: [], custom: {}, _b: 0, _t: 0 };
        ts.rows.push(row);
      }
      const m = D.diffMin(e.start, e.end);
      row.hours[date] = (row.hours[date] || 0) + m;
      row._t += m;
      if (e.billable) row._b += m;
      if (e.note && !row.comments[date] && rnd.chance(0.14)) row.comments[date] = e.note;
    });
    S.timesheets = Object.keys(map).map((k) => {
      const ts = map[k];
      ts.rows.forEach((r) => {
        r.billable = r._b * 2 >= r._t && !!(S.projects.find((p) => p.id === r.projectId) || {}).billable;
        delete r._b;
        delete r._t;
      });
      delete ts._k;
      return ts;
    });

    /* ---------- leave (Time Off Manager 365) ---------- */
    const TY = (id, name, ent, o) => Object.assign({ id, name, entitlement: ent, accrual: "monthly", deductable: true, noticeDays: 0, allowBackdate: true, secondary: null, secondaryAfter: 0, includeWeekends: false, showInCalendar: true, color: "#0078D4", earned: false, allowNegative: false }, o || {});
    S.timeoff.types = [
      TY("lt1", "Annual Leave", 20, { color: "#0078D4", noticeDays: 2, allowBackdate: false, secondary: "hr", secondaryAfter: 5 }),
      TY("lt2", "Sick Leave", 10, { accrual: "upfront", color: "#D13438" }),
      TY("lt3", "Casual Leave", 5, { accrual: "upfront", color: "#8764B8", noticeDays: 1, allowBackdate: false }),
      TY("lt4", "Maternity Leave", 90, { accrual: "upfront", color: "#C239B3", secondary: "hr", secondaryAfter: 0, noticeDays: 14, allowBackdate: false, includeWeekends: true }),
      TY("lt5", "Comp Off", 0, { accrual: "upfront", color: "#038387", earned: true }),
      TY("lt6", "Unpaid Leave", 0, { accrual: "upfront", color: "#69797E", deductable: false, allowBackdate: true }),
    ];
    const tyOf = { vacation: "lt1", sick: "lt2", personal: "lt3" };
    base.timeOff.forEach((l) => {
      const mgr = (S.users.find((u) => u.id === l.userId) || {}).managerId;
      const approved = l.status === "approved";
      S.timeoff.requests.push({ id: "lv_" + l.id, userId: l.userId, typeId: tyOf[l.type], from: l.from, to: l.to, partial: "Full", hours: null, reason: l.note || (l.type === "sick" ? "Unwell" : "Time away"), attachments: [], status: approved ? "Approved" : "Pending", createdAt: at0(D.addDays(l.from, -6), "10:00"), createdBy: l.userId, levels: [{ approvers: [mgr], decisions: approved ? [{ by: mgr, action: "Approved", comment: "", at: at0(D.addDays(l.from, -5), "11:00") }] : [], status: approved ? "Approved" : "Pending" }], current: 0, history: [{ at: at0(D.addDays(l.from, -6), "10:00"), by: l.userId, action: "Applied" }] });
    });
    const addLeave = (id, uid, ty, from, to, reason, o) => {
      const mgr = S.users.find((u) => u.id === uid).managerId;
      const st = (o && o.status) || "Approved";
      S.timeoff.requests.push({ id, userId: uid, typeId: ty, from, to, partial: (o && o.partial) || "Full", hours: (o && o.hours) || null, reason, attachments: [], status: st, createdAt: at0(D.addDays(today, -12), "10:00"), createdBy: uid, levels: [{ approvers: [mgr], decisions: st === "Approved" ? [{ by: mgr, action: "Approved", comment: "", at: at0(D.addDays(today, -10), "11:00") }] : [], status: st }], current: 0, history: [{ at: at0(D.addDays(today, -12), "10:00"), by: uid, action: "Applied" }] });
    };
    addLeave("lv_lena_xmas", "u6", "lt1", "2026-12-24", "2026-12-31", "Annual leave over the holidays");
    addLeave("lv_hana_sick", "u8", "lt2", D.addDays(curWeek, 1), D.addDays(curWeek, 1), "Sick day", {});
    addLeave("lv_alex_hours", "u4", "lt3", D.addDays(curWeek, 2), D.addDays(curWeek, 2), "Dentist appointment", { partial: "Hours", hours: 2 });
    // Remove timesheet hours that conflict with approved leave.
    S.timesheets.forEach((ts) => ts.rows.forEach((r) => Object.keys(r.hours).forEach((d) => {
      const l = T.C.leaveInfo(ts.userId, d);
      if (l.min >= T.C.dailyTarget(d) && l.min > 0) delete r.hours[d];
    })));
    S.timeoff.publicHolidays = [];
    [2026, 2027].forEach((y) => TS.holidays(y).forEach((h, i) => S.timeoff.publicHolidays.push({ id: "ph" + y + i, locId: "all", date: h.date, name: h.name })));
    S.timeoff.publicHolidays.push({ id: "phx1", locId: "umbrella", date: "2026-12-29", name: "Umbrella Health site closure" }, { id: "phx2", locId: "hq", date: "2026-12-18", name: "Austin HQ Founders' Day" });
    S.timeoff.companyLeaves = [{ id: "cl1", name: "Christmas Eve closure", from: "2026-12-24", to: "2026-12-24", createdBy: "u10" }];
    S.timeoff.compOff = [{ id: "co1", userId: "u9", workedDate: "2026-11-28", hours: 8, days: 1, reason: "Weekend switchgear outage at Stark", status: "Approved", approverId: "u5", createdAt: at0("2026-11-30", "09:00"), decisions: [{ by: "u5", action: "Approved", comment: "Thanks Diego", at: at0("2026-11-30", "14:00") }] }];

    /* ---------- approval stories ---------- */
    const addMin = (dt, n) => D.addMin(dt, n);
    const doSubmit = (ts, at) => {
      const pids = T.uniq(ts.rows.filter((r) => T.rowMinutes(r) > 0).map((r) => r.projectId));
      ts.history.push({ at, by: ts.userId, action: "Submitted", detail: "Submitted by " + T.uname(ts.userId) + " (" + pids.map((p) => T.project(p).name).join(", ") + ")" });
      pids.forEach((pid) => (ts.flows[pid] = T.A.buildFlow(ts, pid, at)));
      T.notify({ key: "usr-submit", to: [ts.userId], ctx: { ts }, at, channel: "Email", refTs: ts.id });
    };
    const approve = (ts, pid, upTo, at) => {
      const fl = ts.flows[pid];
      let a = at;
      let guard = 0;
      while (fl && fl.status === "Submitted" && guard++ < 12) {
        if (upTo != null && fl.current >= upTo) break;
        const l = fl.levels[fl.current];
        const who = l.mode === "All" ? l.approvers.slice() : [l.approvers[0]];
        for (const actor of who) {
          a = addMin(a, 85);
          T.A.decide({ tsId: ts.id, projectId: pid, actor, action: "Approved", comment: "", at: a });
        }
      }
    };
    const reject = (ts, pid, comment, at) => {
      const fl = ts.flows[pid];
      if (fl && fl.status === "Submitted") T.A.decide({ tsId: ts.id, projectId: pid, actor: fl.levels[fl.current].approvers[0], action: "Rejected", comment, at: addMin(at, 120) });
    };
    const weekOf = (n) => D.addDays(curWeek, -7 * n);
    S.timesheets.sort((a, b) => (a.weekStart < b.weekStart ? -1 : a.weekStart > b.weekStart ? 1 : a.userId < b.userId ? -1 : 1));
    S.timesheets.forEach((ts) => {
      const idx = parseInt(ts.userId.slice(1), 10);
      const ago = D.diffDays(ts.weekStart, curWeek) / 7;
      if (ago <= 0) return;
      T.__mute = ago > 2;
      const subAt = D.addDays(ts.weekStart, 7) + "T" + T.pad2(8 + Math.floor(idx / 3)) + ":" + T.pad2((idx * 11) % 60);
      if (ago > 1) {
        doSubmit(ts, subAt);
        Object.keys(ts.flows).forEach((pid) => approve(ts, pid, null, subAt));
        return;
      }
      // Last week: the opening story.
      const u = ts.userId;
      if (u === "u8") return; // Hana: never submitted, now overdue
      doSubmit(ts, subAt);
      const pids = Object.keys(ts.flows);
      if (u === "u3") pids.forEach((pid) => approve(ts, pid, 2, subAt));
      else if (u === "u4") pids.forEach((pid) => approve(ts, pid, 1, subAt));
      else if (u === "u6") pids.forEach((pid) => reject(ts, pid, "Please split the Acme hours between Website Redesign and Mobile App. Friday is booked entirely to one task.", subAt));
      else if (u === "u12") pids.forEach((pid) => reject(ts, pid, "Tuesday admin time is higher than agreed with Maya. Please correct it and resubmit.", subAt));
      else if (u === "u7" || u === "u9") {
        /* waiting on the line manager */
      } else if (u === "u11") {
        pids.forEach((pid) => approve(ts, pid, pid === "p1" ? null : 1, subAt));
      } else pids.forEach((pid) => approve(ts, pid, null, subAt));
    });
    T.__mute = false;

    /* ---------- budgets: allocate hours from what was tracked ---------- */
    const facts = T.C.facts();
    S.projects.forEach((p) => {
      const tracked = facts.filter((f) => f.projectId === p.id).reduce((a, f) => a + f.minutes, 0);
      const f = P[p.id].f;
      if (f) {
        p.allocated = Math.max(60, Math.round(tracked / f / 300) * 300);
        p.budgetAmount = Math.round((p.allocated / 60) * (p.billing.rate || 100) * 0.92);
      }
    });
    S.tasks.forEach((t) => {
      if (t.global) return;
      const tracked = facts.filter((f) => f.taskId === t.id).reduce((a, f) => a + f.minutes, 0);
      t.allocated = t.id === "t9" ? tracked + 120 : tracked ? Math.round(tracked / (0.55 + ((T.hash(t.id) % 40) / 100)) / 60) * 60 : 0;
    });
    T.C.checkBudgets();
    S.notifications.forEach((n) => (n.read = true));

    /* ---------- templates, daily, login/logout ---------- */
    S.templates = [
      { id: "tpl1", userId: "u3", name: "Acme standard week", rows: [{ projectId: "p1", taskId: "t2", activityId: "a1", workplace: "WFH", billable: true }, { projectId: "p2", taskId: "t5", activityId: "a1", workplace: "Office", billable: true }] },
      { id: "tpl2", userId: "u6", name: "Design sprint", rows: [{ projectId: "p1", taskId: "t1", activityId: "a2", workplace: "Office", billable: true }, { projectId: "p8", taskId: "t20", activityId: "a7", workplace: "Office", billable: false }] },
    ];
    let lln = 0;
    base.entries.filter((e) => ["u3", "u4"].includes(e.userId) && D.date(e.start) >= D.addDays(curWeek, -14)).forEach((e) => {
      const d = D.date(e.start);
      const list = base.entries.filter((x) => x.userId === e.userId && D.date(x.start) === d).sort((a, b) => (a.start < b.start ? -1 : 1));
      if (list[0] !== e) return;
      const last = list[list.length - 1];
      lln++;
      S.loginLogout.push({ id: "ll" + lln, userId: e.userId, date: d, login: D.time(list[0].start), logout: D.time(last.end), minutes: D.diffMin(list[0].start, last.end), note: "" });
    });

    /* ---------- calendar events (Outlook) ---------- */
    const SUBJ = { Engineering: ["Weekly team sync", "Sprint planning", "1:1 with manager", "Code review session", "Daily stand-up"], Design: ["Weekly team sync", "Design critique", "1:1 with manager", "Client workshop", "Daily stand-up"], "Field Services": ["Crew dispatch", "Site safety briefing", "1:1 with manager", "Client site walk", "Toolbox talk"], Support: ["Weekly team sync", "Queue review", "1:1 with manager", "Client onboarding call", "Daily stand-up"], Operations: ["Leadership sync", "Budget review", "1:1 with manager", "Vendor call", "Daily stand-up"], Finance: ["Payroll prep", "Month-end close", "1:1 with manager", "Invoice review", "Daily stand-up"] };
    const SLOTS = [[1, "10:00", "10:30"], [2, "14:00", "15:00"], [3, "11:00", "11:30"], [4, "15:00", "16:00"], [5, "09:30", "10:00"]];
    allActive.forEach((uid) => {
      const u = S.users.find((x) => x.id === uid);
      const mates = S.users.filter((x) => x.dept === u.dept && x.id !== uid && x.role !== "No access").map((x) => x.id);
      for (let w = -2; w <= 1; w++) {
        SLOTS.forEach((sl, i) => {
          const date = D.addDays(curWeek, w * 7 + sl[0] - 1);
          const subj = SUBJ[u.dept][i];
          const org = subj.indexOf("1:1") === 0 && u.managerId ? u.managerId : mates[0] || u.managerId || uid;
          S.calendarEvents.push({ id: "ev_" + uid + "_" + date + "_" + i, userId: uid, subject: subj, date, start: sl[1], end: sl[2], organizerId: org, attendeeIds: subj.indexOf("1:1") === 0 ? [uid] : [uid].concat(mates.slice(0, 3)), location: i % 2 ? "Microsoft Teams Meeting" : "Conference Room 2" });
        });
      }
    });

    /* ---------- planner, allocations ---------- */
    S.planner.plans = [
      { id: "pl1", name: "Field Services Sprint", projectId: "p5", tasks: [{ id: "pt1", title: "Order replacement PDUs for Umbrella", due: D.addDays(today, 6), assigneeId: "u7", bucket: "To do" }, { id: "pt2", title: "Re-test Stark loading dock fibre", due: D.addDays(today, 9), assigneeId: "u9", bucket: "In progress" }, { id: "pt3", title: "Safety audit paperwork", due: D.addDays(today, 14), assigneeId: "u4", bucket: "To do" }] },
      { id: "pl2", name: "Design System Cleanup", projectId: "p1", tasks: [{ id: "pt4", title: "Retire legacy icon set", due: D.addDays(today, 12), assigneeId: "u6", bucket: "To do" }, { id: "pt5", title: "Document spacing tokens", due: D.addDays(today, 20), assigneeId: "u11", bucket: "In progress" }] },
    ];
    S.planner.lastSync = at0(today, "08:00");
    const al = (pid, uid, h, from, to) => S.allocations.push({ id: "al" + (S.allocations.length + 1), projectId: pid, userId: uid, hoursPerWeek: h, from: from || D.addDays(curWeek, -28), to: to || D.addDays(curWeek, 63), note: "" });
    al("p1", "u3", 16); al("p1", "u6", 12); al("p1", "u11", 10); al("p1", "u2", 6);
    al("p2", "u3", 16); al("p2", "u6", 20); al("p2", "u2", 4);
    al("p3", "u3", 8); al("p3", "u2", 6);
    al("p3", "u3", 10, D.addDays(curWeek, 7), D.addDays(curWeek, 28));
    al("p5", "u7", 24); al("p5", "u9", 16); al("p5", "u4", 20); al("p5", "u5", 8);
    al("p6", "u4", 20); al("p6", "u9", 24); al("p6", "u7", 16); al("p6", "u5", 8);
    al("p4", "u8", 24); al("p4", "u12", 24);

    /* ---------- invoices ---------- */
    S.settings.invoice.next = 40;
    const mkInv = (cid, from, to, issue, send, pay) => {
      const r = T.INV.create({ clientId: cid, from, to, issue, by: "u10" });
      if (!r.ok) return;
      if (send) T.INV.send(r.inv.id, "u10");
      if (pay) T.INV.receive(r.inv.id, r.inv.total, pay);
    };
    mkInv("c5", "2026-10-26", "2026-11-15", "2026-11-16", true, "2026-12-02");
    mkInv("c4", "2026-10-26", "2026-11-15", "2026-11-16", true, null);
    mkInv("c1", "2026-11-16", "2026-11-30", "2026-12-01", true, null);
    mkInv("c2", "2026-11-16", "2026-11-30", "2026-12-01", false, null);

    /* ---------- expenses ---------- */
    const EXPT = [["et1", "Travel - Air & Rail", "TRV-A", 25], ["et2", "Travel - Ground", "TRV-G", 25], ["et3", "Lodging", "LDG", 0], ["et4", "Meals", "MLS", 75], ["et5", "Client Entertainment", "ENT", 25], ["et6", "Training & Courses", "TRN", 0], ["et7", "Software & Subscriptions", "SW", 25], ["et8", "Office Supplies", "OFC", 50], ["et9", "Mileage", "MIL", null]];
    S.expense.types = EXPT.map((t) => ({ id: t[0], name: t[1], code: t[2], receiptOver: t[3], mileage: t[0] === "et9", limit: t[0] === "et4" ? 150 : 0 }));
    S.expense.costCenters = [{ id: "cc1", name: "Engineering delivery", code: "CC-100" }, { id: "cc2", name: "Field operations", code: "CC-200" }, { id: "cc3", name: "Sales & marketing", code: "CC-300" }, { id: "cc4", name: "General & admin", code: "CC-900" }];
    S.expense.workflows = [{ id: "xw1", name: "Standard expense approval", levels: [{ label: "Line manager", approvers: [{ type: "people-manager" }], limit: 500 }, { label: "Finance", approvers: [{ type: "user", userId: "u10" }], limit: 100000 }] }];
    S.expense.forex = [{ id: "fx1", from: "EUR", to: "USD", rate: 1.09 }];
    S.expense.grades = ["Grade 1", "Grade 2", "Grade 3", "Manager"];
    S.expense.settings = { reimbursable: true, paidExpenses: true, attachments: true, typeCode: true, multipleCostCenter: false, draftId: true, selfDeclaration: true, expenseTime: false, cloneMultiple: true, futureDays: 0, aiScan: true };
    S.expense.integrations = { QuickBooks: true, Xero: false, "Zoho Books": false };
    S.expense.budgets = { p1: 5000, p3: 4000, p5: 8000, p6: 6000 };
    S.expense.cards = [];
    S.expense.counter = 0;
    const claim = (uid, typeId, date, amount, merchant, desc, o) => {
      const r = T.EX.save(Object.assign({ userId: uid, typeId, date, amount, currency: "USD", merchant, description: desc, projectId: null, costCenterId: "cc1", payment: "Personal card", reimbursable: true, receipt: { name: "receipt-" + merchant.toLowerCase().replace(/[^a-z]+/g, "-") + ".pdf", size: 82000 }, selfDecl: true, at: at0(date, "16:00") }, o || {}), uid, true);
      return r.rec;
    };
    claim("u3", "et6", "2026-11-18", 299, "Pluralsight", "Cloud architecture course", { projectId: null, costCenterId: "cc1" });
    claim("u6", "et7", "2026-11-12", 84, "Figma", "Annual plugin subscription");
    const e3 = claim("u4", "et1", "2026-12-02", 642.18, "Alaska Airlines", "Client travel Seattle: flights and rail", { projectId: "p6", costCenterId: "cc2" });
    claim("u7", "et4", "2026-12-03", 72.5, "Taco Deli", "Team lunch on site", { projectId: "p5", costCenterId: "cc2", receipt: null, selfDecl: true });
    const c1 = S.expense.claims.find((c) => c.merchant === "Pluralsight");
    const c2 = S.expense.claims.find((c) => c.merchant === "Figma");
    const c4 = S.expense.claims.find((c) => c.merchant === "Taco Deli");
    if (c1) T.EX.decide(c1.id, "u2", "Approved", "", at0("2026-11-19", "10:00"));
    if (c2) {
      T.EX.decide(c2.id, "u2", "Approved", "", at0("2026-11-13", "10:00"));
      T.EX.pay(c2.id, "u10");
    }
    if (c4) T.EX.decide(c4.id, "u5", "Rejected", "Please attach the receipt and list who attended, then resubmit.", at0("2026-12-04", "09:30"));
    T.EX.save({ userId: "u3", typeId: "et2", date: D.addDays(today, -2), amount: 32, currency: "USD", merchant: "Austin Rideshare", description: "Taxi to Acme workshop", projectId: "p1", costCenterId: "cc1", payment: "Personal card", reimbursable: true, receipt: null, selfDecl: false }, "u3", false);
    void e3;

    /* ---------- notifications, audit, reminders ---------- */
    S.reminderLog = {};
    for (let w = 1; w <= 6; w++) S.reminderLog["eow|" + D.addDays(curWeek, -7 * w + 4)] = "seed";
    T.__mute = false;
    T.notify({ key: "usr-pending", to: ["u8"], ctx: { ts: { id: "x", userId: "u8", weekStart: weekOf(1), rows: [], flows: {} } }, at: at0(D.addDays(curWeek, 1), "09:00"), channel: "Both", refTs: "ts_u8_" + weekOf(1) });
    T.notify({ key: "usr-pending", to: ["u8"], ctx: { ts: { id: "x", userId: "u8", weekStart: weekOf(1), rows: [], flows: {} } }, at: at0(D.addDays(curWeek, 2), "09:00"), channel: "Email", refTs: "ts_u8_" + weekOf(1) });
    S.notifications.forEach((n) => (n.read = n.at < at0(D.addDays(today, -1), "00:00")));
    const au = (d, hm, by, a, e, det) => S.audit.push({ id: T.id("au"), at: at0(d, hm), userId: by, action: a, entity: e, detail: det });
    au(D.addDays(today, -4), "14:10", "u10", "Settings updated", "Settings", "Restrict Daily and Weekly Hours: max daily 12:00, max weekly 60:00");
    au(D.addDays(today, -6), "09:40", "u10", "Delegation created", "Delegation", "Sam leave cover: Sam Okafor to Diego Alvarez");
    au(D.addDays(today, -9), "11:05", "u10", "Project updated", "Project", "Globex Data Migration: allocated hours changed");
    au(D.addDays(today, -20), "15:30", "u10", "Lock period created", "Lock", "October payroll closed (10/01 to 10/31)");
    S.audit.sort((a, b) => (a.at < b.at ? 1 : -1));
    S.flowRuns.sort((a, b) => (a.at < b.at ? 1 : -1));
    S.notifications.sort((a, b) => (a.at < b.at ? 1 : -1));
  }
})();
