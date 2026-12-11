/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: timesheet assembly, issues and conflicts engine, geofence maths, qualified jobs,
 * background processing (auto clock-out, reminders, overtime alerts), Payroll Prep counts.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = CT.calc;
  var K = CT.K;

  /* ---------------- jobs available to a user ---------------- */
  C.qualified = function (job, uid) {
    var q = job.qualified || { users: [], groups: [] };
    var parent = job.parentId ? CT.job(job.parentId) : null;
    if (job.parentId && (job.useParent || (!q.users.length && !q.groups.length))) return C.qualified(parent, uid);
    if (q.users.indexOf(uid) !== -1) return true;
    return q.groups.some(function (g) { return CT.inGroup(uid, g); });
  };
  C.jobsFor = function (uid, device) {
    var clock = CT.clockOf(uid);
    if (!clock) return [];
    var cfg = clock.settings;
    var jobs = CT.S().jobs.filter(function (j) {
      return !j.parentId && !j.archived && CT.jobActive(j) && j.clockIds.indexOf(clock.id) !== -1 && C.qualified(j, uid);
    });
    if (cfg.shiftEntries.job.mode === "fixed" && device && cfg.shiftEntries.job.fixed[device]) {
      jobs = jobs.filter(function (j) { return j.id === cfg.shiftEntries.job.fixed[device]; });
    }
    return jobs;
  };
  C.subJobsOf = function (jobId, uid) {
    return CT.S().jobs.filter(function (j) { return j.parentId === jobId && !j.archived && CT.jobActive(j) && (!uid || C.qualified(j, uid)); });
  };

  /* ---------------- geofence ---------------- */
  C.fencesFor = function (clockId, jobId, subId) {
    var S = CT.S();
    var cap = CT.plan.limit("geofences");
    if (!CT.plan.has("geofence")) return [];
    return S.geofences.filter(function (f, i) {
      if (i >= cap) return false;
      if (f.clockIds.indexOf(clockId) === -1) return false;
      return f.jobs === "all" || (jobId && f.jobs.indexOf(jobId) !== -1) || (subId && f.jobs.indexOf(subId) !== -1);
    });
  };
  /** -> {restricted, inside, fence, dist, buffer} for the simulated device (or a supplied fix). */
  C.fenceCheck = function (clockId, jobId, subId, fix) {
    var f = fix || TS.geo.current();
    var fences = C.fencesFor(clockId, jobId, subId);
    if (!fences.length) return { restricted: false, inside: true, fence: null, dist: 0 };
    if (f.lat == null) return { restricted: true, inside: false, fence: fences[0], dist: null, denied: true };
    var best = null;
    fences.forEach(function (fe) {
      var d = TS.geo.distance(f.lat, f.lng, fe.lat, fe.lng);
      if (!best || d - fe.radius < best.d - best.fe.radius) best = { fe: fe, d: d };
    });
    var buffer = f.accuracy != null && f.accuracy <= 10 ? 50 : 100;
    return { restricted: true, inside: best.d <= best.fe.radius, fence: best.fe, dist: best.d, buffer: buffer, outsideBeyondBuffer: best.d > best.fe.radius + buffer };
  };
  C.placeOf = function (id) { return id ? CT.place(id) : null; };
  C.locText = function (id) {
    var p = C.placeOf(id);
    if (!id) return "Not available";
    return p ? p.name : id;
  };

  /* ---------------- issues ---------------- */
  function hmOf(dt) { return D.hm(dt.slice(11, 16)); }
  C.issues = function (uid, from, to, includeIgnored) {
    var list = CT.cache.get("iss|" + uid + "|" + from + "|" + to, function () {
      var out = [];
      if (!CT.plan.has("tsIssues")) return out;
      var S = CT.S();
      var cfg = CT.cfgOf(uid).issues;
      var u = CT.user(uid);
      var today = CT.today();
      var end = to > today ? today : to;
      if (end < from) return out;
      D.range(from, end).forEach(function (date) {
        var dd = C.day(uid, date);
        var entries = C.entriesOn(uid, date);
        function add(type, ref, text, extra) {
          var key = uid + "|" + date + "|" + type + "|" + (ref || "");
          out.push(Object.assign({ key: key, uid: uid, date: date, type: type, ref: ref || "", text: text, ignored: !!S.ignoredIssues[key], ignorable: type !== "conflict" }, extra || {}));
        }
        // conflicts
        if (cfg.conflicts && CT.plan.has("conflicts")) {
          var shifts = entries.filter(function (e) { return e.type === "shift"; });
          for (var i = 1; i < shifts.length; i++) {
            for (var j = 0; j < i; j++) {
              var a = C.eff(shifts[j]);
              var b = C.eff(shifts[i]);
              if (b.start < a.end && a.start < b.end) add("conflict", shifts[j].id + "+" + shifts[i].id, "Overlapping shifts: " + D.fmtTime(a.start) + " to " + D.fmtTime(a.end) + " and " + D.fmtTime(b.start) + " to " + D.fmtTime(b.end), { kind: "overlap", a: shifts[j].id, b: shifts[i].id });
            }
          }
          entries.filter(function (e) { return e.type === "break"; }).forEach(function (br) {
            var rule = C.breakRule(br.breakId);
            if (rule && rule.paid) return;
            var bx = C.eff(br);
            shifts.forEach(function (sh) {
              var sx = C.eff(sh);
              if (bx.start < sx.end && sx.start < bx.end && bx.start > sx.start && bx.end < sx.end + 1) add("conflict", sh.id + ">" + br.id, "Unpaid break inside a shift: " + D.fmtTime(bx.start) + " to " + D.fmtTime(bx.end), { kind: "break-in-shift", shiftId: sh.id, breakId: br.id });
            });
          });
          var to = C.timeOffOn(uid, date);
          if (to.approved.length && shifts.length) add("conflict", "to:" + to.approved[0].req.id, "Approved time off overlaps a shift", { kind: "timeoff", reqId: to.approved[0].req.id, shiftId: shifts[0].id });
        }
        // breaks
        if (cfg.breaks && CT.plan.has("breaks")) {
          var rules = C.breakRulesFor(uid, date).filter(function (r) { return r.kind === "manual"; });
          var shiftTotal = dd.shifts.reduce(function (t, e) { return t + C.entryMin(e); }, 0) + dd.unpaidBreakMin * 0;
          var span = shiftTotal + dd.breaks.reduce(function (t, e) { return t + (C.breakRule(e.breakId) && !C.breakRule(e.breakId).paid ? C.entryMin(e) : 0); }, 0);
          var waived = dd.shifts.some(function (e) { return e.waived; });
          rules.forEach(function (r) {
            var taken = dd.breaks.filter(function (b) { return b.breakId === r.id; });
            if (r.requiredAfterMin && span >= r.requiredAfterMin && !taken.length && !(date === today && dd.running)) {
              if (waived && r.waivable) { if (cfg.waived) add("breakWaived", r.id, "Waived " + r.name + " break", { ignorable: true }); }
              else add("breakMissed", r.id, "Missed " + r.name + " break (shift longer than " + CT.hrs(r.requiredAfterMin, "hm") + ")", { rule: r.id });
            }
            taken.forEach(function (b) {
              var bs = hmOf(b.start);
              if (r.window && (bs < D.hm(r.window.from) || bs > D.hm(r.window.to))) add("breakOutside", b.id, r.name + " break started at " + D.fmtTime(b.start) + ", outside " + D.fmtTime(r.window.from) + " to " + D.fmtTime(r.window.to), { entryId: b.id, rule: r.id });
              else if (r.lateAfterMin && dd.shifts.length && D.diffMin(dd.shifts[0].start, b.start) > r.lateAfterMin) add("breakLate", b.id, r.name + " break was taken late (after " + CT.hrs(r.lateAfterMin, "hm") + " of work)", { entryId: b.id, rule: r.id });
              if (b.end && D.diffMin(b.start, b.end) < r.minutes) add("breakShort", b.id, r.name + " break was " + D.diffMin(b.start, b.end) + " min, required " + r.minutes + " min", { entryId: b.id, rule: r.id });
            });
          });
        }
        // missing pay rate
        if (cfg.missingRate && S.company.payRatesEnabled && dd.net > 0 && C.hourly(uid, date, null) == null) add("missingRate", "", u.name + " has no pay rate for this date", { ignorable: true });
        // auto clock-out
        if (cfg.autoClockOut) entries.forEach(function (e) {
          if (e.auto) add("autoClockOut", e.id, CT.autoReason(e), { entryId: e.id });
        });
        // outside geofence
        if (cfg.outsideFence) entries.forEach(function (e) {
          if (e.outside && e.pendingReq) add("outsideFence", e.id, "Clocked out outside the geofence, waiting for admin approval", { entryId: e.id });
          else if (e.outsideIn) add("outsideFence", e.id, "Clocked in outside the geofence", { entryId: e.id });
        });
        // pending time off
        if (cfg.pendingTimeOff) C.timeOffOn(uid, date).pending.forEach(function (p) { add("pendingTimeOff", p.req.id, "Pending " + (p.policy ? p.policy.name.toLowerCase() : "time off") + " request", { reqId: p.req.id }); });
        // empty working day
        if (cfg.emptyDays && date < today && !entries.length && !dd.spill && !CT.holidayOn(date) && date >= u.hired && (!u.terminatedOn || date <= u.terminatedOn) && !C.timeOffOn(uid, date).approved.length) {
          var sched = C.schedFor(uid, date, true).length;
          var wp = C.policyAt(uid, "working", date);
          var wd = wp && wp.days[D.dow(date)] ? wp.days[D.dow(date)].on : CT.cfgOf(uid).general.workDays.indexOf(D.dow(date)) !== -1;
          if (sched || wd) add("emptyDay", "", "No time recorded on a working day", { ignorable: true });
        }
      });
      return out;
    });
    return includeIgnored ? list : list.filter(function (i) { return !i.ignored; });
  };
  C.issueCount = function (uid, from, to) { return C.issues(uid, from, to).length; };
  C.conflicts = function (uid, from, to) { return C.issues(uid, from, to).filter(function (i) { return i.type === "conflict"; }); };
  CT.autoReason = function (e) {
    if (!e.auto) return "";
    var tmpl = K.AUTO_REASONS[e.auto.mode] || "This shift ended automatically";
    return tmpl.replace("{name}", CT.firstName(e.userId));
  };

  /* ---------------- timesheet assembly ---------------- */
  C.timesheet = function (uid, from, to) {
    return CT.cache.get("ts|" + uid + "|" + from + "|" + to, function () {
      var pay = C.pay(uid, from, to);
      var cfg = CT.cfgOf(uid);
      var issues = C.issues(uid, from, to, true);
      var days = D.range(from, to).map(function (date) {
        var p = pay.days[date];
        var sched = C.schedMin(uid, date);
        var to2 = C.timeOffOn(uid, date);
        var dd = C.day(uid, date);
        var dayIssues = issues.filter(function (i) { return i.date === date; });
        return {
          date: date, dow: D.dow(date), pay: p, day: dd, entries: C.entriesOn(uid, date), lock: C.lockState(uid, date), holiday: CT.holidayOn(date), timeOff: to2, schedMin: sched, sched: C.schedFor(uid, date, true),
          diff: dd.net - sched, issues: dayIssues, openIssues: dayIssues.filter(function (i) { return !i.ignored; }), overLimit: cfg.general.dailyLimitOn && CT.plan.has("dailyLimit") && dd.gross > cfg.general.dailyLimitH * 60,
          workDay: cfg.general.workDays.indexOf(D.dow(date)) !== -1,
        };
      });
      var weekMin = {};
      days.forEach(function (d) { var wk = C.weekStart(uid, d.date); weekMin[wk] = (weekMin[wk] || 0) + d.pay.net; });
      var incomplete = D.diffDays(from, to) + 1 < 7 || C.weekStart(uid, from) !== from;
      return { uid: uid, from: from, to: to, days: days, totals: pay.totals, weekMin: weekMin, issues: issues, incompleteWeek: incomplete };
    });
  };

  /* ---------------- summary per clock ---------------- */
  C.clockPeople = function (clockId, from, to) {
    // users assigned to the clock plus archived users who have entries in range
    return CT.allClockUsers(clockId).filter(function (u) {
      if (!u.archived) return !u.terminatedOn || u.terminatedOn >= from;
      return C.entriesIn(u.id, from, to).length > 0;
    });
  };
  C.periodStatus = function (uid, periodStart) {
    var a = C.approval(uid, periodStart);
    return { submitted: !!a.submittedAt, approved: !!a.approvedAt, exported: !!a.exportedAt, a: a };
  };
  C.summaryRows = function (clockId, from, to, periodStart) {
    var me = CT.meId();
    return C.clockPeople(clockId, from, to)
      .filter(function (u) { return CT.canManage(me, u.id) || u.id === me; })
      .map(function (u) {
        var ts = C.timesheet(u.id, from, to);
        var ps = periodStart ? C.periodStatus(u.id, periodStart) : { submitted: false, approved: false, exported: false, a: {} };
        return { user: u, ts: ts, totals: ts.totals, status: ps, issues: ts.issues.filter(function (i) { return !i.ignored; }), sched: ts.days.reduce(function (t, d) { return t + d.schedMin; }, 0) };
      });
  };

  /* ---------------- Payroll Prep ---------------- */
  C.prep = function (clockId, period) {
    var cfg = CT.cfg(clockId);
    var people = C.clockPeople(clockId, period.start, period.end);
    var res = { missing: [], pending: [], didntSubmit: [], issues: [], waiting: [], hired: [], progression: [], totals: { regular: 0, ot: 0, pto: 0, paid: 0, pay: 0 } };
    people.forEach(function (u) {
      var has = C.entriesIn(u.id, period.start, period.end).length > 0 || C.timeOffOn(u.id, period.start).approved.length > 0;
      if (!has && !u.hired) return;
      var miss = [];
      if (!u.workerType) miss.push("Worker type");
      if (!u.payType) miss.push("Pay type");
      if (u.otEligible == null) miss.push("Overtime eligibility");
      if (CT.S().company.payRatesEnabled && !C.rateRec(u.id, period.end)) miss.push("Pay rate");
      if (miss.length && (has || !u.archived)) res.missing.push({ uid: u.id, fields: miss });
      var st = C.periodStatus(u.id, period.start);
      var ts = C.timesheet(u.id, period.start, period.end);
      var t = ts.totals;
      res.totals.regular += t.regMin;
      res.totals.ot += t.otMin;
      res.totals.pto += t.ptoPaidMin;
      res.totals.paid += t.paidMin;
      res.totals.pay += t.pay;
      if (!has) return;
      var state = st.exported ? "Exported" : st.approved ? "Approved" : st.submitted ? "Submitted" : "Open";
      res.progression.push({ uid: u.id, state: state, hours: t.paidMin, pay: t.pay });
      if (cfg.payroll.approvalOn && cfg.payroll.requireSubmit && !st.submitted && !st.approved) res.didntSubmit.push({ uid: u.id });
      if (cfg.payroll.approvalOn && st.submitted && !st.approved) {
        var approver = u.managerId && cfg.payroll.approvers.indexOf(u.managerId) !== -1 && CT.canManage(u.managerId, u.id) ? u.managerId : cfg.payroll.approvers.filter(function (a) { return CT.canManage(a, u.id) && a !== u.id; })[0] || "u1";
        res.waiting.push({ uid: u.id, approver: approver });
      }
      ts.issues.filter(function (i) { return !i.ignored; }).forEach(function (i) { res.issues.push(i); });
    });
    S_pending(clockId, period).forEach(function (r) { res.pending.push(r); });
    CT.S().users.forEach(function (u) {
      var cl = CT.clockOf(u.id) || CT.S().clocks.filter(function (c) { return CT.groupMatches(CT.group(c.groupId), u); })[0];
      if (cl && cl.id === clockId) {
        if (u.hired >= period.start && u.hired <= period.end) res.hired.push({ uid: u.id, kind: "Hired", date: u.hired });
        if (u.terminatedOn && u.terminatedOn >= period.start && u.terminatedOn <= period.end) res.hired.push({ uid: u.id, kind: "Terminated", date: u.terminatedOn });
      }
    });
    return res;
  };
  function S_pending(clockId, period) {
    return CT.S().requests.filter(function (r) {
      if (r.status !== "pending" || r.clockId !== clockId) return false;
      var d = r.payload && (r.payload.date || (r.payload.start || "").slice(0, 10));
      return !d || (d >= period.start && d <= period.end);
    });
  }
  C.pendingRequests = function (clockId, uidFilter) {
    return CT.S().requests.filter(function (r) {
      if (r.status !== "pending") return false;
      if (clockId && r.clockId !== clockId) return false;
      if (uidFilter && r.userId !== uidFilter) return false;
      return true;
    });
  };

  /* ---------------- background processing ---------------- */
  var busy = false;
  function autoOut(S, e, endDT, mode, logTxt) {
    e.end = endDT;
    e.devEnd = "autoClockOut";
    e.auto = { mode: mode };
    e.endLoc = e.lastLoc || e.startLoc;
    var br = S.entries.filter(function (x) { return x.userId === e.userId && x.type === "break" && !x.end; })[0];
    if (br) { br.end = endDT; br.devEnd = "autoClockOut"; }
    var name = CT.userName(e.userId);
    CT.notify("autoClockedOut", name + " was automatically clocked out" + (logTxt ? " " + logTxt : "") + ".", { userId: e.userId, link: "#/timeclock/" + (e.clockId || "tc1") + "/timesheets/" + e.userId });
    CT.ta(e.userId, "Your shift ended automatically " + (logTxt || "") + ". Review it in Timesheets and ask your admin to fix the end time if needed.");
    CT.pushTo(e.userId, "Shift ended automatically", "Your shift on " + D.fmt(e.start, "ddd MMM D") + " ended at " + D.fmtTime(endDT) + ".", "autoClockedOut");
    CT.audit("Auto clock out", name, K.AUTO_REASONS[mode] ? K.AUTO_REASONS[mode].replace("{name}", name) : mode, "system");
    CT.emit("clockOut", { userId: e.userId, name: name, auto: true, mode: mode });
  }
  C.autoOut = autoOut;

  C.process = function () {
    if (busy) return;
    busy = true;
    var changed = false;
    try {
      var now = CT.now();
      var today = CT.today();
      CT.mut(function (S) {
        S.otNotified = S.otNotified || {};
        S.reminderLog = S.reminderLog || {};
        S.entries.forEach(function (e) {
          if (e.end) return;
          var cfg = CT.cfgOf(e.userId);
          var name = CT.userName(e.userId);
          if (e.type === "break") {
            var rule = C.breakRule(e.breakId);
            var el = D.diffMin(e.start, now);
            if (rule && rule.paid && rule.autoEnd && CT.plan.has("autoEndPaidBreak") && el >= rule.autoEnd.after) {
              var at = D.addMin(e.start, rule.autoEnd.after);
              e.end = at;
              e.devEnd = "autoClockOut";
              var shift = S.entries.filter(function (x) { return x.userId === e.userId && x.type === "shift" && !x.end; })[0];
              if (rule.autoEnd.action === "clockOut" && shift) {
                shift.end = at;
                shift.devEnd = "autoClockOut";
                shift.auto = { mode: "hourLimit" };
                CT.ta(e.userId, "Your paid " + rule.name.toLowerCase() + " break ended automatically after " + rule.autoEnd.after + " min and you were clocked out.", { label: "Clock In", kind: "clockIn" });
              } else if (shift) {
                S.entries.push({ id: CT.nid("e"), userId: e.userId, clockId: e.clockId, type: "break", breakId: "br_lunch", jobId: e.jobId, subJobId: e.subJobId, start: at, end: null, startLoc: e.startLoc, endLoc: null, dev: "pc", devEnd: null, employeeNote: "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: null, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false });
                CT.ta(e.userId, "Your paid " + rule.name.toLowerCase() + " break ended after " + rule.autoEnd.after + " min and switched to an unpaid break. Tap Clock In when you are back.", { label: "Clock In", kind: "clockIn" });
              }
              CT.pushTo(e.userId, "Break ended automatically", "Your paid break ended after " + rule.autoEnd.after + " minutes.", "break");
              changed = true;
            } else if (rule && cfg.reminders.breakEnd && CT.plan.has("reminders") && !e.reminded && el >= rule.minutes) {
              e.reminded = true;
              CT.pushTo(e.userId, "Time to end your break", "Your " + rule.name.toLowerCase() + " break is up. Tap End break when you are back.", "break");
              changed = true;
            }
            return;
          }
          var runMin = D.diffMin(e.start, now);
          var g = cfg.general;
          if (g.autoClockOutOn && CT.plan.has("autoClockOut") && runMin >= g.autoClockOutH * 60) {
            autoOut(S, e, D.addMin(e.start, g.autoClockOutH * 60), "hourLimit", "after " + g.autoClockOutH + " hours");
            changed = true;
            return;
          }
          var L = cfg.limitations;
          if (L.autoOutAtShiftEnd && CT.plan.has("limitations") && e.schedulerShiftId) {
            var sh = S.shifts.filter(function (s) { return s.id === e.schedulerShiftId; })[0];
            if (sh) {
              var lim = D.addMin(sh.date + "T" + sh.end, L.autoOutMode === "at" ? 0 : L.autoOutAfterMin);
              if (now >= lim && lim > e.start) {
                autoOut(S, e, lim, "schedulerShiftEnded", "at the end of the scheduled shift");
                changed = true;
                return;
              }
            }
          }
          if (g.dailyLimitOn && CT.plan.has("dailyLimit") && !e.limitNotified && runMin >= g.dailyLimitH * 60) {
            e.limitNotified = true;
            CT.notify("exceedsLimit", name + " has been clocked in for more than " + g.dailyLimitH + " hours.", { userId: e.userId, link: "#/timeclock/" + e.clockId + "/today" });
            if (cfg.reminders.dailyLimit && CT.plan.has("reminders")) CT.pushTo(e.userId, "Daily limit reached", "You have been clocked in for more than " + g.dailyLimitH + " hours. Remember to clock out.", "dailyLimit");
            changed = true;
          }
        });
        // reminders by time of day
        var hm = D.hm(now.slice(11, 16));
        var dow = D.dow(today);
        S.users.forEach(function (u) {
          if (u.archived || u.role === "owner" && false) return;
          var clk = CT.clockOf(u.id);
          if (!clk) return;
          var r = clk.settings.reminders;
          if (!CT.plan.has("reminders") || r.days.indexOf(dow) === -1) return;
          if (r.clockInOn && hm >= D.hm(r.clockIn) && hm < D.hm(r.clockIn) + 90) {
            var key = u.id + "|" + today + "|in";
            if (!S.reminderLog[key] && !C.running(u.id) && !C.entriesOn(u.id, today).length && !C.timeOffOn(u.id, today).approved.length && !CT.holidayOn(today)) {
              S.reminderLog[key] = true;
              CT.pushTo(u.id, "Time to clock in", "Don't forget to start your shift.", "reminder");
              changed = true;
            }
          }
          if (r.clockOutOn && hm >= D.hm(r.clockOut)) {
            var key2 = u.id + "|" + today + "|out";
            if (!S.reminderLog[key2] && C.running(u.id)) {
              S.reminderLog[key2] = true;
              CT.pushTo(u.id, "Time to clock out", "Your usual end of day has passed. Tap End Shift when you are done.", "reminder");
              changed = true;
            }
          }
        });
        // weekly timesheet email (simulated)
        if (dow === 1 && hm >= 480 && hm < 540) {
          var wkKey = "weekly|" + today;
          if (!S.reminderLog[wkKey] && S.weeklyEmail && S.weeklyEmail.users) {
            S.reminderLog[wkKey] = true;
            S.users.forEach(function (u) {
              if (u.archived || !CT.clockOf(u.id)) return;
              CT.out("email", u.id, "Your weekly timesheet summary", "Review last week's hours in Connecteam and submit if you haven't yet.", "weeklyTimesheet");
            });
            changed = true;
          }
        }
        // overtime approaching
        S.users.forEach(function (u) {
          if (u.archived) return;
          var clk = CT.clockOf(u.id);
          if (!clk) return;
          var pol = C.policyAt(u.id, "ot", today);
          if (!pol || pol.ruleIds.length < 2) return;
          var warn = clk.settings.general.overtimeWarnH * 60;
          var ws = C.weekStart(u.id, today);
          var key = u.id + "|" + ws;
          if (S.otNotified[key]) return;
          var t = C.pay(u.id, ws, D.addDays(ws, 6)).totals.net;
          if (t >= warn && t < 2400 + 600) {
            S.otNotified[key] = true;
            CT.notify("overtime", u.name + " is approaching overtime: " + CT.hrs(t, "hm") + " hours worked this week.", { userId: u.id, link: "#/timeclock/" + clk.id + "/timesheets/" + u.id });
            changed = true;
          }
        });
      }, { silent: true });
    } finally {
      busy = false;
    }
    if (changed) CT.store.notify();
    return changed;
  };

  /** The user whose phone is the simulated device. */
  CT.deviceUserId = function () { return CT.surface === "mobile" ? CT.meId() : null; };

  /** Evaluate geofence exit for the simulated device after the location changes. */
  C.geoCheck = function () {
    var uid = CT.deviceUserId();
    if (!uid) return;
    var e = C.running(uid);
    if (!e) return;
    var fix = TS.geo.current();
    var chk = C.fenceCheck(e.clockId, e.jobId, e.subJobId, fix);
    if (!chk.restricted) return;
    var cfg = CT.cfgOf(uid);
    var inside = chk.inside || (!chk.denied && !chk.outsideBeyondBuffer);
    if (chk.denied) inside = false;
    CT.mut(function (S) {
      var ent = S.entries.filter(function (x) { return x.id === e.id; })[0];
      if (inside) {
        if (ent.leftFenceAt) { ent.leftFenceAt = null; ent.lastLoc = fix.id; }
        return;
      }
      if (ent.leftFenceAt && !chk.denied) { ent.lastLoc = fix.id; return; }
      ent.leftFenceAt = CT.now();
      ent.lastLoc = fix.id;
      var fence = chk.fence;
      var name = CT.userName(uid);
      var act = fence.onLeave;
      if (chk.denied) {
        if (act === "auto" && CT.plan.has("geoAutoClockOut")) autoOut(S, ent, CT.now(), "disabledGpsPermission", "because location permissions were turned off");
        return;
      }
      CT.notify("geofence", name + " left the " + fence.name + " geofence.", { userId: uid, link: "#/timeclock/" + ent.clockId + "/today" });
      if (act === "auto" && CT.plan.has("geoAutoClockOut")) autoOut(S, ent, CT.now(), "geofenceExit", "because they left the working zone");
      else if (act === "remind") {
        CT.pushTo(uid, "You left the work site", "You are outside " + fence.name + ". Remember to clock out.", "geofence");
        CT.ta(uid, "You left " + fence.name + " while still clocked in. Remember to end your shift.");
      }
    });
  };
})();
