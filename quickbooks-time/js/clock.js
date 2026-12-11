/* QuickBooks Time mock-up: clock in/out/switch/break, remote punches, breaks, GPS, offline sync and background automation. */
(function () {
  "use strict";
  var D = TS.d, C = QB.calc, K = QB.clock;

  QB.nowMin = function () { return TS.clock.isoMin(); };
  QB.cfFor = function (scope, jobId) {
    if (!QB.addon("customFields")) return [];
    return QB.st().customFields.filter(function (f) { return f.active && f.scope === scope && (!f.jobs.length || f.jobs.indexOf(jobId) !== -1); });
  };
  QB.newTsId = function () { var s = QB.st(); s.nextT += 1; return "t" + (s.nextT - 1); };
  QB.ts.log = function (tsId, action, details, via, actor) {
    var s = QB.st();
    s.history.push({ id: "h" + (s.history.length + 1) + "_" + Math.random().toString(36).slice(2, 5), tsId: tsId, at: QB.nowMin(), actor: actor === undefined ? QB.meId() : actor, action: action, details: details || "", via: via || (QB.sess.surface === "mobile" ? "iOS or Android" : QB.sess.surface === "kiosk" ? "Kiosk" : "Website"), loc: via || "Website" });
  };

  /* ---------------- status ---------------- */
  K.status = function (uid) {
    var t = QB.ts.active(uid);
    if (!t) return { state: "out", t: null };
    var isBreak = QB.ts.isBreak(t);
    return { state: isBreak ? "break" : "in", t: t };
  };
  K.dayTotals = function (uid) {
    var today = TS.clock.today();
    var ws = D.weekStart(today, QB.st().company.weekStart);
    var day = C.hours(uid, today, today).totals;
    var week = C.hours(uid, ws, D.addDays(ws, 6)).totals;
    var st = K.status(uid);
    return { current: st.t ? Math.max(0, D.diffMin(st.t.start, QB.nowMin())) : 0, day: day.work, week: week.work, ot: week.ot + week.dt, dayPto: day.pto, weekPto: week.pto, weekReg: week.regular };
  };
  K.locTracking = function (u) { var t = u.locationTracking; return t && t !== "inherit" ? t : QB.st().settings.location.tracking; };
  /** Location stored with a punch, or null (web, kiosk without location, offline, tracking off). */
  K.fixFor = function (via, uid, opts) {
    var u = QB.user(uid), o = opts || {};
    if (via !== "iOS or Android") {
      if (via === "Kiosk") { var k = TS.byId(QB.st().kiosks, QB.sess.kiosk.deviceId); if (k && k.prefs.recordLocation) { var p = TS.byId(TS.geo.places, "hq"); return { lat: p.lat, lng: p.lng, acc: 20, place: p.name }; } }
      return null;
    }
    if (o.offline || (QB.sess.offline && QB.sess.persona && QB.meId() === uid)) return null;
    if (K.locTracking(u) === "off") return null;
    var f = o.fix || (QB.meId() === uid ? TS.geo.current() : null);
    if (!f || f.lat == null) return null;
    return { lat: f.lat, lng: f.lng, acc: f.accuracy || 12, place: f.name };
  };
  K.fence = function (job, fix) {
    if (!job || !QB.hasFeature("geofencing") || !job.geofence || !job.geofence.enabled || job.lat == null || !fix) return null;
    var d = TS.geo.distance(fix.lat, fix.lng, job.lat, job.lng);
    return { dist: d, inside: d <= job.geofence.radius, radius: job.geofence.radius };
  };
  K.requiredMissing = function (t, cf, notes) {
    var miss = [];
    var vals = cf || t.customFields || {};
    QB.cfFor("timesheet", t.jobcodeId).forEach(function (f) { if (f.required && !String(vals[f.id] == null ? "" : vals[f.id]).trim()) miss.push(f.name); });
    if (QB.st().settings.timeEntry.requireNotes && !String(notes == null ? t.notes : notes).trim()) miss.push("Notes");
    return miss;
  };

  function checkAccess(u, via, actorIsSelf) {
    if (!u) return "Unknown team member.";
    if (!u.active) return u.name + " is archived.";
    if (!u.access) return "Access is turned off for " + u.name + ".";
    if (!actorIsSelf) return "";
    if (via === "Website" && !QB.hasWeb(u)) return "Your account is set up for the mobile app only.";
    if (via === "iOS or Android" && !QB.hasMobile(u)) return u.perms.mobile ? "Mobile time tracking is turned off for the company." : "You don't have the Mobile time entry permission.";
    if (via === "Kiosk" && !QB.hasKiosk(u)) return "You don't have the Kiosk time entry permission.";
    return "";
  }
  function newTs(u, d, start, via, fix, extra) {
    var job = d.jobcodeId ? QB.jc(d.jobcodeId) : null;
    var t = { id: QB.newTsId(), userId: u.id, type: "regular", date: D.date(start), start: start, end: null, jobcodeId: d.jobcodeId || "", serviceItemId: d.serviceItemId || null, classId: d.classId || (job ? (QB.cls(QB.classByCustomer(job)) ? QB.classByCustomer(job) : null) : null), billable: d.billable != null ? !!d.billable : job ? !!job.billable : false, billableRate: d.billableRate != null ? d.billableRate : job ? job.billableRate : 0, notes: d.notes || "", customFields: d.customFields || {}, attachments: d.attachments || [], via: via, flags: [], miles: 0, tz: u.tz };
    if (fix) { t.locIn = fix; t.points = [{ at: start, lat: fix.lat, lng: fix.lng, acc: fix.acc, type: "in" }]; }
    Object.assign(t, extra || {});
    return t;
  }
  QB.classByCustomer = function (job) { var c = QB.customerOf(job.id); return { c1: "cl2", c2: "cl2", c3: "cl2", c4: "cl3", c5: "cl2", c0: "cl4" }[c && c.id] || null; };

  /* ---------------- clock in ---------------- */
  /** K.in(uid, data, ctx): data {jobcodeId, serviceItemId, classId, billable, notes, customFields, attachments, scheduleEventId}; ctx {via, remote, actor, offlineAt}. */
  K.in = function (uid, data, ctx) {
    var c = ctx || {}, via = c.via || "Website", u = QB.user(uid), d = data || {};
    var msg = checkAccess(u, via, !c.skipAccess);
    if (msg) return QB.err(msg);
    if (QB.ts.active(uid)) return QB.err("You're already on the clock. Only one active timesheet is allowed. Clock out or switch first.");
    var job = d.jobcodeId ? QB.jc(d.jobcodeId) : null;
    if (d.jobcodeId && !job) return QB.err("That " + QB.lbl.jobOne().toLowerCase() + " no longer exists.");
    if (job && QB.jobsFor(u, { includeCustomers: false }).every(function (j) { return j.id !== job.id; })) return QB.err("You aren't assigned to " + job.name + ". Ask a manager to assign it to you.");
    var fix = K.fixFor(via, uid, c);
    var track = K.locTracking(u);
    if (via === "iOS or Android" && !(QB.sess.offline && QB.meId() === uid) && QB.meId() === uid) {
      var cur = TS.geo.current();
      if (cur.permission === "denied" && track === "required") return QB.err("Location services are off. Your company requires location to track time. Turn location on and try again.");
    }
    var fence = K.fence(job, fix);
    if (fence && !fence.inside && !QB.st().settings.location.allowAwayFromFence) return QB.err("You're " + fence.dist + " m from " + job.name + ". Clock in is only allowed inside the " + fence.radius + " m geofence.");
    var raw = c.at || QB.nowMin();
    var start = c.exact ? raw : C.roundPunch(raw, "in");
    var flags = [];
    if (start !== raw) flags.push("rounded");
    var prev = QB.ts.overlap(uid, start, null);
    if (prev && prev.end) start = prev.end;
    else if (prev) return QB.err("Overlapping timesheets: there is already an open timesheet.");
    if (QB.ts.dateLocked(uid, D.date(start))) return QB.err("Time can't be added: the period containing " + QB.fmt.date(D.date(start)) + " is locked (approved). Ask a manager to unapprove it.");
    var extra = { flags: flags };
    if (fence && !fence.inside) { extra.flags.push("geofence"); extra.geoNote = "Clocked in " + fence.dist + " m from the " + job.name + " geofence"; }
    if (c.remote) { extra.remote = c.remote; extra.flags.push("remote"); }
    if (c.pendingSync) { extra.pendingSync = true; extra.flags.push("offline"); }
    if (d.scheduleEventId) extra.scheduleEventId = d.scheduleEventId;
    var t = newTs(u, d, start, via, fix, extra);
    QB.mut(function (s) { s.timesheets.push(t); QB.ts.log(t.id, "Clocked in", (job ? job.name : "(no job)") + (fix ? " at " + fix.place : ""), via, c.actor || uid); });
    if (via === "Website" && QB.st().settings.timeEntry.signOutAfterPunch) QB.sess.signedOutNote = true;
    return { ok: true, t: t, fence: fence, rounded: flags.indexOf("rounded") !== -1 };
  };

  /* ---------------- clock out ---------------- */
  K.out = function (uid, data, ctx) {
    var c = ctx || {}, via = c.via || "Website", u = QB.user(uid), d = data || {};
    var msg = checkAccess(u, via, !c.skipAccess);
    if (msg) return QB.err(msg);
    var st = K.status(uid);
    if (!st.t) return QB.err("You're not clocked in.");
    var s = QB.st();
    if (st.state === "break") { var r = K.breakEnd(uid, { via: via, quiet: true }); if (!r.ok) return r; st = K.status(uid); }
    var t = st.t;
    var notes = d.notes != null ? d.notes : t.notes;
    var cf = Object.assign({}, t.customFields, d.customFields || {});
    var miss = K.requiredMissing(t, cf, notes);
    if (miss.length) return { ok: false, error: "Required: " + miss.join(", "), missing: miss };
    if (QB.hasFeature("signatures") && s.settings.timeEntry.signatures && via === "iOS or Android" && !d.signature && !c.skipSignature) return { ok: false, error: "A signature is required to clock out.", needSignature: true };
    if (s.addons.dcaa && !d.signature && !c.skipSignature && via !== "Website") return { ok: false, error: "DCAA mode requires a signature to clock out.", needSignature: true };
    var fix = K.fixFor(via, uid, c);
    if (via === "iOS or Android" && QB.meId() === uid && !(QB.sess.offline)) { var cur = TS.geo.current(); if (cur.permission === "denied" && K.locTracking(u) === "required") return QB.err("Location services are off. Turn location on to clock out."); }
    var raw = c.at || QB.nowMin();
    var end = c.exact ? raw : C.roundPunch(raw, "out");
    var flags = t.flags.slice();
    var adjusted = false;
    var elapsedH = D.diffMin(t.start, raw) / 60;
    var overH = s.settings.timeEntry.clockOutOverrideHrs;
    if (d.adjustEnd) {
      if (!s.settings.timeEntry.adjustClockOut) return QB.err("Your company doesn't allow adjusting the clock-out time.");
      if (elapsedH <= overH) return QB.err("You can adjust the clock-out time only after working more than " + overH + " hours.");
      var ae = D.date(t.start) + "T" + d.adjustEnd;
      if (ae <= t.start) ae = D.addDays(D.date(t.start), 1) + "T" + d.adjustEnd;
      if (ae <= t.start) return QB.err("The adjusted clock-out must be after you clocked in.");
      if (ae > raw) return QB.err("You can only adjust the clock-out time backward, never forward.");
      end = ae; adjusted = true; flags.push("adjusted");
    }
    if (end < t.start) end = t.start;
    if (end !== raw && !adjusted && flags.indexOf("rounded") === -1) flags.push("rounded");
    var fence = K.fence(QB.jc(t.jobcodeId), fix);
    if (fence && !fence.inside && flags.indexOf("geofence") === -1) { flags.push("geofence"); t.geoNote = (t.geoNote ? t.geoNote + "; " : "") + "Clocked out " + fence.dist + " m from the geofence"; }
    var date = D.date(t.start);
    QB.mut(function () {
      t.end = end; t.notes = notes; t.customFields = cf; t.flags = flags;
      if (d.attachments && d.attachments.length) t.attachments = (t.attachments || []).concat(d.attachments);
      if (d.signature) t.signature = d.signature;
      if (fix) { t.locOut = fix; t.points = (t.points || []).concat([{ at: end, lat: fix.lat, lng: fix.lng, acc: fix.acc, type: "out" }]); }
      if (c.pendingSync) { t.pendingSync = true; if (t.flags.indexOf("offline") === -1) t.flags.push("offline"); }
      QB.ts.log(t.id, adjusted ? "Clock-out adjusted" : "Clocked out", adjusted ? "Clock out " + QB.fmt.time(raw) + " \u2192 " + QB.fmt.time(end) + " (after " + Math.floor(elapsedH) + " hours on the clock)" : QB.fmt.time(end) + (fix ? " at " + fix.place : ""), via, c.actor || uid);
    });
    if (adjusted) {
      var rcp = [];
      if (s.settings.timeEntry.emailMgrOnAdjust) rcp = rcp.concat(QB.managersOf(uid));
      if (s.settings.timeEntry.notifyAdminOnAdjust) rcp = rcp.concat(QB.admins());
      QB.mut(function () { QB.notify({ to: rcp, kind: "adjust", title: u.name + " adjusted their clock-out time", body: "Clock out moved from " + QB.fmt.time(raw) + " to " + QB.fmt.time(end) + " on " + QB.fmt.date(date) + ".", route: "/time-entries" }); });
    }
    if (!c.noBreaks) K.applyAutoBreaks(uid, date, via);
    return { ok: true, t: t, adjusted: adjusted };
  };

  /* ---------------- switch ---------------- */
  K.switchJob = function (uid, data, ctx) {
    var c = ctx || {}, via = c.via || "Website", st = K.status(uid);
    if (st.state !== "in") return QB.err(st.state === "break" ? "End your break first." : "You're not clocked in.");
    var d = data || {};
    if (!d.jobcodeId && d.jobcodeId !== "") return QB.err("Choose the " + QB.lbl.jobOne().toLowerCase() + " to switch to.");
    var u = QB.user(uid);
    var job = d.jobcodeId ? QB.jc(d.jobcodeId) : null;
    if (job && QB.jobsFor(u).every(function (j) { return j.id !== job.id; })) return QB.err("You aren't assigned to " + job.name + ".");
    var raw = QB.nowMin();
    var miss = K.requiredMissing(st.t, st.t.customFields, st.t.notes);
    if (miss.length) return { ok: false, error: "Required before you switch: " + miss.join(", "), missing: miss };
    var at = C.roundPunch(raw, "out");
    if (at < st.t.start) at = st.t.start;
    var r = K.out(uid, {}, { via: via, at: at, exact: true, noBreaks: true, skipSignature: true, fix: c.fix });
    if (!r.ok) return r;
    var ri = K.in(uid, d, { via: via, at: at, exact: true, fix: c.fix });
    if (!ri.ok) return ri;
    QB.mut(function () { QB.ts.log(ri.t.id, "Switched job", "From " + QB.jcName(st.t.jobcodeId) + " to " + (job ? QB.jcName(job.id) : "(no job)"), via, uid); });
    return ri;
  };

  /* ---------------- breaks ---------------- */
  K.breakRules = function (u) { return QB.addon("breaks") ? C.breakRulesFor(u, TS.clock.today(), "manual") : []; };
  K.breakStart = function (uid, ruleId, ctx) {
    var c = ctx || {}, via = c.via || "Website", u = QB.user(uid), st = K.status(uid);
    if (st.state !== "in") return QB.err(st.state === "break" ? "You're already on a break." : "Clock in before you take a break.");
    if (!QB.addon("breaks")) return QB.err("Breaks aren't set up for your company.");
    var rules = K.breakRules(u);
    var rule = ruleId ? TS.byId(rules, ruleId) : rules[0];
    if (!rule) return QB.err("No break type is available for you today.");
    var t = st.t, now = c.at || QB.nowMin();
    var fix = K.fixFor(via, uid, c);
    QB.mut(function (s) {
      t.end = now;
      var b = { id: QB.newTsId(), userId: uid, type: "regular", date: D.date(now), start: now, end: null, jobcodeId: rule.paid ? "jb_paid" : "jb_unpaid", serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: rule.name + " break", customFields: {}, attachments: [], via: via, flags: [], miles: 0, tz: u.tz, breakRuleId: rule.id, resume: { jobcodeId: t.jobcodeId, serviceItemId: t.serviceItemId, classId: t.classId, billable: t.billable, billableRate: t.billableRate, notes: t.notes, customFields: t.customFields } };
      s.timesheets.push(b);
      QB.ts.log(b.id, "Break started", rule.name + (rule.paid ? " (paid)" : " (unpaid)"), via, uid);
    });
    return { ok: true, rule: rule };
  };
  K.breakEnd = function (uid, ctx) {
    var c = ctx || {}, via = c.via || "Website", st = K.status(uid);
    if (st.state !== "break") return QB.err("You're not on a break.");
    var b = st.t, now = c.at || QB.nowMin();
    var rule = TS.byId(QB.st().settings.breakRules, b.breakRuleId);
    var elapsed = D.diffMin(b.start, now);
    if (rule && rule.cantEndEarly && !c.auto && elapsed < rule.lengthMin) return QB.err("This break can't be ended early. " + (rule.lengthMin - elapsed) + " min left.");
    var rs = b.resume || {};
    var fix = K.fixFor(via, uid, c);
    var nt;
    QB.mut(function (s) {
      b.end = now;
      QB.ts.log(b.id, "Break ended", QB.fmt.hours(elapsed) + " " + (b.jobcodeId === "jb_paid" ? "paid" : "unpaid"), via, uid);
      nt = newTs(QB.user(uid), rs, now, c.auto ? "Automated" : via, fix, c.auto ? {} : {});
      nt.notes = rs.notes || "";
      s.timesheets.push(nt);
      QB.ts.log(nt.id, c.auto ? "Clocked in (automated)" : "Clocked in", c.auto ? "Break ended automatically after " + elapsed + " minutes" : "Back from break", c.auto ? "Automated" : via, uid);
    });
    return { ok: true, t: nt };
  };

  /* ---------------- automatic break deduction ---------------- */
  K.applyAutoBreaks = function (uid, date, via) {
    var u = QB.user(uid);
    if (!QB.addon("breaks")) return 0;
    var rules = C.breakRulesFor(u, date, "auto");
    if (!rules.length) return 0;
    var applied = 0;
    rules.forEach(function (rule) {
      var list = QB.ts.forUser(uid).filter(function (t) { return t.date === date && t.type === "regular" && t.end; });
      var work = list.filter(function (t) { return !QB.ts.isBreak(t); }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      if (!work.length) return;
      var worked = work.reduce(function (n, t) { return n + C.tsMinutes(t); }, 0);
      if (worked < rule.afterHours * 60) return;
      var breaks = list.filter(function (t) { return t.jobcodeId === "jb_unpaid" || t.jobcodeId === "jb_paid"; });
      var have = breaks.reduce(function (n, t) { return n + C.tsMinutes(t); }, 0);
      if (have >= rule.lengthMin) return;
      var p = D.addMin(work[0].start, rule.placeAfterHours * 60);
      var target = work.filter(function (t) { return t.start <= p && p < t.end; })[0];
      if (!target) return;
      var bEnd = D.addMin(p, rule.lengthMin);
      if (bEnd > target.end) { p = D.addMin(target.end, -rule.lengthMin); bEnd = target.end; if (p <= target.start) return; }
      QB.mut(function (s) {
        var tail = Object.assign({}, target, { id: QB.newTsId(), start: bEnd, end: target.end, flags: target.flags.slice(), customFields: Object.assign({}, target.customFields), attachments: [], notes: "" });
        delete tail.points; delete tail.locIn;
        tail.locOut = target.locOut; delete target.locOut;
        target.end = p;
        s.timesheets.push(tail);
        var b = { id: QB.newTsId(), userId: uid, type: "regular", date: date, start: p, end: bEnd, jobcodeId: rule.paid ? "jb_paid" : "jb_unpaid", serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: rule.name, customFields: {}, attachments: [], via: "Automated", flags: [], miles: 0, tz: u.tz, autoBreak: rule.id };
        s.timesheets.push(b);
        QB.ts.log(b.id, "Break auto-applied", rule.name + " " + rule.lengthMin + " min " + (rule.paid ? "paid" : "unpaid") + " deducted by the system", "Automated", null);
      });
      applied += 1;
    });
    return applied;
  };

  /* ---------------- remote punches ---------------- */
  K.remoteIn = function (actor, targetId, jobId) {
    var a = QB.me();
    if (!QB.guard(QB.canActOn(a, "manage", targetId) && a.id !== targetId, "You can only clock in team members you manage.")) return { ok: false };
    var t = QB.user(targetId);
    if (!QB.hasMobile(t)) return QB.err(t.name + " doesn't have the Workforce app, so they can't confirm a remote clock-in.");
    var r = K.in(targetId, { jobcodeId: jobId }, { via: "iOS or Android", remote: { status: "pending", by: a.id, at: QB.nowMin() }, fix: { lat: null }, actor: a.id, skipAccess: true });
    if (!r.ok) return r;
    QB.mut(function () { QB.notify({ to: [targetId], kind: "remote", title: a.name + " clocked you in", body: "Open the Workforce app to Confirm or Reject this clock-in.", route: "/overview" }); });
    QB.toast("Clocked in " + t.name + ". They must confirm in the Workforce app.");
    return r;
  };
  K.remoteOut = function (actor, targetId) {
    var a = QB.me();
    if (!QB.guard(QB.canActOn(a, "manage", targetId) && a.id !== targetId, "You can only clock out team members you manage.")) return { ok: false };
    var r = K.out(targetId, {}, { via: "Website", actor: a.id, skipAccess: true, skipSignature: true });
    if (r.ok) QB.toast("Clocked out " + QB.userName(targetId) + ".");
    else if (r.error && !r.missing) QB.toast(r.error, "error");
    else if (r.missing) {
      QB.mut(function () { var t = QB.ts.active(targetId); t.end = C.roundPunch(QB.nowMin(), "out"); t.flags.push("remote"); QB.ts.log(t.id, "Clocked out", "Remote clock-out by " + a.name + " (required fields not filled in)", "Website", a.id); });
      QB.toast("Clocked out " + QB.userName(targetId) + ". Required fields are still empty on the timesheet.");
    }
    return r;
  };
  K.confirmRemote = function (uid, tsId, accept) {
    var t = QB.ts.byId(tsId);
    if (!t || t.userId !== uid || !t.remote || t.remote.status !== "pending") return QB.err("That clock-in is no longer waiting for confirmation.");
    if (accept) {
      var fix = K.fixFor("iOS or Android", uid, {});
      QB.mut(function () { t.remote.status = "confirmed"; if (fix) { t.locIn = fix; t.points = [{ at: t.start, lat: fix.lat, lng: fix.lng, acc: fix.acc, type: "in" }]; } QB.ts.log(t.id, "Remote clock-in confirmed", "Location shared after confirmation", "iOS or Android", uid); QB.notify({ to: [t.remote.by], kind: "remote", title: QB.userName(uid) + " confirmed the clock-in", body: "Their location is now on the timesheet." }); });
      QB.toast("Clock-in confirmed.");
    } else {
      QB.mut(function (s) { s.timesheets = s.timesheets.filter(function (x) { return x.id !== t.id; }); QB.notify({ to: [t.remote.by], kind: "remote", title: QB.userName(uid) + " rejected the clock-in", body: "The timesheet was deleted." }); QB.sysLog("Remote clock-in rejected", QB.userName(uid) + " rejected a clock-in by " + QB.userName(t.remote.by), uid); });
      QB.toast("Clock-in rejected and the timesheet was deleted.");
    }
    return { ok: true };
  };
  K.pendingRemote = function (uid) { return QB.ts.forUser(uid).filter(function (t) { return t.remote && t.remote.status === "pending"; }); };

  /* ---------------- offline sync ---------------- */
  K.pendingCount = function (uid) { return QB.st().timesheets.filter(function (t) { return t.pendingSync && t.userId === uid; }).length; };
  K.sync = function (quiet) {
    var uid = QB.meId();
    var list = QB.st().timesheets.filter(function (t) { return t.pendingSync; });
    if (!list.length) { if (!quiet) QB.toast("Everything is up to date."); return 0; }
    QB.mut(function () { list.forEach(function (t) { delete t.pendingSync; QB.ts.log(t.id, "Synced", "Punch recorded offline, synced to QuickBooks Time", "iOS or Android", t.userId); }); });
    QB.toast("Synced " + list.length + " timesheet" + (list.length > 1 ? "s" : "") + " recorded offline.");
    return list.length;
  };

  /* ---------------- location change handling (auto clock-out etc.) ---------------- */
  K.onGeo = function () {
    var u = QB.me();
    if (!u) return;
    var st = K.status(u.id);
    var cur = TS.geo.current();
    if (st.state === "in" && st.t.via === "iOS or Android" && cur.permission === "denied" && K.locTracking(u) === "required") {
      K.out(u.id, {}, { via: "iOS or Android", skipSignature: true, exact: true, skipAccess: true });
      QB.mut(function () {
        var t = st.t; t.flags.push("adjusted"); QB.ts.log(t.id, "Auto clock-out", "Location services were turned off while location is required", "Automated", null);
        QB.notify({ to: [u.id].concat(QB.managersOf(u.id)), kind: "adjust", title: u.name + " was clocked out automatically", body: "Location services were turned off while clocked in. Turn location on in your phone settings." });
      });
      QB.toast("You were clocked out because location services were turned off.", "error");
    }
    K.autoPoints();
    QB.requestRender();
  };

  /* ---------------- background automation ---------------- */
  K.autoPoints = function () {
    var s = QB.st(), changed = false, now = QB.nowMin();
    var iv = s.settings.location.gpsIntervalMin || 15;
    if (s.settings.location.tracking === "off") return false;
    s.timesheets.forEach(function (t) {
      if (t.type !== "regular" || t.end || t.via !== "iOS or Android" || QB.ts.isBreak(t) || !t.points || t.pendingSync) return;
      var u = QB.user(t.userId);
      if (K.locTracking(u) === "off") return;
      var last = t.points[t.points.length - 1];
      var guard = 0;
      while (D.diffMin(last.at, now) >= iv && guard++ < 60) {
        var at = D.addMin(last.at, iv);
        var own = QB.meId() === t.userId && !QB.sess.offline;
        var f = own ? TS.geo.current() : { lat: last.lat, lng: last.lng, accuracy: last.acc };
        if (!f || f.lat == null) { last = { at: at, lat: last.lat, lng: last.lng, acc: last.acc, type: "skip" }; continue; }
        last = { at: at, lat: f.lat + (own ? 0 : (Math.sin(guard) * 0.00006)), lng: f.lng + (own ? 0 : Math.cos(guard) * 0.00006), acc: f.accuracy || 12, type: "mid" };
        t.points.push(last); changed = true;
      }
    });
    return changed;
  };

  QB.auto.run = function () {
    if (!QB.store) return;
    var s = QB.st(), now = QB.nowMin(), today = TS.clock.today(), dirty = false, hhmm = D.time(now);
    var te = s.settings.timeEntry;
    // 1. split running timesheets at midnight
    if (te.splitMidnight) {
      s.timesheets.slice().forEach(function (t) {
        var guard = 0;
        while (t && t.type === "regular" && !t.end && t.date < today && guard++ < 10) {
          var nd = D.addDays(t.date, 1), mid = nd + "T00:00";
          var n = Object.assign({}, t, { id: QB.newTsId(), date: nd, start: mid, end: null, via: "Automated", flags: ["split"], notes: t.notes, points: t.points ? [t.points[t.points.length - 1]].map(function (p) { return Object.assign({}, p, { at: mid }); }) : undefined, customFields: Object.assign({}, t.customFields), attachments: [] });
          delete n.locOut; delete n.geoNote;
          t.end = mid; t.flags = (t.flags || []).concat(["split"]);
          s.timesheets.push(n);
          QB.ts.log(t.id, "Split at midnight", "Timesheet split at midnight; a new timesheet was started automatically.", "Automated", null);
          t = n; dirty = true;
        }
      });
    }
    // 2. missed clock-out alerts
    s.timesheets.forEach(function (t) {
      if (t.type !== "regular" || t.end || QB.ts.isBreak(t)) return;
      var h = D.diffMin(t.start, now) / 60;
      if (h >= te.clockOutOverrideHrs) {
        var u = QB.user(t.userId);
        if (QB.notify({ to: [t.userId].concat(QB.managersOf(t.userId)), kind: "missed", key: "missed|" + t.id, title: "Missed clock-out? " + u.name + " has been on the clock for " + Math.floor(h) + " hours", body: "Clocked in " + QB.fmt.dt(t.start) + ". " + (te.adjustClockOut ? "Adjust the clock-out time or ask a manager to edit the timesheet." : "Ask a manager to edit the timesheet."), route: "/time-entries" })) dirty = true;
      }
    });
    // 3. reminders
    var nf = s.settings.notifications;
    var dow = D.dow(today);
    s.users.forEach(function (u) {
      if (!u.active || !u.access) return;
      var want = u.notif && u.notif.override ? u.notif : { clockIn: true, clockOut: true, channels: nf.clockIn.channels };
      if (nf.days.indexOf(dow) === -1) return;
      var worksTime = QB.hasMobile(u) || QB.hasWeb(u);
      if (!worksTime) return;
      var hasEntry = QB.ts.forUser(u.id).some(function (t) { return t.date === today; });
      var onLeave = s.timeOffRequests.some(function (r) { return r.userId === u.id && r.status === "approved" && r.days.some(function (d) { return d.date === today; }); });
      if (nf.clockIn.enabled && want.clockIn && hhmm >= nf.clockIn.time && !hasEntry && !onLeave && !QB.isAdmin(u) && u.exempt === false) {
        if (QB.notify({ to: [u.id], kind: "reminder", key: "rin|" + today, title: "Time to clock in", body: "It's " + QB.fmt.time(nf.clockIn.time) + ". Clock in to start tracking time.", channels: nf.clockIn.channels })) dirty = true;
      }
      if (nf.clockOut.enabled && want.clockOut && hhmm >= nf.clockOut.time && QB.ts.active(u.id) && !QB.ts.isBreak(QB.ts.active(u.id))) {
        if (QB.notify({ to: [u.id], kind: "reminder", key: "rout|" + today, title: "Time to clock out", body: "It's " + QB.fmt.time(nf.clockOut.time) + " and you're still on the clock.", channels: nf.clockOut.channels })) dirty = true;
      }
    });
    // 4. overtime alerts
    if (s.addons.overtimeAlerts) {
      var oa = s.settings.overtimeAlerts;
      s.users.forEach(function (u) {
        if (!u.active || u.exempt) return;
        var cfg = C.otConfig(u);
        if (!cfg.calculate || !cfg.weekly) return;
        var w = C.weekToDate(u.id, today);
        var rem = cfg.weekly * 60 - w.work;
        var to = [];
        if (oa.notifyEmployee) to.push(u.id);
        if (oa.notifyManager) to = to.concat(QB.managersOf(u.id));
        if (oa.notifyAdmin) to = to.concat(QB.admins());
        if (w.work >= 1 && rem > 0 && rem <= oa.warnHours * 60) { if (QB.notify({ to: to, kind: "overtime", key: "otw|" + w.start + "|" + u.id, title: u.name + " is " + (rem / 60).toFixed(1) + " hours from overtime", body: QB.fmt.hours(w.work) + " worked this week. Weekly overtime starts after " + cfg.weekly + " hours.", channels: oa.channels, route: "/time-entries" })) dirty = true; }
        if (rem <= 0) { if (QB.notify({ to: to, kind: "overtime", key: "otn|" + w.start + "|" + u.id, title: u.name + " is now in overtime", body: QB.fmt.hours(w.work) + " worked this week.", channels: oa.channels, route: "/time-entries" })) dirty = true; }
      });
    }
    // 5. schedule alerts
    if (s.addons.schedule) {
      var sn = nf.schedule;
      s.schedule.events.forEach(function (e) {
        if (e.draft || e.date !== today || !e.userIds.length) return;
        var startDt = e.date + "T" + e.start;
        e.userIds.forEach(function (uid) {
          var uu = QB.user(uid);
          if (!uu) return;
          var rem = D.diffMin(now, startDt);
          if (sn.reminderHrs && rem > 0 && rem <= sn.reminderHrs * 60) { if (QB.notify({ to: [uid], kind: "shift", key: "sr|" + e.id + "|" + e.date, title: "Shift starts at " + QB.fmt.time(e.start), body: (e.jobcodeId ? QB.jcName(e.jobcodeId) + ". " : "") + "Reminder " + sn.reminderHrs + " hours before your shift.", channels: sn.channels })) dirty = true; }
          var hasPunch = QB.ts.forUser(uid).some(function (t) { return t.date === today && t.start >= D.addMin(startDt, -90); });
          var onLeave = s.timeOffRequests.some(function (r) { return r.userId === uid && r.status === "approved" && r.days.some(function (d) { return d.date === today; }); });
          if (!hasPunch && !onLeave && QB.hasMobile(uu) || !hasPunch && !onLeave && QB.hasWeb(uu)) {
            if (sn.lateClockIn && rem <= -15 && rem > -60) { if (QB.notify({ to: QB.managersOf(uid).concat(QB.admins()), kind: "late", key: "late|" + e.id, title: uu.name + " is late", body: "Scheduled " + QB.fmt.time(e.start) + ". Not clocked in yet.", route: "/schedule" })) dirty = true; }
            if (sn.missed && rem <= -60) { if (QB.notify({ to: QB.managersOf(uid).concat(QB.admins()), kind: "missed-shift", key: "ms|" + e.id, title: uu.name + " missed a shift", body: "Scheduled " + QB.fmt.time(e.start) + " - " + QB.fmt.time(e.end) + ". No clock-in.", route: "/schedule" })) dirty = true; }
          }
        });
      });
    }
    // 6. approval reminders
    if (s.addons.approvals) {
      var ap = nf.approvals;
      if (dow === ap.submitReminderDay && hhmm >= ap.submitReminderTime) {
        var prev = QB.period.prev(QB.period.of(today));
        s.users.forEach(function (u) { if (!u.active || QB.isAdmin(u) || !(QB.hasWeb(u) || QB.hasMobile(u) || QB.hasKiosk(u))) return; var sub = s.submissions.some(function (x) { return x.userId === u.id && x.from === prev.from && x.status !== "rejected"; }); if (!sub && !QB.ts.dateLocked(u.id, prev.to) && QB.ts.inRange(u.id, prev.from, prev.to).length) { if (QB.notify({ to: [u.id], kind: "submit", key: "subrem|" + prev.from + "|" + u.id, title: "Submit your timesheet", body: "Your timesheet for " + QB.fmt.range(prev.from, prev.to) + " is ready to submit.", route: "/time-entries" })) dirty = true; } });
      }
      if (dow === ap.approverReminderDay && hhmm >= ap.approverReminderTime) {
        var pend = s.submissions.filter(function (x) { return x.status === "submitted"; });
        QB.users().forEach(function (m) { var cnt = pend.filter(function (x) { return QB.canActOn(m, "approve", x.userId) && m.id !== x.userId; }).length; if (cnt && (QB.scope(m, "approve") !== "none") && QB.scope(m, "approve") !== "own") { if (QB.notify({ to: [m.id], kind: "approve", key: "aprem|" + today + "|" + m.id, title: cnt + " timesheet" + (cnt > 1 ? "s" : "") + " waiting for approval", body: "Review and approve before payroll.", route: "/approvals" })) dirty = true; } });
      }
    }
    // 7. time off accruals
    if (s.addons.timeOffCodes && (!s.timeOffAccruedThrough || s.timeOffAccruedThrough < today)) {
      var made = C.accrue(today, true);
      if (made.length || !s.timeOffAccruedThrough) { s.timeOffAccruedThrough = today; }
      dirty = dirty || made.length > 0;
    }
    // 8. QuickBooks auto-export
    if (QB.qbo && QB.qbo.autoRun && QB.qbo.autoRun()) dirty = true;
    // 9. GPS points
    if (K.autoPoints()) dirty = true;
    // 10. break auto-return
    s.timesheets.slice().forEach(function (t) {
      if (t.type !== "regular" || t.end || !t.breakRuleId) return;
      var rule = TS.byId(s.settings.breakRules, t.breakRuleId);
      if (rule && rule.autoReturn && D.diffMin(t.start, now) >= rule.lengthMin) {
        var r = K.breakEnd(t.userId, { via: "Automated", auto: true, at: D.addMin(t.start, rule.lengthMin) });
        if (r.ok) dirty = true;
      }
    });
    // pending remote punch notifications are created at punch time
    if (dirty) { QB.rev += 1; QB.store.save(); QB.requestRender(); }
  };
})();
