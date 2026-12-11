/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: builds the product state on top of TS.seed.build (Northwind Labs).
 * Everything is relative to "today" so the opening story (clocked-in field tech, submitted timesheet awaiting
 * approval, locked prior period, auto clock-out, geofence exit, pending requests, open shift, overtime alert)
 * works on any date.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;

  var KIOSK_CODES = ["7301", "2284", "3307", "4821", "5190", "6642", "1975", "8836", "9428", "5513", "2760", "6094", "1238", "7457"];
  var FIELD_DEPT = "Field Services";

  function allowAll(clockIds) {
    var o = {};
    clockIds.forEach(function (c) {
      o[c] = { view: true, approveRequests: true, editTimesheets: true, editSettings: true, addDelete: true, lockDays: true, deleteEntries: true, exportTimesheets: true, ignoreIssues: true };
    });
    return o;
  }

  function clockSettings(closing, withFieldRules) {
    return {
      general: {
        workDays: [1, 2, 3, 4, 5],
        workHours: { 0: 0, 1: 8, 2: 8, 3: 8, 4: 8, 5: 8, 6: 0 },
        defaultStart: "09:00",
        defaultEnd: "17:00",
        dailyLimitOn: true,
        dailyLimitH: 10,
        autoClockOutOn: true,
        autoClockOutH: 12,
        schedVsWorked: true,
        svwHighlight: 15,
        showPayRates: "admins",
        rounding: 0,
        overtimeWarnH: 36,
      },
      tracking: {
        devices: ["mobile", "pc", "kiosk", "nfc"],
        clockScheduled: true,
        clockUnscheduled: true,
        kioskOnly: false,
        timesheetAccess: true,
        userEdit: true,
        userEditApproval: true,
        userAdd: true,
        userAddApproval: true,
        futureDates: false,
        timesheetsApp: false,
      },
      payroll: {
        weekStart: 1,
        cycle: "2w",
        closingDate: closing,
        twiceFirst: 15,
        twiceSecond: "last",
        monthEnd: "last",
        payDateOffset: 7,
        payDateWeekday: 5,
        payDateDay: 5,
        overnightStartDay: false,
        remindUsers: true,
        remindUsersDays: 2,
        remindAdmins: true,
        remindAdminsDays: 1,
        approvalOn: true,
        requireSubmit: true,
        approvers: ["u10", "u5", "u2"],
        reopeners: ["u10"],
        preventSelf: true,
        closePeriods: true,
      },
      limitations: { clockInWindow: false, windowMin: 15, shiftOnly: false, autoOutAtShiftEnd: false, autoOutAfterMin: 30, custom: {} },
      location: { mode: "clock", required: !!withFieldRules, fenceMode: "block", approvalOutsideFence: !!withFieldRules, exempt: [] },
      shiftEntries: {
        job: { mode: "flexible", fixed: { mobile: null, pc: null, kiosk: null, nfc: null } },
        fields: withFieldRules
          ? [
              { id: "sf_miles", name: "Record your mileage", type: "number", required: true, icon: "car" },
              { id: "sf_status", name: "Job status", type: "dropdown", required: false, options: ["Confirmed", "Unable to Confirm"], icon: "clipboard" },
              { id: "sf_photo", name: "Photo of site", type: "image", required: false, icon: "camera" },
            ]
          : [{ id: "sf_status", name: "Task status", type: "dropdown", required: false, options: ["Done", "Needs follow-up"], icon: "clipboard" }],
      },
      reminders: { clockInOn: false, clockIn: "08:00", clockOutOn: false, clockOut: "17:00", days: [1, 2, 3, 4, 5], breakStart: true, breakEnd: true, dailyLimit: true, submitOn: true },
      issues: { pendingTimeOff: true, conflicts: true, missingRate: true, autoClockOut: true, emptyDays: false, breaks: true, waived: true, outsideFence: true, userVisible: { breaks: true, conflicts: false, autoClockOut: true, missingRate: false } },
    };
  }

  function selfieSvg(name) {
    return (
      "data:image/svg+xml;utf8," +
      encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="#2b3a55"/><circle cx="40" cy="24" r="10" fill="#e3c9b5"/><path d="M18 60c2-14 12-19 22-19s20 5 22 19z" fill="#4c6fa8"/><text x="3" y="57" font-size="5" fill="#fff" font-family="sans-serif">' + name + "</text></svg>")
    );
  }

  CT.selfieSvg = selfieSvg;

  CT.seedState = function (today) {
    var base = TS.seed.build(today);
    var nowMin = TS.clock.isoMin();
    var curWeek = D.weekStart(today, 1);
    var P = {
      p0: D.addDays(curWeek, -42),
      p1: D.addDays(curWeek, -28),
      p2: D.addDays(curWeek, -14),
      p3: curWeek,
    };
    var closing = D.addDays(curWeek, -1);
    var rnd = TS.rng(parseInt(today.replace(/-/g, ""), 10) % 99991);
    var S = { __seedDate: today };

    /* ---------- company ---------- */
    S.company = {
      name: "Northwind Labs",
      timezone: "America/Chicago",
      tzLabel: "Central Time (US & Canada)",
      currency: "USD",
      exportFormat: "hm",
      brandColor: "#2D6CF6",
      ownerId: "u1",
      ewa: true,
      kioskSelfie: false,
      security: { twoFA: false, appLock: false, sso: false, ssoProvider: "Google" },
      resourceLabel: "Jobs",
      resourceLabelSingular: "Job",
      payRatesEnabled: true,
      holidays: base.holidays.slice(),
    };
    S.plan = { ops: "expert", hr: "advanced", comm: "basic", billing: "yearly", trialEnds: D.addDays(today, 9), onTrial: true, seats: 14, invoices: [] };
    S.locations = TS.clone(base.locations);

    /* ---------- users ---------- */
    var roleMap = { u1: "owner", u10: "admin", u2: "manager", u5: "manager" };
    S.users = base.people.map(function (p, i) {
      return {
        id: p.id, name: p.name, email: p.email, phone: p.phone, title: p.title, dept: p.dept, branch: p.location,
        role: roleMap[p.id] || "employee", managerId: p.managerId, hired: p.hired, empNo: p.empNo, kioskCode: KIOSK_CODES[i],
        archived: false, terminatedOn: null, payType: p.payType === "salary" ? "salary" : "hourly", workerType: p.id === "u11" ? null : "employee", otEligible: p.payType === "salary" ? false : true,
        invite: "active", custom: { shirt: ["S", "M", "L", "XL"][i % 4], cert: p.dept === FIELD_DEPT ? "OSHA 10" : "" }, schedule: p.schedule, bamboo: false,
      };
    });
    S.users.push({
      id: "u13", name: "Noah Bennett", email: "noah.bennett@northwindlabs.test", phone: "(512) 555-0113", title: "Support Specialist", dept: "Support", branch: "hq", role: "employee", managerId: "u1",
      hired: D.addDays(P.p2, 7), empNo: "1013", kioskCode: KIOSK_CODES[12], archived: false, terminatedOn: null, payType: null, workerType: "employee", otEligible: null, invite: "active", custom: { shirt: "M", cert: "" }, schedule: "std", bamboo: false,
    });
    S.users.push({
      id: "u14", name: "Rachel Torres", email: "rachel.torres@northwindlabs.test", phone: "(512) 555-0114", title: "Installer", dept: FIELD_DEPT, branch: "umbrella", role: "employee", managerId: "u5",
      hired: "2022-03-14", empNo: "1014", kioskCode: KIOSK_CODES[13], archived: true, terminatedOn: D.addDays(P.p2, 11), payType: "hourly", workerType: "employee", otEligible: true, invite: "active", custom: { shirt: "L", cert: "OSHA 10" }, schedule: "field", bamboo: false,
    });
    S.userFields = [
      { id: "shirt", name: "Shirt size", type: "dropdown", options: ["S", "M", "L", "XL"] },
      { id: "cert", name: "Certification", type: "text", options: [] },
    ];

    /* pay rates */
    S.rates = {};
    base.people.forEach(function (p) {
      var salary = p.payType === "salary";
      S.rates[p.id] = [{ effective: p.hired, type: salary ? "yearly" : "hourly", rate: salary ? Math.round(p.payRate * 2080) : p.payRate, jobRates: {} }];
    });
    S.rates.u4[0].jobRates = { p6: 34 };
    S.rates.u9[0].jobRates = { p5: 38 };
    S.rates.u14 = [{ effective: "2022-03-14", type: "hourly", rate: 28, jobRates: {} }];
    S.rates.u13 = [];
    S.rateSteps = [{ id: "rs1", name: "Senior installer step", groupId: "sg_field", afterHours: 3000, rate: 33 }];

    /* ---------- smart groups ---------- */
    S.segments = [
      { id: "sg_seg_loc", name: "Location" },
      { id: "sg_seg_dept", name: "Department" },
      { id: "sg_seg_team", name: "Teams" },
    ];
    S.smartGroups = [
      { id: "sg_all", segmentId: null, name: "All Users", system: true, match: "all", rules: [] },
      { id: "sg_field", segmentId: "sg_seg_team", name: "Field crew", match: "all", rules: [{ field: "dept", op: "is", value: FIELD_DEPT }] },
      { id: "sg_office", segmentId: "sg_seg_team", name: "Office & remote", match: "all", rules: [{ field: "dept", op: "isnot", value: FIELD_DEPT }] },
      { id: "sg_hourly", segmentId: "sg_seg_team", name: "Hourly staff", match: "all", rules: [{ field: "payType", op: "is", value: "hourly" }] },
      { id: "sg_hq", segmentId: "sg_seg_loc", name: "Northwind HQ", match: "all", rules: [{ field: "branch", op: "is", value: "hq" }] },
      { id: "sg_acme", segmentId: "sg_seg_loc", name: "Acme Corp site", match: "all", rules: [{ field: "branch", op: "is", value: "acme" }] },
      { id: "sg_umb", segmentId: "sg_seg_loc", name: "Umbrella Health site", match: "all", rules: [{ field: "branch", op: "is", value: "umbrella" }] },
      { id: "sg_sam", segmentId: "sg_seg_team", name: "Managed by Sam", match: "all", rules: [{ field: "managerId", op: "is", value: "u5" }] },
    ];
    ["Operations", "Engineering", "Design", "Support", "Finance"].forEach(function (d) {
      S.smartGroups.push({ id: "sg_d_" + d.toLowerCase(), segmentId: "sg_seg_dept", name: d, match: "all", rules: [{ field: "dept", op: "is", value: d }] });
    });

    /* ---------- time clocks ---------- */
    S.clocks = [
      { id: "tc1", name: "Field Services Time Clock", groupId: "sg_field", archived: false, createdAt: "2024-02-01", settings: clockSettings(closing, true) },
      { id: "tc2", name: "Office & Remote Time Clock", groupId: "sg_office", archived: false, createdAt: "2024-02-01", settings: clockSettings(closing, false) },
    ];
    S.clocks[1].settings.location.required = false;

    /* ---------- jobs ---------- */
    var jobDefs = {
      p1: { clocks: ["tc2"], groups: [], users: ["u2", "u3", "u6", "u11"], addr: "Acme Corp, 88 Industrial Way, Austin, TX", desc: "Website redesign for Acme. Log design and development hours against sub-jobs." },
      p2: { clocks: ["tc2"], groups: [], users: ["u2", "u3", "u6", "u11"], addr: "Acme Corp, 88 Industrial Way, Austin, TX", desc: "Acme mobile app build." },
      p3: { clocks: ["tc2"], groups: [], users: ["u2", "u3"], addr: "1 Globex Plaza, Dallas, TX", desc: "Data migration for Globex. Remote work only." },
      p4: { clocks: ["tc2"], groups: [], users: ["u8", "u12", "u13", "u1"], addr: "", desc: "Initech support retainer: tickets and onboarding calls." },
      p5: { clocks: ["tc1"], groups: [], users: ["u4", "u5", "u7", "u9", "u14"], addr: "Umbrella Health, 12 Clinic Rd, Austin, TX", loc: "umbrella", fence: 200, desc: "Clinic install. Wear PPE; sign in at reception. Park in lot B." },
      p6: { clocks: ["tc1"], groups: [], users: ["u4", "u5", "u7", "u9", "u14"], addr: "Stark Warehouse Annex, 90 Industrial Way, Austin, TX", lat: 30.302, lng: -97.702, fence: 250, desc: "Warehouse wiring. Hard hat and boots required on the dock." },
      p7: { clocks: ["tc1", "tc2"], groups: ["sg_all"], users: [], addr: "Northwind HQ, 200 Market St, Austin, TX", loc: "hq", fence: 150, desc: "Internal admin time: meetings, planning and paperwork." },
      p8: { clocks: ["tc1", "tc2"], groups: ["sg_all"], users: [], addr: "", desc: "Training and development." },
    };
    S.jobs = [];
    base.projects.forEach(function (p) {
      var d = jobDefs[p.id];
      var loc = d.loc ? base.locations.filter(function (l) { return l.id === d.loc; })[0] : null;
      S.jobs.push({
        id: p.id, parentId: null, name: p.name, code: p.code, desc: d.desc, qualified: { users: d.users, groups: d.groups }, address: d.addr,
        lat: loc ? loc.lat : d.lat || null, lng: loc ? loc.lng : d.lng || null, clockIds: d.clocks, color: p.color, archived: false, custom: { customer: base.clients.filter(function (c) { return c.id === p.clientId; })[0].name }, useParent: false, created: "2024-02-0" + p.id.slice(1),
      });
    });
    base.tasks.forEach(function (t) {
      var parent = S.jobs.filter(function (j) { return j.id === t.projectId; })[0];
      S.jobs.push({ id: t.id, parentId: t.projectId, name: t.name, code: parent.code + "-" + t.id.toUpperCase(), desc: "", qualified: { users: [], groups: [] }, address: "", lat: null, lng: null, clockIds: parent.clockIds, color: parent.color, archived: false, custom: {}, useParent: true, created: parent.created });
    });
    var p5 = S.jobs.filter(function (j) { return j.id === "p5"; })[0];
    if (p5) p5.files = [{ id: "jf1", name: "Site-safety-checklist.pdf", size: "42 KB", uploadedAt: today + "T10:00" }];
    S.jobFields = [{ id: "customer", name: "Customer", type: "text" }];
    S.geofences = [];
    ["p5", "p6", "p7"].forEach(function (id, i) {
      var j = S.jobs.filter(function (x) { return x.id === id; })[0];
      S.geofences.push({
        id: "gf" + (i + 1), name: id === "p5" ? "Umbrella Health site" : id === "p6" ? "Stark Warehouse Annex" : "Northwind HQ", type: id === "p7" ? "branch" : "job", branchId: id === "p7" ? "hq" : null, jobId: id === "p7" ? null : id,
        address: j.address, lat: j.lat, lng: j.lng, radius: jobDefs[id].fence, jobs: [id], onLeave: id === "p5" ? "remind" : id === "p6" ? "auto" : "nothing", clockIds: j.clockIds,
      });
    });

    /* ---------- policies ---------- */
    S.payRules = [
      { id: "r_reg", name: "Regular", code: "REG", type: "regular", mult: 1, amount: 0, conds: [{ kind: "always" }], excl: false, jobIds: [] },
      { id: "r_ot", name: "Overtime x1.5", code: "OT", type: "overtime", mult: 1.5, amount: 0, conds: [{ kind: "daily", after: 480 }, { kind: "weekly", after: 2400 }], excl: false, jobIds: [] },
      { id: "r_dt", name: "Double time x2", code: "DT", type: "overtime", mult: 2, amount: 0, conds: [{ kind: "daily", after: 720 }], excl: false, jobIds: [] },
      { id: "r_hol", name: "Holiday x2", code: "HOL", type: "special", mult: 2, amount: 0, conds: [{ kind: "holiday" }], excl: true, jobIds: [] },
      { id: "r_night", name: "Night shift +$2/h", code: "NIGHT", type: "additional", mult: 1, amount: 2, conds: [{ kind: "partial", days: [0, 1, 2, 3, 4, 5, 6], from: "22:00", to: "06:00" }], excl: false, jobIds: [] },
      { id: "r_7th", name: "7th consecutive day x2", code: "D7", type: "overtime", mult: 2, amount: 0, conds: [{ kind: "consecutive", day: 7 }], excl: true, jobIds: [] },
      { id: "r_prem", name: "Meal break premium", code: "MBP", type: "premium", mult: 1, amount: 1, conds: [{ kind: "always" }], excl: false, jobIds: [] },
    ];
    S.otPolicies = [
      { id: "ot_us", name: "US Standard", isDefault: true, ruleIds: ["r_reg", "r_ot", "r_dt", "r_hol", "r_night", "r_7th", "r_prem"], weighted: false, countTimeOff: false },
      { id: "ot_weighted", name: "Weighted OT (multi-rate)", isDefault: false, ruleIds: ["r_reg", "r_ot", "r_dt", "r_hol", "r_night", "r_7th", "r_prem"], weighted: true, countTimeOff: false },
      { id: "ot_exempt", name: "Exempt (no overtime)", isDefault: false, ruleIds: ["r_reg"], weighted: false, countTimeOff: false },
    ];
    S.locationPayRules = [
      { id: "lpr_umb", name: "Umbrella clinic site rate", branchId: "umbrella", jobId: "p5", afterHours: 0, rate: 40 },
      { id: "lpr_wh", name: "Warehouse premium after 80h", branchId: null, jobId: "p6", afterHours: 80, rate: 42 },
    ];
    S.breakRules = [
      { id: "br_lunch", name: "Lunch", display: "Lunch (30 min unpaid)", kind: "manual", paid: false, minutes: 30, requiredAfterMin: 360, window: { from: "10:30", to: "14:00" }, lateAfterMin: 300, restrictEarly: true, waivable: false, california: false, autoEnd: null, premium: false, timing: "recurring", tiers: [] },
      { id: "br_rest", name: "Rest", display: "Rest (10 min paid)", kind: "manual", paid: true, minutes: 10, requiredAfterMin: null, window: null, lateAfterMin: null, restrictEarly: false, waivable: false, california: false, autoEnd: { after: 15, action: "unpaid" }, premium: false, timing: "recurring", tiers: [] },
      { id: "br_auto", name: "Automatic lunch", display: "Auto lunch", kind: "automatic", paid: false, minutes: 30, requiredAfterMin: null, window: null, lateAfterMin: null, restrictEarly: false, waivable: false, california: false, autoEnd: null, premium: false, timing: "threshold", tiers: [{ after: 360, minutes: 30 }, { after: 600, minutes: 60 }] },
    ];
    S.breakPolicies = [
      { id: "bp_office", name: "Office: automatic lunch", ruleIds: ["br_auto", "br_rest"], isDefault: true },
      { id: "bp_field", name: "Field crew: manual breaks", ruleIds: ["br_lunch", "br_rest"], isDefault: false },
    ];
    function wdays(start, end) {
      var o = {};
      for (var i = 0; i < 7; i++) o[i] = { on: i >= 1 && i <= 5, start: start, end: end };
      return o;
    }
    S.workPolicies = [
      { id: "wh_std", name: "Standard 8:30 to 5:00", isDefault: true, days: wdays("08:30", "17:00") },
      { id: "wh_field", name: "Field 7:00 to 3:30", isDefault: false, days: wdays("07:00", "15:30") },
    ];
    S.schedPolicies = [{ id: "sr_std", name: "Standard scheduling rules", isDefault: true, maxHoursDay: 12, maxHoursWeek: 50, maxShifts: 2, minRestH: 10, minHoursWeek: null }];
    S.assignRules = [{ id: "ar1", name: "Field crew defaults", field: "dept", value: FIELD_DEPT, apply: { breaks: "bp_field", working: "wh_field" }, active: true }];
    S.assignments = [];
    var sal = ["u1", "u2", "u5", "u10"];
    sal.forEach(function (u) { S.assignments.push({ id: "as_ot_" + u, kind: "ot", target: "user", targetId: u, policyId: "ot_exempt", effective: "2020-01-01", by: "u1" }); });
    S.assignments.push({ id: "as_bp1", kind: "breaks", target: "group", targetId: "sg_field", policyId: "bp_field", effective: "2024-02-01", by: "u1" });
    S.assignments.push({ id: "as_wh1", kind: "working", target: "group", targetId: "sg_field", policyId: "wh_field", effective: "2024-02-01", by: "u1" });
    S.assignments.push({ id: "as_otw", kind: "ot", target: "group", targetId: "sg_hourly", policyId: "ot_weighted", effective: "2024-02-01", by: "u1" });

    /* ---------- admins and permissions ---------- */
    var ck = ["tc1", "tc2"];
    S.admins = {
      u10: {
        managed: "all",
        perms: {
          usersView: true, usersEdit: true, policies: true, manageAdmins: false, jobs: true, payRates: "edit", payrollManager: true, approveTimesheets: true, reopenTimesheets: true,
          timeClock: allowAll(ck), timeOff: { view: true, approve: true, edit: true }, scheduler: { view: true, add: true, edit: true, publish: true }, comm: { updates: true, chat: true }, integrations: true,
        },
      },
      u5: {
        managed: ["sg_field"],
        perms: {
          usersView: true, usersEdit: false, policies: false, manageAdmins: false, jobs: false, payRates: "none", payrollManager: false, approveTimesheets: true, reopenTimesheets: false,
          timeClock: {
            tc1: { view: true, approveRequests: true, editTimesheets: true, editSettings: false, addDelete: false, lockDays: true, deleteEntries: false, exportTimesheets: true, ignoreIssues: false },
            tc2: { view: false, approveRequests: false, editTimesheets: false, editSettings: false, addDelete: false, lockDays: false, deleteEntries: false, exportTimesheets: false, ignoreIssues: false },
          },
          timeOff: { view: true, approve: true, edit: false }, scheduler: { view: true, add: true, edit: true, publish: true }, comm: { updates: false, chat: true }, integrations: false,
        },
      },
      u2: {
        managed: ["sg_d_engineering", "sg_d_design"],
        perms: {
          usersView: true, usersEdit: false, policies: false, manageAdmins: false, jobs: false, payRates: "none", payrollManager: false, approveTimesheets: true, reopenTimesheets: false,
          timeClock: {
            tc1: { view: false, approveRequests: false, editTimesheets: false, editSettings: false, addDelete: false, lockDays: false, deleteEntries: false, exportTimesheets: false, ignoreIssues: false },
            tc2: { view: true, approveRequests: true, editTimesheets: true, editSettings: false, addDelete: false, lockDays: true, deleteEntries: false, exportTimesheets: true, ignoreIssues: false },
          },
          timeOff: { view: true, approve: true, edit: false }, scheduler: { view: true, add: false, edit: false, publish: false }, comm: { updates: false, chat: true }, integrations: false,
        },
      },
    };
    S.adminNotif = {};
    ["u1", "u10", "u5", "u2"].forEach(function (u) {
      var o = {};
      require_kinds().forEach(function (k) { o[k] = { push: true, web: true, email: true }; });
      S.adminNotif[u] = o;
    });
    function require_kinds() {
      return CT.K.NOTIFY_KINDS.map(function (k) { return k.id; });
    }

    /* ---------- entries ---------- */
    S.entries = [];
    var eid = 0;
    function clockOfUser(u) {
      return u.dept === FIELD_DEPT ? "tc1" : "tc2";
    }
    function userById(id) {
      return S.users.filter(function (u) { return u.id === id; })[0];
    }
    function mk(o) {
      eid += 1;
      return Object.assign({ id: "e" + eid, type: "shift", breakId: null, subJobId: null, startLoc: null, endLoc: null, dev: "pc", devEnd: null, employeeNote: "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: null, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false }, o);
    }
    function jobLoc(jobId, user) {
      var j = S.jobs.filter(function (x) { return x.id === jobId; })[0];
      if (jobId === "p5") return "umbrella";
      if (jobId === "p6") return "acme";
      if (jobId === "p7") return "hq";
      return user.dept === FIELD_DEPT ? user.branch : user.branch === "home" ? "home" : "hq";
    }
    // group the shared entries by user + date
    var groups = {};
    base.entries.forEach(function (e) {
      var k = e.userId + "|" + D.date(e.start);
      (groups[k] = groups[k] || []).push(e);
    });
    var gkeys = Object.keys(groups).sort();
    gkeys.forEach(function (k) {
      var list = groups[k].sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var u = userById(list[0].userId);
      var clockId = clockOfUser(u);
      var isField = clockId === "tc1";
      var prev = null;
      list.forEach(function (e) {
        var dev = isField ? (u.id === "u9" && rnd.chance(0.25) ? "nfc" : "mobile") : e.source === "manual" ? "mobile" : "pc";
        var sh = mk({
          userId: u.id, clockId: clockId, jobId: e.projectId, subJobId: e.taskId, start: e.start, end: e.end, startLoc: jobLoc(e.projectId, u), endLoc: jobLoc(e.projectId, u), dev: dev, devEnd: dev, employeeNote: e.note || "",
        });
        if (prev && D.diffMin(prev.end, sh.start) >= 15) {
          if (isField) {
            S.entries.push(mk({ userId: u.id, clockId: clockId, type: "break", breakId: "br_lunch", jobId: prev.jobId, subJobId: prev.subJobId, start: prev.end, end: sh.start, startLoc: prev.endLoc, endLoc: prev.endLoc, dev: dev, devEnd: dev }));
          } else {
            prev.end = sh.start;
          }
        }
        S.entries.push(sh);
        prev = sh;
      });
    });
    function entriesOf(userId, date, type) {
      return S.entries.filter(function (e) { return e.userId === userId && D.date(e.start) === date && (!type || e.type === type); }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    }
    function dropDay(userId, date) {
      S.entries = S.entries.filter(function (e) { return !(e.userId === userId && D.date(e.start) === date); });
    }
    function isWeekday(d) { return !D.isWeekend(d); }
    function nextWorkday(d) { while (D.isWeekend(d) || base.holidays.some(function (h) { return h.date === d; })) d = D.addDays(d, 1); return d; }

    // generated history for the two extra people
    function genDay(uid, date, startMin, jobId, subJobId, lunchAt) {
      var u = userById(uid);
      var cid = clockOfUser(u);
      var s1 = date + "T" + D.fromMin(startMin);
      var e1 = date + "T" + D.fromMin(lunchAt);
      var s2 = date + "T" + D.fromMin(lunchAt + 30);
      var e2 = date + "T" + D.fromMin(startMin + 8 * 60 + 30);
      var loc = jobLoc(jobId, u);
      S.entries.push(mk({ userId: uid, clockId: cid, jobId: jobId, subJobId: subJobId, start: s1, end: e1, startLoc: loc, endLoc: loc, dev: u.dept === FIELD_DEPT ? "mobile" : "pc", devEnd: u.dept === FIELD_DEPT ? "mobile" : "pc" }));
      if (u.dept === FIELD_DEPT) S.entries.push(mk({ userId: uid, clockId: cid, type: "break", breakId: "br_lunch", jobId: jobId, subJobId: subJobId, start: e1, end: s2, startLoc: loc, endLoc: loc, dev: "mobile", devEnd: "mobile" }));
      S.entries.push(mk({ userId: uid, clockId: cid, jobId: jobId, subJobId: subJobId, start: u.dept === FIELD_DEPT ? s2 : e1, end: e2, startLoc: loc, endLoc: loc, dev: u.dept === FIELD_DEPT ? "mobile" : "pc", devEnd: u.dept === FIELD_DEPT ? "mobile" : "pc" }));
    }
    D.range(S.users[12].hired, D.addDays(today, -1)).forEach(function (d) {
      if (!isWeekday(d) || base.holidays.some(function (h) { return h.date === d; })) return;
      genDay("u13", d, 8 * 60 + 30, "p4", "t10", 12 * 60);
    });
    D.range(D.addDays(P.p0, 0), S.users[13].terminatedOn).forEach(function (d) {
      if (!isWeekday(d) || base.holidays.some(function (h) { return h.date === d; })) return;
      genDay("u14", d, 7 * 60, d < P.p1 ? "p5" : "p6", d < P.p1 ? "t13" : "t16", 11 * 60 + 30);
    });

    /* ---------- story patches ---------- */
    var d0 = P.p2;
    var wd = [0, 1, 2, 4, 7, 8, 9, 10, 11].map(function (n) { return D.addDays(d0, n); });
    // conflict: Lena overlapping extra shift
    (function () {
      var d = wd[5];
      var es = entriesOf("u6", d, "shift");
      if (es.length) S.entries.push(mk({ userId: "u6", clockId: "tc2", jobId: "p8", subJobId: "t20", start: d + "T13:30", end: d + "T15:00", startLoc: "hq", endLoc: "hq", dev: "admin", devEnd: "admin", createdBy: "u2", employeeNote: "Added by manager: training block" }));
    })();
    // missed lunch for Marcus: merge across the break
    (function () {
      var d = wd[4];
      var br = entriesOf("u7", d, "break")[0];
      var sh = entriesOf("u7", d, "shift");
      if (br && sh.length > 1) {
        sh[0].end = sh[1].start;
        S.entries = S.entries.filter(function (e) { return e.id !== br.id; });
      }
    })();
    // late lunch for Diego, outside-hours lunch for Diego, short lunch for Alex
    function moveBreak(uid, d, from, to) {
      var br = entriesOf(uid, d, "break")[0];
      var sh = entriesOf(uid, d, "shift");
      if (!br || sh.length < 2) return;
      var ns = d + "T" + from;
      var ne = d + "T" + to;
      if (ns <= sh[0].start || ne >= sh[sh.length - 1].end) return;
      sh[0].end = ns;
      sh[1].start = ne;
      br.start = ns;
      br.end = ne;
    }
    moveBreak("u9", wd[5], "14:20", "14:50");
    moveBreak("u9", wd[6], "10:00", "10:30");
    moveBreak("u4", wd[6], "11:45", "11:55");
    // geofence-exit auto clock-out for Alex on the Friday of the first week
    (function () {
      var d = wd[3];
      var sh = entriesOf("u4", d, "shift");
      var last = sh[sh.length - 1];
      if (last) {
        last.end = d + "T15:12";
        last.auto = { mode: "geofenceExit" };
        last.devEnd = "autoClockOut";
        last.endLoc = "far";
      }
    })();
    // overnight shift for Tessa
    (function () {
      var d = wd[7];
      S.entries.push(mk({ userId: "u12", clockId: "tc2", jobId: "p4", subJobId: "t10", start: d + "T22:00", end: D.addDays(d, 1) + "T02:30", startLoc: "home", endLoc: "home", dev: "mobile", devEnd: "mobile", employeeNote: "On-call outage escalation" }));
    })();
    // kiosk selfie entry for Hana
    (function () {
      var d = wd[6];
      var sh = entriesOf("u8", d, "shift")[0];
      if (sh) {
        sh.dev = "kiosk";
        sh.devEnd = "kiosk";
        sh.selfieStart = selfieSvg("Hana");
      }
    })();
    // created by admin (blue dot) and modified (orange dot)
    (function () {
      var sh = entriesOf("u3", wd[3], "shift")[0];
      if (sh) { sh.createdBy = "u10"; sh.dev = "admin"; sh.managerNote = "Added from the call log after Priya's missed punch."; }
      var m = entriesOf("u6", wd[2], "shift").slice(-1)[0];
      if (m) { m.modBy = "u2"; m.modAt = D.addDays(wd[2], 1) + "T09:12"; m.modFrom = { start: m.start, end: D.addMin(m.end, -30) }; }
      var m2 = entriesOf("u3", wd[1], "shift")[0];
      if (m2) { m2.employeeNote = "Client workshop, ran long"; m2.managerNote = "Approved overrun"; }
    })();
    // Priya forgot to clock in on wd[5]: no entries so the request is meaningful
    var priyaGap = wd[4];
    dropDay("u3", priyaGap);
    // Tessa forgot to clock out yesterday: auto clocked out after the 12 h limit
    var yday = D.addDays(today, -1);
    (function () {
      dropDay("u12", yday);
      S.entries.push(mk({ userId: "u12", clockId: "tc2", jobId: "p4", subJobId: "t10", start: yday + "T08:35", end: yday + "T20:35", startLoc: "hq", endLoc: "hq", dev: "pc", devEnd: "autoClockOut", auto: { mode: "hourLimit" }, employeeNote: "" }));
    })();
    // bump Marcus's week so the overtime-nearing alert is true
    (function () {
      var days = D.range(curWeek, D.addDays(today, -1)).filter(isWeekday);
      var worked = function () { return S.entries.filter(function (e) { return e.userId === "u7" && e.type === "shift" && days.indexOf(D.date(e.start)) !== -1; }).reduce(function (a, e) { return a + D.diffMin(e.start, e.end); }, 0); };
      var target = Math.max(0, 36 * 60 - (days.length >= 4 ? 0 : 0));
      var guard = 0;
      var i = 0;
      while (days.length && worked() < Math.min(target - 120, days.length * 540) && guard++ < 40) {
        var dd = days[i % days.length];
        var sh = entriesOf("u7", dd, "shift");
        var last = sh[sh.length - 1];
        if (last && D.diffMin(last.start, last.end) < 8 * 60) last.end = D.addMin(last.end, 30);
        i += 1;
      }
    })();

    /* ---------- today's story ---------- */
    var live = [
      { u: "u1", t: "08:25", job: "p7", sub: "t18", loc: "hq", dev: "pc" },
      { u: "u2", t: "08:40", job: "p1", sub: "t2", loc: "hq", dev: "pc", restAt: "08:52" },
      { u: "u5", t: "07:30", job: "p7", sub: "t18", loc: "hq", dev: "mobile" },
      { u: "u4", t: "07:02", job: "p6", sub: "t16", loc: "acme", dev: "mobile" },
      { u: "u7", t: "07:00", job: "p5", sub: "t13", loc: "umbrella", dev: "mobile" },
      { u: "u9", t: "07:10", job: "p5", sub: "t13", loc: "umbrella", dev: "mobile", lastLoc: "acme" },
      { u: "u10", t: "08:30", job: "p7", sub: "t19", loc: "hq", dev: "pc" },
      { u: "u12", t: "08:35", job: "p4", sub: "t10", loc: "hq", dev: "pc" },
      { u: "u13", t: "08:28", job: "p4", sub: "t10", loc: "hq", dev: "pc" },
    ];
    var nowT = nowMin.slice(0, 16);
    if (isWeekday(today)) {
      live.forEach(function (l) {
        var st = today + "T" + l.t;
        if (st > D.addMin(nowT, -3)) return;
        var u = userById(l.u);
        var e = mk({ userId: l.u, clockId: clockOfUser(u), jobId: l.job, subJobId: l.sub, start: st, end: null, startLoc: l.loc, dev: l.dev });
        if (l.lastLoc) { e.lastLoc = l.lastLoc; e.lastLocAt = D.addMin(nowT, -4); e.leftFenceAt = D.addMin(nowT, -4); }
        if (l.u === "u4" || l.u === "u7") e.att = {};
        if (l.restAt && D.addMin(nowT, 0) > today + "T" + l.restAt) {
          e.end = today + "T" + l.restAt;
          e.devEnd = l.dev;
          e.endLoc = l.loc;
          S.entries.push(e);
          S.entries.push(mk({ userId: l.u, clockId: clockOfUser(u), type: "break", breakId: "br_rest", jobId: l.job, subJobId: l.sub, start: e.end, end: null, startLoc: l.loc, dev: l.dev }));
          return;
        }
        S.entries.push(e);
      });
    }
    // Hana is on sick leave today (see time off below)

    /* ---------- scheduler ---------- */
    S.layers = [{ id: "ly_site", name: "Site crew", color: "#E07B00" }, { id: "ly_desk", name: "Support desk", color: "#7B4DFF" }, { id: "ly_eng", name: "Delivery team", color: "#0B8A6F" }];
    function schedSettings() {
      return {
        weekStart: 1, workStart: "09:00", workEnd: "17:00", dateFormat: "MM/DD/YYYY", timeFormat: "12h", usersSeeAll: true, hideNames: false,
        availUnavail: true, availPrefer: true, offer: true, swap: true, replApproval: true, rejectConfirm: true, checkIn: true, claimApproval: true, claimHoursBefore: 0,
        lateGrace: 5, noShowH: 4, shortNoticeH: 24,
        issues: { overlap: true, unavail: true, rules: true, prefer: true, hours: true, rejected: true, unassigned: true, pendingRepl: true, unconfirmed: true, unpublished: true, late: true, shortNotice: true },
        fields: [{ id: "sf_crew", name: "Crew notes", type: "text", showEmployees: true }],
        publishNotify: true,
        autoAssign: false,
        limitations: { maxWeekHours: 48, minRestHours: 10 },
        hideFieldsFromUsers: false,
      };
    }
    S.schedulers = [
      { id: "sc1", name: "Field Services Schedule", groupId: "sg_field", archived: false, settings: Object.assign(schedSettings(), { workStart: "07:00", workEnd: "15:30" }), liveLinks: [{ id: "ll1", url: "https://connecteam.example/s/field-7f3a", createdAt: today }], clockId: "tc1" },
      { id: "sc2", name: "Office Schedule", groupId: "sg_office", archived: false, settings: schedSettings(), liveLinks: [], clockId: "tc2" },
    ];
    S.shifts = [];
    var sid = 0;
    function shift(o) {
      sid += 1;
      return Object.assign({ id: "sh" + sid, schedulerId: "sc1", title: "", jobId: null, subJobId: null, color: "#2D6CF6", userIds: [], openSpots: 0, claims: [], status: "published", confirm: {}, checkIn: {}, done: {}, repeatId: null, note: "", location: "", tasks: [], tag: "", layerId: null, attend: {}, custom: {} }, o);
    }
    var schedUsers = { sc1: ["u4", "u5", "u7", "u9"], sc2: ["u2", "u3", "u6", "u8", "u10", "u12", "u13"] };
    var jobOf = {};
    S.entries.forEach(function (e) {
      if (e.type !== "shift") return;
      var k = e.userId + "|" + D.date(e.start);
      if (!jobOf[k]) jobOf[k] = e.jobId;
    });
    var toDays = {};
    base.timeOff.forEach(function (t) {
      if (t.status !== "approved") return;
      D.range(t.from, t.to).forEach(function (d) { toDays[t.userId + "|" + d] = true; });
    });
    toDays["u8|" + today] = true;
    var schedFrom = P.p0;
    var schedTo = D.addDays(curWeek, 20);
    var tplColors = { sc1: "#E07B00", sc2: "#2D6CF6" };
    D.range(schedFrom, schedTo).forEach(function (d) {
      if (!isWeekday(d) || base.holidays.some(function (h) { return h.date === d; })) return;
      var past = d < curWeek;
      var published = d < D.addDays(curWeek, 7) || (d < D.addDays(curWeek, 14) && false);
      Object.keys(schedUsers).forEach(function (scid) {
        schedUsers[scid].forEach(function (uid) {
          if (toDays[uid + "|" + d]) return;
          var field = scid === "sc1";
          var s = field ? "07:00" : "08:30";
          var e = field ? "15:30" : "17:00";
          var job = jobOf[uid + "|" + d] || (field ? "p5" : "p1");
          var job2 = job;
          var sub = null;
          var layer = field ? "ly_site" : uid === "u8" || uid === "u12" || uid === "u13" ? "ly_desk" : "ly_eng";
          var sh = shift({ schedulerId: scid, date: d, start: s, end: e, title: field ? "Field shift" : uid === "u8" || uid === "u12" || uid === "u13" ? "Support desk" : "Delivery day", jobId: job2, subJobId: sub, color: tplColors[scid], userIds: [uid], status: published ? "published" : "draft", layerId: layer });
          if (published) sh.confirm[uid] = "confirmed";
          S.shifts.push(sh);
        });
      });
    });
    // link entries to scheduled shifts
    S.shifts.forEach(function (sh) {
      var uid = sh.userIds[0];
      var es = S.entries.filter(function (e) { return e.userId === uid && e.type === "shift" && D.date(e.start) === sh.date; });
      if (es.length) {
        es.forEach(function (e) { e.schedulerShiftId = sh.id; });
      }
    });
    // the open shift, unpublished drafts, shift tasks, attendance marks
    var nextMon = D.addDays(curWeek, 7);
    var nextTue = D.addDays(curWeek, 8);
    S.shifts.push(shift({ id: "sh_open1", schedulerId: "sc1", date: nextMon, start: "07:00", end: "15:30", title: "Install support (open)", jobId: "p5", subJobId: "t13", color: "#E07B00", userIds: [], openSpots: 2, claims: [{ userId: "u7", at: today + "T08:05", status: "pending" }], status: "published", layerId: "ly_site", note: "Extra hands needed for rack mounting. Claim it if you are qualified." }));
    S.shifts.push(shift({ id: "sh_open2", schedulerId: "sc2", date: nextTue, start: "09:00", end: "13:00", title: "Closing support cover", jobId: "p4", subJobId: "t10", color: "#2D6CF6", userIds: [], openSpots: 1, claims: [], status: "draft", layerId: "ly_desk" }));
    S.shifts.filter(function (s) { return s.date === today && s.userIds[0] === "u4"; }).forEach(function (s) {
      s.title = "Warehouse wiring";
      s.jobId = "p6";
      s.subJobId = "t16";
      s.tasks = [{ id: "tk1", text: "Photograph conduit run before covering", done: false }, { id: "tk2", text: "Label every patch panel port", done: false }];
      s.note = "Dock door 3. Badge in with the warehouse lead.";
      s.location = "Stark Warehouse Annex, 90 Industrial Way";
    });
    S.shifts.filter(function (s) { return s.date === today && s.userIds[0] === "u3"; }).forEach(function (s) { s.jobId = "p1"; s.subJobId = "t2"; s.title = "Checkout flow build"; });
    S.shifts.forEach(function (s) {
      if (s.date === today) s.start = s.schedulerId === "sc2" ? "08:30" : s.start;
    });
    S.templates = [
      { id: "tp1", name: "Field day shift", schedulerId: "sc1", start: "07:00", end: "15:30", title: "Field shift", jobId: "p5", color: "#E07B00", openSpots: 0, layerId: "ly_site" },
      { id: "tp2", name: "Office standard", schedulerId: "sc2", start: "08:30", end: "17:00", title: "Delivery day", jobId: "p1", color: "#2D6CF6", openSpots: 0, layerId: "ly_eng" },
      { id: "tp3", name: "Half-day install", schedulerId: "sc1", start: "07:00", end: "11:30", title: "Half-day install", jobId: "p6", color: "#7B4DFF", openSpots: 1, layerId: "ly_site" },
    ];
    S.weekTemplates = [{ id: "wt1", name: "Standard field week", schedulerId: "sc1", items: [1, 2, 3, 4, 5].map(function (dow) { return { dow: dow, userIds: ["u4", "u5", "u7", "u9"], start: "07:00", end: "15:30", title: "Field shift", jobId: "p5", color: "#E07B00" }; }) }];
    S.availability = [
      { id: "av1", userId: "u3", kind: "unavailable", date: D.addDays(curWeek, 11), allDay: true, from: "", to: "", repeat: false, note: "Dentist" },
      { id: "av2", userId: "u6", kind: "unavailable", dow: 3, allDay: false, from: "08:00", to: "12:00", repeat: true, note: "Class on Wednesdays" },
      { id: "av3", userId: "u4", kind: "prefer", dow: 1, allDay: false, from: "07:00", to: "15:00", repeat: true, note: "" },
    ];
    var swapShiftA = S.shifts.filter(function (s) { return s.date === D.addDays(curWeek, 7) && s.userIds[0] === "u4"; })[0];
    var swapShiftB = S.shifts.filter(function (s) { return s.date === D.addDays(curWeek, 8) && s.userIds[0] === "u9"; })[0];
    var offerShift = S.shifts.filter(function (s) { return s.date === D.addDays(curWeek, 9) && s.userIds[0] === "u7"; })[0];
    S.replacements = [];
    if (swapShiftA && swapShiftB) S.replacements.push({ id: "rp1", kind: "swap", shiftId: swapShiftA.id, fromUserId: "u4", toUserId: "u9", swapShiftId: swapShiftB.id, status: "pending_admin", createdAt: today + "T07:40", note: "Dentist appointment Tuesday." });
    if (offerShift) S.replacements.push({ id: "rp2", kind: "offer", shiftId: offerShift.id, fromUserId: "u7", toUserId: "u4", swapShiftId: null, status: "pending_peer", createdAt: yday + "T16:20", note: "Family event." });
    S.shiftPublishLog = [];

    /* ---------- approvals, locks, periods ---------- */
    S.approvals = {};
    S.locks = {};
    S.closedPeriods = {};
    var P0end = D.addDays(P.p1, -1);
    var P1end = D.addDays(P.p2, -1);
    var P2end = D.addDays(P.p3, -1);
    function lockRange(uid, from, to, by, via) {
      D.range(from, to).forEach(function (d) { S.locks[uid + "|" + d] = { by: by, at: D.addDays(to, 1) + "T10:15", via: via }; });
    }
    S.users.forEach(function (u) {
      var hasP0 = S.entries.some(function (e) { return e.userId === u.id && D.date(e.start) >= P.p0 && D.date(e.start) <= P0end; });
      var hasP1 = S.entries.some(function (e) { return e.userId === u.id && D.date(e.start) >= P.p1 && D.date(e.start) <= P1end; });
      if (hasP0) {
        S.approvals[u.id + "|" + P.p0] = { submittedAt: D.addDays(P0end, 1) + "T09:" + CT.pad(10 + (S.users.indexOf(u) % 40)), approvedBy: "u10", approvedAt: D.addDays(P0end, 2) + "T11:05", exportedAt: D.addDays(P0end, 3) + "T10:20", exportTarget: "Gusto", reopenedBy: null };
        lockRange(u.id, P.p0, P0end, "u10", "approval");
      }
      if (hasP1) {
        S.approvals[u.id + "|" + P.p1] = { submittedAt: D.addDays(P1end, 1) + "T08:" + CT.pad(10 + (S.users.indexOf(u) % 40)), approvedBy: "u10", approvedAt: D.addDays(P1end, 2) + "T10:40", exportedAt: D.addDays(P1end, 3) + "T09:55", exportTarget: "Gusto", reopenedBy: null };
        lockRange(u.id, P.p1, P1end, "u10", "approval");
      }
    });
    S.closedPeriods["tc1|" + P.p0] = { by: "u1", at: D.addDays(P0end, 4) + "T09:00" };
    S.closedPeriods["tc2|" + P.p0] = { by: "u1", at: D.addDays(P0end, 4) + "T09:00" };
    S.closedPeriods["tc1|" + P.p1] = { by: "u1", at: D.addDays(P1end, 4) + "T09:00" };
    S.closedPeriods["tc2|" + P.p1] = { by: "u1", at: D.addDays(P1end, 4) + "T09:00" };
    // current-but-ended period: P2
    ["u1", "u2", "u5", "u14"].forEach(function (uid) {
      S.approvals[uid + "|" + P.p2] = { submittedAt: D.addDays(P2end, 1) + "T08:30", approvedBy: "u10", approvedAt: D.addDays(P2end, 1) + "T14:10", exportedAt: null, exportTarget: null, reopenedBy: null };
      lockRange(uid, P.p2, P2end, "u10", "approval");
    });
    ["u3", "u6", "u8", "u10", "u12", "u11"].forEach(function (uid, i) {
      S.approvals[uid + "|" + P.p2] = { submittedAt: D.addDays(P2end, 1) + "T" + CT.pad(8 + i) + ":" + CT.pad(5 + i * 7), approvedBy: null, approvedAt: null, exportedAt: null, exportTarget: null, reopenedBy: null };
    });
    // manual locks inside P2 for Priya (first week) show the lock icon without approval
    lockRange("u3", P.p2, D.addDays(P.p2, 4), "u10", "manual");
    S.ignoredIssues = {};
    S.conflictLog = [];
    S.reminderLog = {};
    S.otNotified = {};
    S.otNotified["u7|" + curWeek] = true;

    /* ---------- requests ---------- */
    S.requests = [];
    var rq = 0;
    function req(o) {
      rq += 1;
      return Object.assign({ id: "rq" + rq, status: "pending", createdAt: "", note: "", payload: {}, targetEntryId: null, original: null, decidedBy: null, decidedAt: null, declineReason: "", clockId: null }, o);
    }
    var lenaLast = entriesOf("u6", wd[5], "shift").filter(function (e) { return e.createdBy == null; }).slice(-1)[0];
    var diegoFirst = entriesOf("u9", wd[2], "shift")[0];
    S.requests.push(req({ type: "shift", userId: "u3", clockId: "tc2", createdAt: D.addDays(priyaGap, 1) + "T09:40", note: "Forgot to clock in. I was in the Acme client workshop all morning.", payload: { date: priyaGap, start: priyaGap + "T09:00", end: priyaGap + "T17:30", jobId: "p1", subJobId: "t2" } }));
    if (lenaLast) S.requests.push(req({ type: "edit", userId: "u6", clockId: "tc2", createdAt: D.addDays(wd[5], 1) + "T08:50", note: "Stayed late to finish the handoff, forgot to clock out on time.", targetEntryId: lenaLast.id, original: { start: lenaLast.start, end: lenaLast.end }, payload: { start: lenaLast.start, end: wd[5] + "T18:30" } }));
    S.requests.push(req({ type: "break", userId: "u8", clockId: "tc2", createdAt: D.addDays(wd[4], 1) + "T11:20", note: "Missed recording my rest break.", payload: { date: wd[4], start: wd[4] + "T15:00", end: wd[4] + "T15:10", breakId: "br_rest" } }));
    if (diegoFirst) S.requests.push(req({ type: "edit", userId: "u9", clockId: "tc1", createdAt: D.addDays(wd[2], 1) + "T07:15", note: "Started at the Acme gate at 6:30 but my phone had no signal.", targetEntryId: diegoFirst.id, original: { start: diegoFirst.start, end: diegoFirst.end }, payload: { start: wd[2] + "T06:30", end: diegoFirst.end } }));
    S.requests.push(req({ type: "shift", userId: "u3", clockId: "tc2", status: "approved", createdAt: D.addDays(P.p1, 3) + "T10:00", decidedBy: "u10", decidedAt: D.addDays(P.p1, 3) + "T13:20", note: "Missed punch (history).", payload: { date: D.addDays(P.p1, 2), start: D.addDays(P.p1, 2) + "T09:00", end: D.addDays(P.p1, 2) + "T10:00", jobId: "p3", subJobId: "t7" } }));
    S.requests.push(req({ type: "edit", userId: "u7", clockId: "tc1", status: "declined", createdAt: D.addDays(P.p1, 8) + "T07:00", decidedBy: "u5", decidedAt: D.addDays(P.p1, 8) + "T09:00", declineReason: "Shift was already confirmed at 3:30 PM.", note: "Please extend to 5:00 PM.", payload: { start: "", end: "" }, original: { start: "", end: "" } }));

    /* ---------- time off ---------- */
    S.toPolicies = [
      { id: "pol_vac", name: "Vacation", paid: true, unit: "days", limited: true, cycle: "calendar", cycleDate: "01-01", accrualType: "fixed", fixed: { amount: 1.5, every: "monthly", startAmount: 0 }, perHour: { perHours: 30, amount: 1 }, tenure: [{ afterYears: 3, extra: 0.25 }],
        limits: { yearlyAccrual: 18, carryover: 5, negative: 0, maxBalance: 25, maxYearlyUse: null }, requestSettings: { approval: true, noticeDays: 7, minDays: 0.5, maxDays: 15, waitingDays: 0, attachment: false, teamLimit: 3 }, hoursPerDay: 8, assigned: { all: true, groups: [], users: [] }, color: "#0B8A6F" },
      { id: "pol_sick", name: "Sick leave", paid: true, unit: "hours", limited: true, cycle: "calendar", cycleDate: "01-01", accrualType: "perHour", fixed: { amount: 0, every: "monthly", startAmount: 0 }, perHour: { perHours: 30, amount: 1 }, tenure: [],
        limits: { yearlyAccrual: 40, carryover: 0, negative: 0, maxBalance: 40, maxYearlyUse: 40 }, requestSettings: { approval: true, noticeDays: 0, minDays: 0, maxDays: 0, waitingDays: 0, attachment: false, teamLimit: 0 }, hoursPerDay: 8, assigned: { all: true, groups: [], users: [] }, color: "#E07B00" },
      { id: "pol_unpaid", name: "Unpaid leave", paid: false, unit: "days", limited: false, cycle: "calendar", cycleDate: "01-01", accrualType: "none", fixed: { amount: 0, every: "monthly", startAmount: 0 }, perHour: { perHours: 30, amount: 1 }, tenure: [],
        limits: { yearlyAccrual: null, carryover: 0, negative: 0, maxBalance: null, maxYearlyUse: null }, requestSettings: { approval: true, noticeDays: 3, minDays: 0.5, maxDays: 0, waitingDays: 0, attachment: false, teamLimit: 0 }, hoursPerDay: 8, assigned: { all: true, groups: [], users: [] }, color: "#6B7280" },
    ];
    var polOf = { vacation: "pol_vac", sick: "pol_sick", personal: "pol_unpaid" };
    S.toRequests = base.timeOff.map(function (t) {
      return { id: t.id, userId: t.userId, policyId: polOf[t.type] || "pol_vac", from: t.from, to: t.to, allDay: true, hoursPerDay: 8, note: t.note || "", status: t.status, createdAt: D.addDays(t.from, -10) + "T10:00", decidedBy: t.status === "approved" ? "u10" : null, decidedAt: t.status === "approved" ? D.addDays(t.from, -8) + "T09:30" : null, declineReason: "" };
    });
    S.toRequests.push({ id: "to_today", userId: "u8", policyId: "pol_sick", from: today, to: today, allDay: true, hoursPerDay: 8, note: "Migraine", status: "approved", createdAt: today + "T06:45", decidedBy: "u10", decidedAt: today + "T07:30", declineReason: "" });
    S.toRequests.push({ id: "to_p2", userId: "u3", policyId: "pol_vac", from: D.addDays(curWeek, 21), to: D.addDays(curWeek, 23), allDay: true, hoursPerDay: 8, note: "Visiting family for the holidays", status: "pending", createdAt: yday + "T15:10", decidedBy: null, decidedAt: null, declineReason: "" });
    S.toBalances = {};
    S.users.forEach(function (u) {
      S.toBalances[u.id + "|pol_vac"] = { carryover: u.id === "u3" ? 2 : 1, adj: [] };
      S.toBalances[u.id + "|pol_sick"] = { carryover: 0, adj: [] };
      S.toBalances[u.id + "|pol_unpaid"] = { carryover: 0, adj: [] };
    });
    S.toBalances["u7|pol_vac"].adj.push({ date: today, amount: 1, by: "u10", note: "Anniversary bonus day" });
    S.toLog = [];

    /* ---------- notifications, chat, content ---------- */
    S.alerts = [];
    S.outbox = [];
    function al(kind, text, at, o) {
      S.alerts.push(Object.assign({ id: "al" + (S.alerts.length + 1), kind: kind, text: text, at: at, read: false, link: "", userId: null }, o || {}));
    }
    al("geofence", "Diego Alvarez left the Umbrella Health site geofence.", D.addMin(nowT, -4), { link: "#/timeclock/tc1/today", userId: "u9" });
    al("overtime", "Marcus Webb is approaching overtime this week.", D.addMin(nowT, -35), { link: "#/timeclock/tc1/timesheets/u7", userId: "u7" });
    al("autoClockedOut", "Tessa Nguyen was automatically clocked out after 12 hours.", yday + "T20:35", { link: "#/timeclock/tc2/timesheets/u12", userId: "u12" });
    al("pendingRequests", "4 requests are pending approval.", yday + "T09:00", { link: "#/timeclock/tc2/requests" });
    al("submitted", "Priya Shah submitted her timesheet for the last pay period.", D.addDays(P2end, 1) + "T08:05", { link: "#/timeclock/tc2/timesheets/u3", userId: "u3" });
    al("shiftSwap", "Alex Rivera asked to swap a shift with Diego Alvarez.", today + "T07:40", { link: "#/scheduling/sc1" });
    al("timeOffRequest", "Marcus Webb requested vacation (2 days).", D.addDays(today, -3) + "T14:10", { link: "#/timeoff" });
    S.alerts.forEach(function (a, i) { if (i > 3) a.read = true; });
    S.taMessages = [
      { id: "ta1", at: yday + "T20:36", toUserId: "u12", text: "Your shift on " + D.fmt(yday, "ddd MMM D") + " ended automatically after 12 hours. Please review it and ask your admin to fix the clock-out time.", action: null, read: false },
      { id: "ta2", at: today + "T08:00", toUserId: "u4", text: "You have an unresolved timesheet issue: a short break on " + D.fmt(wd[6], "ddd MMM D") + ". Review it in Timesheets.", action: null, read: false },
      { id: "ta3", at: today + "T08:00", toUserId: "u7", text: "You have an unresolved timesheet issue: a missed break on " + D.fmt(wd[4], "ddd MMM D") + ".", action: null, read: false },
    ];
    S.chats = [
      { id: "ch_field", name: "Field Services crew", kind: "group", memberIds: ["u5", "u4", "u7", "u9"], messages: [
        { id: "m1", at: yday + "T16:40", from: "u5", text: "Reminder: badge in at the Stark dock before 7:15. Photo of the conduit run before covering, please." },
        { id: "m2", at: yday + "T16:52", from: "u4", text: "On it. Will upload the photos in the shift entries." },
      ] },
      { id: "ch_dm1", name: "", kind: "dm", memberIds: ["u10", "u5"], messages: [{ id: "m3", at: D.addDays(today, -2) + "T11:10", from: "u10", text: "Sam, can you review Marcus's missed lunch from last week before we run payroll?" }, { id: "m4", at: D.addDays(today, -2) + "T11:18", from: "u5", text: "Yes, I'll check it tomorrow." }] },
    ];
    S.updates = [
      { id: "up1", title: "Submit your timesheets by Monday", body: "Payroll for the pay period that just closed runs this week. Open Time Clock, review your hours, then tap Submit timesheets.", at: D.addDays(today, -1) + "T08:00", by: "u10", pinned: true, readConfirm: true, readBy: ["u2", "u5"], scheduled: null },
      { id: "up2", title: "Holiday hours", body: "The office is closed on December 25. Field crews: see the schedule for covered shifts.", at: D.addDays(today, -4) + "T10:30", by: "u1", pinned: false, readConfirm: false, readBy: [], scheduled: null },
      { id: "up3", title: "Safety reminder: hard hats on the Stark dock", body: "Hard hats and boots are required on the warehouse dock. Photos of any hazards go in the Site safety form.", at: D.addDays(today, -9) + "T07:15", by: "u5", pinned: false, readConfirm: true, readBy: ["u4"], scheduled: null },
    ];
    S.forms = [
      { id: "fm1", name: "Site safety checklist", fields: [{ id: "f1", label: "Hard hat and boots worn?", type: "dropdown", options: ["Yes", "No"], required: true }, { id: "f2", label: "Hazards noticed", type: "text", required: false }, { id: "f3", label: "Photo of the work area", type: "image", required: false }], assigned: "sg_field", created: "2026-01-15" },
      { id: "fm2", name: "Vehicle inspection", fields: [{ id: "f1", label: "Odometer", type: "number", required: true }, { id: "f2", label: "Tires and lights OK?", type: "dropdown", options: ["Yes", "Needs repair"], required: true }, { id: "f3", label: "Notes", type: "text", required: false }], assigned: "sg_field", created: "2026-02-01" },
    ];
    S.formEntries = [
      { id: "fe1", formId: "fm1", userId: "u4", at: yday + "T07:10", answers: { f1: "Yes", f2: "Loose cable tray near door 3" } },
      { id: "fe2", formId: "fm2", userId: "u9", at: yday + "T06:55", answers: { f1: 48210, f2: "Yes", f3: "" } },
    ];
    S.tasks = [
      { id: "tk_1", title: "Review your timesheet before payroll", desc: "Open Time Clock > Timesheets and submit.", assignees: ["u4", "u7", "u9"], due: D.addDays(today, 1), status: "open", labels: ["payroll"], createdBy: "u10", recurring: "none" },
      { id: "tk_2", title: "Restock cable spools in the van", desc: "", assignees: ["u9"], due: D.addDays(today, 3), status: "open", labels: ["field"], createdBy: "u5", recurring: "weekly" },
    ];
    S.docs = [
      { id: "doc1", name: "Employee handbook 2026", kind: "esign", body: "By signing, you confirm you have read the Northwind Labs employee handbook, including time and attendance policy.", signed: { u2: { at: "2026-01-10T09:00", name: "Jordan Hale" }, u3: { at: "2026-01-11T09:10", name: "Priya Shah" } }, assigned: "sg_all" },
      { id: "doc2", name: "Safety policy acknowledgement", kind: "esign", body: "I understand the site safety requirements: PPE on all job sites, report incidents the same day.", signed: {}, assigned: "sg_field" },
    ];
    S.automations = [{ id: "au1", name: "Notify managers on clock-in outside geofence", trigger: "clockIn", condition: "outsideFence", action: "notify", target: "admins", message: "{name} clocked in outside the allowed area.", active: true, runs: 0 }];
    S.automationLog = [];

    /* ---------- integrations, exports, API ---------- */
    S.payrollInt = {};
    CT.K.PAYROLL_PROVIDERS.forEach(function (p) { S.payrollInt[p.id] = { connected: false, at: null, account: "", users: {}, skipUsers: [], jobMode: p.jobModes[0] || "", jobs: {}, pto: {}, lastExport: null }; });
    var g = S.payrollInt.gusto;
    g.connected = true;
    g.at = D.addDays(today, -40) + "T10:00";
    g.account = "Northwind Labs, Inc. (Gusto company 4417-2201)";
    g.jobMode = "By job";
    S.users.forEach(function (u) { if (u.id !== "u13" && u.payType !== null) g.users[u.id] = "gusto-emp-" + u.empNo; });
    g.jobs = { p1: "ACM-WEB", p2: "ACM-APP", p3: "GLB-MIG", p4: "INI-SUP", p5: "UMB-INS", p6: "STK-WIR", p7: "NWL-ADM", p8: "NWL-TRN" };
    g.pto = { pol_vac: "Paid time off", pol_sick: "Sick leave" };
    S.syncLog = [
      { id: "sy1", at: D.addDays(P1end, 3) + "T09:55", provider: "gusto", periodStart: P.p1, periodEnd: P1end, users: 13, hours: 0, status: "success", detail: "Exported 13 timesheets to Gusto by job.", by: "u10" },
      { id: "sy2", at: D.addDays(P0end, 3) + "T10:20", provider: "gusto", periodStart: P.p0, periodEnd: P0end, users: 13, hours: 0, status: "success", detail: "Exported 13 timesheets to Gusto by job.", by: "u10" },
    ];
    S.otherInt = { clair: { connected: true, at: today }, zapier: { connected: false }, bamboo: { connected: false }, teams: { connected: false } };
    S.zaps = [];
    S.zapRuns = [];
    S.exportTemplates = [{ id: "xt1", name: "Payroll for Gusto", type: "Payroll Totals", format: "none", decimals: 2, timeFormat: "decimal", columns: [{ key: "first", label: "first_name", on: true }, { key: "last", label: "last_name", on: true }, { key: "empNo", label: "employee_id", on: true }, { key: "regular", label: "regular_hours", on: true }, { key: "overtime", label: "overtime_hours", on: true }, { key: "pto", label: "paid_time_off", on: true }, { key: "total", label: "total_paid_hours", on: true }, { key: "pay", label: "total_pay", on: false }] }];
    S.autoReports = [{ id: "ar_1", clockId: "tc2", name: "Weekly timesheets to payroll", frequency: "Weekly (Monday)", time: "08:00", recipients: ["chloe.dubois@northwindlabs.test"], types: ["Timesheets (.xlsx)"], filterJobs: [], active: true, lastRun: D.addDays(curWeek, 0) + "T08:00" }];
    S.weeklyEmail = { admins: true, users: true };
    S.api = {
      keys: [{ id: "k1", name: "Payroll BI export", key: "ct_live_8f2a91c04b7d4e63a1f0", scopes: ["time-clock:read", "users:read"], createdAt: D.addDays(today, -30), lastUsed: D.addDays(today, -1) + "T03:00" }],
      webhooks: [{ id: "wh1", url: "https://hooks.northwind.test/connecteam", events: ["user_timesheet_submitted", "user_timesheet_approved", "admin_day_locked", "admin_day_unlocked"], active: true, deliveries: [] }],
    };
    S.nfc = [
      { id: "CT-HQ-FRONT", display: "HQ front desk", location: "hq", mode: "any", jobs: [] },
      { id: "CT-ACME-GATE", display: "Acme gate", location: "acme", mode: "jobs", jobs: ["p6"] },
      { id: "CT-UMB-DOOR", display: "Umbrella clinic door", location: "umbrella", mode: "jobs", jobs: ["p5"] },
    ];
    S.kiosk = {
      stations: [
        { id: "ks1", name: "HQ front desk", mode: "tc", clockId: "tc2", adminId: "u10", loginAt: today + "T07:50", selfie: false },
        { id: "ks2", name: "Warehouse dock tablet", mode: "all", clockId: "tc1", adminId: "u5", loginAt: today + "T06:45", selfie: true },
      ],
      active: "ks1",
    };
    S.exportsLog = [];
    S.audit = [
      { id: "au_1", at: D.addDays(P1end, 4) + "T09:00", actor: "u1", action: "Closed pay period", target: "Both clocks, " + P.p1, detail: "Payroll Manager" },
      { id: "au_2", at: D.addDays(P1end, 3) + "T09:55", actor: "u10", action: "Exported to Gusto", target: "Pay period " + P.p1, detail: "13 timesheets" },
      { id: "au_3", at: D.addDays(P2end, 1) + "T14:10", actor: "u10", action: "Approved timesheet", target: "Maya Chen", detail: "Pay period " + P.p2 },
    ];
    S.ui = {
      hub: "ops",
      collapsed: false,
      mobileQuickActions: ["clock", "schedule", "timeoff", "forms", "tasks", "updates", "chat", "docs"],
      sidebar: [
        { id: "sec_ops", name: "Operations", hub: "ops", items: [
          { id: "i_tc", feature: "timeclock", title: "Time Clock", icon: "clock", color: "#2D6CF6" },
          { id: "i_sched", feature: "scheduling", title: "Job Scheduling", icon: "calendar", color: "#7B4DFF" },
          { id: "i_jobs", feature: "jobs", title: "Jobs", icon: "briefcase", color: "#0B8A6F" },
          { id: "i_forms", feature: "forms", title: "Forms", icon: "clipboard", color: "#E07B00" },
          { id: "i_tasks", feature: "tasks", title: "Quick Tasks", icon: "check", color: "#D6336C" },
          { id: "i_auto", feature: "automations", title: "Automations", icon: "zap", color: "#0B3858" },
          { id: "i_sales", feature: "sales", title: "Sales & Activity", icon: "chart", color: "#0B8A6F" },
        ] },
        { id: "sec_comm", name: "Communication", hub: "comm", items: [
          { id: "i_chat", feature: "chat", title: "Chat", icon: "message", color: "#2D6CF6", locked: true },
          { id: "i_updates", feature: "updates", title: "Updates", icon: "flag", color: "#E07B00" },
          { id: "i_dir", feature: "directory", title: "Directory", icon: "book", color: "#7B4DFF" },
        ] },
        { id: "sec_hr", name: "HR", hub: "hr", items: [
          { id: "i_to", feature: "timeoff", title: "Time Off", icon: "sun", color: "#0B8A6F" },
          { id: "i_docs", feature: "documents", title: "Documents", icon: "file", color: "#0B3858" },
        ] },
      ],
      cols: {},
      savedFilters: [],
      lastTs: {},
    };
    S.ui.cols = {};
    S.sales = { "pos": {} };
    S.seq = { n: 1000 };
    S.version = 1;
    return S;
  };
})();
