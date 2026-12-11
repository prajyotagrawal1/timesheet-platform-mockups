/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: time actions. Clock in/out, breaks, switch job, entries, requests, submit/approve/lock/close.
 * Every action validates permissions and rules and returns {ok, error?, warn?, ...}; the UI shows the result.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = CT.calc;
  var A = (CT.act = {});

  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }
  CT.deviceOf = function () { return CT.surface === "mobile" ? "mobile" : CT.surface === "kiosk" ? "kiosk" : "pc"; };
  var DEV_LABEL = { mobile: "Mobile app", pc: "Desktop", kiosk: "Kiosk", nfc: "NFC" };
  var fixOf = function (fix) { return fix || TS.geo.current(); };
  var locId = function (cfg, fix) {
    if (cfg.location.mode === "off" || fix.lat == null) return null;
    return fix.id;
  };

  /** Edit mode: "admin" when the actor may edit the user's timesheet, "self" for the user's own, else null. */
  A.mode = function (uid, actor) {
    var clock = CT.clockOf(uid);
    var cid = clock && clock.id;
    if (CT.can("editTimesheets", { actor: actor, clockId: cid, target: uid }) && CT.can("view", { actor: actor, clockId: cid, target: uid })) return "admin";
    if (actor === uid) return "self";
    return null;
  };
  A.dayBlock = function (uid, date, actor) {
    var ls = C.lockState(uid, date);
    var mode = A.mode(uid, actor);
    if (ls.closed) return "This pay period is closed. A Payroll Manager has to reopen it first.";
    if (ls.locked) return mode === "admin" ? "This day is locked. Unlock the day (or reopen the timesheet) before editing it." : "Can't edit. This day was locked by your admins";
    return null;
  };

  /* ---------------------------------------------------------------- clocking */
  A.clockIn = function (uid, o) {
    var opts = o || {};
    if (CT.V.offline || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      return fail("No internet connection. You need to be online to clock in or out.", { code: "offline" });
    }
    var S = CT.S();
    var clock = CT.clockOf(uid);
    if (!clock) return fail("You are not assigned to a time clock yet. Ask your admin to add you.");
    var cfg = clock.settings;
    var device = opts.device || CT.deviceOf();
    var today = CT.today();
    if (!CT.clockActive(clock)) return fail("This time clock is inactive on your current plan.");
    if (cfg.tracking.timesheetsApp) return fail("Clock in/out is turned off. Add your hours with Add shift on your timesheet.", { code: "timesheetsApp" });
    if (cfg.tracking.devices.indexOf(device) === -1) return fail("Clocking in from " + DEV_LABEL[device] + " is turned off for this time clock.");
    if (cfg.tracking.kioskOnly && CT.plan.has("kioskOnly") && device !== "kiosk") return fail("Clocking in is only available on the kiosk for this time clock.");
    if (C.running(uid)) return fail("You are already clocked in.");
    var ls = C.lockState(uid, today);
    if (ls.locked) return fail("Can't clock in. This day was locked by your admins");
    var fix = fixOf(opts.fix);
    var shift = opts.shiftId ? S.shifts.filter(function (s) { return s.id === opts.shiftId; })[0] : null;
    if (shift && !cfg.tracking.clockScheduled) return fail("Clocking in from scheduled shifts is turned off.");
    if (!shift && !cfg.tracking.clockUnscheduled) return fail("You can only clock in to scheduled shifts. Open your schedule and tap Start Shift.");
    if (!shift && CT.plan.has("limitations") && cfg.limitations.shiftOnly) return fail("You can only clock in within your scheduled shifts.");
    if (shift && CT.plan.has("limitations") && cfg.limitations.clockInWindow) {
      var opens = D.addMin(shift.date + "T" + shift.start, -cfg.limitations.windowMin);
      if (CT.now() < opens) return fail("Too early to clock in. Clock-in opens at " + D.fmtTime(opens) + ".", { code: "tooEarly", opensAt: opens });
    }
    var jobId = opts.jobId || (shift && shift.jobId) || null;
    var subId = opts.subJobId || (shift && shift.subJobId) || null;
    if (cfg.shiftEntries.job.mode === "fixed" && cfg.shiftEntries.job.fixed[device]) jobId = cfg.shiftEntries.job.fixed[device];
    var avail = C.jobsFor(uid, device);
    if (!avail.length) return fail("No jobs found", { code: "noJobs" });
    if (!jobId) return fail("Choose a job to clock in.", { code: "needJob" });
    if (!avail.some(function (j) { return j.id === jobId; })) return fail("You are not qualified for this job, or it is not assigned to your time clock.");
    var subs = C.subJobsOf(jobId, uid);
    if (subs.length && !subId) return fail("Choose a sub-job to clock in.", { code: "needSub" });
    if (subId && !subs.some(function (j) { return j.id === subId; })) return fail("You are not qualified for this sub-job.");
    if (cfg.location.required && fix.lat == null) return fail("Location sharing is required to clock in. Turn on location permissions for the app and try again.", { code: "needLocation" });
    var chk = C.fenceCheck(clock.id, jobId, subId, fix);
    var warn = null;
    var outsideIn = false;
    if (chk.restricted && !chk.inside) {
      if (cfg.location.fenceMode === "block") return fail("You're outside the allowed area" + (chk.fence ? " (" + chk.fence.name + ")" : "") + ". Move closer to the site to clock in.", { code: "outsideFence" });
      warn = "You clocked in outside the allowed area. Your admins will see this.";
      outsideIn = true;
    }
    if (opts.requireSelfie && !opts.selfie) return fail("A selfie is required to clock in.");
    var e = {
      id: CT.nid("e"), userId: uid, clockId: clock.id, type: "shift", breakId: null, jobId: jobId, subJobId: subId, start: CT.now(), end: null, startLoc: locId(cfg, fix), endLoc: null,
      dev: device, devEnd: null, employeeNote: opts.note || "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: shift ? shift.id : null,
      auto: null, selfieStart: opts.selfie || null, selfieEnd: null, outside: false, pendingReq: null, waived: false, outsideIn: outsideIn, lastLoc: locId(cfg, fix), tag: opts.tag || null,
    };
    CT.mut(function (st) {
      st.entries.push(e);
      if (shift) { shift.checkIn = shift.checkIn || {}; shift.checkIn[uid] = { at: e.start, loc: e.startLoc }; }
      CT.notify("clockInOut", CT.userName(uid) + " clocked in" + (outsideIn ? " outside the geofence" : "") + " on " + CT.jobName(jobId, subId) + ".", { userId: uid, link: "#/timeclock/" + clock.id + "/today", actor: uid });
      CT.emit(device === "nfc" ? "nfcClockIn" : "clockIn", { userId: uid, name: CT.userName(uid), jobId: jobId, outsideFence: outsideIn, late: false });
    });
    return ok({ entry: e, warn: warn });
  };

  /** Validates required shift entries. Returns {id: message}. */
  A.missingEntries = function (uid, vals) {
    var cfg = CT.cfgOf(uid);
    var errs = {};
    var v = vals || {};
    cfg.shiftEntries.fields.forEach(function (f) {
      if (f.required && (v[f.id] == null || v[f.id] === "")) errs[f.id] = f.name + " is required.";
    });
    return errs;
  };
  A.clockOut = function (uid, o) {
    var opts = o || {};
    var run = C.running(uid);
    if (!run) return fail("You are not clocked in.");
    if (C.openBreak(uid) && !opts.endBreak) return fail("You are on a break. End your break first.", { code: "onBreak" });
    var cfg = CT.cfgOf(uid);
    var errs = A.missingEntries(uid, opts.fields);
    if (Object.keys(errs).length) return fail("Fill in the required fields before you end your shift.", { fieldErrors: errs, code: "required" });
    var fix = fixOf(opts.fix);
    if (cfg.location.required && fix.lat == null) return fail("Location sharing is required to clock out. Turn on location permissions and try again.", { code: "needLocation" });
    var chk = C.fenceCheck(run.clockId, run.jobId, run.subJobId, fix);
    var outside = chk.restricted && !chk.inside && CT.plan.has("geofence");
    var needsApproval = outside && cfg.location.approvalOutsideFence;
    var minutes = 0;
    CT.mut(function (S) {
      var e = S.entries.filter(function (x) { return x.id === run.id; })[0];
      var now = CT.now();
      var ob = S.entries.filter(function (x) { return x.userId === uid && x.type === "break" && !x.end; })[0];
      if (ob) { ob.end = now; ob.endLoc = locId(cfg, fix); ob.devEnd = opts.device || CT.deviceOf(); }
      e.end = now;
      e.endLoc = locId(cfg, fix);
      e.devEnd = opts.device || CT.deviceOf();
      e.selfieEnd = opts.selfie || null;
      if (opts.note) e.employeeNote = e.employeeNote ? e.employeeNote + "\n" + opts.note : opts.note;
      e.att = Object.assign({}, e.att || {}, opts.fields || {});
      if (opts.waived) e.waived = true;
      e.leftFenceAt = null;
      minutes = D.diffMin(e.start, e.end);
      if (needsApproval) {
        var rq = { id: CT.nid("rq"), type: "fence", userId: uid, clockId: e.clockId, status: "pending", createdAt: now, note: "Clocked out outside the geofence (" + (chk.fence ? chk.fence.name : "site") + ").", payload: { date: D.date(e.start), start: e.start, end: e.end }, targetEntryId: e.id, original: { start: e.start, end: e.end }, decidedBy: null, decidedAt: null, declineReason: "" };
        S.requests.push(rq);
        e.outside = true;
        e.pendingReq = rq.id;
        CT.notify("pendingRequests", CT.userName(uid) + " clocked out outside the geofence and needs approval.", { userId: uid, link: "#/timeclock/" + e.clockId + "/requests" });
      }
      CT.notify("clockInOut", CT.userName(uid) + " clocked out (" + CT.hrs(minutes, "hm") + " h).", { userId: uid, link: "#/timeclock/" + e.clockId + "/today", actor: uid });
      CT.emit("clockOut", { userId: uid, name: CT.userName(uid), minutes: minutes });
      var sh = e.schedulerShiftId ? S.shifts.filter(function (s) { return s.id === e.schedulerShiftId; })[0] : null;
      if (sh) { sh.done = sh.done || {}; sh.done[uid] = { at: now }; }
    });
    return ok({ minutes: minutes, entryId: run.id, needsApproval: needsApproval, warn: needsApproval ? "You clocked out outside the allowed area. Your admins have to approve this shift." : null });
  };
  A.setEntryFields = function (entryId, vals) {
    CT.mut(function (S) { var e = S.entries.filter(function (x) { return x.id === entryId; })[0]; if (e) e.att = Object.assign({}, e.att || {}, vals); }, { silent: true });
  };

  A.startBreak = function (uid, breakId, o) {
    var run = C.running(uid);
    if (!run) return fail("Clock in before you start a break.");
    if (C.openBreak(uid)) return fail("You are already on a break.");
    var rule = C.breakRule(breakId);
    var allowed = C.breakRulesFor(uid, CT.today()).filter(function (r) { return r.kind === "manual"; });
    if (!rule || !allowed.some(function (r) { return r.id === rule.id; })) return fail("This break type is not available for you.");
    if (!CT.plan.has("breaks")) return fail("Breaks are not available on your plan.");
    var fix = fixOf(o && o.fix);
    var cfg = CT.cfgOf(uid);
    var e = { id: CT.nid("e"), userId: uid, clockId: run.clockId, type: "break", breakId: rule.id, jobId: run.jobId, subJobId: run.subJobId, start: CT.now(), end: null, startLoc: locId(cfg, fix), endLoc: null, dev: (o && o.device) || CT.deviceOf(), devEnd: null, employeeNote: "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: null, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false };
    CT.mut(function (S) { S.entries.push(e); });
    return ok({ entry: e, rule: rule });
  };
  A.endBreak = function (uid, o) {
    var br = C.openBreak(uid);
    if (!br) return fail("You are not on a break.");
    var rule = C.breakRule(br.breakId);
    var el = D.diffMin(br.start, CT.now());
    if (rule && rule.restrictEarly && rule.minutes && el < rule.minutes && CT.plan.has("breaks")) return fail("You can end this break after " + rule.minutes + " minutes (" + (rule.minutes - el) + " min left).", { code: "early" });
    var fix = fixOf(o && o.fix);
    var cfg = CT.cfgOf(uid);
    CT.mut(function (S) {
      var e = S.entries.filter(function (x) { return x.id === br.id; })[0];
      e.end = CT.now();
      e.endLoc = locId(cfg, fix);
      e.devEnd = (o && o.device) || CT.deviceOf();
    });
    return ok({ entry: br });
  };
  A.switchJob = function (uid, o) {
    var run = C.running(uid);
    if (!run) return fail("You are not clocked in.");
    if (C.openBreak(uid)) return fail("End your break before switching jobs.");
    if (!CT.plan.has("subJobs") && false) return fail("");
    var cfg = CT.cfgOf(uid);
    var avail = C.jobsFor(uid, (o && o.device) || CT.deviceOf());
    if (!o.jobId) return fail("Choose a job to switch to.", { code: "needJob" });
    if (!avail.some(function (j) { return j.id === o.jobId; })) return fail("No jobs found", { code: "noJobs" });
    var subs = C.subJobsOf(o.jobId, uid);
    if (subs.length && !o.subJobId) return fail("Choose a sub-job.", { code: "needSub" });
    if (o.jobId === run.jobId && (o.subJobId || null) === (run.subJobId || null)) return fail("You are already on this job.");
    var errs = A.missingEntries(uid, o.fields);
    if (Object.keys(errs).length) return fail("Fill in the required fields before you switch.", { fieldErrors: errs, code: "required" });
    var fix = fixOf(o.fix);
    var chk = C.fenceCheck(run.clockId, o.jobId, o.subJobId, fix);
    if (chk.restricted && !chk.inside && cfg.location.fenceMode === "block") return fail("You're outside the allowed area for this job.", { code: "outsideFence" });
    var n = null;
    CT.mut(function (S) {
      var e = S.entries.filter(function (x) { return x.id === run.id; })[0];
      var now = CT.now();
      e.end = now;
      e.endLoc = locId(cfg, fix);
      e.devEnd = (o && o.device) || CT.deviceOf();
      e.att = Object.assign({}, e.att || {}, o.fields || {});
      n = { id: CT.nid("e"), userId: uid, clockId: e.clockId, type: "shift", breakId: null, jobId: o.jobId, subJobId: o.subJobId || null, start: now, end: null, startLoc: locId(cfg, fix), endLoc: null, dev: e.dev, devEnd: null, employeeNote: "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: e.schedulerShiftId, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false, lastLoc: locId(cfg, fix) };
      S.entries.push(n);
    });
    return ok({ entry: n });
  };

  /* ---------------------------------------------------------------- requests */
  function pendingNotify(kind, uid, text, clockId) {
    CT.notify(kind, text, { userId: uid, link: "#/timeclock/" + clockId + "/requests", actor: uid });
    CT.notify("pendingRequests", CT.S().requests.filter(function (r) { return r.status === "pending"; }).length + " requests are pending approval.", { link: "#/timeclock/" + clockId + "/requests", actor: uid });
  }
  function makeRequest(S, o) {
    var rq = Object.assign({ id: CT.nid("rq"), status: "pending", createdAt: CT.now(), note: "", payload: {}, targetEntryId: null, original: null, decidedBy: null, decidedAt: null, declineReason: "" }, o);
    S.requests.push(rq);
    return rq;
  }
  A.futureCheck = function (uid, date, actor) {
    var cfg = CT.cfgOf(uid);
    if (date > CT.today() && A.mode(uid, actor) !== "admin" && !cfg.tracking.futureDates) return "You can't add or edit shifts and breaks for future dates.";
    return null;
  };
  function validateTimes(date, start, end, allowFuture) {
    if (!start || !end) return "Enter a start and an end time.";
    var s = date + "T" + start;
    var e = end <= start ? D.addDays(date, 1) + "T" + end : date + "T" + end;
    if (e <= s) return "End time has to be after the start time.";
    if (D.diffMin(s, e) > 24 * 60) return "A shift can't be longer than 24 hours.";
    if (!allowFuture && e > CT.now()) return "The end time can't be in the future.";
    return null;
  }
  A.endDT = function (date, start, end) { return end <= start ? D.addDays(date, 1) + "T" + end : date + "T" + end; };

  /**
   * A.addEntry({uid, actor, type:"shift"|"break", date, start, end, jobId, subJobId, breakId, note, managerNote, att})
   * Employees create a request when approval is required; admins create entries directly.
   */
  A.addEntry = function (o) {
    var actor = o.actor || CT.meId();
    var uid = o.uid;
    var mode = A.mode(uid, actor);
    var clock = CT.clockOf(uid);
    if (!clock) return fail("This user is not assigned to a time clock.");
    var cfg = clock.settings;
    if (!mode) return fail("You don't have the \u201cEdit Timesheets\u201d permission for " + CT.userName(uid) + ".");
    if (mode === "self" && !cfg.tracking.userAdd) return fail("Your admins turned off adding shifts and breaks manually.");
    if (mode === "self" && !cfg.tracking.timesheetAccess) return fail("You can't access timesheets on this time clock.");
    var block = A.dayBlock(uid, o.date, actor);
    if (block) return fail(block);
    var fut = A.futureCheck(uid, o.date, actor);
    if (fut) return fail(fut);
    if (!CT.plan.has("history") && D.diffDays(o.date, CT.today()) > 30) return fail("Timesheets older than 30 days are available on the Basic plan and above.");
    var tErr = validateTimes(o.date, o.start, o.end, mode === "admin" || cfg.tracking.futureDates);
    if (tErr) return fail(tErr, { field: "end" });
    var type = o.type || "shift";
    if (type === "shift") {
      if (!o.jobId) return fail("Choose a job.", { field: "jobId" });
      var avail = C.jobsFor(uid, null).map(function (j) { return j.id; });
      var job = CT.job(o.jobId);
      if (mode === "self" && avail.indexOf(o.jobId) === -1) return fail("You are not qualified for this job.", { field: "jobId" });
      if (job && C.subJobsOf(o.jobId, uid).length && !o.subJobId) return fail("Choose a sub-job.", { field: "subJobId" });
    } else if (!o.breakId) return fail("Choose a break type.", { field: "breakId" });
    var s = o.date + "T" + o.start;
    var e = A.endDT(o.date, o.start, o.end);
    var needsReq = mode === "self" && cfg.tracking.userAddApproval && CT.plan.has("modifyApprovals");
    var res = {};
    CT.mut(function (S) {
      var sub = S.approvals[uid + "|" + C.period(clock.id, o.date).start];
      if (sub && sub.submittedAt && mode === "self" && !needsReq) { sub.submittedAt = null; res.undidSubmission = true; }
      if (needsReq) {
        var rq = makeRequest(S, { type: type === "break" ? "break" : "shift", userId: uid, clockId: clock.id, note: o.note || "", payload: { date: o.date, start: s, end: e, jobId: o.jobId || null, subJobId: o.subJobId || null, breakId: o.breakId || null } });
        res.request = rq;
        pendingNotify("empAddsShift", uid, CT.userName(uid) + " sent a " + (type === "break" ? "break" : "shift") + " request for " + D.fmt(o.date, "ddd MMM D") + ".", clock.id);
        return;
      }
      var entry = { id: CT.nid("e"), userId: uid, clockId: clock.id, type: type, breakId: type === "break" ? o.breakId : null, jobId: o.jobId || null, subJobId: o.subJobId || null, start: s, end: e, startLoc: null, endLoc: null, dev: mode === "admin" && actor !== uid ? "admin" : CT.deviceOf(), devEnd: mode === "admin" && actor !== uid ? "admin" : CT.deviceOf(), employeeNote: mode === "self" ? o.note || "" : "", managerNote: mode === "admin" ? o.managerNote || o.note || "" : "", att: o.att || {}, createdBy: mode === "admin" && actor !== uid ? actor : null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: null, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false };
      if (!entry.jobId && type === "break") { var run = C.entriesOn(uid, o.date).filter(function (x) { return x.type === "shift"; })[0]; if (run) { entry.jobId = run.jobId; entry.subJobId = run.subJobId; } }
      // adding an unpaid break inside one shift splits that shift, like Connecteam
      if (type === "break" && mode === "admin") {
        var host = S.entries.filter(function (x) { return x.userId === uid && x.type === "shift" && x.end && x.start < s && x.end > e; })[0];
        if (host) {
          var tail = Object.assign({}, host, { id: CT.nid("e"), start: e, end: host.end, startLoc: null, att: {}, employeeNote: "", selfieStart: null, selfieEnd: null, auto: null });
          host.end = s;
          host.endLoc = null;
          S.entries.push(tail);
          res.split = true;
        }
      }
      S.entries.push(entry);
      res.entry = entry;
      CT.audit("Added " + type, CT.userName(uid), D.fmt(o.date, "MMM D") + " " + D.fmtTime(s) + " to " + D.fmtTime(e), actor);
      if (mode === "self") CT.notify("empAddsShift", CT.userName(uid) + " added a " + type + " for " + D.fmt(o.date, "ddd MMM D") + ".", { userId: uid, link: "#/timeclock/" + clock.id + "/timesheets/" + uid, actor: uid });
    });
    var warn = null;
    if (res.entry && res.entry.type === "shift" && C.entriesOn(uid, o.date).filter(function (x) { return x.type === "shift" && x.id !== res.entry.id && C.eff(x).start < C.eff(res.entry).end && C.eff(res.entry).start < C.eff(x).end; }).length) warn = "This shift overlaps another one. Resolve it from Conflicts on the timesheet.";
    return ok(Object.assign(res, { pending: !!res.request, warn: warn }));
  };

  /** A.editEntry(id, patch{date,start,end,jobId,subJobId,breakId,note,managerNote,startLoc,endLoc}, {actor, undoSubmission}) */
  A.editEntry = function (id, patch, o) {
    var opts = o || {};
    var actor = opts.actor || CT.meId();
    var e = C.entryById(id);
    if (!e) return fail("This entry no longer exists.");
    var uid = e.userId;
    var mode = A.mode(uid, actor);
    var clock = CT.clockOf(uid);
    var cfg = clock.settings;
    if (!mode) return fail("You don't have the \u201cEdit Timesheets\u201d permission for " + CT.userName(uid) + ".");
    if (mode === "self" && !cfg.tracking.userEdit) return fail("Your admins turned off editing shifts and breaks.");
    var block = A.dayBlock(uid, D.date(e.start), actor);
    if (block) return fail(block);
    var date = patch.date || D.date(e.start);
    if (patch.date && patch.date !== D.date(e.start)) { var b2 = A.dayBlock(uid, patch.date, actor); if (b2) return fail(b2); }
    var fut = A.futureCheck(uid, date, actor);
    if (fut) return fail(fut);
    var startT = patch.start != null ? patch.start : D.time(e.start);
    var endT = patch.end != null ? patch.end : e.end ? D.time(e.end) : "";
    if (e.end || patch.end) {
      var tErr = validateTimes(date, startT, endT, mode === "admin" || cfg.tracking.futureDates);
      if (tErr) return fail(tErr, { field: "end" });
    }
    if (e.type === "shift" && patch.jobId !== undefined) {
      if (!patch.jobId) return fail("Choose a job.", { field: "jobId" });
      if (C.subJobsOf(patch.jobId, uid).length && !patch.subJobId) return fail("Choose a sub-job.", { field: "subJobId" });
    }
    var needsReq = mode === "self" && cfg.tracking.userEditApproval && CT.plan.has("modifyApprovals");
    var newStart = date + "T" + startT;
    var newEnd = endT ? A.endDT(date, startT, endT) : e.end;
    var res = {};
    CT.mut(function (S) {
      var ent = S.entries.filter(function (x) { return x.id === id; })[0];
      var ps = C.period(clock.id, D.date(ent.start)).start;
      var sub = S.approvals[uid + "|" + ps];
      if (needsReq) {
        var rq = makeRequest(S, { type: "edit", userId: uid, clockId: clock.id, note: patch.note || "", targetEntryId: id, original: { start: ent.start, end: ent.end }, payload: { start: newStart, end: newEnd, jobId: patch.jobId !== undefined ? patch.jobId : ent.jobId, subJobId: patch.subJobId !== undefined ? patch.subJobId : ent.subJobId } });
        res.request = rq;
        pendingNotify("empEditsShift", uid, CT.userName(uid) + " asked to change a shift on " + D.fmt(D.date(ent.start), "ddd MMM D") + ".", clock.id);
        return;
      }
      if (sub && sub.submittedAt && mode === "self") { sub.submittedAt = null; res.undidSubmission = true; }
      var timeChanged = ent.start !== newStart || ent.end !== newEnd;
      if (timeChanged && !ent.modFrom) ent.modFrom = { start: ent.start, end: ent.end };
      ent.start = newStart;
      ent.end = newEnd;
      if (patch.jobId !== undefined) ent.jobId = patch.jobId;
      if (patch.subJobId !== undefined) ent.subJobId = patch.subJobId || null;
      if (patch.breakId) ent.breakId = patch.breakId;
      if (patch.startLoc !== undefined) ent.startLoc = patch.startLoc || null;
      if (patch.endLoc !== undefined) ent.endLoc = patch.endLoc || null;
      if (patch.note !== undefined) { if (mode === "admin" && actor !== uid && !patch.noteIsEmployee) ent.managerNote = patch.note; else ent.employeeNote = patch.note; }
      if (patch.managerNote !== undefined) ent.managerNote = patch.managerNote;
      if (patch.att) ent.att = Object.assign({}, ent.att || {}, patch.att);
      if (timeChanged || patch.jobId !== undefined) { ent.modBy = actor; ent.modAt = CT.now(); }
      if (ent.auto && timeChanged) ent.auto = ent.auto; // keeps the flag until admins ignore it
      CT.audit("Edited " + ent.type, CT.userName(uid), D.fmt(D.date(ent.start), "MMM D") + " " + D.fmtTime(ent.start) + " to " + (ent.end ? D.fmtTime(ent.end) : "running"), actor);
      if (mode === "self") CT.notify("empEditsShift", CT.userName(uid) + " edited a shift on " + D.fmt(D.date(ent.start), "ddd MMM D") + ".", { userId: uid, link: "#/timeclock/" + clock.id + "/timesheets/" + uid, actor: uid });
    });
    return ok(Object.assign(res, { pending: !!res.request }));
  };
  A.deleteEntry = function (id, o) {
    var actor = (o && o.actor) || CT.meId();
    var e = C.entryById(id);
    if (!e) return fail("This entry no longer exists.");
    var uid = e.userId;
    var mode = A.mode(uid, actor);
    var clock = CT.clockOf(uid);
    if (!mode) return fail("You don't have the \u201cEdit Timesheets\u201d permission for " + CT.userName(uid) + ".");
    var block = A.dayBlock(uid, D.date(e.start), actor);
    if (block) return fail(block);
    if (mode === "admin" && !CT.can("deleteEntries", { actor: actor, clockId: clock.id, target: uid })) return fail("You don't have the \u201cDelete shifts and breaks\u201d permission.");
    if (mode === "self") {
      if (!clock.settings.tracking.userEdit) return fail("Your admins turned off deleting shifts and breaks.");
      if (clock.settings.tracking.userEditApproval && CT.plan.has("modifyApprovals")) {
        CT.mut(function (S) {
          makeRequest(S, { type: "edit", userId: uid, clockId: clock.id, note: (o && o.note) || "Please delete this entry.", targetEntryId: id, original: { start: e.start, end: e.end }, payload: { delete: true } });
          pendingNotify("empEditsShift", uid, CT.userName(uid) + " asked to delete a " + e.type + " on " + D.fmt(D.date(e.start), "ddd MMM D") + ".", clock.id);
        });
        return ok({ pending: true });
      }
    }
    CT.mut(function (S) {
      S.entries = S.entries.filter(function (x) { return x.id !== id; });
      CT.audit("Deleted " + e.type, CT.userName(uid), D.fmt(D.date(e.start), "MMM D") + " " + D.fmtTime(e.start) + " to " + (e.end ? D.fmtTime(e.end) : "running"), actor);
    });
    return ok();
  };
  A.bulkDelete = function (uid, ids, actor) {
    var n = 0;
    var err = null;
    ids.forEach(function (id) { var r = A.deleteEntry(id, { actor: actor }); if (r.ok) n += 1; else err = err || r.error; });
    return n ? ok({ count: n, warn: err }) : fail(err || "Nothing to delete.");
  };

  /** Admin adds hours for a day or week from the Daily / Weekly total hover. */
  A.addHours = function (uid, date, minutes, actor) {
    var cfg = CT.cfgOf(uid);
    var start = cfg.general.defaultStart;
    var end = D.fromMin(D.hm(start) + minutes);
    if (D.hm(start) + minutes >= 1440) return fail("That is more than a day of hours.");
    var job = C.jobsFor(uid, null)[0];
    if (!job) return fail("No jobs found");
    var sub = C.subJobsOf(job.id, uid)[0];
    return A.addEntry({ uid: uid, actor: actor, type: "shift", date: date, start: start, end: end, jobId: job.id, subJobId: sub ? sub.id : null, note: "Hours added from the " + "timesheet totals" });
  };

  /* ---------------------------------------------------------------- request decisions */
  A.decide = function (reqId, approve, o) {
    var opts = o || {};
    var actor = opts.actor || CT.meId();
    var S = CT.S();
    var rq = S.requests.filter(function (r) { return r.id === reqId; })[0];
    if (!rq) return fail("This request no longer exists.");
    if (rq.status !== "pending") return fail("This request was already " + rq.status + ".");
    if (!CT.can("approveRequests", { actor: actor, clockId: rq.clockId, target: rq.userId })) return fail("You don't have the \u201cApprove Requests\u201d permission for " + CT.userName(rq.userId) + ".");
    if (actor === rq.userId && CT.cfg(rq.clockId).payroll.preventSelf && !CT.isOwner(actor)) return fail("Admins can't approve their own requests on this time clock.");
    var date = rq.payload && (rq.payload.date || D.date(rq.payload.start || ""));
    var tgt = rq.targetEntryId ? C.entryById(rq.targetEntryId) : null;
    var day = date || (tgt ? D.date(tgt.start) : null);
    if (approve && day) {
      var ls = C.lockState(rq.userId, day);
      if (ls.closed) return fail("This request is in a closed pay period.");
      if (ls.locked) return fail("This request falls on a locked day. Unlock the day first, then approve it.", { code: "locked" });
    }
    if (!approve && opts.reason == null) opts.reason = "";
    var out = {};
    CT.mut(function (s) {
      var r = s.requests.filter(function (x) { return x.id === reqId; })[0];
      r.status = approve ? "approved" : "declined";
      r.decidedBy = actor;
      r.decidedAt = CT.now();
      if (!approve) r.declineReason = opts.reason || "";
      if (approve) {
        if (r.type === "shift" || r.type === "break") {
          var p = r.payload;
          s.entries.push({ id: CT.nid("e"), userId: r.userId, clockId: r.clockId, type: r.type === "break" ? "break" : "shift", breakId: p.breakId || null, jobId: p.jobId || null, subJobId: p.subJobId || null, start: p.start, end: p.end, startLoc: null, endLoc: null, dev: "mobile", devEnd: "mobile", employeeNote: r.note || "", managerNote: "", att: {}, createdBy: null, modBy: null, modAt: null, modFrom: null, schedulerShiftId: null, auto: null, selfieStart: null, selfieEnd: null, outside: false, pendingReq: null, waived: false, viaRequest: r.id });
        } else if (r.type === "edit") {
          var ent = s.entries.filter(function (x) { return x.id === r.targetEntryId; })[0];
          if (ent && r.payload.delete) s.entries = s.entries.filter(function (x) { return x.id !== ent.id; });
          else if (ent) {
            if (!ent.modFrom) ent.modFrom = { start: ent.start, end: ent.end };
            ent.start = r.payload.start;
            ent.end = r.payload.end;
            if (r.payload.jobId !== undefined) ent.jobId = r.payload.jobId;
            if (r.payload.subJobId !== undefined) ent.subJobId = r.payload.subJobId;
            ent.modBy = r.userId;
            ent.modAt = CT.now();
          }
        } else if (r.type === "fence") {
          var fe = s.entries.filter(function (x) { return x.id === r.targetEntryId; })[0];
          if (fe) { fe.outside = false; fe.pendingReq = null; fe.outsideApproved = true; }
        }
      } else if (r.type === "fence") {
        var fe2 = s.entries.filter(function (x) { return x.id === r.targetEntryId; })[0];
        if (fe2) { fe2.pendingReq = null; fe2.outside = true; fe2.fenceDeclined = true; }
      }
      CT.ta(r.userId, "Your " + (r.type === "edit" ? "shift change" : r.type === "break" ? "break" : r.type === "fence" ? "clock-out" : "shift") + " request was " + (approve ? "approved." : "declined" + (opts.reason ? ": " + opts.reason : ".")));
      CT.pushTo(r.userId, "Request " + r.status, (approve ? "Approved by " : "Declined by ") + CT.userName(actor) + ".", "adminDecision");
      CT.notify("adminDecision", CT.userName(actor) + " " + r.status + " " + CT.userName(r.userId) + "'s request.", { userId: r.userId, link: "#/timeclock/" + r.clockId + "/requests", actor: actor });
      CT.audit((approve ? "Approved" : "Declined") + " request", CT.userName(r.userId), r.type + (opts.reason ? ": " + opts.reason : ""), actor);
      out.req = r;
    });
    return ok(out);
  };

  /* ---------------------------------------------------------------- submit / approve / lock / close */
  A.canSubmit = function (uid) {
    var cfg = CT.cfgOf(uid);
    return CT.plan.has("employeeSubmit") && cfg.payroll.approvalOn;
  };
  A.submit = function (uid, periodStart, actor) {
    var by = actor || CT.meId();
    var clock = CT.clockOf(uid);
    if (by !== uid && !CT.can("editTimesheets", { actor: by, clockId: clock.id, target: uid })) return fail("Only the user can submit their timesheet.");
    if (!A.canSubmit(uid)) return fail("Timesheet submission is turned off for this time clock.");
    var key = uid + "|" + periodStart;
    var a = C.approval(uid, periodStart);
    if (a.approvedAt) return fail("This timesheet is already approved.");
    if (a.submittedAt) return fail("You already submitted this timesheet.");
    var pend = CT.S().requests.filter(function (r) { return r.status === "pending" && r.userId === uid; }).length;
    var open = C.timesheet(uid, periodStart, C.period(clock.id, periodStart).end).issues.filter(function (i) { return !i.ignored && i.type === "autoClockOut"; });
    CT.mut(function (S) {
      S.approvals[key] = Object.assign({ submittedAt: null, approvedBy: null, approvedAt: null, exportedAt: null, exportTarget: null, reopenedBy: null }, S.approvals[key] || {}, { submittedAt: CT.now() });
      CT.notify("submitted", CT.userName(uid) + " submitted their timesheet for " + C.periodLabel({ start: periodStart, end: C.period(clock.id, periodStart).end }) + ".", { userId: uid, link: "#/timeclock/" + clock.id + "/timesheets/" + uid, actor: uid });
      CT.emit("timesheetSubmitted", { userId: uid, name: CT.userName(uid), periodStart: periodStart });
      CT.audit("Submitted timesheet", CT.userName(uid), "Pay period " + periodStart, by);
    });
    return ok({ warn: pend ? "You still have " + CT.plural(pend, "pending request") + ". Your admins will review them." : open.length ? "This period includes an automatic clock out. Review it before payroll runs." : null });
  };
  A.undoSubmission = function (uid, periodStart) {
    CT.mut(function (S) { var a = S.approvals[uid + "|" + periodStart]; if (a && !a.approvedAt) a.submittedAt = null; });
  };
  A.approverCheck = function (uid, actor, which) {
    var clock = CT.clockOf(uid);
    var cid = clock.id;
    var cfg = clock.settings;
    var perm = which === "reopen" ? "reopenTimesheets" : "approveTimesheets";
    if (!CT.can(perm, { actor: actor, clockId: cid, target: uid })) return "You don't have the \u201c" + CT.permLabel(perm) + "\u201d permission for " + CT.userName(uid) + ".";
    if (!CT.isApprover(cid, actor, which)) return "You are not on the list of admins who can " + (which === "reopen" ? "reopen" : "approve") + " timesheets on this time clock.";
    if (which !== "reopen" && actor === uid && cfg.payroll.preventSelf && !CT.isOwner(actor)) return "Admins can't approve or lock their own timesheet on this time clock.";
    return null;
  };
  /** -> {ok} | {needsConfirm:"notOver"} | {ok:false,error} */
  A.approve = function (uid, periodStart, o) {
    var opts = o || {};
    var actor = opts.actor || CT.meId();
    var clock = CT.clockOf(uid);
    if (!CT.gate("tsApproval")) return fail("");
    if (!clock.settings.payroll.approvalOn) return fail("Timesheet approval is turned off for this time clock.");
    var period = C.period(clock.id, periodStart);
    if (C.isClosed(clock.id, period.start)) return fail("This pay period is closed.");
    var why = A.approverCheck(uid, actor, "approve");
    if (why) return fail(why);
    var a = C.approval(uid, period.start);
    if (a.approvedAt) return fail("This timesheet is already approved.");
    if (clock.settings.payroll.requireSubmit && !a.submittedAt && !CT.isOwner(actor)) return fail(CT.userName(uid) + " hasn't submitted their timesheet yet. Remind them from Payroll Prep.", { code: "notSubmitted" });
    if (CT.today() <= period.end && !opts.anyway) return { ok: false, needsConfirm: "notOver", error: "Pay period isn't over yet" };
    CT.mut(function (S) {
      var key = uid + "|" + period.start;
      S.approvals[key] = Object.assign({ submittedAt: null, exportedAt: null, exportTarget: null, reopenedBy: null }, S.approvals[key] || {}, { approvedBy: actor, approvedAt: CT.now() });
      D.range(period.start, period.end).forEach(function (d) { if (!S.locks[uid + "|" + d]) S.locks[uid + "|" + d] = { by: actor, at: CT.now(), via: "approval" }; });
      CT.audit("Approved timesheet", CT.userName(uid), "Pay period " + period.start + " to " + period.end, actor);
      CT.emit("timesheetApproved", { userId: uid, name: CT.userName(uid), periodStart: period.start, by: actor });
      CT.pushTo(uid, "Timesheet approved", "Your timesheet for " + period.label + " was approved.", "adminDecision");
    });
    return ok();
  };
  A.approveMany = function (uids, periodStart, o) {
    var done = 0;
    var errs = [];
    var needConfirm = false;
    uids.forEach(function (u) {
      var r = A.approve(u, periodStart, o);
      if (r.ok) done += 1;
      else if (r.needsConfirm) needConfirm = true;
      else errs.push(CT.userName(u) + ": " + r.error);
    });
    return { ok: done > 0 || (!errs.length && !needConfirm), count: done, errors: errs, needsConfirm: needConfirm && !done ? "notOver" : null };
  };
  A.reopen = function (uid, periodStart, o) {
    var actor = (o && o.actor) || CT.meId();
    var clock = CT.clockOf(uid);
    var period = C.period(clock.id, periodStart);
    if (C.isClosed(clock.id, period.start)) return fail("This pay period is closed. Reopen the pay period first.");
    var why = A.approverCheck(uid, actor, "reopen");
    if (why) return fail(why);
    var a = C.approval(uid, period.start);
    if (!a.approvedAt) return fail("This timesheet is not approved.");
    CT.mut(function (S) {
      var key = uid + "|" + period.start;
      S.approvals[key] = Object.assign({}, S.approvals[key], { approvedBy: null, approvedAt: null, exportedAt: null, exportTarget: null, submittedAt: null, reopenedBy: actor });
      D.range(period.start, period.end).forEach(function (d) { var l = S.locks[uid + "|" + d]; if (l && l.via === "approval") delete S.locks[uid + "|" + d]; });
      CT.audit("Reopened timesheet", CT.userName(uid), "Pay period " + period.start + " to " + period.end, actor);
      CT.pushTo(uid, "Timesheet reopened", "Your timesheet for " + period.label + " was reopened. Review it and submit again.", "adminDecision");
    });
    return ok();
  };
  A.lockDay = function (uid, date, lock, o) {
    var actor = (o && o.actor) || CT.meId();
    var clock = CT.clockOf(uid);
    if (!CT.gate("lockDays")) return fail("");
    if (!CT.can("lockDays", { actor: actor, clockId: clock.id, target: uid })) return fail("You don't have the \u201cLock and unlock days\u201d permission for " + CT.userName(uid) + ".");
    if (actor === uid && clock.settings.payroll.preventSelf && !CT.isOwner(actor)) return fail("Admins can't lock their own timesheet on this time clock.");
    var ls = C.lockState(uid, date);
    if (ls.closed) return fail("This pay period is closed.");
    var ps = C.period(clock.id, date).start;
    if (!lock && ls.lock && ls.lock.via === "approval" && C.approval(uid, ps).approvedAt) return fail("This day is locked by the approved timesheet. Reopen the timesheet to unlock it.");
    if (lock && ls.locked) return fail("This day is already locked.");
    if (date > CT.today() && lock) return fail("You can't lock a future day.");
    CT.mut(function (S) {
      if (lock) S.locks[uid + "|" + date] = { by: actor, at: CT.now(), via: "manual" };
      else delete S.locks[uid + "|" + date];
      CT.audit(lock ? "Locked day" : "Unlocked day", CT.userName(uid), D.fmt(date, "ddd MMM D"), actor);
      CT.emit(lock ? "dayLocked" : "dayUnlocked", { userId: uid, date: date, by: actor });
    });
    return ok();
  };
  A.lockDays = function (uid, dates, lock, actor) {
    var n = 0;
    var err = null;
    dates.forEach(function (d) { var r = A.lockDay(uid, d, lock, { actor: actor }); if (r.ok) n += 1; else err = err || r.error; });
    return n ? ok({ count: n }) : fail(err || "Nothing to change.");
  };
  A.closePeriod = function (clockId, periodStart, actor) {
    var by = actor || CT.meId();
    if (!CT.gate("closePeriods")) return fail("");
    if (!CT.cfg(clockId).payroll.closePeriods) return fail("Closing pay periods is turned off. Turn it on in Settings > Payroll.");
    if (!CT.can("payrollManager", { actor: by, clockId: clockId })) return fail("You need the \u201cPayroll Manager\u201d permission to close a pay period.");
    var p = C.period(clockId, periodStart);
    if (CT.today() <= p.end) return fail("Pay period isn't over yet. You can close it after " + D.fmt(p.end, "MMM D") + ".");
    if (C.isClosed(clockId, p.start)) return fail("This pay period is already closed.");
    CT.mut(function (S) {
      S.closedPeriods[clockId + "|" + p.start] = { by: by, at: CT.now() };
      CT.audit("Closed pay period", CT.clock(clockId).name, p.label, by);
    });
    return ok();
  };
  A.reopenPeriod = function (clockId, periodStart, actor) {
    var by = actor || CT.meId();
    if (!CT.can("payrollManager", { actor: by, clockId: clockId })) return fail("You need the \u201cPayroll Manager\u201d permission to reopen a pay period.");
    var p = C.period(clockId, periodStart);
    if (!C.isClosed(clockId, p.start)) return fail("This pay period is not closed.");
    CT.mut(function (S) {
      delete S.closedPeriods[clockId + "|" + p.start];
      CT.audit("Reopened pay period", CT.clock(clockId).name, p.label, by);
    });
    return ok();
  };

  /* ---------------------------------------------------------------- issues and conflicts */
  A.ignoreIssue = function (issue, ignore, actor) {
    var by = actor || CT.meId();
    var clock = CT.clockOf(issue.uid);
    if (issue.type === "conflict") return fail("Conflicts can't be ignored. Resolve them.");
    if (!CT.can("ignoreIssues", { actor: by, clockId: clock.id, target: issue.uid })) return fail("You don't have the \u201cIgnore timesheet issues\u201d permission.");
    if (!ignore && !CT.can("approveTimesheets", { actor: by, clockId: clock.id, target: issue.uid })) return fail("Un-ignoring an issue needs the \u201cApprove Timesheet\u201d permission.");
    CT.mut(function (S) {
      if (ignore) S.ignoredIssues[issue.key] = { by: by, at: CT.now() };
      else delete S.ignoredIssues[issue.key];
      CT.audit(ignore ? "Ignored issue" : "Un-ignored issue", CT.userName(issue.uid), issue.text, by);
    });
    return ok();
  };
  A.ignoreMany = function (issues, actor) {
    var n = 0;
    var err = null;
    issues.forEach(function (i) { var r = A.ignoreIssue(i, true, actor); if (r.ok) n += 1; else if (i.type !== "conflict") err = err || r.error; });
    return n ? ok({ count: n }) : fail(err || "Nothing to ignore.");
  };
  /** how: cutStart | cutEnd | split | deleteTimeOff | rejectTimeOff */
  A.resolveConflict = function (issue, how, actor) {
    var by = actor || CT.meId();
    var uid = issue.uid;
    var clock = CT.clockOf(uid);
    if (!CT.gate("conflicts")) return fail("");
    if (!CT.can("editTimesheets", { actor: by, clockId: clock.id, target: uid })) return fail("You don't have the \u201cEdit Timesheets\u201d permission for " + CT.userName(uid) + ".");
    var block = A.dayBlock(uid, issue.date, by);
    if (block) return fail(block);
    var done = "";
    CT.mut(function (S) {
      if (issue.kind === "overlap") {
        var a = S.entries.filter(function (x) { return x.id === issue.a; })[0];
        var b = S.entries.filter(function (x) { return x.id === issue.b; })[0];
        if (!a || !b) return;
        var first = a.start <= b.start ? a : b;
        var second = first === a ? b : a;
        if (how === "cutStart") {
          if (!second.modFrom) second.modFrom = { start: second.start, end: second.end };
          second.start = first.end;
          second.modBy = by;
          second.modAt = CT.now();
          done = "Cut the start of the second shift to " + D.fmtTime(first.end) + ".";
        } else {
          if (!first.modFrom) first.modFrom = { start: first.start, end: first.end };
          first.end = second.start;
          first.modBy = by;
          first.modAt = CT.now();
          done = "Cut the end of the first shift to " + D.fmtTime(second.start) + ".";
        }
      } else if (issue.kind === "break-in-shift") {
        var sh = S.entries.filter(function (x) { return x.id === issue.shiftId; })[0];
        var br = S.entries.filter(function (x) { return x.id === issue.breakId; })[0];
        if (!sh || !br) return;
        var tail = Object.assign({}, sh, { id: CT.nid("e"), start: br.end, end: sh.end, startLoc: null, att: {}, employeeNote: "", auto: null });
        sh.end = br.start;
        sh.modBy = by;
        sh.modAt = CT.now();
        S.entries.push(tail);
        done = "Split the shift around the break.";
      } else if (issue.kind === "timeoff") {
        var r = S.toRequests.filter(function (x) { return x.id === issue.reqId; })[0];
        if (!r) return;
        r.status = how === "rejectTimeOff" ? "declined" : "deleted";
        r.decidedBy = by;
        r.decidedAt = CT.now();
        done = how === "rejectTimeOff" ? "Rejected the time off." : "Deleted the time off.";
      }
      S.conflictLog = S.conflictLog || [];
      S.conflictLog.unshift({ id: CT.nid("cl"), at: CT.now(), uid: uid, date: issue.date, text: issue.text, how: how, result: done, by: by });
      CT.audit("Resolved conflict", CT.userName(uid), done, by);
    });
    return ok({ message: done });
  };

  A.remind = function (uids, text) {
    uids.forEach(function (u) { CT.pushTo(u, "Connecteam reminder", text, "reminder"); });
    CT.mut(function () {}, { silent: true });
    return ok({ count: uids.length });
  };
  A.chat = function (uids, text, name) {
    var me = CT.meId() || "u1";
    var list = uids.filter(function (u) { return u !== me; });
    if (!list.length) return fail("Choose at least one person to message.");
    if (list.length > 1 && !CT.plan.has("chatMulti")) { CT.gate("chatMulti"); return fail(""); }
    CT.mut(function (S) {
      var members = [me].concat(list);
      var existing = list.length === 1 ? S.chats.filter(function (c) { return c.kind === "dm" && c.memberIds.length === 2 && c.memberIds.indexOf(list[0]) !== -1 && c.memberIds.indexOf(me) !== -1; })[0] : null;
      var chat = existing || { id: CT.nid("ch"), name: name || "", kind: list.length > 1 ? "group" : "dm", memberIds: members, messages: [] };
      if (!existing) S.chats.unshift(chat);
      chat.messages.push({ id: CT.nid("m"), at: CT.now(), from: me, text: text });
      list.forEach(function (u) { CT.pushTo(u, CT.userName(me), text, "chat"); });
    });
    return ok({ count: list.length });
  };
  A.cancelRequest = function (id, uid) {
    var r = CT.S().requests.filter(function (x) { return x.id === id; })[0];
    if (!r || r.userId !== uid) return fail("This isn't your request.");
    if (r.status !== "pending") return fail("This request was already " + r.status + ".");
    CT.mut(function () {
      r.status = "cancelled";
      r.decidedAt = CT.now();
      var e = r.targetEntryId ? CT.S().entries.filter(function (x) { return x.id === r.targetEntryId; })[0] : null;
      if (e && e.pendingReq === r.id) e.pendingReq = null;
    });
    return ok();
  };
})();
