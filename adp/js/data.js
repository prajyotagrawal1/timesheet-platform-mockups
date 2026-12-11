/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: constants and the seed builder. Extends TS.seed.build output with Workforce Now Time & Attendance records. */
(function (root) {
  "use strict";
  var ADP = (root.ADP = root.ADP || {});
  var D = TS.d;
  var ANCHOR = "2026-11-29"; // a Sunday: biweekly Sun-Sat pay periods are counted from here

  ADP.PERIOD_ANCHOR = ANCHOR;
  ADP.periodStartFor = function (date) {
    var n = Math.floor(D.diffDays(ANCHOR, date) / 14);
    return D.addDays(ANCHOR, n * 14);
  };
  ADP.makePeriod = function (start, status) {
    var end = D.addDays(start, 13);
    return { id: "PP-" + start, start: start, end: end, checkDate: D.addDays(end, 6), status: status || "Open", lockedAccess: [], signOffPrep: false, closedAt: null, note: "" };
  };

  ADP.ROLES = ["Employee", "Manager", "Practitioner"];
  ADP.OUT_TYPES = [{ v: "", l: "(blank)" }, { v: "lunch", l: "Lunch Punch" }, { v: "nolunch", l: "No Lunch" }];
  ADP.ENTRY_TYPES = [{ v: "clocking", l: "Clocking" }, { v: "time", l: "Time-Based" }, { v: "hours", l: "Hours-Based" }, { v: "view", l: "View Only" }];
  ADP.RATE_IN_EFFECT_BANNED = ["CA", "DC", "IL", "MA", "MD", "ME", "MN", "MT", "NJ", "NM", "NV", "NY", "NC", "ND", "OR", "RI", "VT", "WA", "WI"];
  ADP.STATES = ["TX", "CA", "NY", "IL", "FL", "WA", "CO", "NV"];
  ADP.PHONE_IPS = { hq: "203.0.113.24", acme: "198.51.100.77", umbrella: "198.51.100.91", home: "192.0.2.58", far: "192.0.2.201", denied: "192.0.2.58" };
  ADP.OFFICE_IP_NETS = { hq: true, acme: true, umbrella: true };

  function payCodes() {
    function pc(code, name, o) {
      return Object.assign({ code: code, name: name, type: "hours", paid: true, worked: false, countsOT: false, payroll: code, rateMult: 1, rateAdd: 0, empEnter: false, mgrEnter: true, auto: false, visibleEmp: true, supplemental: false, effFrom: "2020-01-01", effTo: "", active: true, desc: "" }, o);
    }
    return [
      pc("REG", "Regular", { worked: true, countsOT: true, payroll: "R", desc: "01 - Regular Earning" }),
      pc("OT", "Overtime", { worked: true, countsOT: true, rateMult: 1.5, payroll: "O", auto: true, desc: "Overtime Earning" }),
      pc("DT", "Double Time", { worked: true, countsOT: true, rateMult: 2, payroll: "DT", auto: true }),
      pc("PTO", "Paid Time Off", { empEnter: true, payroll: "PTO" }),
      pc("SICK", "Sick", { empEnter: true, payroll: "SCK" }),
      pc("HOL", "Holiday", { auto: true, payroll: "HOL" }),
      pc("BRV", "Bereavement", { empEnter: true, payroll: "BRV" }),
      pc("JURY", "Jury Duty", { empEnter: true, payroll: "JRY" }),
      pc("PREM", "Premium / MEAL BK PNLTY", { auto: true, payroll: "PRM", desc: "Meal Break Penalty: one hour at the regular rate" }),
      pc("MILE", "Mileage", { type: "units", paid: true, empEnter: true, supplemental: true, rateMult: 0, rateAdd: 0.67, payroll: "MIL", desc: "Supplemental, units (miles). Enter miles in the HOURS box." }),
      pc("EVE", "Evening Differential", { worked: false, auto: true, rateMult: 0, rateAdd: 1.5, payroll: "EVE", desc: "Add to default pay code, $1.50 per hour" }),
      pc("NITE", "Night Differential", { auto: true, rateMult: 0, rateAdd: 2.5, payroll: "NIT", desc: "Add to default pay code, $2.50 per hour" }),
      pc("WKND", "Weekend Premium", { worked: true, countsOT: true, auto: true, rateMult: 1.25, payroll: "WKD" }),
      pc("HOLW", "Holiday Worked", { worked: true, countsOT: true, auto: true, rateMult: 1.5, payroll: "HLW" }),
      pc("PRED", "Predictive Penalty", { auto: true, payroll: "PRD", desc: "Predictive scheduling premium, one hour" }),
    ];
  }

  function punchRounds() {
    function side(round, grace, change, inR, inG) {
      return { change: change || 0, inRound: inR || 0, inGrace: inG || 0, outRound: round, outGrace: grace || 0 };
    }
    function rule(id, name, round, grace) {
      var s = function () { return side(round, grace); };
      return { id: id, name: name, in: { early: s(), late: s() }, out: { early: s(), late: s() }, system: false };
    }
    return [rule("PR-NONE", "No rounding", 0, 0), rule("PR-5", "Nearest 5 minutes", 5, 0), rule("PR-6", "Nearest 6 minutes (tenth of an hour)", 6, 0), rule("PR-15", "Nearest 15 minutes (DOL 7-minute rule)", 15, 0), rule("PR-15G", "Nearest 15 minutes, 5-minute grace to schedule", 15, 5)];
  }

  ADP.seed = function (today) {
    var base = TS.seed.build(today);
    var rnd = TS.rng(parseInt(today.replace(/-/g, ""), 10) % 99991);
    var seq = 0;
    function id(p) { seq += 1; return p + seq; }
    var curStart = ADP.periodStartFor(today);
    var periods = [
      Object.assign(ADP.makePeriod(D.addDays(curStart, -28), "Closed"), { closedAt: D.addDays(curStart, -28 + 14 + 3) + "T11:20" }),
      Object.assign(ADP.makePeriod(D.addDays(curStart, -14), "Closed"), { closedAt: D.addDays(curStart, -14 + 14 + 3) + "T11:05" }),
      ADP.makePeriod(curStart, "Open"),
      ADP.makePeriod(D.addDays(curStart, 14), "Open"),
    ];
    periods[0].start = D.addDays(curStart, -28);
    var cur = periods[2];
    var prev = periods[1];

    /* ---- organization ---- */
    var depts = [{ code: "100", name: "Operations" }, { code: "200", name: "Engineering" }, { code: "300", name: "Field Services" }, { code: "400", name: "Design" }, { code: "500", name: "Support" }, { code: "600", name: "Finance" }];
    var jobs = [
      { id: "J-TECH", name: "Technician", baseRate: 28 },
      { id: "J-INST", name: "Installer", baseRate: 32 },
      { id: "J-ENG", name: "Engineer", baseRate: 45 },
      { id: "J-DSN", name: "Designer", baseRate: 38 },
      { id: "J-SUP", name: "Support Specialist", baseRate: 26 },
      { id: "J-LEAD", name: "Lead", baseRate: 40 },
      { id: "J-MGR", name: "Supervisor", baseRate: 42 },
      { id: "J-ADM", name: "Administrator", baseRate: 35 },
    ];
    var locs = [
      { id: "01", code: "01", key: "hq", name: "HQ-Austin", address: "200 Market St, Austin, TX", state: "TX", lat: 30.2672, lng: -97.7431, radius: 150, active: true },
      { id: "02", code: "02", key: "acme", name: "Acme Corp site", address: "88 Industrial Way, Austin, TX", state: "TX", lat: 30.3011, lng: -97.7033, radius: 200, active: true },
      { id: "03", code: "03", key: "umbrella", name: "Umbrella Health site", address: "12 Clinic Rd, Austin, TX", state: "TX", lat: 30.2244, lng: -97.7702, radius: 200, active: true },
      { id: "04", code: "04", key: "home", name: "Remote - Austin", address: "Work from home", state: "TX", lat: 30.3498, lng: -97.7189, radius: 100, active: true },
      { id: "05", code: "05", key: "sd", name: "San Diego (CA rules)", address: "Remote, San Diego, CA", state: "CA", lat: 32.7157, lng: -117.1611, radius: 100, active: true },
    ];

    /* ---- rules ---- */
    var overtimes = [
      { id: "OT-FED-WK", name: "Federal weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Federal" },
      { id: "OT-CA-D8", name: "California daily overtime (over 8:00)", reset: "New Day", thresholdMin: 480, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "California" },
      { id: "OT-CA-D12", name: "California daily double time (over 12:00)", reset: "New Day", thresholdMin: 720, mult: 2, payCode: "DT", payAs: "Add to Default Pay Code", state: "California" },
      { id: "OT-CA-WK", name: "California weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "California" },
      { id: "OT-CO-D12", name: "Colorado daily overtime (over 12:00)", reset: "New Day", thresholdMin: 720, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Colorado" },
      { id: "OT-CO-WK", name: "Colorado weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Colorado" },
      { id: "OT-NV-D8", name: "Nevada daily overtime (over 8:00)", reset: "New Day", thresholdMin: 480, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Nevada" },
      { id: "OT-NV-WK", name: "Nevada weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Nevada" },
      { id: "OT-CO-D12", name: "Colorado daily overtime (over 12:00)", reset: "New Day", thresholdMin: 720, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Colorado" },
      { id: "OT-CO-WK", name: "Colorado weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Colorado" },
      { id: "OT-NV-D8", name: "Nevada daily overtime (over 8:00)", reset: "New Day", thresholdMin: 480, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Nevada" },
      { id: "OT-NV-WK", name: "Nevada weekly overtime (over 40:00)", reset: "New Week", thresholdMin: 2400, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "Nevada" },
      { id: "OT-CA-7", name: "California seventh consecutive day (first 8:00 OT, then DT)", reset: "New Week", thresholdMin: 480, mult: 1.5, payCode: "OT", payAs: "Add to Default Pay Code", state: "California", seventh: true },
    ];
    var zones = [
      { id: "ZN-HOL", name: "Holiday worked", type: "Holiday", start: "", end: "", dows: [], payCode: "HOLW", payAs: "Replace Only Default Pay Code", calId: "HC-US" },
      { id: "ZN-WKND", name: "Weekend", type: "Weekend", start: "", end: "", dows: [0, 6], payCode: "WKND", payAs: "Replace Only Default Pay Code" },
      { id: "ZN-EVE", name: "Evening shift differential 18:00-22:00", type: "Shift Differential", start: "18:00", end: "22:00", dows: [], payCode: "EVE", payAs: "Add to Default Pay Code" },
      { id: "ZN-NITE", name: "Night shift differential 22:00-06:00", type: "Shift Differential", start: "22:00", end: "06:00", dows: [], payCode: "NITE", payAs: "Add to Default Pay Code" },
    ];
    var mealRules = [
      { id: "MR-AUTO", name: "Automatic meal deduction (30 min after 6:00)", autoDeduct: true, autoMin: 30, afterHrs: 6, attest: false, penalty: false, penaltyAfterHrs: 5, minMeal: 30, penaltyHrs: 1, missedAfterHrs: 6 },
      { id: "MR-CA", name: "California meal period compliance", autoDeduct: false, autoMin: 30, afterHrs: 6, attest: true, penalty: true, penaltyAfterHrs: 5, minMeal: 30, penaltyHrs: 1, missedAfterHrs: 5 },
      { id: "MR-NONE", name: "No meal rule", autoDeduct: false, autoMin: 30, afterHrs: 6, attest: false, penalty: false, penaltyAfterHrs: 5, minMeal: 30, penaltyHrs: 1, missedAfterHrs: 99 },
    ];
    var workRules = [
      { id: "WR-FED", name: "Hourly Federal", defaultPayCode: "REG", zoneIds: ["ZN-HOL", "ZN-WKND", "ZN-EVE", "ZN-NITE"], overtimeIds: ["OT-FED-WK"], deviationIds: ["DV-LATE", "DV-EARLY"], punchRoundId: "PR-15", mealRuleId: "MR-AUTO", attestId: "", maxDailyHrs: 12 },
      { id: "WR-CA", name: "Hourly California", defaultPayCode: "REG", zoneIds: ["ZN-HOL"], overtimeIds: ["OT-CA-7", "OT-CA-D12", "OT-CA-D8", "OT-CA-WK"], deviationIds: ["DV-LATE", "DV-EARLY"], punchRoundId: "PR-NONE", mealRuleId: "MR-CA", attestId: "AT-MEAL", maxDailyHrs: 14 },
      { id: "WR-EXC", name: "Exception hourly (hours-based)", defaultPayCode: "REG", zoneIds: [], overtimeIds: ["OT-FED-WK"], deviationIds: [], punchRoundId: "PR-NONE", mealRuleId: "MR-NONE", attestId: "", maxDailyHrs: 12 },
      { id: "WR-SAL", name: "Salaried exempt", defaultPayCode: "REG", zoneIds: [], overtimeIds: [], deviationIds: [], punchRoundId: "PR-NONE", mealRuleId: "MR-NONE", attestId: "", maxDailyHrs: 24 },
    ];
    var payClasses = [
      { id: "HOURLY-FED", name: "HOURLY-FED", desc: "Hourly, federal overtime, clocking", workRuleId: "WR-FED", entryType: "clocking", stateOT: "Federal", regularRate: "weighted", holidayCalId: "HC-US", empApproval: true, mgrApproval: true, lockAtEnd: true, empEditPunches: false, timeGen: "none", autoPayHours: 0, attendanceProgramId: "ATT-STD", planned: true },
      { id: "HOURLY-CA", name: "HOURLY-CA", desc: "Hourly, California daily overtime and meal rules", workRuleId: "WR-CA", entryType: "clocking", stateOT: "California", regularRate: "weighted", holidayCalId: "HC-US", empApproval: true, mgrApproval: true, lockAtEnd: true, empEditPunches: false, timeGen: "none", autoPayHours: 0, attendanceProgramId: "ATT-STD" },
      { id: "EXC-HOURLY", name: "EXC-HOURLY", desc: "Exception hourly: hours generated from schedule, employee enters exceptions", workRuleId: "WR-EXC", entryType: "hours", stateOT: "Federal", regularRate: "weighted", holidayCalId: "HC-US", empApproval: true, mgrApproval: true, lockAtEnd: true, empEditPunches: true, timeGen: "schedule", autoPayHours: 0, attendanceProgramId: "" },
      { id: "SALARIED-EXEMPT", name: "SALARIED-EXEMPT", desc: "Salaried exempt: Automatic Pay 80 hours, non-worked time only", workRuleId: "WR-SAL", entryType: "hours", stateOT: "Federal", regularRate: "weighted", holidayCalId: "HC-US", empApproval: true, mgrApproval: true, lockAtEnd: true, empEditPunches: false, timeGen: "autopay", autoPayHours: 80, attendanceProgramId: "" },
    ];
    var holidayCals = [{ id: "HC-US", name: "US Federal Holidays (Northwind)", items: TS.holidays(D.parts(today).y - 1).concat(TS.holidays(D.parts(today).y), TS.holidays(D.parts(today).y + 1)).filter(function (h) { return ["New Year's Day", "Memorial Day", "Independence Day", "Labor Day", "Thanksgiving Day", "Christmas Day"].indexOf(h.name) !== -1; }).map(function (h) { return { date: h.date, name: h.name, hours: 8, payCode: "HOL", eligibility: "Hourly and salaried" }; }) }];
    var timeOffPolicies = [
      { id: "PTO-STD", name: "Paid Time Off", payCode: "PTO", engine: "Per pay period", perHours: 0, tiers: [{ fromYrs: 0, toYrs: 2, annual: 80 }, { fromYrs: 2, toYrs: 5, annual: 120 }, { fromYrs: 5, toYrs: 99, annual: 160 }], waitingDays: 90, cap: 200, carryOver: "Maximum", carryMax: 40, reset: "Calendar year", negativeAllowed: false, requestable: true },
      { id: "SICK-HRS", name: "Sick Leave (hours worked)", payCode: "SICK", engine: "Hours worked", perHours: 30, tiers: [{ fromYrs: 0, toYrs: 99, annual: 48 }], waitingDays: 60, cap: 48, carryOver: "Maximum", carryMax: 48, reset: "Calendar year", negativeAllowed: false, requestable: true },
      { id: "SICK-ANN", name: "Sick Leave (annual grant)", payCode: "SICK", engine: "Annual grant", perHours: 0, tiers: [{ fromYrs: 0, toYrs: 99, annual: 40 }], waitingDays: 0, cap: 40, carryOver: "None", carryMax: 0, reset: "Calendar year", negativeAllowed: false, requestable: true },
    ];

    /* ---- people overlay ---- */
    var A = {
      u1: { cls: "SALARIED-EXEMPT", et: "view", dept: "100", job: "J-MGR", loc: "01", sg: "SG-ADMIN", sup: null, pol: ["PTO-STD", "SICK-ANN"] },
      u2: { cls: "SALARIED-EXEMPT", et: "hours", dept: "200", job: "J-MGR", loc: "01", sg: "SG-OFFICE", sup: "u1", pol: ["PTO-STD", "SICK-ANN"] },
      u3: { cls: "HOURLY-FED", et: "clocking", dept: "200", job: "J-ENG", loc: "01", sg: "SG-OFFICE", sup: "u2", pol: ["PTO-STD", "SICK-HRS"] },
      u4: { cls: "HOURLY-FED", et: "clocking", dept: "300", job: "J-TECH", loc: "02", sg: "SG-FIELD", sup: "u5", pol: ["PTO-STD", "SICK-HRS"] },
      u5: { cls: "SALARIED-EXEMPT", et: "hours", dept: "300", job: "J-MGR", loc: "01", sg: "SG-FIELD", sup: "u1", pol: ["PTO-STD", "SICK-ANN"] },
      u6: { cls: "HOURLY-FED", et: "clocking", dept: "400", job: "J-DSN", loc: "01", sg: "SG-OFFICE", sup: "u2", pol: ["PTO-STD", "SICK-HRS"] },
      u7: { cls: "HOURLY-FED", et: "clocking", dept: "300", job: "J-INST", loc: "03", sg: "SG-FIELD", sup: "u5", pol: ["PTO-STD", "SICK-HRS"] },
      u8: { cls: "SALARIED-EXEMPT", et: "hours", dept: "500", job: "J-SUP", loc: "01", sg: "SG-SUPPORT", sup: "u5", pol: ["PTO-STD", "SICK-ANN"] },
      u9: { cls: "HOURLY-FED", et: "clocking", dept: "300", job: "J-TECH", loc: "02", sg: "SG-FIELD", sup: "u5", pol: ["PTO-STD", "SICK-HRS"] },
      u10: { cls: "SALARIED-EXEMPT", et: "hours", dept: "600", job: "J-ADM", loc: "01", sg: "SG-ADMIN", sup: "u1", pol: ["PTO-STD", "SICK-ANN"] },
      u11: { cls: "EXC-HOURLY", et: "hours", dept: "400", job: "J-DSN", loc: "04", sg: "SG-OFFICE", sup: "u2", pol: ["PTO-STD", "SICK-HRS"] },
      u12: { cls: "HOURLY-CA", et: "clocking", dept: "500", job: "J-SUP", loc: "05", sg: "SG-SUPPORT", sup: "u5", pol: ["PTO-STD", "SICK-HRS"] },
      u13: { cls: "SALARIED-EXEMPT", et: "hours", dept: "600", job: "J-ADM", loc: "01", sg: "SG-ADMIN", sup: "u1", pol: ["PTO-STD", "SICK-ANN"] },
    };
    var people = base.people.map(function (p) {
      var a = A[p.id];
      var deptObj = TS.byId(depts.map(function (d) { return { id: d.code, name: d.name }; }), a.dept);
      return Object.assign({}, p, {
        dept: deptObj ? deptObj.name : p.dept, deptCode: a.dept, jobId: a.job, locId: a.loc, payClassId: a.cls, entryType: a.et, workState: a.loc === "05" ? "CA" : "TX", sgId: a.sg, supervisorId: a.sup,
        badge: "B" + p.empNo, pin: String(1000 + parseInt(p.empNo, 10) % 1000).slice(-4).replace(/^1/, "4"), qr: "QR-" + p.empNo, policies: a.pol, remote: p.id === "u11" || p.id === "u12",
        bio: { face: p.id === "u4" || p.id === "u7", finger: false, consentAt: p.id === "u4" || p.id === "u7" ? D.addDays(today, -40) + "T10:00" : null },
        culture: "en-US", defaultEditReason: null, status: "Active", availability: [], mobileBio: false, color: undefined,
        payType: a.cls === "SALARIED-EXEMPT" ? "salary" : "hourly",
      });
    });
    people.push({ id: "u13", name: "Linda Okafor", email: "linda.okafor@northwindlabs.test", title: "Payroll Administrator", dept: "Finance", location: "hq", role: "admin", managerId: "u1", payType: "salary", payRate: 41, billRate: 0, hired: "2020-08-10", empNo: "1013", phone: "(512) 555-0113", schedule: "std", deptCode: "600", jobId: "J-ADM", locId: "01", payClassId: "SALARIED-EXEMPT", entryType: "hours", workState: "TX", sgId: "SG-ADMIN", supervisorId: "u1", badge: "B1013", pin: "4013", qr: "QR-1013", policies: ["PTO-STD", "SICK-ANN"], remote: false, bio: { face: false, finger: false, consentAt: null }, culture: "en-US", defaultEditReason: null, status: "Active", availability: [], mobileBio: false });
    // The sample PINs are fixed so a tester can type them at the kiosk: employee number + 3000 style.
    people.forEach(function (p) { p.pin = String(3000 + parseInt(p.empNo, 10) - 1000); });

    var securityGroups = [
      { id: "SG-FIELD", name: "Field Services", desc: "Technicians and installers", supervisorIds: ["u5"] },
      { id: "SG-SUPPORT", name: "Support", desc: "Customer support, including California remote", supervisorIds: ["u5"] },
      { id: "SG-OFFICE", name: "Engineering and Design", desc: "Office and remote staff", supervisorIds: ["u2"] },
      { id: "SG-ADMIN", name: "Finance and Operations", desc: "Administrative staff", supervisorIds: ["u1"] },
    ];
    var users = {};
    people.forEach(function (p) { users[p.id] = { accessRoles: ["Employee"], isSupervisor: false, administrator: false, groups: [], profileId: "AP-EMP", practitioner: null, superUser: false, loginStatus: "Access Granted", reportGroup: "RG-OWN" }; });
    users.u5 = Object.assign(users.u5, { accessRoles: ["Employee", "Manager"], isSupervisor: true, groups: ["SG-FIELD", "SG-SUPPORT"], profileId: "AP-MGR", reportGroup: "RG-TEAM" });
    users.u2 = Object.assign(users.u2, { accessRoles: ["Employee", "Manager"], isSupervisor: true, groups: ["SG-OFFICE"], profileId: "AP-MGR", reportGroup: "RG-TEAM" });
    users.u10 = Object.assign(users.u10, { accessRoles: ["Employee", "Manager", "Practitioner"], isSupervisor: true, administrator: true, groups: ["SG-FIELD", "SG-SUPPORT", "SG-OFFICE", "SG-ADMIN"], profileId: "AP-ADMIN", practitioner: "admin", reportGroup: "RG-ALL" });
    users.u13 = Object.assign(users.u13, { accessRoles: ["Employee", "Practitioner"], administrator: true, groups: ["SG-FIELD", "SG-SUPPORT", "SG-OFFICE", "SG-ADMIN"], profileId: "AP-PAY", practitioner: "payroll", reportGroup: "RG-ALL" });
    users.u1 = Object.assign(users.u1, { accessRoles: ["Employee", "Manager", "Practitioner"], isSupervisor: true, administrator: true, groups: ["SG-FIELD", "SG-SUPPORT", "SG-OFFICE", "SG-ADMIN"], profileId: "AP-SUPER", practitioner: "super", superUser: true, reportGroup: "RG-ALL" });

    var acpKeys = [
      ["hours", "Hours Worked amount in Timecard Editor"], ["paycodes", "Pay codes in Timecard Editor"], ["punches", "Add and edit punches"], ["approve", "Approve timecards"], ["removeApproval", "Remove approval"],
      ["signoff", "Sign Off"], ["removeSignoff", "Remove Sign-Off"], ["historical", "Historical Corrections"], ["timeoff", "Approve time off requests"], ["schedule", "Edit schedules"], ["pending", "Approve pending changes"], ["lock", "Lock and unlock timecards"],
    ];
    function profile(id, name, desc, on) {
      var acp = {};
      acpKeys.forEach(function (k) { acp[k[0]] = on.indexOf(k[0]) !== -1 ? "Edit" : "None"; });
      if (on.indexOf("paycodes") !== -1 && id === "AP-MGR") acp.paycodes = "Edit";
      return { id: id, name: name, desc: desc, acp: acp };
    }
    var accessProfiles = [
      profile("AP-EMP", "Employee - Self Service", "Own timecard, schedule and time off", []),
      profile("AP-MGR", "Manager - Department Manager", "Edit and approve timecards for assigned groups", ["hours", "paycodes", "punches", "approve", "removeApproval", "timeoff", "schedule", "pending"]),
      profile("AP-ADMIN", "Time Administrator - Full", "All timecard functions and Sign Off", ["hours", "paycodes", "punches", "approve", "removeApproval", "signoff", "removeSignoff", "historical", "timeoff", "schedule", "pending", "lock"]),
      profile("AP-PAY", "Payroll Administrator", "Approvals, Sign Off and historical corrections", ["hours", "paycodes", "punches", "approve", "removeApproval", "signoff", "removeSignoff", "historical", "pending", "lock"]),
      profile("AP-SUPER", "Super User (EL_ALL)", "Everything", ["hours", "paycodes", "punches", "approve", "removeApproval", "signoff", "removeSignoff", "historical", "timeoff", "schedule", "pending", "lock"]),
    ];

    /* ---- schedules ---- */
    var shiftTemplates = [
      { id: "ST-OFFICE", name: "Office day 8:30-5:00", color: "#2f6fb0", tags: ["Day"], segments: [{ type: "Regular", day: 1, start: "08:30", endDay: 1, end: "12:00" }, { type: "Break", day: 1, start: "12:00", endDay: 1, end: "12:30" }, { type: "Regular", day: 1, start: "12:30", endDay: 1, end: "17:00" }], dept: "", job: "", loc: "01" },
      { id: "ST-FIELD", name: "Field day 7:00-3:30", color: "#2e8b57", tags: ["Day"], segments: [{ type: "Regular", day: 1, start: "07:00", endDay: 1, end: "11:30" }, { type: "Break", day: 1, start: "11:30", endDay: 1, end: "12:00" }, { type: "Regular", day: 1, start: "12:00", endDay: 1, end: "15:30" }], dept: "300", job: "", loc: "02" },
      { id: "ST-EVE", name: "Field evening 2:00-10:30 PM", color: "#7a4fb5", tags: ["Evening"], segments: [{ type: "Regular", day: 1, start: "14:00", endDay: 1, end: "18:00" }, { type: "Break", day: 1, start: "18:00", endDay: 1, end: "18:30" }, { type: "Regular", day: 1, start: "18:30", endDay: 1, end: "22:30" }], dept: "300", job: "", loc: "02" },
      { id: "ST-SUPPORT", name: "Support 9:00-5:30", color: "#c27a12", tags: ["Day"], segments: [{ type: "Regular", day: 1, start: "09:00", endDay: 1, end: "13:00" }, { type: "Break", day: 1, start: "13:00", endDay: 1, end: "13:30" }, { type: "Regular", day: 1, start: "13:30", endDay: 1, end: "17:30" }], dept: "500", job: "", loc: "01" },
      { id: "ST-CA", name: "California support 7:00-3:30", color: "#b5423f", tags: ["Day"], segments: [{ type: "Regular", day: 1, start: "07:00", endDay: 1, end: "11:00" }, { type: "Break", day: 1, start: "11:00", endDay: 1, end: "11:30" }, { type: "Regular", day: 1, start: "11:30", endDay: 1, end: "15:30" }], dept: "500", job: "", loc: "05" },
      { id: "ST-HALF", name: "Half day 10:00-2:00", color: "#6b7280", tags: ["Part time"], segments: [{ type: "Regular", day: 1, start: "10:00", endDay: 1, end: "14:00" }], dept: "400", job: "", loc: "04" },
      { id: "ST-SAT", name: "Weekend install 7:00-3:00", color: "#0e7490", tags: ["Weekend"], segments: [{ type: "Regular", day: 1, start: "07:00", endDay: 1, end: "15:00" }], dept: "300", job: "J-INST", loc: "03" },
    ];
    function stFor(emp) { return { u3: "ST-OFFICE", u6: "ST-OFFICE", u4: "ST-FIELD", u7: "ST-FIELD", u9: "ST-FIELD", u12: "ST-CA", u11: "ST-HALF" }[emp]; }
    var schedTemplates = [
      { id: "SCH-OFFICE", name: "Mon-Fri office", weeks: 1, pattern: [[null, "ST-OFFICE", "ST-OFFICE", "ST-OFFICE", "ST-OFFICE", "ST-OFFICE", null]] },
      { id: "SCH-FIELD", name: "Mon-Fri field day", weeks: 1, pattern: [[null, "ST-FIELD", "ST-FIELD", "ST-FIELD", "ST-FIELD", "ST-FIELD", null]] },
      { id: "SCH-FIELD2", name: "Field two-week rotation (evenings Tue/Thu in week 2)", weeks: 2, pattern: [[null, "ST-FIELD", "ST-FIELD", "ST-FIELD", "ST-FIELD", "ST-FIELD", null], [null, "ST-FIELD", "ST-EVE", "ST-FIELD", "ST-EVE", "ST-FIELD", null]] },
      { id: "SCH-SUPPORT", name: "Mon-Fri support", weeks: 1, pattern: [[null, "ST-SUPPORT", "ST-SUPPORT", "ST-SUPPORT", "ST-SUPPORT", "ST-SUPPORT", null]] },
    ];
    var shifts = [];
    function stObj(sid) { return TS.byId(shiftTemplates, sid); }
    function stBounds(st) { return { start: st.segments[0].start, end: st.segments[st.segments.length - 1].end }; }
    var schedFrom = D.addDays(curStart, -28);
    var schedTo = D.addDays(curStart, 41);
    var publishedThrough = D.addDays(curStart, 13);
    var eveDays = {};
    [9, 11, 23, 25, -5, -3].forEach(function (n) { eveDays["u9|" + D.addDays(curStart, n)] = true; }); // Tue/Thu evenings for Diego
    D.range(schedFrom, schedTo).forEach(function (date) {
      if (D.isWeekend(date)) return;
      people.forEach(function (p) {
        var sid = stFor(p.id);
        if (!sid) return;
        if (eveDays[p.id + "|" + date]) sid = "ST-EVE";
        var st = stObj(sid);
        var b = stBounds(st);
        shifts.push({ id: id("sh"), empId: p.id, date: date, start: b.start, end: b.end, templateId: sid, dept: p.deptCode, job: p.jobId, loc: p.locId, published: date <= publishedThrough, tags: [], breakMin: 30, note: "", color: st.color, initiatedBy: null });
      });
    });
    // Open shifts the field team can claim
    shifts.push({ id: id("sh"), empId: null, date: D.addDays(curStart, 6), start: "07:00", end: "15:00", templateId: "ST-SAT", dept: "300", job: "J-INST", loc: "03", published: true, tags: ["Weekend"], breakMin: 30, note: "Umbrella Clinic punch-list, Saturday", color: "#0e7490", initiatedBy: null });
    shifts.push({ id: id("sh"), empId: null, date: D.addDays(curStart, 13), start: "07:00", end: "15:00", templateId: "ST-SAT", dept: "300", job: "J-INST", loc: "03", published: true, tags: ["Weekend"], breakMin: 30, note: "Umbrella Clinic commissioning", color: "#0e7490", initiatedBy: null });

    /* ---- time pairs ---- */
    var pairs = [];
    var holidaySet = {};
    holidayCals[0].items.forEach(function (h) { holidaySet[h.date] = h.name; });
    var timeOffSeed = [];
    function req(empId, policy, code, from, to, status, note, extra) {
      var r = Object.assign({ id: id("to"), empId: empId, policyId: policy, payCode: code, from: from, to: to, hoursPerDay: 8, status: status, note: note || "", submittedAt: D.addDays(today, -6) + "T10:12", decidedBy: null, decidedAt: null, history: [], postedDates: [], approvedDates: null, negative: false, cancelledAt: null }, extra || {});
      timeOffSeed.push(r);
      return r;
    }
    var leaveDays = {};
    var rPriya = req("u3", "PTO-STD", "PTO", D.addDays(curStart, -9), D.addDays(curStart, -9), "Approved", "Long weekend", { decidedBy: "u2", decidedAt: D.addDays(curStart, -20) + "T09:30" });
    var rHana = req("u8", "SICK-ANN", "SICK", D.addDays(curStart, 3), D.addDays(curStart, 3), "Approved", "Flu", { decidedBy: "u5", decidedAt: D.addDays(curStart, 3) + "T08:15", submittedAt: D.addDays(curStart, 3) + "T07:40" });
    var rLena = req("u6", "PTO-STD", "PTO", D.addDays(curStart, 15), D.addDays(curStart, 16), "Approved", "Dentist and errands", { decidedBy: "u2", decidedAt: D.addDays(today, -3) + "T14:05" });
    var rAlex = req("u4", "PTO-STD", "PTO", D.addDays(curStart, 29), D.addDays(curStart, 33), "Approved", "Year-end holiday trip", { decidedBy: "u5", decidedAt: D.addDays(today, -5) + "T16:40" });
    var rMarcus = req("u7", "PTO-STD", "PTO", D.addDays(curStart, 24), D.addDays(curStart, 25), "Pending", "Family trip", { submittedAt: D.addDays(today, -1) + "T16:22" });
    [rPriya, rHana].forEach(function (r) { D.range(r.from, r.to).forEach(function (d) { leaveDays[r.empId + "|" + d] = r; }); });
    function addPair(empId, date, inHM, outHM, o) {
      o = o || {};
      var p = people.filter(function (x) { return x.id === empId; })[0];
      var outDate = o.outDate || date;
      var pr = { id: id("tp"), empId: empId, date: date, inAt: inHM ? date + "T" + inHM : null, outAt: outHM ? outDate + "T" + outHM : null, outType: o.outType || "", payCode: o.payCode || "REG", minutes: o.minutes || 0, kind: o.kind || "worked", dept: o.dept || p.deptCode, job: o.job || p.jobId, loc: o.loc || p.locId, rateMod: o.rateMod || "", shiftOvr: o.shiftOvr || "", source: o.source || "Time Clock", inClock: o.source === "Web" ? "WEB" : o.source === "Mobile" ? "MOBILE" : "CLK-HQ1", outClock: "", geo: o.geo || null, reason: o.reason || "", note: o.note || "", dirty: !!o.dirty, approved: null, reqId: o.reqId || "", attest: o.attest || null, gen: false, adj: null, createdBy: o.createdBy || empId, createdAt: date + "T" + (inHM || "08:00") };
      if (pr.inAt) pr.outClock = pr.source === "Web" ? "WEB" : pr.source === "Mobile" ? "MOBILE" : "CLK-HQ1";
      pairs.push(pr);
      return pr;
    }
    function dayPunches(p, date, startHM, endHM, o) {
      o = o || {};
      var lunch = o.lunch === undefined ? (rnd.chance(0.7) ? [rnd.pick([30, 30, 45]), rnd.pick(["11:30", "11:45", "12:00"])] : null) : o.lunch;
      var src = o.source || (p.id === "u12" ? "Web" : p.id === "u4" || p.id === "u7" ? (rnd.chance(0.5) ? "Mobile" : "Time Clock") : "Time Clock");
      var base = { source: src, geo: src === "Mobile" ? { name: "Within geofence", ok: true } : null };
      var out;
      if (lunch && !o.noLunch) {
        var ls = lunch[1];
        var le = D.fromMin(D.hm(ls) + lunch[0]);
        addPair(p.id, date, startHM, ls, Object.assign({ outType: "lunch" }, base));
        out = addPair(p.id, date, le, endHM, base);
      } else {
        out = addPair(p.id, date, startHM, endHM, Object.assign({ outType: o.noLunch ? "nolunch" : "" }, base));
      }
      return out;
    }
    function jit(hm, lo, hi) { return D.fromMin(D.hm(hm) + rnd.int(lo, hi)); }
    var histFrom = D.addDays(curStart, -28);
    var clockers = people.filter(function (p) { return p.entryType === "clocking"; });
    D.range(histFrom, today).forEach(function (date) {
      if (D.isWeekend(date)) return;
      var isToday = date === today;
      var hol = holidaySet[date];
      clockers.forEach(function (p) {
        if (hol || leaveDays[p.id + "|" + date]) return;
        if (isToday) return; // today is handled explicitly below
        var sh = shifts.filter(function (s) { return s.empId === p.id && s.date === date; })[0];
        if (!sh) return;
        var inHM = jit(sh.start, -6, 6);
        var outHM = jit(sh.end, -3, 14);
        var extra = {};
        if (p.id === "u7" && date >= D.addDays(curStart, -28) && D.diffDays(histFrom, date) % 14 < 9) outHM = jit(D.fromMin(D.hm(sh.end) + 120), 0, 25);
        dayPunches(p, date, inHM, outHM, extra);
      });
    });
    // Story: Marcus Nov 24 retro shortage: out recorded at 15:30 but he worked until 17:30 (closed period)
    var mar = pairs.filter(function (x) { return x.empId === "u7" && x.date === D.addDays(curStart, -5); });
    if (mar.length) { var lastM = mar[mar.length - 1]; lastM.outAt = lastM.date + "T15:30"; lastM.note = "Out punch missed at the Umbrella site gate"; }
    // Current-period stories (Mon Dec 7 .. Thu Dec 10 relative to curStart Sun Nov 29 => offsets +8..+11)
    var wk2 = function (n) { return D.addDays(curStart, n); };
    function drop(empId, date) { pairs = pairs.filter(function (x) { return !(x.empId === empId && x.date === date); }); }
    // Alex: late in Tue, left early Thu
    drop("u4", wk2(9)); dayPunches(people[3], wk2(9), "07:25", "15:40", { lunch: [30, "11:30"], source: "Mobile" });
    drop("u4", wk2(11)); dayPunches(people[3], wk2(11), "06:58", "14:45", { lunch: [30, "11:30"], source: "Time Clock" });
    // Marcus: no-lunch long Monday, open punch today
    drop("u7", wk2(8)); dayPunches(people[6], wk2(8), "06:30", "17:30", { noLunch: true, source: "Mobile" });
    // Diego: evening Tue, missed punch Wed
    drop("u9", wk2(9)); dayPunches(people[8], wk2(9), "14:02", "22:35", { lunch: [30, "18:00"] });
    drop("u9", wk2(10)); addPair("u9", wk2(10), "07:00", "11:30", { outType: "lunch" }); addPair("u9", wk2(10), "12:00", "", {});
    // Tessa (CA): 13h Tue, no meal Wed (penalty)
    drop("u12", wk2(9)); dayPunches(people[11], wk2(9), "07:00", "20:30", { lunch: [30, "12:00"], source: "Web" });
    drop("u12", wk2(10)); addPair("u12", wk2(10), "07:00", "13:30", { source: "Web" });
    // Today (Fri): Marcus in at 07:00 and still in; Priya in at 08:31; Lena in at 08:28
    drop("u7", today); addPair("u7", today, "07:00", "", { source: "Mobile", geo: { name: "Within geofence", ok: true } });
    ["u3", "u6"].forEach(function (u) { drop(u, today); addPair(u, today, jit("08:30", -2, 3), "", { source: "Web" }); });
    // Hours-based entries: Owen (exception hourly) and non-worked time
    pairs = pairs.filter(function (x) { return x.entryType !== "hours"; });
    function hoursEntry(empId, date, code, minutes, extra) {
      var pr = addPair(empId, date, "", "", Object.assign({ kind: "nonworked", payCode: code, minutes: minutes, source: "Web" }, extra || {}));
      pr.inAt = null; pr.outAt = null; pr.outClock = ""; pr.inClock = "";
      return pr;
    }
    // Owen: adjusts two days away from generated hours
    hoursEntry("u11", wk2(9), "REG", 330, { kind: "hours", note: "Longer review session" });
    hoursEntry("u11", wk2(10), "REG", 240, { kind: "hours" });
    hoursEntry("u11", D.addDays(curStart, -2), "REG", 300, { kind: "hours" });
    hoursEntry("u11", D.addDays(curStart, -4), "REG", 240, { kind: "hours" });
    // Time off posted as non-worked time
    function postPair(r, date) {
      var pr = hoursEntry(r.empId, date, r.payCode, r.hoursPerDay * 60, { reqId: r.id, source: "Time Off", createdBy: r.decidedBy || r.empId });
      r.postedDates.push(date);
      return pr;
    }
    postPair(rPriya, rPriya.from); postPair(rHana, rHana.from);
    // Hana: a mileage entry in the closed period
    var mile = hoursEntry("u8", D.addDays(curStart, -6), "MILE", 0, { kind: "supplemental", note: "Client site visit" });
    mile.units = 38;
    // Extra DT story for closed-period Tessa
    // Approvals for the closed periods and for some of the current timecards
    var tc = {};
    function key(e, p) { return e + "|" + p.id; }
    function approveRange(empId, period, byId, atStamp, throughDate) {
      pairs.forEach(function (x) { if (x.empId === empId && x.date >= period.start && x.date <= (throughDate || period.end)) x.approved = { by: byId, at: atStamp }; });
    }
    var empAll = people.map(function (p) { return p.id; });
    [periods[0], periods[1]].forEach(function (pp, pi) {
      empAll.forEach(function (eid) {
        var p = people.filter(function (x) { return x.id === eid; })[0];
        var sup = p.supervisorId || "u1";
        var empAt = D.addDays(pp.end, 1) + "T08:" + (10 + (eid.length * 3) % 40);
        var mgrAt = D.addDays(pp.end, 2) + "T10:" + (10 + (eid.length * 7) % 40);
        tc[key(eid, pp)] = { empApproval: { at: empAt, by: eid, onBehalf: false }, signedOff: pi === 0 ? { at: D.addDays(pp.end, 4) + "T11:30", by: "u13" } : { at: D.addDays(pp.end, 4) + "T11:35", by: "u13" }, locked: false };
        approveRange(eid, pp, sup, mgrAt);
      });
    });
    // Current period approvals: Hana fully approved, Priya employee-approved only, Tessa employee-approved only, Lena fully approved
    var sat = D.addDays(today, 0);
    tc[key("u8", cur)] = { empApproval: { at: D.addDays(today, -1) + "T16:30", by: "u8", onBehalf: false }, signedOff: null, locked: false };
    approveRange("u8", cur, "u5", D.addDays(today, -1) + "T17:10");
    tc[key("u3", cur)] = { empApproval: { at: D.addDays(today, -1) + "T17:02", by: "u3", onBehalf: false }, signedOff: null, locked: false };
    tc[key("u12", cur)] = { empApproval: { at: D.addDays(today, -1) + "T17:40", by: "u12", onBehalf: false }, signedOff: null, locked: false };
    tc[key("u6", cur)] = { empApproval: { at: D.addDays(today, -1) + "T17:10", by: "u6", onBehalf: false }, signedOff: null, locked: false };
    approveRange("u6", cur, "u2", D.addDays(today, -1) + "T18:00", D.addDays(today, -1));
    // Lena is still clocked in today, so her approval would be blocked: remove approval to keep story consistent
    delete tc[key("u6", cur)];
    pairs.forEach(function (x) { if (x.empId === "u6" && x.date >= cur.start) x.approved = null; });
    tc[key("u6", cur)] = { empApproval: { at: D.addDays(today, -1) + "T17:10", by: "u6", onBehalf: false }, signedOff: null, locked: false };
    pairs.forEach(function (x) { if (x.empId === "u6" && x.date >= cur.start && x.date < today) x.approved = { by: "u2", at: D.addDays(today, -1) + "T18:00" }; });
    // Mark the pair Jordan edited as unprocessed to show the status icon (Owen, hours-based)
    var owenPair = pairs.filter(function (x) { return x.empId === "u11" && x.date === wk2(10); })[0];
    if (owenPair) { owenPair.dirty = true; owenPair.reason = "ER-04"; }

    /* ---- punch log / audit ---- */
    var audit = [];
    var punchLog = [];
    pairs.forEach(function (x) {
      if (x.inAt) punchLog.push({ id: id("pl"), empId: x.empId, at: x.inAt, code: "IN", source: x.source, clock: x.inClock, dept: x.dept, ip: x.source === "Web" ? "203.0.113.24" : "", geo: x.geo ? x.geo.name : "", pairId: x.id });
      if (x.outAt) punchLog.push({ id: id("pl"), empId: x.empId, at: x.outAt, code: x.outType === "lunch" ? "MEAL START" : "OUT", source: x.source, clock: x.outClock, dept: x.dept, ip: x.source === "Web" ? "203.0.113.24" : "", geo: x.geo ? x.geo.name : "", pairId: x.id });
    });
    audit.push({ id: id("au"), at: wk2(10) + "T13:12", by: "u2", kind: "edit", empId: "u11", date: wk2(10), field: "Hours", old: "3:30", nw: "4:00", reason: "Employee Request", text: "Time pair edited" });
    audit.push({ id: id("au"), at: D.addDays(prev.end, 2) + "T10:20", by: "u5", kind: "edit", empId: "u9", date: D.addDays(prev.start, 4), field: "Time Out", old: "16:10", nw: "15:40", reason: "Time Clock Error", text: "Time pair edited" });
    audit.push({ id: id("au"), at: D.addDays(prev.end, 2) + "T10:42", by: "u5", kind: "edit", empId: "u4", date: D.addDays(prev.start, 8), field: "Time In", old: "07:20", nw: "07:00", reason: "Forgot to Clock In", text: "Time pair edited" });
    audit.sort(function (a, b) { return a.at < b.at ? 1 : -1; });

    /* ---- payroll history ---- */
    var batches = [];
    var cycles = [];
    [periods[0], periods[1]].forEach(function (pp, i) {
      var bid = "PR-" + pp.end.slice(0, 4) + "-" + (22 + i);
      batches.push({ id: bid, periodId: pp.id, createdAt: D.addDays(pp.end, 3) + "T09:45", by: "u13", fileName: "EPI" + pp.end.replace(/-/g, "") + "_PR" + (22 + i) + ".csv", rows: 0, hours: 0, status: "Processed", projected: false, kind: "Regular" });
      cycles.push({ id: "PC-" + bid, periodId: pp.id, batchId: bid, step: "Processed", inspected: true, previews: 2, processedAt: D.addDays(pp.end, 5) + "T14:00", processedBy: "u13", startedAt: D.addDays(pp.end, 4) + "T08:30" });
    });
    var notifications = [
      { id: id("nt"), toId: "u10", at: D.addDays(today, -2) + "T11:05", kind: "Payroll", title: "Marcus Webb reported missing hours in a closed period", body: "Tue " + D.fmt(D.addDays(curStart, -5), "MMM D") + ": out punch was recorded at 3:30 PM but he worked until 5:30 PM (2.00 hours). The pay period is closed. Enter a payroll adjustment.", link: "/time/individual?emp=u7&period=" + prev.id, read: false },
      { id: id("nt"), toId: "u13", at: D.addDays(today, -2) + "T11:05", kind: "Payroll", title: "Marcus Webb reported missing hours in a closed period", body: "Tue " + D.fmt(D.addDays(curStart, -5), "MMM D") + ": 2.00 hours short. Payroll adjustment candidate.", link: "/time/individual?emp=u7&period=" + prev.id, read: false },
      { id: id("nt"), toId: "u5", at: D.addDays(today, -1) + "T17:41", kind: "Timecard", title: "Tessa Nguyen approved her timecard", body: "Timecard for " + D.fmt(cur.start, "MMM D") + " - " + D.fmt(cur.end, "MMM D") + " is waiting for your approval.", link: "/team/totals", read: false },
    ];
    var attNotes = [{ id: id("an"), empId: "u4", type: "Late Arrival", date: D.addDays(today, -3), expected: "07:00", reason: "Traffic on I-35", conf: "ATT-" + D.addDays(today, -3).replace(/-/g, "") + "-0007", at: D.addDays(today, -3) + "T06:41", read: true, readBy: "u5" }];
    var holidaysFlat = holidayCals[0].items;

    var st = {
      company: base.company, today: today, seq: 0, rev: 1,
      session: { userId: "u4", role: "Employee" },
      people: people, users: users, securityGroups: securityGroups, accessProfiles: accessProfiles, acpKeys: acpKeys,
      laborCats: { depts: depts, jobs: jobs, locs: locs },
      payCodes: payCodes(), punchRounds: punchRounds(), mealRules: mealRules, overtimes: overtimes, zones: zones, workRules: workRules, payClasses: payClasses, holidayCals: holidayCals,
      deviations: [{ id: "DV-LATE", name: "Late in (5 minutes grace)", type: "Late In", graceMin: 5, payCode: "REG" }, { id: "DV-EARLY", name: "Early out (5 minutes grace)", type: "Early Out", graceMin: 5, payCode: "REG" }],
      attestTemplates: [{ id: "AT-MEAL", name: "Meal break attestation", question: "Did you take your meal break of at least 30 minutes, free of work duties?", type: "Yes / No", event: "Return from meal", penaltyOnNo: true, active: true }],
      timeOffPolicies: timeOffPolicies, timeOffReq: timeOffSeed, accrualAdj: [], accrualBase: {},
      periods: periods, pairs: pairs, tcState: tc, dayAppr: {}, exceptionRes: {}, audit: audit, pendingChanges: [], punchLog: punchLog,
      shifts: shifts, shiftTemplates: shiftTemplates, schedTemplates: schedTemplates, swaps: [], shiftRequests: [], predictiveTags: [],
      predictive: { enabled: true, noticeDays: 14, criteria: ["Shift Added", "Shift Deleted", "Shift Extended", "Shift Shortened", "Shift Moved"], bonusKind: "Fixed", bonusHours: 1, bonusPct: 0, wageRate: "% of regular rate", excludeSelfService: true, effFrom: "2026-01-01", payCode: "PRED" },
      attendance: { programs: [{ id: "ATT-STD", name: "Standard attendance program", codes: [{ code: "Late Arrival", points: 0.5 }, { code: "Absence", points: 1 }, { code: "Early Out", points: 0.25 }, { code: "Late In", points: 0.5 }, { code: "Missed Shift", points: 1 }], levels: [{ at: 3, name: "Level 1 - Verbal warning" }, { at: 5, name: "Level 2 - Written warning" }, { at: 7, name: "Level 3 - Final warning" }] }], notes: attNotes, excused: {}, actions: [] },
      devices: [
        { id: "CLK-HQ1", name: "HQ Lobby ADP 700", model: "ADP 700 Timeclock", location: "01", conn: "Cloud Connect", serial: "700-5521", status: "Online", lastSync: today + "T08:55", firmware: "4.2.1", doublePunchMin: 1, biometrics: false, methods: ["Badge", "PIN"], functionKeys: ["Transfer", "Lunch", "Tips", "Last Punch"] },
        { id: "CLK-ACM1", name: "Acme Site ADP 300", model: "ADP 300 Timeclock", location: "02", conn: "Direct", serial: "300-8812", status: "Online", lastSync: today + "T08:40", firmware: "3.9.4", doublePunchMin: 1, biometrics: false, methods: ["Badge", "PIN"], functionKeys: ["Transfer", "Lunch"] },
        { id: "KIOSK-1", name: "Time Kiosk (HQ tablet)", model: "ADP Time Kiosk app", location: "01", conn: "Wi-Fi", serial: "iPad-KSK-01", status: "Online", lastSync: today + "T08:58", firmware: "5.1.0", doublePunchMin: 1, biometrics: true, methods: ["Badge", "PIN", "Face", "QR", "Finger"], functionKeys: [] },
      ],
      locationSettings: { mobileMode: "Require location within geofence", allowDenied: false, ipRestrict: true, ipRanges: [{ id: "ip1", label: "HQ network", cidr: "203.0.113.0/24" }, { id: "ip2", label: "Acme site network", cidr: "198.51.100.0/24" }], remoteExempt: true, webPunch: true, mobilePunch: true, phonePunch: true, kioskIdleSec: 30 },
      notifications: notifications, emails: [], notifRules: [
        { id: "NR-PFP", name: "Prepare for Payroll reminder", audience: "Practitioner", daysBefore: 1, email: true, home: true, enabled: true },
        { id: "NR-EMP", name: "Employee timecard approval reminder", audience: "Employee", daysBefore: 1, email: true, home: true, enabled: true },
        { id: "NR-MGR", name: "Manager approval reminder", audience: "Manager", daysBefore: 0, email: true, home: true, enabled: true },
        { id: "NR-TOR", name: "Time off request to manager", audience: "Manager", daysBefore: 0, email: true, home: true, enabled: true },
        { id: "NR-TOD", name: "Time off decision to employee", audience: "Employee", daysBefore: 0, email: true, home: true, enabled: true },
        { id: "NR-ATT", name: "Attendance notification to manager", audience: "Manager", daysBefore: 0, email: false, home: true, enabled: true },
        { id: "NR-OT", name: "Approaching weekly overtime (36:00)", audience: "Manager", daysBefore: 0, email: false, home: true, enabled: true },
      ], remindersSent: {},
      payroll: { batches: batches, cycles: cycles, reconciliations: [], adjustments: [], projectedEnabled: false },
      editReasons: [["ER-01", "Missed Punch"], ["ER-02", "Forgot to Clock Out"], ["ER-03", "Forgot to Clock In"], ["ER-04", "Employee Request"], ["ER-05", "Time Clock Error"], ["ER-06", "Schedule Change"], ["ER-07", "Meal Correction"], ["ER-08", "Manager Correction"], ["ER-09", "Transfer Correction"], ["ER-10", "Payroll Adjustment"], ["ER-11", "Other"]].map(function (r) { return { id: r[0], name: r[1], active: true }; }),
      defaultEditReason: "ER-08",
      systemOptions: { includeFuture: true, balanceFields: ["Carry Over", "Earned/Adjusted", "Taken", "Scheduled", "Future Projections", "Balance"], language: "en-US", autoStateOT: true, breakPolicy: "unpaid", postingNoticeHours: 24, plusScheduling: true },
      scheduleFeedStub: [
        { key: "WFM-1001", empId: "u4", date: D.addDays(curStart, 8), start: "09:00", end: "17:00", dept: "200", job: "J-ENG", loc: "01", breakMin: 30, breakPaid: false, lateChange: true },
        { key: "WFM-1002", empId: "u7", date: D.addDays(curStart, 9), start: "07:00", end: "15:30", dept: "300", job: "J-INST", loc: "03", breakMin: 30, breakPaid: true, lateChange: false },
      ],
      holidays: holidaysFlat, prefs: {}, savedReports: ["rpt-timecard-exception", "rpt-payroll-summary"], reportRuns: [], emailsSeen: 0, kioskQueue: [], phoneLog: [], mobile: {}, auditMeta: {},
      reconcileSeed: null, seedDate: today, lastEvents: [],
    };
    // Fill batch row counts from the engine is not possible before the engine loads; finalised in ADP.finalizeSeed.
    return st;
  };
})(typeof window !== "undefined" ? window : globalThis);
