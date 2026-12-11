/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: store, session, permissions and the employee / supervisor timecard actions (punch, edit, approve,
 * exceptions, time off, pending changes). Every action checks permission and period state itself; the UI only reflects it. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = (ADP.act = {});
  ADP.store = TS.store.create("adp", ADP.seed, { version: 3 });
  ADP.st = function () { return ADP.store.get(); };
  function S() { return ADP.st(); }
  function now() { return TS.clock.isoMin(); }
  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }
  A.fail = fail; A.ok = ok;
  function mut(fn) { ADP.store.set(function (s) { s.rev += 1; fn(s); }); }
  A.mut = mut;
  function nid(p) { var s = S(); s.seq = (s.seq || 0) + 1; return p + "_" + s.seq + "_" + Math.random().toString(36).slice(2, 5); }
  A.nid = nid;

  /* ---------------- session and permissions ---------------- */
  ADP.me = function () { return E.person(S().session.userId); };
  ADP.role = function () { return S().session.role; };
  ADP.user = function () { return S().users[S().session.userId]; };
  var BASE = {
    Employee: ["clock", "self", "timeoff.request", "schedule.view"],
    Manager: ["team.view", "team.edit", "team.approve", "timeoff.approve", "schedule.manage", "pending.approve", "reports.run", "attendance.manage"],
    limited: ["team.view", "team.edit", "reports.run", "users.manage", "devices.manage"],
    admin: ["team.view", "team.edit", "team.approve", "timeoff.approve", "schedule.manage", "pending.approve", "reports.run", "attendance.manage", "users.manage", "devices.manage", "setup.manage", "prepare.payroll", "lock", "signoff", "accrual.adjust", "security.manage", "adjust.payroll"],
    payroll: ["team.view", "team.edit", "team.approve", "reports.run", "prepare.payroll", "payroll.cycle", "period.move", "adjust.payroll", "lockedAccess.grant", "signoff", "lock", "pending.approve", "users.manage"],
    super: ["team.view", "team.edit", "team.approve", "timeoff.approve", "schedule.manage", "pending.approve", "reports.run", "attendance.manage", "users.manage", "devices.manage", "setup.manage", "prepare.payroll", "lock", "signoff", "accrual.adjust", "security.manage", "payroll.cycle", "period.move", "adjust.payroll", "lockedAccess.grant"],
  };
  var ACP_FOR = { "team.edit": "hours", "team.approve": "approve", signoff: "signoff", lock: "lock", "timeoff.approve": "timeoff", "schedule.manage": "schedule", "pending.approve": "pending" };
  A.caps = function (uid, role) {
    var s = S();
    var u = s.users[uid || s.session.userId];
    var r = role || s.session.role;
    var list = BASE.Employee.slice();
    if (!u || u.accessRoles.indexOf(r) === -1) return list;
    if (r === "Manager" && u.isSupervisor) list = list.concat(BASE.Manager);
    if (r === "Practitioner" && u.practitioner) list = list.concat(BASE[u.practitioner]);
    return list;
  };
  A.can = function (cap, uid, role) {
    var s = S();
    var id = uid || s.session.userId;
    var has = A.caps(id, role).indexOf(cap) !== -1;
    if (!has) return false;
    var key = ACP_FOR[cap];
    var prof = TS.byId(s.accessProfiles, s.users[id].profileId);
    if (key && prof && prof.acp[key] === "None") return false;
    return true;
  };
  A.acp = function (key, uid) {
    var s = S();
    var u = s.users[uid || s.session.userId];
    var prof = TS.byId(s.accessProfiles, u.profileId);
    return prof ? prof.acp[key] || "None" : "None";
  };
  A.canSeeEmp = function (empId, uid, role) {
    var s = S();
    var r = role || s.session.role;
    var id = uid || s.session.userId;
    if (empId === id) return true;
    return E.visibleEmps(id, r).indexOf(empId) !== -1;
  };
  A.setPersona = function (uid) {
    mut(function (s) {
      s.session.userId = uid;
      var u = s.users[uid];
      s.session.role = u.practitioner ? "Practitioner" : u.isSupervisor ? "Manager" : "Employee";
    });
  };
  A.setRole = function (role) {
    var u = ADP.user();
    if (u.accessRoles.indexOf(role) === -1) return fail("You do not have access to the " + role + " role.");
    mut(function (s) { s.session.role = role; });
    return ok();
  };

  /* ---------------- audit, notifications, email ---------------- */
  function audit(kind, o) {
    var s = S();
    var by = (o && o.by) || s.session.userId;
    s.audit.unshift(Object.assign({ id: nid("au"), at: now(), by: by, kind: kind, empId: "", date: "", field: "", old: "", nw: "", reason: "", text: "" }, o || {}));
  }
  A.auditLog = audit;
  function notify(toIds, kind, title, body, link) {
    var s = S();
    TS.uniq([].concat(toIds)).filter(Boolean).forEach(function (id) { s.notifications.unshift({ id: nid("nt"), toId: id, at: now(), kind: kind, title: title, body: body, link: link || "", read: false }); });
  }
  A.notify = notify;
  function email(toId, subject, body, ruleId) {
    var s = S();
    var rule = ruleId ? TS.byId(s.notifRules, ruleId) : null;
    if (rule && !rule.enabled) return;
    if (rule && !rule.email) return;
    var p = E.person(toId);
    if (!p) return;
    s.emails.unshift({ id: nid("em"), to: p.email, toName: p.name, subject: subject, body: body, at: now(), read: false });
  }
  A.email = email;
  function supervisorsOf(empId) {
    var s = S();
    var p = E.person(empId);
    var ids = [];
    Object.keys(s.users).forEach(function (uid) { var u = s.users[uid]; if (u.isSupervisor && u.groups.indexOf(p.sgId) !== -1 && uid !== empId) ids.push(uid); });
    var sup = (E.sg(p.sgId) || {}).supervisorIds || [];
    var pri = sup.filter(function (x) { return x !== empId; });
    return pri.length ? pri : ids.slice(0, 1);
  }
  A.supervisorsOf = supervisorsOf;
  function practitioners() { var s = S(); return Object.keys(s.users).filter(function (u) { return s.users[u].practitioner; }); }

  /* ---------------- editability gates ---------------- */
  A.tcGate = function (empId, pid, who) {
    var s = S();
    var per = E.period(pid);
    var me = who || s.session.userId;
    var role = s.session.role;
    if (!per) return fail("Pay period not found.");
    if (per.status === "Closed") return fail("This pay period is closed. Timecards in a closed pay period cannot be edited. Ask a payroll administrator to enter a payroll adjustment.", { code: "closed" });
    if (per.status === "Move Pending") return fail("The pay period is being moved to the next period. Try again in a moment.", { code: "closed" });
    var open = E.openPeriods();
    if (open.indexOf(per) > 1) return fail("Timecards can only be edited in the current or next pay period.", { code: "window" });
    var u = s.users[me];
    var isPract = role === "Practitioner" && !!u.practitioner;
    if (per.status === "Locked" && !(per.lockedAccess.indexOf(me) !== -1 || (isPract && (u.practitioner === "super")))) return fail("This pay cycle is locked for payroll. Only users granted access to locked pay cycles can edit it.", { code: "locked" });
    var ts = E.tcState(empId, pid);
    if (ts.signedOff) return fail("This timecard has been signed off. Remove the sign-off before making changes.", { code: "signoff" });
    if (ts.locked) return fail("This timecard is locked. A practitioner must unlock it before it can be changed.", { code: "tclock" });
    if (per.signOffPrep && !isPract) return fail("Sign-off preparation is active for this pay period. Employees and managers cannot make changes.", { code: "prep" });
    return ok();
  };
  function clearApprovals(empId, pid, why) {
    var s = S();
    var per = E.period(pid);
    var had = false;
    var ts = s.tcState[empId + "|" + pid];
    if (ts && ts.empApproval) { ts.empApproval = null; had = true; }
    s.pairs.forEach(function (x) { if (x.empId === empId && x.date >= per.start && x.date <= per.end && x.approved) { x.approved = null; x.approvalChain = null; had = true; } });
    Object.keys(s.dayAppr).forEach(function (k) { if (k.indexOf(empId + "|") === 0 && k.slice(empId.length + 1) >= per.start && k.slice(empId.length + 1) <= per.end) { delete s.dayAppr[k]; had = true; } });
    if (had) {
      audit("approval", { empId: empId, text: "Employee and manager approvals removed: " + (why || "timecard changed") });
      notify([empId].concat(supervisorsOf(empId)), "Timecard", "Approvals were cleared on " + E.name(empId) + "'s timecard", "The timecard was changed after approval. Both the employee and the manager must approve again.", "/time/timecard?emp=" + empId);
    }
    return had;
  }
  function tcOf(empId, pid) { return E.timecard(empId, pid); }
  function ensureTs(empId, pid) { var s = S(); var k = empId + "|" + pid; if (!s.tcState[k]) s.tcState[k] = { empApproval: null, signedOff: null, locked: false }; return s.tcState[k]; }

  /* ---------------- punching ---------------- */
  function inFence(fix, p) {
    var locs = S().laborCats.locs.filter(function (l) { return l.active && l.lat != null; });
    var best = null;
    locs.forEach(function (l) {
      var d = TS.geo.distance(fix.lat, fix.lng, l.lat, l.lng);
      if (!best || d < best.d) best = { loc: l, d: d };
    });
    var inside = locs.filter(function (l) { return TS.geo.distance(fix.lat, fix.lng, l.lat, l.lng) <= l.radius; })[0];
    return { inside: inside || null, nearest: best };
  }
  A.punchPolicy = function (empId, source, o) {
    var s = S();
    var ls = s.locationSettings;
    var p = E.person(empId);
    o = o || {};
    if (source === "Web") {
      if (!ls.webPunch) return fail("Web clocking is turned off for your company.");
      var geoId = TS.geo.choice();
      var ip = ADP.PHONE_IPS[geoId] || "192.0.2.1";
      if (ls.ipRestrict && !ADP.OFFICE_IP_NETS[geoId] && !(p.remote && ls.remoteExempt)) return fail("Your IP address (" + ip + ") is not on the list of approved addresses for clocking in from the web. Clock in from an approved network or use the mobile app at a work location.", { code: "ip", ip: ip });
      return ok({ ip: ip, geo: { name: TS.geo.current().name, ok: true } });
    }
    if (source === "Mobile") {
      if (!ls.mobilePunch) return fail("Mobile clocking is turned off for your company.");
      var fix = TS.geo.current();
      if (ls.mobileMode === "Off") return ok({ geo: { name: "Location not captured", ok: true } });
      if (fix.permission === "denied") {
        if (ls.mobileMode === "Require location within geofence" && !ls.allowDenied) return fail("Location permission is denied. Turn on location services for the ADP Mobile app to clock in.", { code: "geo" });
        return ok({ geo: { name: "Location unavailable", ok: false } });
      }
      var f = inFence(fix, p);
      if (ls.mobileMode === "Require location within geofence" && !f.inside) return fail("You are outside the permitted work locations. The nearest is " + f.nearest.loc.name + ", " + f.nearest.d + " m away.", { code: "geo" });
      return ok({ geo: { name: f.inside ? f.inside.name : "Outside work locations (" + fix.name + ")", ok: !!f.inside, lat: fix.lat, lng: fix.lng } });
    }
    if (source === "Phone" && !ls.phonePunch) return fail("Phone clocking is turned off for your company.");
    return ok({ geo: null });
  };
  function doublePunch(empId, source, clockId) {
    var s = S();
    if (["Time Clock", "Kiosk", "Phone"].indexOf(source) === -1) return null;
    var dev = TS.byId(s.devices, clockId) || { doublePunchMin: 1 };
    var last = s.punchLog.filter(function (x) { return x.empId === empId && ["Time Clock", "Kiosk", "Phone"].indexOf(x.source) !== -1; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; })[0];
    if (last && E.abs(now()) - E.abs(last.at) < (dev.doublePunchMin || 1)) return fail("Double punch prevented. Your last punch was at " + D.fmtTime(last.at) + ". Wait " + dev.doublePunchMin + " minute before punching again.", { code: "double" });
    return null;
  }
  function log(empId, at, code, source, clock, dept, pairId, extra) {
    S().punchLog.push(Object.assign({ id: nid("pl"), empId: empId, at: at, code: code, source: source, clock: clock || "", dept: dept || "", ip: "", geo: "", pairId: pairId || "" }, extra || {}));
  }
  A.attestNeeded = function (empId, type) {
    var s = S();
    var p = E.person(empId);
    var wr = E.wr(E.cls(p));
    var tpl = wr.attestId ? TS.byId(s.attestTemplates, wr.attestId) : null;
    var meal = TS.byId(s.mealRules, wr.mealRuleId);
    if (!tpl || !tpl.active || !meal || !meal.attest) return null;
    var today = TS.clock.today();
    var day = E.pairsIn(empId, today, today).filter(function (x) { return x.inAt; });
    var last = day.sort(function (a, b) { return a.inAt < b.inAt ? 1 : -1; })[0];
    if (type === "mealEnd" || (type === "in" && last && last.outType === "lunch")) return { event: "Return from meal", question: tpl.question };
    if (type === "out") {
      var tc = E.timecard(empId, E.periodOf(today).id);
      var d = tc.dayMap[today];
      var worked = d ? d.worked : 0;
      var pl = day.some(function (x) { return x.outType === "lunch"; });
      if (!pl && worked >= (meal.penaltyAfterHrs || 5) * 60 - 1) return { event: "Clock out", question: "You worked more than " + (meal.penaltyAfterHrs || 5) + " hours today without a recorded meal break. Did you take a meal break of at least " + (meal.minMeal || 30) + " minutes?" };
    }
    return null;
  };
  /** type: in | out | mealStart | mealEnd | transfer. o: {source, clockId, attest:{answer}, labor:{dept,job,loc}, noLunch} */
  A.punch = function (empId, type, o) {
    o = o || {};
    var s = S();
    var p = E.person(empId);
    var source = o.source || "Web";
    if (!p) return fail("Employee not found.");
    if (["Web", "Mobile"].indexOf(source) !== -1 && s.session.userId !== empId) return fail("You can only record your own punches.");
    if (p.entryType !== "clocking" && p.entryType !== "time") return fail(p.entryType === "view" ? "You are a View Only employee. Your time is not recorded here." : "Your time entry type is " + (ADP.ENTRY_TYPES.filter(function (e) { return e.v === p.entryType; })[0] || {}).l + ". You are not required to clock in or out.", { code: "notclocking" });
    var dp = doublePunch(empId, source, o.clockId);
    if (dp) return dp;
    var pol = A.punchPolicy(empId, source, o);
    if (!pol.ok) return pol;
    var today = TS.clock.today();
    var per = E.periodOf(today);
    if (!per) return fail("No open pay period covers today.");
    var gate = A.tcGate(empId, per.id, empId);
    if (!gate.ok) return gate;
    var st = E.status(empId, per.id);
    if (st.empApproved || st.approvedItems > 0) return fail("You cannot make changes in an approved time frame. Remove your timecard approval (Time > Timecard), then try again.", { code: "approved" });
    var open = E.openPair(empId);
    var t = now();
    var clockLabel = o.clockId || (source === "Web" ? "WEB" : source === "Mobile" ? "MOBILE" : "");
    var labor = Object.assign({ dept: p.deptCode, job: p.jobId, loc: p.locId }, o.labor || {});
    var attest = null;
    function needAttest(ty) {
      if (o.attest !== undefined) return null;
      var n = A.attestNeeded(empId, ty);
      return n ? fail("Attestation required.", { needAttest: n }) : null;
    }
    var res;
    if (type === "in" || type === "mealEnd") {
      if (open) return fail("You are already clocked in since " + D.fmtTime(open.inAt) + ".");
      var lastP = E.pairsIn(empId, today, today).filter(function (x) { return x.outAt; }).sort(function (a, b) { return a.outAt < b.outAt ? 1 : -1; })[0];
      if (type === "mealEnd" && !(lastP && lastP.outType === "lunch")) return fail("No meal break is in progress.");
      var na = needAttest(type);
      if (na) return na;
      if (o.attest) attest = [{ event: "Return from meal", question: o.attest.question || "", answer: o.attest.answer, at: t }];
      var pr = { id: nid("tp"), empId: empId, date: today, inAt: t, outAt: null, outType: "", payCode: "REG", minutes: 0, kind: "worked", dept: labor.dept, job: labor.job, loc: labor.loc, rateMod: "", shiftOvr: "", source: source, inClock: clockLabel, outClock: "", geo: pol.geo || null, reason: "", note: "", dirty: false, approved: null, reqId: "", attest: attest, gen: false, adj: null, createdBy: empId, createdAt: t };
      mut(function (st2) {
        st2.pairs.push(pr);
        log(empId, t, type === "mealEnd" || (lastP && lastP.outType === "lunch") ? "MEAL END" : "IN", source, clockLabel, labor.dept, pr.id, { ip: pol.ip || "", geo: pol.geo ? pol.geo.name : "" });
      });
      res = ok({ pair: pr, message: "Clocked in at " + D.fmtTime(t) + "." });
    } else if (type === "out" || type === "mealStart") {
      if (!open) return fail("You are not clocked in.");
      if (type === "out") {
        var na2 = needAttest("out");
        if (na2) return na2;
        if (o.attest) attest = [{ event: "Clock out", question: o.attest.question || "", answer: o.attest.answer, at: t }];
      }
      mut(function (st2) {
        var pp = TS.byId(st2.pairs, open.id);
        pp.outAt = t < pp.inAt ? pp.inAt : t;
        pp.outClock = clockLabel;
        pp.outType = type === "mealStart" ? "lunch" : o.noLunch ? "nolunch" : "";
        if (attest) pp.attest = (pp.attest || []).concat(attest);
        if (pol.geo && !pp.geo) pp.geo = pol.geo;
        log(empId, t, type === "mealStart" ? "MEAL START" : "OUT", source, clockLabel, pp.dept, pp.id, { ip: pol.ip || "", geo: pol.geo ? pol.geo.name : "" });
      });
      res = ok({ pair: open, message: type === "mealStart" ? "Meal started at " + D.fmtTime(t) + "." : "Clocked out at " + D.fmtTime(t) + "." });
    } else if (type === "transfer") {
      if (!open) return fail("You must be clocked in to change work.");
      if (open.dept === labor.dept && open.job === labor.job && open.loc === labor.loc) return fail("Choose a different department, job or location to transfer to.");
      var pr2 = { id: nid("tp"), empId: empId, date: today, inAt: t, outAt: null, outType: "", payCode: "REG", minutes: 0, kind: "worked", dept: labor.dept, job: labor.job, loc: labor.loc, rateMod: "", shiftOvr: "", source: source, inClock: clockLabel, outClock: "", geo: pol.geo || null, reason: "", note: "Transfer", dirty: false, approved: null, reqId: "", attest: null, gen: false, adj: null, createdBy: empId, createdAt: t };
      mut(function (st2) {
        var pp = TS.byId(st2.pairs, open.id);
        pp.outAt = t < pp.inAt ? pp.inAt : t; pp.outClock = clockLabel;
        st2.pairs.push(pr2);
        log(empId, t, "TRANSFER", source, clockLabel, labor.dept, pr2.id, { ip: pol.ip || "", geo: pol.geo ? pol.geo.name : "" });
      });
      res = ok({ pair: pr2, message: "Transferred to " + E.dept(labor.dept) + " at " + D.fmtTime(t) + "." });
    } else return fail("Unknown punch type.");
    return res;
  };

  /* ---------------- timecard editing ---------------- */
  var FIELD_LABEL = { inT: "Time In", outT: "Time Out", outType: "Out Type", payCode: "Pay Code", minutes: "Hours", dept: "Department", job: "Job", loc: "Location", rateMod: "Rate Modifier", shiftOvr: "Shift Override", note: "Comment", units: "Units" };
  function pairView(x) {
    return { inT: x.inAt ? D.time(x.inAt) : "", outT: x.outAt ? D.time(x.outAt) : "", outType: x.outType || "", payCode: x.payCode, minutes: x.minutes || 0, dept: x.dept, job: x.job, loc: x.loc, rateMod: x.rateMod || "", shiftOvr: x.shiftOvr || "", note: x.note || "", units: x.units || 0 };
  }
  function show(f, v) {
    if (f === "minutes") return v ? TS.dur.hm(v) : "";
    if (f === "outType") return (ADP.OUT_TYPES.filter(function (o) { return o.v === v; })[0] || { l: v }).l;
    if (f === "dept") return E.dept(v);
    if (f === "job") return E.job(v);
    if (f === "loc") return E.loc(v);
    return v == null ? "" : String(v);
  }
  /** rows: [{id, date, inT, outT, outType, payCode, minutes, units, dept, job, loc, rateMod, shiftOvr, note, reason}] ; deletes: [{id, reason}] */
  A.saveTimecard = function (empId, pid, edits, opts) {
    opts = opts || {};
    var s = S();
    var me = s.session.userId;
    var role = s.session.role;
    var per = E.period(pid);
    var self = empId === me;
    var p = E.person(empId);
    var g = A.tcGate(empId, pid);
    if (!g.ok) return g;
    if (!self || role !== "Employee") {
      if (!A.can("team.edit") || !A.canSeeEmp(empId)) return fail("You do not have access to edit this employee's timecard.");
    } else if (!E.cls(p).empEditPunches && edits.rows.some(function (r) { return r.inT || r.outT; }) && p.entryType === "clocking") return fail("Your company does not allow employees to add or edit clock punches. Ask your manager to correct the time or send a correction request.", { code: "nopunchedit" });
    var errors = [];
    var rows = edits.rows || [];
    var dels = edits.deletes || [];
    var existing = E.empPairs(empId).filter(function (x) { return x.date >= per.start && x.date <= per.end && !x.adj; });
    var plan = [];
    var cdMap = {};
    s.payCodes.forEach(function (c) { cdMap[c.code] = c; });
    rows.forEach(function (r) {
      var cur = r.id && r.id.indexOf("new") !== 0 ? TS.byId(existing, r.id) : null;
      var e = {};
      var inT = r.inT ? TS.dur.parseTime(r.inT) : "";
      var outT = r.outT ? TS.dur.parseTime(r.outT) : "";
      if (r.inT && !inT) e.inT = "Enter a valid time, for example 8:30 AM.";
      if (r.outT && !outT) e.outT = "Enter a valid time, for example 5:00 PM.";
      if (!r.date || r.date < per.start || r.date > per.end) e.date = "Date must be inside the pay period.";
      var code = cdMap[r.payCode || "REG"];
      if (!code) e.payCode = "Choose a pay code.";
      var timeBased = !!inT || !!outT;
      if (timeBased && !inT) e.inT = "Time In is required with Time Out.";
      var minutes = r.minutes != null && r.minutes !== "" ? (typeof r.minutes === "number" ? r.minutes : TS.dur.parse(r.minutes)) : 0;
      if (!timeBased && code && code.type !== "units" && (minutes == null || minutes <= 0)) e.minutes = "Enter hours greater than zero.";
      if (!timeBased && minutes > 24 * 60) e.minutes = "Hours cannot exceed 24 in a day.";
      if (timeBased && code && !code.worked) e.payCode = "Pay code " + code.code + " is for non-worked time. Remove the times or choose a worked pay code.";
      if (!r.reason) e.reason = "Edit reason is required.";
      if (!timeBased && code && code.worked && p.entryType === "clocking") e.payCode = "Clocking employees must have Time In and Time Out for worked time.";
      if (r.rateMod && !(parseFloat(r.rateMod) > 0)) e.rateMod = "Enter a rate such as 35.00.";
      var outAt = null;
      if (inT && outT) {
        var outDate = r.date;
        if (outT <= inT) {
          if (outT === inT) e.outT = "Time Out must be after Time In.";
          outDate = D.addDays(r.date, 1);
        }
        outAt = outDate + "T" + outT;
        if (!e.outT && E.abs(outAt) - E.abs(r.date + "T" + inT) > 24 * 60) e.outT = "A time pair cannot be longer than 24 hours.";
      }
      plan.push({ r: r, cur: cur, e: e, inT: inT, outT: outT, minutes: minutes || 0, outAt: outAt, timeBased: timeBased, code: code });
    });
    // overlap check on the resulting set
    var result = existing.filter(function (x) { return !dels.some(function (d) { return d.id === x.id; }) && !rows.some(function (r) { return r.id === x.id; }); }).map(function (x) { return { id: x.id, a: x.inAt ? E.abs(x.inAt) : null, b: x.outAt ? E.abs(x.outAt) : x.inAt ? E.abs(x.inAt) + 1 : null }; });
    plan.forEach(function (pl) { if (pl.inT && !pl.e.inT && !pl.e.outT) result.push({ id: pl.r.id, a: E.abs(pl.r.date + "T" + pl.inT), b: pl.outAt ? E.abs(pl.outAt) : E.abs(pl.r.date + "T" + pl.inT) + 1 }); });
    result.forEach(function (x, i) { result.forEach(function (y, j) { if (i < j && x.a != null && y.a != null && x.a < y.b && y.a < x.b) { var pl2 = plan.filter(function (q) { return q.r.id === x.id || q.r.id === y.id; })[0]; if (pl2 && !pl2.e.inT) pl2.e.inT = "This time pair overlaps another time pair."; } }); });
    dels.forEach(function (d) { if (!d.reason) errors.push({ id: d.id, field: "reason", msg: "Edit reason is required to delete a time pair." }); });
    plan.forEach(function (pl) { Object.keys(pl.e).forEach(function (f) { errors.push({ id: pl.r.id, field: f, msg: pl.e[f] }); }); });
    // permission by field
    if (!errors.length && role !== "Employee") {
      plan.forEach(function (pl) {
        if (pl.timeBased && A.acp("punches") !== "Edit") errors.push({ id: pl.r.id, field: "inT", msg: "Your access profile does not allow adding or editing punches." });
        if (!pl.timeBased && pl.code && !pl.code.worked && A.acp("paycodes") !== "Edit") errors.push({ id: pl.r.id, field: "payCode", msg: "Your access profile does not allow editing pay codes." });
        if (!pl.timeBased && pl.code && pl.code.worked && A.acp("hours") !== "Edit") errors.push({ id: pl.r.id, field: "minutes", msg: "Your access profile does not allow editing Hours Worked." });
      });
    }
    if (errors.length) return fail("Fix the highlighted fields.", { errors: errors });
    var changed = 0;
    mut(function (st) {
      plan.forEach(function (pl) {
        var r = pl.r;
        var cur = pl.cur ? TS.byId(st.pairs, pl.cur.id) : null;
        var kind = pl.timeBased ? "worked" : pl.code.type === "units" ? "supplemental" : pl.code.worked ? "hours" : "nonworked";
        var nv = { inT: pl.inT || "", outT: pl.outT || "", outType: r.outType || "", payCode: r.payCode || "REG", minutes: pl.timeBased ? 0 : pl.minutes, dept: r.dept, job: r.job, loc: r.loc, rateMod: r.rateMod || "", shiftOvr: r.shiftOvr || "", note: r.note || "", units: pl.code.type === "units" ? parseFloat(r.units || pl.minutes / 60) || 0 : 0 };
        if (cur) {
          var ov = pairView(cur);
          var diffs = Object.keys(FIELD_LABEL).filter(function (f) { return String(ov[f]) !== String(nv[f]); });
          if (!diffs.length) return;
          diffs.forEach(function (f) { audit("edit", { empId: empId, date: cur.date, pairId: cur.id, field: FIELD_LABEL[f], old: show(f, ov[f]), nw: show(f, nv[f]), reason: E.reason(r.reason), text: "Time pair edited" }); });
          cur.inAt = pl.inT ? r.date + "T" + pl.inT : null; cur.outAt = pl.outAt || (pl.outT && pl.inT ? r.date + "T" + pl.outT : null);
          cur.outType = nv.outType; cur.payCode = nv.payCode; cur.minutes = nv.minutes; cur.dept = nv.dept; cur.job = nv.job; cur.loc = nv.loc; cur.rateMod = nv.rateMod; cur.shiftOvr = nv.shiftOvr; cur.note = nv.note; cur.units = nv.units; cur.kind = kind; cur.reason = r.reason; cur.dirty = !opts.calculate;
          if (cur.source === "Time Clock" || cur.source === "Web" || cur.source === "Mobile") cur.edited = true;
          changed += 1;
        } else {
          var np = { id: nid("tp"), empId: empId, date: r.date, inAt: pl.inT ? r.date + "T" + pl.inT : null, outAt: pl.outAt, outType: nv.outType, payCode: nv.payCode, minutes: nv.minutes, kind: kind, dept: nv.dept, job: nv.job, loc: nv.loc, rateMod: nv.rateMod, shiftOvr: nv.shiftOvr, source: self && role === "Employee" ? "Web" : "Manager", inClock: "", outClock: "", geo: null, reason: r.reason, note: nv.note, dirty: !opts.calculate, approved: null, reqId: "", attest: null, gen: false, adj: null, createdBy: st.session.userId, createdAt: now(), units: nv.units, edited: true };
          st.pairs.push(np);
          audit("edit", { empId: empId, date: r.date, pairId: np.id, field: "Time pair", old: "", nw: pl.inT ? D.fmtTime(pl.inT) + " - " + (pl.outT ? D.fmtTime(pl.outT) : "open") : np.payCode + " " + (nv.units ? nv.units + " units" : TS.dur.hm(nv.minutes)), reason: E.reason(r.reason), text: "Time pair added" });
          changed += 1;
        }
      });
      dels.forEach(function (d) {
        var x = TS.byId(st.pairs, d.id);
        if (!x) return;
        audit("edit", { empId: empId, date: x.date, pairId: x.id, field: "Time pair", old: x.inAt ? D.fmtTime(x.inAt) + " - " + (x.outAt ? D.fmtTime(x.outAt) : "open") : x.payCode + " " + TS.dur.hm(x.minutes || 0), nw: "(deleted)", reason: E.reason(d.reason), text: "Time pair deleted" });
        st.pairs = st.pairs.filter(function (q) { return q.id !== d.id; });
        changed += 1;
      });
      if (changed) { clearApprovals(empId, pid, "timecard edited"); if (opts.calculate) st.pairs.forEach(function (x) { if (x.empId === empId && x.date >= per.start && x.date <= per.end) x.dirty = false; }); }
      else if (opts.calculate) st.pairs.forEach(function (x) { if (x.empId === empId && x.date >= per.start && x.date <= per.end) x.dirty = false; });
    });
    return ok({ changed: changed });
  };
  A.calculate = function (empId, pid) {
    var g = A.tcGate(empId, pid);
    if (!g.ok) return g;
    if (!A.can("team.edit") || !A.canSeeEmp(empId)) return fail("You do not have access to calculate this timecard.");
    var per = E.period(pid);
    mut(function (s) { s.pairs.forEach(function (x) { if (x.empId === empId && x.date >= per.start && x.date <= per.end) x.dirty = false; }); });
    return ok();
  };
  /** Employee adds hours in a non-worked, supplemental or (hours-based) worked pay code for a day. */
  A.empAddHours = function (empId, pid, date, code, minutes, note, pairId, units) {
    var s = S();
    if (s.session.userId !== empId) return fail("You can only enter time on your own timecard.");
    var cd = TS.byId(s.payCodes.map(function (c) { return { id: c.code, c: c }; }), code);
    cd = cd ? cd.c : null;
    var p = E.person(empId);
    if (!cd) return fail("Choose a pay code.");
    if (!cd.empEnter && !(cd.code === "REG" && p.entryType === "hours" && E.cls(p).timeGen === "schedule")) return fail("Pay code " + cd.code + " cannot be entered by employees.");
    if (p.entryType === "view") return fail("You are a View Only employee.");
    if (p.entryType === "clocking" && cd.worked) return fail("Clocking employees record worked time by clocking in and out.");
    var g = A.tcGate(empId, pid, empId);
    if (!g.ok) return g;
    var st = E.status(empId, pid);
    if (st.empApproved || st.approvedItems > 0) return fail("You cannot make changes in an approved time frame. Remove your timecard approval first.", { code: "approved" });
    if (date > D.addDays(E.period(pid).end, 0) || date < E.period(pid).start) return fail("Choose a date inside the pay period.");
    if (cd.type === "units") { if (!(units > 0)) return fail("Enter the number of miles in the HOURS box."); }
    else if (!(minutes > 0) || minutes > 1440) return fail("Enter hours between 0.01 and 24.");
    var existing = pairId ? TS.byId(s.pairs, pairId) : null;
    mut(function (st2) {
      if (existing) {
        var x = TS.byId(st2.pairs, pairId);
        audit("edit", { empId: empId, date: x.date, pairId: x.id, field: "Hours", old: x.payCode + " " + (x.units || TS.dur.hm(x.minutes)), nw: cd.code + " " + (cd.type === "units" ? units : TS.dur.hm(minutes)), reason: "Employee entry", text: "Employee changed non-worked time" });
        x.payCode = cd.code; x.minutes = cd.type === "units" ? 0 : minutes; x.units = cd.type === "units" ? units : 0; x.note = note || ""; x.kind = cd.type === "units" ? "supplemental" : cd.worked ? "hours" : "nonworked";
      } else {
        var np = { id: nid("tp"), empId: empId, date: date, inAt: null, outAt: null, outType: "", payCode: cd.code, minutes: cd.type === "units" ? 0 : minutes, units: cd.type === "units" ? units : 0, kind: cd.type === "units" ? "supplemental" : cd.worked ? "hours" : "nonworked", dept: p.deptCode, job: p.jobId, loc: p.locId, rateMod: "", shiftOvr: "", source: "Web", inClock: "", outClock: "", geo: null, reason: "", note: note || "", dirty: false, approved: null, reqId: "", attest: null, gen: false, adj: null, createdBy: empId, createdAt: now() };
        st2.pairs.push(np);
        audit("edit", { empId: empId, date: date, pairId: np.id, field: "Hours", old: "", nw: cd.code + " " + (cd.type === "units" ? units + " units" : TS.dur.hm(minutes)), reason: "Employee entry", text: "Employee entered time" });
      }
    });
    return ok({ message: cd.name + " saved." });
  };
  A.empDeleteEntry = function (empId, pid, pairId) {
    var s = S();
    var x = TS.byId(s.pairs, pairId);
    if (!x || x.empId !== empId || s.session.userId !== empId) return fail("You can only delete your own entries.");
    if (x.inAt) return fail("Clock punches cannot be deleted by employees.");
    var g = A.tcGate(empId, pid, empId);
    if (!g.ok) return g;
    var st = E.status(empId, pid);
    if (st.empApproved || st.approvedItems > 0) return fail("You cannot make changes in an approved time frame. Remove your timecard approval first.", { code: "approved" });
    mut(function (st2) { st2.pairs = st2.pairs.filter(function (q) { return q.id !== pairId; }); audit("edit", { empId: empId, date: x.date, pairId: x.id, field: "Hours", old: x.payCode + " " + TS.dur.hm(x.minutes || 0), nw: "(deleted)", reason: "Employee entry", text: "Employee deleted non-worked time" }); });
    return ok();
  };

  /* ---------------- approvals ---------------- */
  A.empApprove = function (empId, pid) {
    var s = S();
    if (s.session.userId !== empId) return fail("Only the employee can approve their own timecard. A manager can approve on behalf of an employee from the Totals Summary.");
    var per = E.period(pid);
    if (per.status === "Closed") return fail("This pay period is closed.");
    var g = A.tcGate(empId, pid, empId);
    if (!g.ok && g.code !== "tclock") return g;
    var st = E.status(empId, pid);
    if (!st.empRequired) return fail("No approval is required for this timecard.");
    if (st.empApproved) return fail("Your timecard is already approved.");
    if (st.errors) return fail("Your timecard has " + st.errors + " error" + (st.errors > 1 ? "s" : "") + " (missed punch). You cannot approve until your manager corrects it.");
    mut(function (st2) {
      ensureTs(empId, pid).empApproval = { at: now(), by: empId, onBehalf: false };
      audit("approval", { empId: empId, text: "Employee approved timecard " + D.fmt(per.start, "M/D/YYYY") + " - " + D.fmt(per.end, "M/D/YYYY") });
      notify(supervisorsOf(empId), "Timecard", E.name(empId) + " approved their timecard", "Timecard for " + D.fmt(per.start, "MMM D") + " - " + D.fmt(per.end, "MMM D") + " is waiting for your approval.", "/team/totals");
    });
    return ok({ message: "Your timecard has been approved." });
  };
  A.empRemoveApproval = function (empId, pid) {
    var s = S();
    if (s.session.userId !== empId) return fail("Only the employee can remove their own approval.");
    var per = E.period(pid);
    if (per.status === "Closed") return fail("This pay period is closed.");
    var st = E.status(empId, pid);
    if (!st.empApproved) return fail("Your timecard is not approved.");
    if (st.approvedItems > 0) return fail("Your manager has already approved this timecard. Your manager must remove their approval before you can remove yours.", { code: "mgrApproved" });
    if (st.signedOff) return fail("This timecard has been signed off.");
    if (per.status === "Locked") return fail("This pay cycle is locked for payroll.");
    mut(function () { ensureTs(empId, pid).empApproval = null; audit("approval", { empId: empId, text: "Employee removed timecard approval" }); });
    return ok({ message: "Timecard approval removed." });
  };
  function stampApproval(pair, userId) {
    var stamp = { by: userId, at: now() };
    pair.approved = stamp;
    pair.approvalChain = pair.approvalChain || [];
    if (!pair.approvalChain.some(function (a) { return a.by === userId; })) pair.approvalChain.push(stamp);
  }
  /** scope: {type:"timecard"|"week"|"day"|"pair", weekStart, date, pairId} */
  A.mgrApprove = function (empId, pid, scope, opts) {
    opts = opts || {};
    var s = S();
    var per = E.period(pid);
    if (!A.can("team.approve") || !A.canSeeEmp(empId) || empId === s.session.userId) return fail("You do not have permission to approve this employee's timecard.");
    if (per.status === "Closed") return fail("This pay period is closed.");
    if (per.status === "Locked" && per.lockedAccess.indexOf(s.session.userId) === -1) return fail("This pay cycle is locked for payroll.");
    var st = E.status(empId, pid);
    if (st.signedOff) return fail("This timecard has been signed off.");
    var tc = E.timecard(empId, pid);
    var scopeType = scope.type || "timecard";
    var rows = tc.rows.filter(function (r) { return r.pair && !r.pair.adj; });
    var days = tc.days;
    if (scopeType === "week") { var we = D.addDays(scope.weekStart, 6); rows = rows.filter(function (r) { return r.date >= scope.weekStart && r.date <= we; }); days = days.filter(function (d) { return d.date >= scope.weekStart && d.date <= we; }); }
    if (scopeType === "day") { rows = rows.filter(function (r) { return r.date === scope.date; }); days = days.filter(function (d) { return d.date === scope.date; }); }
    if (scopeType === "pair") { rows = rows.filter(function (r) { return r.id === scope.pairId; }); days = []; }
    var errRows = rows.filter(function (r) { return r.open; });
    if (errRows.length) return fail("Cannot approve: " + errRows.length + " time pair" + (errRows.length > 1 ? "s have" : " has") + " no Time Out (missed punch). Correct the time pair first.", { code: "missed" });
    var blockedErrors = tc.exceptions.filter(function (e) { return e.severity === "Error" && !e.resolved; });
    if (scopeType === "timecard" && blockedErrors.length) return fail("This timecard still has " + blockedErrors.length + " error exception(s).");
    if (scopeType === "timecard" && st.empRequired && !st.empApproved) {
      if (!opts.onBehalf) return fail(E.name(empId) + " has not approved the timecard. Approve on behalf of the employee, or wait for the employee to approve.", { code: "needEmp" });
    }
    mut(function (st2) {
      if (scopeType === "timecard" && opts.onBehalf && st.empRequired && !st.empApproved) {
        ensureTs(empId, pid).empApproval = { at: now(), by: st2.session.userId, onBehalf: true };
        audit("approval", { empId: empId, text: "Manager approved on behalf of employee" });
      }
      rows.forEach(function (r) { var x = TS.byId(st2.pairs, r.id); if (x) { stampApproval(x, st2.session.userId); x.dirty = false; } });
      days.forEach(function (d) { if (d.rows.some(function (r) { return r.gen === "schedule"; }) && d.date <= TS.clock.today()) st2.dayAppr[empId + "|" + d.date] = { by: st2.session.userId, at: now() }; });
      audit("approval", { empId: empId, text: "Manager approved " + (scopeType === "timecard" ? "timecard" : scopeType === "week" ? "week of " + D.fmt(scope.weekStart, "MMM D") : scopeType === "day" ? D.fmt(scope.date, "ddd MMM D") : "time pair") });
    });
    return ok({ message: scopeType === "timecard" ? "Timecard approved for " + E.name(empId) + "." : "Approved." });
  };
  A.mgrRemoveApproval = function (empId, pid, scope) {
    var s = S();
    if (!A.can("team.approve") || A.acp("removeApproval") !== "Edit" || !A.canSeeEmp(empId)) return fail("You do not have permission to remove approvals.");
    var per = E.period(pid);
    if (per.status === "Closed") return fail("This pay period is closed.");
    var st = E.status(empId, pid);
    if (st.signedOff) return fail("You cannot remove approval after sign-off. Remove the sign-off first.", { code: "signoff" });
    if (per.status === "Locked" && per.lockedAccess.indexOf(s.session.userId) === -1) return fail("This pay cycle is locked for payroll.");
    var sc = scope || { type: "timecard" };
    mut(function (st2) {
      var n = 0;
      st2.pairs.forEach(function (x) {
        if (x.empId !== empId || x.date < per.start || x.date > per.end || !x.approved) return;
        if (sc.type === "pair" && x.id !== sc.pairId) return;
        if (sc.type === "day" && x.date !== sc.date) return;
        if (sc.type === "week" && !(x.date >= sc.weekStart && x.date <= D.addDays(sc.weekStart, 6))) return;
        x.approved = null; n += 1;
      });
      Object.keys(st2.dayAppr).forEach(function (k) { if (k.indexOf(empId + "|") === 0) delete st2.dayAppr[k]; });
      audit("approval", { empId: empId, text: "Manager removed approval (" + (sc.type || "timecard") + ")" });
    });
    return ok({ message: "Approval removed." });
  };
  A.signOff = function (empIds, pid) {
    var s = S();
    if (!A.can("signoff") || A.acp("signoff") !== "Edit") return fail("You do not have permission to sign off timecards.");
    var bad = [];
    empIds.forEach(function (id) {
      var st = E.status(id, pid);
      if (st.signedOff) return;
      if (st.mgrRequired && st.mgr !== "Approved") bad.push(E.name(id) + ": manager approval is not complete");
      else if (st.empRequired && !st.empApproved) bad.push(E.name(id) + ": employee has not approved");
      else if (st.errors) bad.push(E.name(id) + ": has missed punch errors");
      else if (E.timecard(id, pid).exceptions.length && false) bad.push("");
    });
    var pend = s.pendingChanges.filter(function (c) { return c.status === "Pending" && empIds.indexOf(c.empId) !== -1; });
    if (pend.length) bad.push("Pending changes must be resolved first (" + pend.length + ")");
    if (bad.length) return fail("Sign-off blocked. " + bad.join("; "), { list: bad });
    mut(function (st2) { empIds.forEach(function (id) { var t = ensureTs(id, pid); if (!t.signedOff) { t.signedOff = { at: now(), by: st2.session.userId }; audit("signoff", { empId: id, text: "Timecard signed off" }); } }); });
    return ok({ message: "Signed off " + empIds.length + " timecard" + (empIds.length === 1 ? "" : "s") + "." });
  };
  A.removeSignOff = function (empIds, pid) {
    if (!A.can("signoff") || A.acp("removeSignoff") !== "Edit") return fail("You do not have permission to remove sign-off.");
    var per = E.period(pid);
    if (per.status === "Closed") return fail("This pay period is closed. Sign-off cannot be removed.");
    mut(function () { empIds.forEach(function (id) { var t = ensureTs(id, pid); if (t.signedOff) { t.signedOff = null; audit("signoff", { empId: id, text: "Sign-off removed" }); } }); });
    return ok({ message: "Sign-off removed." });
  };
  A.lockTimecard = function (empId, pid, locked) {
    if (!A.can("lock")) return fail("Only practitioners can lock or unlock timecards.");
    var per = E.period(pid);
    if (per.status === "Closed") return fail("This pay period is closed.");
    mut(function () { ensureTs(empId, pid).locked = !!locked; audit("approval", { empId: empId, text: locked ? "Timecard locked by practitioner" : "Timecard unlocked by practitioner" }); });
    return ok({ message: locked ? "Timecard locked." : "Timecard unlocked." });
  };

  /* ---------------- exceptions ---------------- */
  A.resolveException = function (key, solution) {
    var s = S();
    var parts = key.split("|");
    var empId = parts[0];
    var date = parts[1];
    if (!A.can("team.edit") || !A.canSeeEmp(empId)) return fail("You do not have permission to resolve exceptions for this employee.");
    var per = E.periodOf(date);
    if (!per) return fail("No pay period for that date.");
    var g = A.tcGate(empId, per.id);
    if (!g.ok) return g;
    var tc = E.timecard(empId, per.id);
    var ex = tc.exceptions.filter(function (e) { return e.key === key; })[0];
    if (!ex) return fail("That exception no longer exists. The timecard was reprocessed.");
    if (ex.resolved) return fail("That exception is already resolved.");
    if (solution === "Note" && ex.severity === "Error") return fail("Errors must be corrected. Use Schedule or edit the time pair.");
    if (solution === "Approve" && ex.severity === "Error") return fail("An error cannot be approved. Correct the time pair first.");
    var pair = ex.pairId ? TS.byId(s.pairs, ex.pairId) : null;
    var row = tc.rows.filter(function (r) { return r.id === ex.pairId; })[0];
    if (solution === "Use Schedule") {
      if (!ex.canSchedule || !row || !row.shift) return fail("No schedule exists for this day, so Use Schedule is not available.");
      if (ex.type === "Overtime Worked" || ex.type === "Excess Hours" || ex.type.indexOf("Meal") === 0) return fail("Use Schedule does not apply to this exception.");
    }
    mut(function (st) {
      var x = pair ? TS.byId(st.pairs, pair.id) : null;
      if (solution === "Use Schedule") {
        var sh = row.shift;
        if (ex.type === "Late In") { audit("edit", { empId: empId, date: date, pairId: x.id, field: "Time In", old: D.fmtTime(x.inAt), nw: D.fmtTime(sh.start), reason: "Use Schedule", text: "Exception solution" }); x.inAt = date + "T" + sh.start; }
        else { var endT = sh.end; audit("edit", { empId: empId, date: date, pairId: x.id, field: "Time Out", old: x.outAt ? D.fmtTime(x.outAt) : "(missing)", nw: D.fmtTime(endT), reason: "Use Schedule", text: "Exception solution" }); x.outAt = date + "T" + endT; if (x.outAt <= x.inAt) x.outAt = D.addDays(date, 1) + "T" + endT; }
        x.dirty = true; x.reason = "ER-06";
        clearApprovals(empId, per.id, "Use Schedule applied");
      } else if (solution === "Approve" && x) { stampApproval(x, st.session.userId); }
      st.exceptionRes[key] = { solution: solution, by: st.session.userId, at: now() };
      audit("edit", { empId: empId, date: date, field: ex.type, old: "Exception", nw: solution, reason: solution === "Note" ? "Noted (irreversible)" : "Exception solution", text: "Exception " + solution.toLowerCase() });
    });
    return ok({ message: "Exception " + (solution === "Note" ? "noted" : solution === "Approve" ? "approved" : "resolved with the schedule") + "." });
  };

  /* ---------------- pending changes (employee correction requests) ---------------- */
  A.requestCorrection = function (o) {
    var s = S();
    var empId = o.empId;
    if (s.session.userId !== empId) return fail("You can only request corrections for your own timecard.");
    var per = E.periodOf(o.date);
    if (!per || per.status === "Closed") return fail("That pay period is closed.");
    if (!o.reason || !String(o.note || "").trim()) return fail("Enter a reason and describe the change you need.");
    var inT = o.inT ? TS.dur.parseTime(o.inT) : "";
    var outT = o.outT ? TS.dur.parseTime(o.outT) : "";
    if ((o.inT && !inT) || (o.outT && !outT)) return fail("Enter valid times, for example 5:00 PM.");
    if (o.kind !== "Delete" && !inT && !outT) return fail("Enter the Time In and/or Time Out you need.");
    mut(function (st) {
      st.pendingChanges.unshift({ id: nid("pc"), empId: empId, date: o.date, pairId: o.pairId || "", kind: o.pairId ? "Edit" : "Add", proposed: { inT: inT, outT: outT, outType: o.outType || "" }, reason: o.reason, note: o.note, status: "Pending", requestedAt: now(), decidedBy: null, decidedAt: null, comment: "" });
      audit("request", { empId: empId, date: o.date, text: "Correction requested: " + (inT ? "In " + D.fmtTime(inT) + " " : "") + (outT ? "Out " + D.fmtTime(outT) : "") });
      notify(supervisorsOf(empId), "Pending Changes", E.name(empId) + " requested a timecard correction", D.fmt(o.date, "ddd MMM D") + ": " + o.note, "/team/pending");
    });
    return ok({ message: "Correction request sent to your manager." });
  };
  A.decidePending = function (id, approve, comment) {
    var s = S();
    var c = TS.byId(s.pendingChanges, id);
    if (!c || c.status !== "Pending") return fail("This request was already decided.");
    if (!A.can("pending.approve") || !A.canSeeEmp(c.empId)) return fail("You do not have permission to decide this request.");
    var per = E.periodOf(c.date);
    if (approve) {
      var g = A.tcGate(c.empId, per.id);
      if (!g.ok) return g;
      var cur = c.pairId ? TS.byId(s.pairs, c.pairId) : null;
      var row = { id: cur ? cur.id : "new1", date: c.date, inT: c.proposed.inT || (cur && cur.inAt ? D.time(cur.inAt) : ""), outT: c.proposed.outT || (cur && cur.outAt ? D.time(cur.outAt) : ""), outType: c.proposed.outType || (cur ? cur.outType : ""), payCode: "REG", minutes: 0, dept: cur ? cur.dept : E.person(c.empId).deptCode, job: cur ? cur.job : E.person(c.empId).jobId, loc: cur ? cur.loc : E.person(c.empId).locId, rateMod: cur ? cur.rateMod : "", shiftOvr: cur ? cur.shiftOvr : "", note: "Employee correction request", reason: "ER-04" };
      var r = A.saveTimecard(c.empId, per.id, { rows: [row] }, { calculate: true });
      if (!r.ok) return r;
    }
    mut(function (st) {
      var x = TS.byId(st.pendingChanges, id);
      x.status = approve ? "Approved" : "Denied"; x.decidedBy = st.session.userId; x.decidedAt = now(); x.comment = comment || "";
      audit("request", { empId: c.empId, date: c.date, text: "Correction request " + x.status.toLowerCase() + (comment ? ": " + comment : "") });
      notify([c.empId], "Pending Changes", "Your correction request was " + x.status.toLowerCase(), D.fmt(c.date, "ddd MMM D") + (comment ? ": " + comment : ""), "/time/timecard");
    });
    return ok({ message: "Request " + (approve ? "approved and applied." : "denied.") });
  };

  /* ---------------- time off ---------------- */
  A.timeOffTypes = function () {
    var s = S();
    return [{ id: "PTO-STD", label: "Paid Time Off", code: "PTO" }, { id: "SICK", label: "Sick", code: "SICK" }, { id: "BRV", label: "Bereavement", code: "BRV" }, { id: "JURY", label: "Jury Duty", code: "JURY" }];
  };
  A.policyFor = function (empId, code) { var s = S(); var p = E.person(empId); return p.policies.map(E.policy).filter(function (q) { return q && q.payCode === code; })[0] || null; };
  A.requestTimeOff = function (o) {
    var s = S();
    var empId = o.empId;
    if (s.session.userId !== empId) return fail("You can only request your own time off.");
    var p = E.person(empId);
    if (!o.code) return fail("Choose a request type.");
    if (!o.from || !o.to) return fail("Choose a start and end date.");
    if (o.to < o.from) return fail("The end date must be on or after the start date.");
    var hrs = parseFloat(o.hoursPerDay);
    if (!(hrs > 0) || hrs > 24) return fail("Enter hours per day between 0.25 and 24.");
    var pol = A.policyFor(empId, o.code);
    var dates = D.range(o.from, o.to).filter(function (d) { return !D.isWeekend(d) && !s.holidays.some(function (h) { return h.date === d; }); });
    if (!dates.length) return fail("The dates you chose are all weekends or holidays.");
    var clash = s.timeOffReq.filter(function (r) { return r.empId === empId && (r.status === "Pending" || r.status === "Approved") && r.from <= o.to && r.to >= o.from; })[0];
    if (clash) return fail("You already have a " + clash.status.toLowerCase() + " request from " + D.fmt(clash.from, "MMM D") + " to " + D.fmt(clash.to, "MMM D") + ".");
    var needed = dates.length * hrs;
    var negative = false;
    if (pol) {
      var bal = E.balance(empId, pol.id, o.to);
      if (needed > bal.available + 0.001) {
        if (!pol.negativeAllowed) return fail("You cannot request more than you will have accrued. Available through " + D.fmt(o.to, "MMM D, YYYY") + ": " + bal.available.toFixed(2) + " hours; requested: " + needed.toFixed(2) + ".", { code: "balance" });
        negative = true;
      }
    }
    var req = { id: nid("to"), empId: empId, policyId: pol ? pol.id : "", payCode: o.code, from: o.from, to: o.to, hoursPerDay: hrs, status: "Pending", note: o.note || "", submittedAt: now(), decidedBy: null, decidedAt: null, history: [{ at: now(), by: empId, text: "Submitted" }], postedDates: [], approvedDates: null, negative: negative, cancelledAt: null, confirmation: "TO-" + TS.clock.today().replace(/-/g, "") + "-" + String(s.timeOffReq.length + 1).padStart(4, "0") };
    mut(function (st) {
      st.timeOffReq.unshift(req);
      var sup = supervisorsOf(empId);
      notify(sup, "Time Off", E.name(empId) + " requested time off", D.fmt(o.from, "MMM D") + (o.to !== o.from ? " - " + D.fmt(o.to, "MMM D") : "") + ", " + needed.toFixed(2) + " hours", "/team/timeoff");
      sup.forEach(function (u) { email(u, E.name(empId) + " requested time off", E.name(empId) + " requested " + needed.toFixed(2) + " hours of " + o.code + " (" + D.fmt(o.from, "MMM D") + " - " + D.fmt(o.to, "MMM D") + "). Review it in My Team > Time & Attendance > Time Off.", "NR-TOR"); });
      if (negative) notify(practitioners(), "Time Off", "Negative balance request needs review", E.name(empId) + " requested " + needed.toFixed(2) + " hours that exceed the available balance.", "/team/timeoff");
    });
    return ok({ req: req, message: "Request sent for approval." });
  };
  A.cancelRequest = function (id) {
    var s = S();
    var r = TS.byId(s.timeOffReq, id);
    if (!r) return fail("Request not found.");
    if (r.empId !== s.session.userId && !(A.can("timeoff.approve") && A.canSeeEmp(r.empId))) return fail("You cannot cancel this request.");
    if (r.status === "Cancelled" || r.status === "Denied") return fail("This request is already " + r.status.toLowerCase() + ".");
    var notRemoved = [];
    mut(function (st) {
      var x = TS.byId(st.timeOffReq, id);
      x.status = "Cancelled"; x.cancelledAt = now(); x.history.push({ at: now(), by: st.session.userId, text: "Cancelled" });
      x.postedDates.forEach(function (d) {
        var per = E.periodOf(d);
        var pr = st.pairs.filter(function (q) { return q.reqId === id && q.date === d; })[0];
        if (!pr) return;
        var closed = !per || per.status === "Closed" || (per.status === "Locked");
        if (closed) { notRemoved.push(d); return; }
        st.pairs = st.pairs.filter(function (q) { return q !== pr; });
        clearApprovals(x.empId, per.id, "time off cancelled");
      });
      notify(supervisorsOf(x.empId).concat(x.empId === st.session.userId ? [] : [x.empId]), "Time Off", E.name(x.empId) + "'s time off request was cancelled", D.fmt(x.from, "MMM D") + " - " + D.fmt(x.to, "MMM D"), "/team/timeoff");
    });
    return ok({ message: "Request cancelled." + (notRemoved.length ? " Hours already in a locked or closed pay period were not removed; ask a manager to adjust them." : "") });
  };
  A.decideRequest = function (id, decision, o) {
    o = o || {};
    var s = S();
    var r = TS.byId(s.timeOffReq, id);
    if (!r || r.status !== "Pending") return fail("This request is not pending.");
    if (!A.can("timeoff.approve") || !A.canSeeEmp(r.empId) || r.empId === s.session.userId) return fail("You do not have permission to decide this request.");
    var all = D.range(r.from, r.to).filter(function (d) { return !D.isWeekend(d) && !s.holidays.some(function (h) { return h.date === d; }); });
    var picked = o.dates && o.dates.length ? o.dates : all;
    if (decision === "Approve" && !picked.length) return fail("Select at least one day to approve.");
    var partial = decision === "Approve" && picked.length < all.length;
    mut(function (st) {
      var x = TS.byId(st.timeOffReq, id);
      x.decidedBy = st.session.userId; x.decidedAt = now();
      if (decision === "Approve") {
        x.status = partial ? "Approved" : "Approved"; x.approvedDates = partial ? picked : null; x.partial = partial ? { accepted: false } : null;
        x.history.push({ at: now(), by: st.session.userId, text: partial ? "Partially approved (" + picked.length + " of " + all.length + " days)" : "Approved" });
      } else { x.status = "Denied"; x.history.push({ at: now(), by: st.session.userId, text: "Denied" + (o.comment ? ": " + o.comment : "") }); }
      x.managerComment = o.comment || "";
      var msg = decision === "Approve" ? (partial ? "Your request was approved for " + picked.length + " of " + all.length + " days. Review and accept the change." : "Your time off request was approved.") : "Your time off request was denied." + (o.comment ? " " + o.comment : "");
      notify([x.empId], "Time Off", msg.split(".")[0], D.fmt(x.from, "MMM D") + " - " + D.fmt(x.to, "MMM D") + ". " + msg, "/time/timeoff");
      email(x.empId, "Time off request " + (decision === "Approve" ? "approved" : "denied"), msg, "NR-TOD");
    });
    if (decision === "Approve") A.postRequest(id);
    return ok({ message: decision === "Approve" ? (partial ? "Partially approved." : "Request approved.") : "Request denied." });
  };
  A.acceptPartial = function (id, accept) {
    var s = S();
    var r = TS.byId(s.timeOffReq, id);
    if (!r || r.empId !== s.session.userId || !r.partial || r.partial.accepted) return fail("Nothing to accept.");
    if (!accept) return A.cancelRequest(id);
    mut(function (st) { var x = TS.byId(st.timeOffReq, id); x.partial.accepted = true; x.history.push({ at: now(), by: st.session.userId, text: "Employee accepted the partial approval" }); });
    return ok({ message: "Partial approval accepted." });
  };
  /** Post approved time off to open timecards (not approved timecards, not inside the 24 hour notice window). */
  A.postRequest = function (id) {
    var s = S();
    var r = TS.byId(s.timeOffReq, id);
    if (!r || r.status !== "Approved") return 0;
    var posted = 0;
    var notice = s.systemOptions.postingNoticeHours == null ? 24 : s.systemOptions.postingNoticeHours;
    var notes = [];
    mut(function (st) {
      var x = TS.byId(st.timeOffReq, id);
      E.reqDates(x).forEach(function (d) {
        if (x.postedDates.indexOf(d) !== -1) return;
        var per = E.periodOf(d);
        if (!per || per.status === "Closed" || per.status === "Locked") return;
        var apprState = E.status(x.empId, per.id);
        if (apprState.empApproved || apprState.approvedItems > 0) { notes.push("Not posted to the timecard for " + D.fmt(d, "MMM D") + ": the timecard was already approved."); return; }
        var hoursAhead = (E.abs(d + "T00:00") - E.abs(x.decidedAt || now())) / 60;
        if (hoursAhead >= 0 && hoursAhead < notice) { notes.push("Not posted for " + D.fmt(d, "MMM D") + ": approved less than " + notice + " hours ahead. It appears on the schedule only."); return; }
        var p = E.person(x.empId);
        st.pairs.push({ id: nid("tp"), empId: x.empId, date: d, inAt: null, outAt: null, outType: "", payCode: x.payCode, minutes: x.hoursPerDay * 60, units: 0, kind: "nonworked", dept: p.deptCode, job: p.jobId, loc: p.locId, rateMod: "", shiftOvr: "", source: "Time Off", inClock: "", outClock: "", geo: null, reason: "", note: "Time off request", dirty: false, approved: null, reqId: x.id, attest: null, gen: false, adj: null, createdBy: x.decidedBy || x.empId, createdAt: now() });
        x.postedDates.push(d);
        posted += 1;
      });
      if (notes.length) x.postNote = notes.join(" ");
    });
    return posted;
  };
  A.reconcileTimeOffPosting = function () {
    var s = S();
    var n = 0;
    s.timeOffReq.filter(function (r) { return r.status === "Approved"; }).forEach(function (r) {
      var need = E.reqDates(r).some(function (d) { return r.postedDates.indexOf(d) === -1 && E.periodOf(d) && E.periodOf(d).status === "Open"; });
      if (need && !r.postNote) n += A.postRequest(r.id);
    });
    return n;
  };
  A.adjustAccrual = function (empId, policyId, hours, reason) {
    if (!A.can("accrual.adjust")) return fail("Only practitioners can adjust accrual balances.");
    if (!reason || !String(reason).trim()) return fail("Enter a reason for the adjustment.");
    if (!isFinite(hours) || hours === 0) return fail("Enter the number of hours to add or remove.");
    mut(function (st) { st.accrualAdj.push({ id: nid("aj"), empId: empId, policyId: policyId, date: TS.clock.today(), hours: hours, reason: reason, by: st.session.userId }); audit("edit", { empId: empId, field: "Accrual " + policyId, old: "", nw: (hours > 0 ? "+" : "") + hours, reason: reason, text: "Accrual balance adjusted" }); });
    return ok({ message: "Balance adjusted by " + hours + " hours." });
  };

  /* ---------------- attendance ---------------- */
  A.fileAttendance = function (empId, type, o) {
    var s = S();
    if (s.session.userId !== empId) return fail("You can only report your own attendance.");
    var prog = s.attendance.programs.filter(function (p) { return p.id === E.cls(E.person(empId)).attendanceProgramId; })[0];
    var date = o.date || TS.clock.today();
    if (!o.reason || !String(o.reason).trim()) return fail("Enter a reason.");
    var conf = "ATT-" + date.replace(/-/g, "") + "-" + String(s.attendance.notes.length + 1).padStart(4, "0");
    mut(function (st) {
      st.attendance.notes.unshift({ id: nid("an"), empId: empId, type: type, date: date, expected: o.expected || "", reason: o.reason, conf: conf, at: now(), read: false, readBy: null });
      notify(supervisorsOf(empId), "Attendance", E.name(empId) + " reported a " + type, D.fmt(date, "ddd MMM D") + ": " + o.reason + " (" + conf + ")", "/team/attendance");
    });
    return ok({ conf: conf, message: type + " reported. Confirmation number " + conf + "." });
  };
  A.markAttRead = function (id, read) {
    if (!A.can("attendance.manage")) return fail("You do not have permission.");
    mut(function (st) { var n = TS.byId(st.attendance.notes, id); if (n) { n.read = !!read; n.readBy = read ? st.session.userId : null; } });
    return ok();
  };
  A.attExcuse = function (key, excused, note) {
    if (!A.can("attendance.manage")) return fail("You do not have permission.");
    mut(function (st) { if (excused) st.attendance.excused[key] = { by: st.session.userId, at: now(), note: note || "" }; else delete st.attendance.excused[key]; });
    return ok();
  };
  A.attAction = function (empId, level, note) {
    if (!A.can("attendance.manage") || !A.canSeeEmp(empId)) return fail("You do not have permission.");
    if (!level) return fail("Choose a corrective action.");
    if (!String(note || "").trim()) return fail("Enter a note for the record.");
    mut(function (st) { st.attendance.actions.unshift({ id: nid("ca"), empId: empId, level: level, note: note, by: st.session.userId, at: now() }); });
    return ok({ message: "Corrective action recorded." });
  };

  /* ---------------- notifications ---------------- */
  A.markNotification = function (id, read) { mut(function (st) { var n = TS.byId(st.notifications, id); if (n) n.read = read !== false; }); };
  A.markAllNotifications = function () { mut(function (st) { st.notifications.forEach(function (n) { if (n.toId === st.session.userId) n.read = true; }); }); };
  A.myNotifications = function () { var s = S(); return s.notifications.filter(function (n) { return n.toId === s.session.userId; }); };
  /** Create reminder notifications and emails once per rule, user and period. */
  A.tickReminders = function () {
    var s = S();
    var today = TS.clock.today();
    var per = E.curPeriod();
    if (!per) return;
    var made = false;
    function once(key, fn) { if (s.remindersSent[key]) return; s.remindersSent[key] = now(); fn(); made = true; }
    mut(function (st) {
      var due = function (r) { return r.enabled && today >= D.addDays(per.end, -r.daysBefore); };
      var rPFP = TS.byId(st.notifRules, "NR-PFP");
      if (per.status === "Open" && due(rPFP)) practitioners().forEach(function (u) { if (st.users[u].practitioner === "limited") return; once("PFP|" + per.id + "|" + u, function () { notify([u], "Payroll", "Time to Prepare for Payroll", "The pay period " + D.fmt(per.start, "MMM D") + " - " + D.fmt(per.end, "MMM D") + " ends " + D.fmt(per.end, "ddd MMM D") + ". Start preparation from Home > Prepare for Payroll.", "/prepare"); email(u, "Prepare for Payroll reminder", "Pay period ending " + D.fmt(per.end, "MMM D") + " is ready to prepare.", "NR-PFP"); }); });
      var rEmp = TS.byId(st.notifRules, "NR-EMP");
      if (per.status === "Open" && due(rEmp)) st.people.forEach(function (p) { var sx = E.status(p.id, per.id); if (sx.empRequired && !sx.empApproved) once("EMP|" + per.id + "|" + p.id, function () { notify([p.id], "Timecard", "Approve your timecard", "Your timecard for " + D.fmt(per.start, "MMM D") + " - " + D.fmt(per.end, "MMM D") + " needs your approval.", "/time/timecard"); email(p.id, "Please approve your timecard", "Your timecard for the pay period ending " + D.fmt(per.end, "MMM D") + " needs approval.", "NR-EMP"); }); });
      var rMgr = TS.byId(st.notifRules, "NR-MGR");
      if (per.status === "Open" && due(rMgr) && today >= per.end) st.people.forEach(function (p) { var sx = E.status(p.id, per.id); if (sx.mgrRequired && sx.mgr !== "Approved") supervisorsOf(p.id).forEach(function (u) { once("MGR|" + per.id + "|" + p.id + "|" + u, function () { notify([u], "Timecard", E.name(p.id) + "'s timecard needs manager approval", "The pay period has ended.", "/team/totals"); email(u, "Timecards awaiting your approval", E.name(p.id) + "'s timecard needs approval.", "NR-MGR"); }); }); });
      var rOT = TS.byId(st.notifRules, "NR-OT");
      if (rOT.enabled) st.people.forEach(function (p) { if (p.entryType !== "clocking") return; var tc = E.timecard(p.id, per.id); tc.weeks.forEach(function (w) { if (w.start <= today && w.end >= today && w.worked >= 36 * 60 && w.worked < 40 * 60 + 1) once("OT|" + p.id + "|" + w.start, function () { notify(supervisorsOf(p.id), "Overtime", E.name(p.id) + " is approaching weekly overtime", "Weekly hours to date: " + TS.dur.hm(w.worked), "/reports?r=rpt-approaching-ot"); }); }); });
      if (!made) st.rev -= 1;
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
