/* QuickBooks Time mock-up: timesheet create/edit/delete, history, manual time card, approvals, submission and rejection. */
(function () {
  "use strict";
  var D = TS.d, C = QB.calc, T = QB.ts, A = QB.appr;

  function fail(msg) { return { ok: false, error: msg }; }

  /* ---------------- permissions ---------------- */
  T.canAddFor = function (actor, uid) {
    if (!actor) return { ok: false, why: "Sign in to add time." };
    if (QB.isAdmin(actor)) return { ok: true };
    if (actor.id === uid) {
      if (!actor.perms.manage_my_timesheets) return { ok: false, why: "You don't have the Manage my timesheets permission." };
      if (!QB.st().settings.timeEntry.manageOwn) return { ok: false, why: "Your company doesn't allow team members to manage their own timesheets." };
      return { ok: true };
    }
    if (QB.canActOn(actor, "manage", uid)) return { ok: true };
    return { ok: false, why: "You can only manage timesheets for team members in your groups." };
  };
  T.canEdit = function (actor, t) {
    var lr = T.lockReason(t);
    if (lr) return { ok: false, why: "This timesheet is locked (" + lr.toLowerCase() + "). " + (lr === "Approved" ? "Unapprove the time first." : lr === "Exported" ? "Use Unlock Exported Time first." : "Void the invoice first.") };
    var a = T.canAddFor(actor, t.userId);
    if (!a.ok) return a;
    if (actor.id === t.userId && !QB.canActOn(actor, "manage", t.userId) && T.status(t) === "Submitted") return { ok: false, why: "This timesheet was submitted. Ask your manager to reject it so you can make changes." };
    if (t.remote && t.remote.status === "pending") return { ok: false, why: "This clock-in is waiting for the team member to confirm it." };
    return { ok: true };
  };

  /* ---------------- save ---------------- */
  /**
   * T.save(actor, data, id)
   * data: {userId, type: regular|manual, date, startTime "HH:MM", endTime "HH:MM", durationMin, currently, jobcodeId, serviceItemId, classId, billable, billableRate,
   *        notes, customFields, attachments, miles, applyBreak, reason}
   */
  T.save = function (actor, data, id) {
    var s = QB.st();
    var existing = id ? T.byId(id) : null;
    if (id && !existing) return fail("That timesheet no longer exists.");
    var uid = existing ? existing.userId : data.userId || actor.id;
    var user = QB.user(uid);
    if (!user) return fail("Choose a team member.");
    var perm = existing ? T.canEdit(actor, existing) : T.canAddFor(actor, uid);
    if (!perm.ok) return fail(perm.why);
    var type = data.type === "manual" ? "manual" : "regular";
    var date = data.date;
    if (!date || !D.parts(date)) return fail("Enter a valid date.");
    var today = TS.clock.today(), now = QB.nowMin();
    if (date > today && !s.settings.timeEntry.allowFuture) return fail("Time can't be entered for a future date.");
    if (QB.ts.dateLocked(uid, date)) return fail("Time can't be " + (existing ? "edited" : "added") + ": " + QB.fmt.date(date) + " is in a locked period (approved). Unapprove the time first.");
    var job = data.jobcodeId ? QB.jc(data.jobcodeId) : null;
    if (data.jobcodeId && !job) return fail("Choose a valid " + QB.lbl.jobOne().toLowerCase() + ".");
    var jobAllowed = !job || job.kind === "system" || QB.jobsFor(user).some(function (j) { return j.id === job.id; }) || (existing && existing.jobcodeId === job.id) || QB.canActOn(actor, "manage", uid) && actor.id !== uid;
    if (!jobAllowed) return fail(user.name + " isn't assigned to " + job.name + ".");
    var t = { id: existing ? existing.id : QB.newTsId(), userId: uid, type: type, date: date, jobcodeId: data.jobcodeId || "", serviceItemId: data.serviceItemId || null, classId: data.classId || null, billable: !!data.billable, billableRate: data.billable ? Number(data.billableRate || (job ? job.billableRate : 0)) || 0 : 0, notes: (data.notes || "").trim(), customFields: data.customFields || {}, attachments: data.attachments || (existing ? existing.attachments : []) || [], via: existing ? existing.via : actor.id !== uid ? "Website" : QB.sess.surface === "mobile" ? "iOS or Android" : "Website", flags: existing ? existing.flags.slice() : [], miles: Number(data.miles || 0), tz: user.tz };
    if (isNaN(t.billableRate)) return fail("Billable rate must be a number.");
    if (t.attachments.length > 8) return fail("You can attach up to 8 files to a timesheet.");
    if (type === "manual") {
      var dur = data.durationMin;
      if (dur == null || isNaN(dur) || dur <= 0) return fail("Enter the hours worked, like 8, 7.5 or 7:30.");
      if (dur > 24 * 60) return fail("A single timesheet can't be longer than 24 hours.");
      t.durationMin = Math.round(dur);
      t.start = date + "T00:00"; t.end = null;
    } else {
      var st = data.startTime, en = data.endTime;
      if (!st) return fail("Enter the time in.");
      t.start = date + "T" + st;
      if (data.currently) {
        if (T.active(uid) && (!existing || T.active(uid).id !== existing.id)) return fail(user.name + " is already on the clock. A team member can have only one active timesheet.");
        if (date !== today) return fail("Only today's time can be marked Currently working.");
        t.end = null;
        if (t.start > now) return fail("Time in can't be in the future.");
      } else {
        if (!en) return fail("Enter the time out, or tick Currently working.");
        t.end = (data.endNextDay ? D.addDays(date, 1) : date) + "T" + en;
        if (t.end <= t.start) return fail("Time out must be after time in.");
        if (t.end > now && !s.settings.timeEntry.allowFuture) return fail("Time out can't be in the future.");
      }
      var clash = T.overlap(uid, t.start, t.end, t.id);
      if (clash) return fail("Overlapping timesheets: this overlaps " + QB.fmt.time(clash.start) + " - " + (clash.end ? QB.fmt.time(clash.end) : "now") + " on " + QB.fmt.date(clash.date) + ".");
    }
    if (job && job.kind !== "system") {
      var miss = [];
      QB.cfFor("timesheet", job.id).forEach(function (f) { if (f.required && !String(t.customFields[f.id] == null ? "" : t.customFields[f.id]).trim()) miss.push(f.name); });
      if (s.settings.timeEntry.requireNotes && !t.notes && !QB.ts.isPto({ jobcodeId: t.jobcodeId })) miss.push("Notes");
      if (miss.length) return fail("Required: " + miss.join(", ") + ".");
    } else if (s.settings.timeEntry.requireNotes && !t.notes && (!job || job.type === "regular")) return fail("Required: Notes.");
    if (existing && s.addons.dcaa && !(data.reason || "").trim()) return fail("DCAA mode requires a reason for every edit.");
    if (existing) {
      var changes = T.diff(existing, t);
      if (!changes.length && !data.forceLog) return { ok: true, t: existing, nochange: true };
      var other = actor.id !== uid;
      QB.mut(function (st2) {
        var keep = { locIn: existing.locIn, locOut: existing.locOut, points: existing.points, exported: existing.exported, geoNote: existing.geoNote, signature: existing.signature, timeOffReqId: existing.timeOffReqId, remote: existing.remote, breakRuleId: existing.breakRuleId, resume: existing.resume, editedByManager: existing.editedByManager, scheduleEventId: existing.scheduleEventId };
        var cleaned = Object.assign({}, t, keep);
        Object.keys(existing).forEach(function (k) { delete existing[k]; });
        Object.assign(existing, cleaned);
        if (other) existing.editedByManager = true;
        if (existing.flags.indexOf("adjusted") === -1 && changes.some(function (c) { return /^Clock out/.test(c); }) && actor.id === uid) existing.flags.push("adjusted");
        T.log(existing.id, "Edited", changes.join("; ") + (data.reason ? " \u2014 Reason: " + data.reason : ""), QB.sess.surface === "mobile" ? "iOS or Android" : "Website", actor.id);
        if (other) QB.notify({ to: [uid], kind: "edit", title: actor.name + " edited your timesheet", body: QB.fmt.date(date) + ": " + changes.join("; "), route: "/time-entries" });
        if (s.settings.timeEntry.emailMgrOnNotes && changes.some(function (c) { return /^Notes/.test(c); })) QB.notify({ to: QB.managersOf(uid), kind: "notes", title: user.name + " changed timesheet notes", body: t.notes });
      });
      if (data.applyBreak) QB.clock.applyAutoBreaks(uid, date);
      return { ok: true, t: existing, changes: changes };
    }
    QB.mut(function (st2) {
      if (actor.id !== uid) t.editedByManager = false;
      st2.timesheets.push(t);
      T.log(t.id, "Added", (type === "manual" ? QB.fmt.hours(t.durationMin) + " (duration)" : QB.fmt.time(t.start) + " - " + (t.end ? QB.fmt.time(t.end) : "now")) + " on " + QB.jcName(t.jobcodeId) + (actor.id !== uid ? ", added by " + actor.name : ""), t.via, actor.id);
      if (actor.id !== uid) QB.notify({ to: [uid], kind: "edit", title: actor.name + " added a timesheet for you", body: QB.fmt.date(date) + " " + QB.jcName(t.jobcodeId) + ".", route: "/time-entries" });
    });
    if (data.applyBreak && type === "regular") QB.clock.applyAutoBreaks(uid, date);
    return { ok: true, t: t };
  };
  T.diff = function (a, b) {
    var out = [];
    if (a.date !== b.date) out.push("Date " + QB.fmt.date(a.date) + " \u2192 " + QB.fmt.date(b.date));
    if (a.type === "regular" && b.type === "regular") {
      if (a.start !== b.start) out.push("Clock in " + QB.fmt.time(a.start) + " \u2192 " + QB.fmt.time(b.start));
      if ((a.end || "") !== (b.end || "")) out.push("Clock out " + (a.end ? QB.fmt.time(a.end) : "(on the clock)") + " \u2192 " + (b.end ? QB.fmt.time(b.end) : "(on the clock)"));
    } else if (a.type === "manual" && b.type === "manual") {
      if (a.durationMin !== b.durationMin) out.push("Hours " + QB.fmt.hours(a.durationMin) + " \u2192 " + QB.fmt.hours(b.durationMin));
    } else out.push("Entry type " + a.type + " \u2192 " + b.type);
    if (a.jobcodeId !== b.jobcodeId) out.push(QB.lbl.jobOne() + " " + QB.jcName(a.jobcodeId) + " \u2192 " + QB.jcName(b.jobcodeId));
    if ((a.serviceItemId || "") !== (b.serviceItemId || "")) out.push("Service " + (a.serviceItemId ? QB.si(a.serviceItemId).name : "(none)") + " \u2192 " + (b.serviceItemId ? QB.si(b.serviceItemId).name : "(none)"));
    if ((a.classId || "") !== (b.classId || "")) out.push("Class " + (a.classId ? QB.cls(a.classId).name : "(none)") + " \u2192 " + (b.classId ? QB.cls(b.classId).name : "(none)"));
    if (!!a.billable !== !!b.billable) out.push("Billable " + (a.billable ? "yes" : "no") + " \u2192 " + (b.billable ? "yes" : "no"));
    if ((a.notes || "") !== (b.notes || "")) out.push("Notes changed");
    if (JSON.stringify(a.customFields || {}) !== JSON.stringify(b.customFields || {})) out.push("Custom fields changed");
    if ((a.attachments || []).length !== (b.attachments || []).length) out.push("Attachments " + (a.attachments || []).length + " \u2192 " + (b.attachments || []).length);
    if ((a.miles || 0) !== (b.miles || 0)) out.push("Miles " + (a.miles || 0) + " \u2192 " + (b.miles || 0));
    return out;
  };
  T.remove = function (actor, id, reason) {
    var t = T.byId(id);
    if (!t) return fail("That timesheet no longer exists.");
    var p = T.canEdit(actor, t);
    if (!p.ok) return fail(p.why);
    if (QB.st().addons.dcaa && !(reason || "").trim()) return fail("DCAA mode requires a reason to delete time.");
    QB.mut(function (s) {
      s.timesheets = s.timesheets.filter(function (x) { return x.id !== id; });
      s.deleted = s.deleted || [];
      s.deleted.push({ id: t.id, userId: t.userId, date: t.date, minutes: C.tsMinutes(t), job: QB.jcName(t.jobcodeId), at: QB.nowMin(), by: actor.id, reason: reason || "" });
      QB.sysLog("Timesheet deleted", QB.userName(t.userId) + " " + QB.fmt.date(t.date) + " " + QB.fmt.hours(C.tsMinutes(t)) + " (" + QB.jcName(t.jobcodeId) + ")", actor.id);
      if (t.timeOffReqId) {
        s.timeOffLedger = s.timeOffLedger.filter(function (l) { return l.id !== "tl_" + t.id; });
        var rq = TS.byId(s.timeOffRequests, t.timeOffReqId);
        if (rq) { rq.tsIds = rq.tsIds.filter(function (x) { return x !== t.id; }); rq.days = rq.days.filter(function (d) { return d.date !== t.date; }); if (!rq.days.length) rq.status = "canceled"; }
      }
      if (actor.id !== t.userId) QB.notify({ to: [t.userId], kind: "edit", title: actor.name + " deleted a timesheet", body: QB.fmt.date(t.date) + " " + QB.jcName(t.jobcodeId) + " " + QB.fmt.hours(C.tsMinutes(t)) });
    });
    return { ok: true };
  };

  /* ---------------- history ---------------- */
  T.historyFor = function (t) {
    var s = QB.st();
    var ev = s.history.filter(function (h) { return h.tsId === t.id; }).map(function (h) { return Object.assign({}, h, { manager: h.actor && h.actor !== t.userId && !!QB.user(h.actor) && QB.canActOn(QB.user(h.actor), "manage", t.userId) }); });
    var has = function (a) { return ev.some(function (x) { return x.action === a; }); };
    var out = ev.slice();
    if (!has("Clocked in") && !has("Added") && !has("Switched job") && !has("Break started") && !has("Clocked in (automated)")) out.push({ id: "syn_in", at: t.type === "manual" ? t.date + "T00:00" : t.start, actor: t.userId, action: t.type === "manual" ? "Added" : t.via === "Automated" ? "Clocked in (automated)" : "Clocked in", details: t.type === "manual" ? QB.fmt.hours(t.durationMin) + " (duration)" : QB.fmt.time(t.start) + " on " + QB.jcName(t.jobcodeId), via: t.via, loc: t.via, manager: false });
    if (t.end && !has("Clocked out") && !has("Clock-out adjusted") && !has("Break ended")) out.push({ id: "syn_out", at: t.end, actor: t.userId, action: t.via === "Automated" ? "Ended (automated)" : "Clocked out", details: QB.fmt.time(t.end), via: t.via, loc: t.via, manager: false });
    if (t.exported) out.push({ id: "syn_exp", at: t.exported.at, actor: null, action: "Exported", details: "Exported to " + t.exported.to, via: "Website", loc: "Website", manager: false });
    var lt = s.lockedThrough[t.userId];
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    return out;
  };
  T.openLog = function (id) {
    var t = T.byId(id);
    if (!t) return;
    var rows = T.historyFor(t);
    var html = QB.h`<p class="qb-sub">${QB.userName(t.userId)} \u00b7 ${QB.fmt.date(t.date)} \u00b7 ${QB.jcName(t.jobcodeId)}</p><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Date/time of change</th><th>User</th><th>Action</th><th>Details</th><th>Source</th><th>Location</th></tr></thead><tbody>${rows.map(function (r) { var actor = r.actor ? QB.user(r.actor) : null; return QB.h`<tr><td>${QB.fmt.dt(r.at)}</td><td class="${r.manager ? "qb-red" : ""}">${actor ? actor.name : "System"}${r.manager ? QB.h` <span class="qb-chip-red">Edited by Manager</span>` : ""}</td><td>${r.action}</td><td>${r.details}</td><td>${r.via}</td><td>${r.loc}</td></tr>`; })}</tbody></table></div>`;
    QB.infoModal("Timesheet history", html, "xl");
  };

  /* ---------------- Manual Time Card (weekly grid) ---------------- */
  /** Saves a weekly grid. rows: [{jobcodeId, serviceItemId, classId, cells:{date: minutes|null}}]; notes: {date: text}. */
  T.saveWeekly = function (actor, uid, wk, rows, notes) {
    var perm = T.canAddFor(actor, uid);
    if (!perm.ok) return fail(perm.why);
    var week = D.range(wk, D.addDays(wk, 6));
    var existing = QB.ts.inRange(uid, wk, D.addDays(wk, 6)).filter(function (t) { return t.type === "manual" && !QB.ts.isPto(t) && !t.timeOffReqId; });
    var plan = [], errors = [];
    rows.forEach(function (r) {
      week.forEach(function (d) {
        var m = r.cells[d];
        var cur = existing.filter(function (t) { return t.date === d && t.jobcodeId === (r.jobcodeId || "") && (t.serviceItemId || "") === (r.serviceItemId || "") && (t.classId || "") === (r.classId || ""); })[0];
        if (m == null || m === "") { if (cur) plan.push({ op: "del", t: cur }); return; }
        if (isNaN(m) || m < 0 || m > 1440) { errors.push(QB.fmt.day(d) + ": enter hours between 0 and 24."); return; }
        if (m === 0) { if (cur) plan.push({ op: "del", t: cur }); return; }
        if (cur && cur.durationMin === m && (cur.notes || "") === (notes[d] || "")) return;
        plan.push({ op: cur ? "upd" : "add", t: cur, r: r, d: d, m: m });
      });
    });
    if (errors.length) return fail(errors[0]);
    for (var i = 0; i < plan.length; i++) {
      var p = plan[i];
      var date = p.op === "del" ? p.t.date : p.d;
      if (QB.ts.dateLocked(uid, date)) return fail("Time can't be changed: " + QB.fmt.date(date) + " is in a locked period.");
      if (p.op === "del" && T.lockReason(p.t)) return fail("A timesheet on " + QB.fmt.date(date) + " is locked.");
      if (p.op !== "del" && date > TS.clock.today() && !QB.st().settings.timeEntry.allowFuture) return fail("Time can't be entered for a future date.");
    }
    if (!plan.length) return { ok: true, nochange: true };
    QB.mut(function (s) {
      plan.forEach(function (p) {
        if (p.op === "del") { s.timesheets = s.timesheets.filter(function (x) { return x.id !== p.t.id; }); T.log(p.t.id, "Deleted", "Manual Time Card cell cleared", "Website", actor.id); return; }
        var job = p.r.jobcodeId ? QB.jc(p.r.jobcodeId) : null;
        if (p.op === "upd") { var before = p.t.durationMin; p.t.durationMin = p.m; p.t.notes = notes[p.d] || p.t.notes; if (actor.id !== uid) p.t.editedByManager = true; T.log(p.t.id, "Edited", "Hours " + QB.fmt.hours(before) + " \u2192 " + QB.fmt.hours(p.m), "Website", actor.id); return; }
        var nt = { id: QB.newTsId(), userId: uid, type: "manual", date: p.d, start: p.d + "T00:00", end: null, durationMin: p.m, jobcodeId: p.r.jobcodeId || "", serviceItemId: p.r.serviceItemId || null, classId: p.r.classId || null, billable: job ? !!job.billable : false, billableRate: job ? job.billableRate : 0, notes: notes[p.d] || "", customFields: {}, attachments: [], via: "Website", flags: [], miles: 0, tz: QB.user(uid).tz };
        if (actor.id !== uid) nt.editedByManager = true;
        s.timesheets.push(nt);
        T.log(nt.id, "Added", "Manual Time Card " + QB.fmt.hours(p.m), "Website", actor.id);
      });
      s.manualNotes = s.manualNotes || {};
      Object.keys(notes).forEach(function (d) { s.manualNotes[uid + "|" + d] = notes[d]; });
    });
    return { ok: true };
  };

  /* ---------------- approvals ---------------- */
  A.mode = function () { return QB.addon("approvals"); };
  /** Per team member rows for [from,to]. */
  A.rows = function (actor, from, to, o) {
    var op = o || {};
    var users = QB.users().filter(function (u) { return QB.canActOn(actor, "approve", u.id) || (op.view && QB.canActOn(actor, "view", u.id)); });
    if (op.group) users = users.filter(function (u) { return u.group === op.group; });
    if (op.userId) users = users.filter(function (u) { return u.id === op.userId; });
    var s = QB.st();
    var rows = users.map(function (u) {
      var h = C.hours(u.id, from, to);
      var ts = QB.ts.inRange(u.id, from, to);
      var lt = s.lockedThrough[u.id];
      var status = "Unapproved";
      var allLocked = lt && lt >= to;
      var subs = s.submissions.filter(function (x) { return x.userId === u.id && x.from <= to && x.to >= from; });
      var latest = subs[subs.length - 1];
      if (allLocked) status = "Approved";
      else if (latest && latest.status === "submitted") status = "Submitted";
      else if (latest && latest.status === "rejected") status = "Rejected";
      var running = ts.some(function (t) { return QB.ts.running(t); });
      var exported = ts.length && ts.every(function (t) { return t.exported; });
      return { user: u, hours: h.totals, status: status, count: ts.length, running: running, exported: !!exported, reason: latest && latest.status === "rejected" ? latest.reason : "", locked: allLocked, sub: latest || null };
    });
    if (op.status && op.status !== "all") rows = rows.filter(function (r) { return r.status === op.status; });
    return rows;
  };
  A.preview = function (userIds, from, to) {
    var earlier = 0;
    userIds.forEach(function (id) {
      var lt = QB.st().lockedThrough[id];
      QB.ts.forUser(id).forEach(function (t) { if (t.date < from && (!lt || t.date > lt)) earlier += 1; });
    });
    return { earlier: earlier };
  };
  A.approve = function (actor, userIds, from, to) {
    var bad = userIds.filter(function (id) { return !QB.canActOn(actor, "approve", id); });
    if (bad.length) return fail("You can't approve time for " + QB.userName(bad[0]) + ". Managers can approve only their own groups.");
    if (to > TS.clock.today()) return fail("You can't approve time through a future date.");
    var running = userIds.filter(function (id) { return QB.ts.forUser(id).some(function (t) { return QB.ts.running(t) && t.date <= to; }); });
    if (running.length) return fail(QB.userName(running[0]) + " is still on the clock. Clock them out or edit the open timesheet before approving.");
    var n = 0;
    QB.mut(function (s) {
      userIds.forEach(function (id) {
        var cur = s.lockedThrough[id];
        if (!cur || cur < to) { s.lockedThrough[id] = to; n += 1; }
        s.submissions.forEach(function (x) { if (x.userId === id && x.from <= to && x.status === "submitted") x.status = "approved"; });
        s.approvalLog.push({ id: "al" + s.approvalLog.length + "_" + id, at: QB.nowMin(), actor: actor.id, action: "Approved", userId: id, from: from, to: to });
        QB.notify({ to: [id], kind: "approve", title: "Your time was approved", body: QB.fmt.range(from, to) + " is approved and locked.", route: "/time-entries" });
      });
      QB.sysLog("Approved time", userIds.length + " team member(s), through " + QB.fmt.date(to), actor.id);
    });
    return { ok: true, count: userIds.length };
  };
  A.unapprove = function (actor, userIds, from, to) {
    var bad = userIds.filter(function (id) { return !QB.canActOn(actor, "approve", id); });
    if (bad.length) return fail("You can't unapprove time for " + QB.userName(bad[0]) + ".");
    QB.mut(function (s) {
      userIds.forEach(function (id) {
        var cur = s.lockedThrough[id];
        var nl = D.addDays(from, -1);
        if (cur && cur > nl) s.lockedThrough[id] = nl;
        s.approvalLog.push({ id: "al" + s.approvalLog.length + "_" + id + "u", at: QB.nowMin(), actor: actor.id, action: "Unapproved", userId: id, from: from, to: to });
        QB.notify({ to: [id], kind: "approve", title: "Your time was unapproved", body: QB.fmt.range(from, to) + " is unlocked again.", route: "/time-entries" });
      });
      QB.sysLog("Unapproved time", userIds.length + " team member(s), from " + QB.fmt.date(from), actor.id);
    });
    return { ok: true, count: userIds.length };
  };
  A.canReject = function (userId, from, to) {
    var s = QB.st();
    return s.submissions.some(function (x) { return x.userId === userId && x.from <= to && x.to >= from && x.status === "submitted"; }) || s.approvalLog.some(function (l) { return l.userId === userId && l.action === "Unapproved" && l.from <= to && l.to >= from; });
  };
  A.reject = function (actor, userId, from, to, reason, send) {
    if (!QB.canActOn(actor, "approve", userId)) return fail("You can't reject time for " + QB.userName(userId) + ".");
    if (!(reason || "").trim()) return fail("Enter a reason. The team member will see it.");
    if (!A.canReject(userId, from, to)) return fail("Reject is only available for submitted time or time that was approved and then unapproved.");
    QB.mut(function (s) {
      var sub = s.submissions.filter(function (x) { return x.userId === userId && x.from <= to && x.to >= from; }).pop();
      if (sub) { sub.status = "rejected"; sub.reason = reason; sub.rejectedBy = actor.id; sub.rejectedAt = QB.nowMin(); }
      else s.submissions.push({ id: "sb" + (s.submissions.length + 1) + "_r", userId: userId, from: from, to: to, at: QB.nowMin(), message: "", status: "rejected", reason: reason, rejectedBy: actor.id, rejectedAt: QB.nowMin() });
      var cur = s.lockedThrough[userId];
      if (cur && cur >= from) s.lockedThrough[userId] = D.addDays(from, -1);
      s.approvalLog.push({ id: "al" + s.approvalLog.length + "_" + userId + "r", at: QB.nowMin(), actor: actor.id, action: "Rejected", userId: userId, from: from, to: to, note: reason });
      if (send !== false) QB.notify({ to: [userId], kind: "reject", title: "Your timesheet was rejected", body: QB.fmt.range(from, to) + ": " + reason, route: "/time-entries" });
    });
    return { ok: true };
  };
  A.submit = function (uid, from, to, message) {
    var s = QB.st();
    if (!s.addons.approvals) return fail("Submitting timesheets requires the Approvals add-on.");
    if (QB.ts.dateLocked(uid, to)) return fail("That period is already approved.");
    if (QB.ts.forUser(uid).some(function (t) { return QB.ts.running(t) && t.date <= to; })) return fail("You're still on the clock. Clock out before you submit.");
    if (!QB.ts.inRange(uid, from, to).length) return fail("You have no time to submit for " + QB.fmt.range(from, to) + ".");
    QB.mut(function (st) {
      st.submissions = st.submissions.filter(function (x) { return !(x.userId === uid && x.from === from && x.to === to); });
      st.submissions.push({ id: "sb" + (st.submissions.length + 1) + "_" + uid, userId: uid, from: from, to: to, at: QB.nowMin(), message: message || st.settings.notifications.approvals.message, status: "submitted", reason: "" });
      QB.notify({ to: QB.managersOf(uid).concat(QB.users().filter(function (m) { return QB.isPayroll(m) || QB.isAdmin(m); }).map(function (m) { return m.id; })).filter(function (id) { return id !== uid; }), kind: "submit", title: QB.userName(uid) + " submitted their timesheet", body: QB.fmt.range(from, to), route: "/approvals" });
      st.approvalLog.push({ id: "al" + st.approvalLog.length + "_" + uid + "s", at: QB.nowMin(), actor: uid, action: "Submitted", userId: uid, from: from, to: to });
    });
    return { ok: true };
  };
  A.submitState = function (uid) {
    var s = QB.st();
    if (!s.addons.approvals) return null;
    var pp = s.settings.notifications.approvals.period === "week" ? { from: D.weekStart(TS.clock.today(), s.company.weekStart), to: D.addDays(D.weekStart(TS.clock.today(), s.company.weekStart), 6) } : QB.period.of(TS.clock.today());
    var prev = s.settings.notifications.approvals.period === "week" ? { from: D.addDays(pp.from, -7), to: D.addDays(pp.from, -1) } : QB.period.prev(pp);
    var best = null;
    [prev, pp].forEach(function (p) {
      if (best) return;
      if (QB.ts.dateLocked(uid, p.to)) return;
      if (!QB.ts.inRange(uid, p.from, p.to).length) return;
      var sub = s.submissions.filter(function (x) { return x.userId === uid && x.from === p.from && x.to === p.to; }).pop();
      if (sub && sub.status === "submitted") return;
      best = { from: p.from, to: p.to, rejected: sub && sub.status === "rejected" ? sub : null, current: p === pp };
    });
    return best;
  };
})();
