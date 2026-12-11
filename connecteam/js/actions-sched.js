/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: scheduler actions and the schedule issue engine.
 * Shifts are drafts until published. Replacements (swap/offer/drop) and open shift claims go through peer and admin steps.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = CT.calc;
  var A = CT.act;

  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }

  CT.scheduler = function (id) { return CT.S().schedulers.filter(function (s) { return s.id === id; })[0] || null; };
  CT.shift = function (id) { return CT.S().shifts.filter(function (s) { return s.id === id; })[0] || null; };
  C.shiftStart = function (s) { return s.date + "T" + s.start; };
  C.shiftEnd = function (s) { return s.end <= s.start ? D.addDays(s.date, 1) + "T" + s.end : s.date + "T" + s.end; };
  C.shiftLen = function (s) { return D.diffMin(C.shiftStart(s), C.shiftEnd(s)); };
  C.schedUsers = function (scId) {
    var sc = CT.scheduler(scId);
    return sc ? CT.groupMembers(sc.groupId) : [];
  };
  C.availFor = function (uid, date, start, end) {
    return CT.S().availability.filter(function (a) {
      if (a.userId !== uid) return false;
      var hit = a.repeat ? a.dow === D.dow(date) : a.date === date;
      if (!hit) return false;
      if (a.allDay) return true;
      return a.from < end && a.to > start;
    });
  };
  C.shiftsOverlap = function (a, b) { return C.shiftStart(a) < C.shiftEnd(b) && C.shiftEnd(a) > C.shiftStart(b); };
  C.userShifts = function (uid, from, to) {
    return CT.S().shifts.filter(function (s) { return s.userIds.indexOf(uid) !== -1 && s.date >= from && s.date <= to; });
  };
  C.layerOf = function (id) { return CT.S().layers.filter(function (l) { return l.id === id; })[0] || null; };

  /** Issues for the issues panel, one object per problem. */
  C.schedIssues = function (scId, from, to) {
    return CT.cache.get("si|" + scId + "|" + from + "|" + to, function () {
      var S = CT.S();
      var sc = CT.scheduler(scId);
      var on = sc.settings.issues;
      var pol = S.schedPolicies.filter(function (p) { return p.isDefault; })[0];
      var out = [];
      var shifts = S.shifts.filter(function (s) { return s.schedulerId === scId && s.date >= from && s.date <= to; });
      function add(type, text, s, uid) { if (on[type] !== false) out.push({ id: type + "|" + s.id + "|" + (uid || ""), type: type, text: text, shiftId: s.id, userId: uid || null, date: s.date }); }
      shifts.forEach(function (s) {
        var label = (s.title || "Shift") + " on " + D.fmt(s.date, "ddd MMM D") + ", " + D.fmtTime(s.date + "T" + s.start);
        s.userIds.forEach(function (uid) {
          var name = CT.userName(uid);
          var others = C.userShifts(uid, D.addDays(s.date, -1), D.addDays(s.date, 1)).filter(function (o) { return o.id !== s.id && o.status !== "cancelled" && C.shiftsOverlap(s, o); });
          if (others.length && s.id < others[0].id) add("overlap", name + " has overlapping shifts on " + D.fmt(s.date, "ddd MMM D") + ".", s, uid);
          if (C.availFor(uid, s.date, s.start, s.end).some(function (a) { return a.kind === "unavailable"; })) add("unavail", name + " marked themselves unavailable for " + label + ".", s, uid);
          if (C.availFor(uid, s.date, s.start, s.end).length === 0 && S.availability.some(function (a) { return a.userId === uid && a.kind === "prefer" && (a.repeat ? a.dow === D.dow(s.date) : a.date === s.date); }) === true && false) add("prefer", name + " prefers other hours.", s, uid);
          if (C.timeOffOn(uid, s.date).approved.length) add("rules", name + " is on approved time off during " + label + ".", s, uid);
          if (pol && C.shiftLen(s) > pol.maxHoursDay * 60) add("rules", name + "'s shift exceeds " + pol.maxHoursDay + " hours a day.", s, uid);
          if (pol && pol.maxShifts && C.userShifts(uid, s.date, s.date).length > pol.maxShifts) add("rules", name + " has more than " + pol.maxShifts + " shifts on " + D.fmt(s.date, "MMM D") + ".", s, uid);
          if (s.confirm[uid] === "rejected") add("rejected", name + " rejected " + label + ".", s, uid);
          else if (s.status === "published" && !s.confirm[uid] && s.date >= CT.today()) add("unconfirmed", name + " hasn't confirmed " + label + ".", s, uid);
          if (s.status === "published" && s.date === CT.today()) {
            var late = C.attendance(s, uid);
            if (late && late.status === "Late In") add("late", name + " is late for " + label + ".", s, uid);
          }
        });
        if (s.openSpots > s.userIds.length && s.userIds.length === 0 && s.openSpots) add("unassigned", "Open shift \u201c" + (s.title || "Shift") + "\u201d on " + D.fmt(s.date, "ddd MMM D") + " has " + CT.plural(s.openSpots, "open spot") + ".", s);
        if (s.status === "draft") add("unpublished", label + " is not published yet.", s);
        if (s.status === "published" && s.date > CT.today() && D.diffMin(CT.now(), C.shiftStart(s)) < sc.settings.shortNoticeH * 60 && s.modAt && D.diffMin(s.modAt, CT.now()) < 24 * 60) add("shortNotice", label + " changed with less than " + sc.settings.shortNoticeH + " hours notice.", s);
      });
      var weeks = {};
      shifts.forEach(function (s) { s.userIds.forEach(function (uid) { var wk = D.weekStart(s.date, sc.settings.weekStart); var k = uid + "|" + wk; weeks[k] = (weeks[k] || 0) + C.shiftLen(s); }); });
      Object.keys(weeks).forEach(function (k) {
        var uid = k.split("|")[0];
        var wk = k.split("|")[1];
        if (pol && pol.maxHoursWeek && weeks[k] > pol.maxHoursWeek * 60 && on.hours !== false) out.push({ id: "hours|" + k, type: "hours", text: CT.userName(uid) + " is scheduled " + CT.hrs(weeks[k]) + " hours the week of " + D.fmt(wk, "MMM D") + " (limit " + pol.maxHoursWeek + ").", shiftId: null, userId: uid, date: wk });
      });
      S.replacements.forEach(function (r) {
        var s = CT.shift(r.shiftId);
        if (s && s.schedulerId === scId && s.date >= from && s.date <= to && (r.status === "pending_admin" || r.status === "pending_peer") && on.pendingRepl !== false) out.push({ id: "pendingRepl|" + r.id, type: "pendingRepl", text: CT.userName(r.fromUserId) + " has a pending " + r.kind + " request for " + D.fmt(s.date, "ddd MMM D") + ".", shiftId: s.id, userId: r.fromUserId, date: s.date });
      });
      return out;
    });
  };
  C.schedIssueLabels = { overlap: "Overlapping shifts", unavail: "Unavailable users", rules: "Rule violations", prefer: "Preferred hours", hours: "Weekly hours", rejected: "Rejected shifts", unassigned: "Unassigned shifts", pendingRepl: "Pending replacements", unconfirmed: "Unconfirmed shifts", unpublished: "Unpublished shifts", late: "Late arrivals", shortNotice: "Short notice changes" };

  function validShift(v) {
    var errs = {};
    if (!v.date) errs.date = "Choose a date.";
    if (!v.start) errs.start = "Choose a start time.";
    if (!v.end) errs.end = "Choose an end time.";
    if (v.start && v.end && v.start === v.end) errs.end = "End time can't equal the start time.";
    if (v.title && String(v.title).length > 60) errs.title = "Keep the title under 60 characters.";
    var users = v.userIds || [];
    if (!users.length && !(+v.openSpots > 0)) errs.userIds = "Assign at least one user or add open spots.";
    if (v.openSpots != null && v.openSpots !== "" && !(+v.openSpots >= 0 && +v.openSpots <= 50)) errs.openSpots = "Open spots must be between 0 and 50.";
    return errs;
  }
  A.validateShift = validShift;
  /** Create or update a shift (and its repeats). Warnings are returned, not blocking, like the real scheduler. */
  A.saveShift = function (v, actorId) {
    var actor = actorId || CT.meId();
    var sc = CT.scheduler(v.schedulerId);
    if (!sc) return fail("Choose a schedule.");
    if (!CT.need(v.id ? "schedEdit" : "schedAdd", { actor: actor })) return fail("");
    var errs = validShift(v);
    if (Object.keys(errs).length) return fail("Fix the highlighted fields.", { fieldErrors: errs });
    var dates = [v.date];
    if (!v.id && v.repeat && v.repeat.freq && v.repeat.freq !== "none") {
      if (!v.repeat.until || v.repeat.until < v.date) return fail("Choose a repeat end date after the first shift.", { fieldErrors: { until: "Choose a date on or after the first shift." } });
      if (D.diffDays(v.date, v.repeat.until) > 120) return fail("Repeats can run up to 120 days.", { fieldErrors: { until: "Choose a date within 120 days." } });
      var step = v.repeat.freq === "daily" ? 1 : v.repeat.freq === "weekly" ? 7 : 1;
      for (var d = D.addDays(v.date, step); d <= v.repeat.until; d = D.addDays(d, step)) {
        if (v.repeat.freq === "weekdays" && (D.dow(d) === 0 || D.dow(d) === 6)) continue;
        dates.push(d);
      }
    }
    var made = [];
    CT.mut(function (S) {
      var rep = dates.length > 1 ? CT.nid("rep") : null;
      dates.forEach(function (date, i) {
        var s = v.id ? S.shifts.filter(function (x) { return x.id === v.id; })[0] : null;
        var isNew = !s;
        if (isNew) {
          s = { id: CT.nid("sh"), schedulerId: sc.id, status: "draft", confirm: {}, checkIn: {}, done: {}, claims: [], attend: {}, custom: {}, tasks: [], repeatId: rep };
          S.shifts.push(s);
        }
        var before = isNew ? null : JSON.stringify([s.date, s.start, s.end, s.userIds]);
        s.date = date; s.start = v.start; s.end = v.end; s.title = (v.title || "").trim(); s.jobId = v.jobId || null; s.subJobId = v.subJobId || null;
        s.userIds = (v.userIds || []).slice(); s.openSpots = Math.max(0, +v.openSpots || 0); s.color = v.color || s.color || "#2D6CF6"; s.note = v.note || ""; s.location = v.location || ""; s.layerId = v.layerId || null;
        s.tag = v.tag || "";
        s.tasks = (v.tasks || s.tasks || []);
        Object.keys(s.confirm).forEach(function (u) { if (s.userIds.indexOf(u) === -1) delete s.confirm[u]; });
        if (!isNew && s.status === "published") {
          s.modAt = CT.now();
          if (before !== JSON.stringify([s.date, s.start, s.end, s.userIds])) s.userIds.forEach(function (u) { delete s.confirm[u]; CT.pushTo(u, "Shift updated", (s.title || "Your shift") + " on " + D.fmt(s.date, "ddd MMM D") + " now runs " + D.fmtTime(s.date + "T" + s.start) + " to " + D.fmtTime(C.shiftEnd(s)) + ".", "shift"); });
        }
        made.push(s);
      });
      CT.audit((v.id ? "Edited" : "Created") + " shift" + (dates.length > 1 ? "s" : ""), sc.name, (v.title || "Shift") + " " + v.date + (dates.length > 1 ? " (+" + (dates.length - 1) + " repeats)" : ""), actor);
    });
    var warns = [];
    made.forEach(function (s) { C.schedIssues(sc.id, s.date, s.date).filter(function (i) { return i.shiftId === s.id && ["overlap", "unavail", "rules"].indexOf(i.type) !== -1; }).forEach(function (i) { if (warns.indexOf(i.text) === -1) warns.push(i.text); }); });
    return ok({ shifts: made, warns: warns });
  };
  A.deleteShift = function (id, scope, actorId) {
    var actor = actorId || CT.meId();
    var s = CT.shift(id);
    if (!s) return fail("This shift no longer exists.");
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    var worked = CT.S().entries.some(function (e) { return e.schedulerShiftId === id; });
    if (worked && s.date <= CT.today()) return fail("People already clocked in on this shift. Edit it instead of deleting it.");
    CT.mut(function (S) {
      var rid = s.repeatId;
      var del = function (x) { return x.id === id || (scope === "following" && rid && x.repeatId === rid && x.date >= s.date) || (scope === "all" && rid && x.repeatId === rid); };
      var gone = S.shifts.filter(del);
      gone.forEach(function (g) { if (g.status === "published") g.userIds.forEach(function (u) { CT.pushTo(u, "Shift removed", (g.title || "Your shift") + " on " + D.fmt(g.date, "ddd MMM D") + " was removed.", "shift"); }); });
      S.shifts = S.shifts.filter(function (x) { return !del(x); });
      S.replacements = S.replacements.filter(function (r) { return !gone.some(function (g) { return g.id === r.shiftId; }); });
      CT.audit("Deleted shift" + (gone.length > 1 ? "s" : ""), CT.scheduler(s.schedulerId).name, (s.title || "Shift") + " " + s.date + (gone.length > 1 ? " (" + gone.length + " shifts)" : ""), actor);
    });
    return ok();
  };
  A.publishShifts = function (scId, from, to, opts, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedPublish", { actor: actor })) return fail("");
    var S0 = CT.S();
    var drafts = S0.shifts.filter(function (s) { return s.schedulerId === scId && s.status === "draft" && s.date >= from && s.date <= to; });
    if (!drafts.length) return fail("There are no unpublished shifts in this range.");
    var notify = !opts || opts.notify !== false;
    CT.mut(function (S) {
      drafts.forEach(function (d) {
        var s = S.shifts.filter(function (x) { return x.id === d.id; })[0];
        s.status = "published";
        s.publishedAt = CT.now();
        if (notify) s.userIds.forEach(function (u) { CT.pushTo(u, "New shifts published", (s.title || "Shift") + " on " + D.fmt(s.date, "ddd MMM D") + ", " + D.fmtTime(s.date + "T" + s.start) + " to " + D.fmtTime(C.shiftEnd(s)), "shift", "#/m/schedule"); });
      });
      S.shiftPublishLog.unshift({ id: CT.nid("pl"), at: CT.now(), by: actor, schedulerId: scId, from: from, to: to, count: drafts.length, notified: notify });
      CT.audit("Published schedule", CT.scheduler(scId).name, drafts.length + " shifts, " + from + " to " + to, actor);
    });
    return ok({ count: drafts.length });
  };
  A.unpublishShift = function (id, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedPublish", { actor: actor })) return fail("");
    var s = CT.shift(id);
    if (!s) return fail("This shift no longer exists.");
    if (s.date <= CT.today() && CT.S().entries.some(function (e) { return e.schedulerShiftId === id; })) return fail("People already clocked in on this shift.");
    CT.mut(function () { s.status = "draft"; CT.audit("Unpublished shift", CT.scheduler(s.schedulerId).name, (s.title || "Shift") + " " + s.date, actor); });
    return ok();
  };
  A.copyWeek = function (scId, fromWeek, toWeek, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedAdd", { actor: actor })) return fail("");
    if (fromWeek === toWeek) return fail("Choose a different week to copy into.");
    var src = CT.S().shifts.filter(function (s) { return s.schedulerId === scId && s.date >= fromWeek && s.date <= D.addDays(fromWeek, 6); });
    if (!src.length) return fail("The week you are copying from has no shifts.");
    var off = D.diffDays(fromWeek, toWeek);
    CT.mut(function (S) {
      src.forEach(function (s) {
        var n = JSON.parse(JSON.stringify(s));
        n.id = CT.nid("sh"); n.date = D.addDays(s.date, off); n.status = "draft"; n.confirm = {}; n.checkIn = {}; n.done = {}; n.attend = {}; n.claims = []; n.repeatId = null; n.publishedAt = null;
        S.shifts.push(n);
      });
      CT.audit("Copied week", CT.scheduler(scId).name, fromWeek + " to " + toWeek + " (" + src.length + " shifts)", actor);
    });
    return ok({ count: src.length });
  };
  A.saveTemplate = function (v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    if (!String(v.name || "").trim()) return fail("Give the template a name.", { fieldErrors: { name: "Enter a template name." } });
    if (!v.start || !v.end || v.start === v.end) return fail("Choose valid start and end times.");
    CT.mut(function (S) {
      var t = v.id ? S.templates.filter(function (x) { return x.id === v.id; })[0] : null;
      if (!t) { t = { id: CT.nid("tp") }; S.templates.push(t); }
      Object.assign(t, { name: v.name.trim(), schedulerId: v.schedulerId, start: v.start, end: v.end, title: v.title || "", jobId: v.jobId || null, color: v.color || "#2D6CF6", openSpots: +v.openSpots || 0, layerId: v.layerId || null });
    });
    return ok();
  };
  A.deleteTemplate = function (id) {
    if (!CT.need("schedEdit")) return fail("");
    CT.mut(function (S) { S.templates = S.templates.filter(function (t) { return t.id !== id; }); });
    return ok();
  };
  A.applyWeekTemplate = function (id, weekStart, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedAdd", { actor: actor })) return fail("");
    var wt = CT.S().weekTemplates.filter(function (x) { return x.id === id; })[0];
    if (!wt) return fail("This template no longer exists.");
    var n = 0;
    CT.mut(function (S) {
      wt.items.forEach(function (it) {
        var date = D.addDays(weekStart, (it.dow - D.dow(weekStart) + 7) % 7);
        if (CT.holidayOn(date)) return;
        S.shifts.push({ id: CT.nid("sh"), schedulerId: wt.schedulerId, date: date, start: it.start, end: it.end, title: it.title, jobId: it.jobId || null, subJobId: null, color: it.color, userIds: it.userIds.slice(), openSpots: 0, claims: [], status: "draft", confirm: {}, checkIn: {}, done: {}, repeatId: null, note: "", location: "", tasks: [], tag: "", layerId: null, attend: {}, custom: {} });
        n += 1;
      });
      CT.audit("Applied week template", wt.name, "Week of " + weekStart + ", " + n + " shifts", actor);
    });
    return ok({ count: n });
  };
  A.saveWeekTemplate = function (scId, name, from, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    if (!String(name || "").trim()) return fail("Give the template a name.");
    var src = CT.S().shifts.filter(function (s) { return s.schedulerId === scId && s.date >= from && s.date <= D.addDays(from, 6); });
    if (!src.length) return fail("This week has no shifts to save.");
    CT.mut(function (S) { S.weekTemplates.push({ id: CT.nid("wt"), name: name.trim(), schedulerId: scId, items: src.map(function (s) { return { dow: D.dow(s.date), userIds: s.userIds.slice(), start: s.start, end: s.end, title: s.title, jobId: s.jobId, color: s.color }; }) }); });
    return ok({ count: src.length });
  };

  /* ---------------- open shifts ---------------- */
  A.claimShift = function (shiftId, uid) {
    var s = CT.shift(shiftId);
    if (!s) return fail("This shift is no longer available.");
    if (s.status !== "published") return fail("This shift isn't published yet.");
    var sc = CT.scheduler(s.schedulerId);
    if (!(s.openSpots > 0)) return fail("All spots on this shift were taken.");
    if (!C.schedUsers(sc.id).some(function (u) { return u.id === uid; })) return fail("This shift isn't open to you.");
    if (s.claims.some(function (c) { return c.userId === uid && c.status === "pending"; })) return fail("You already asked for this shift. Waiting for approval.");
    if (s.userIds.indexOf(uid) !== -1) return fail("You are already on this shift.");
    if (C.shiftStart(s) < CT.now()) return fail("This shift already started.");
    if (sc.settings.claimHoursBefore && D.diffMin(CT.now(), C.shiftStart(s)) < sc.settings.claimHoursBefore * 60) return fail("Open shifts close " + sc.settings.claimHoursBefore + " hours before they start.");
    var clash = C.userShifts(uid, D.addDays(s.date, -1), D.addDays(s.date, 1)).filter(function (o) { return o.id !== s.id && C.shiftsOverlap(s, o); })[0];
    if (clash) return fail("This overlaps your shift on " + D.fmt(clash.date, "ddd MMM D") + ".");
    if (C.timeOffOn(uid, s.date).approved.length) return fail("You have approved time off on " + D.fmt(s.date, "ddd MMM D") + ".");
    if (C.availFor(uid, s.date, s.start, s.end).some(function (a) { return a.kind === "unavailable"; })) return fail("You marked yourself unavailable at this time.");
    var needs = sc.settings.claimApproval;
    CT.mut(function () {
      if (needs) {
        s.claims.push({ userId: uid, at: CT.now(), status: "pending" });
        CT.notify("shiftClaim", CT.userName(uid) + " asked to take the open shift on " + D.fmt(s.date, "ddd MMM D") + ".", { userId: uid, link: "#/scheduling/" + sc.id, actor: uid });
      } else {
        s.userIds.push(uid);
        s.openSpots = Math.max(0, s.openSpots - 1);
        s.confirm[uid] = "confirmed";
        s.claims.push({ userId: uid, at: CT.now(), status: "approved" });
      }
    });
    return ok({ pending: needs });
  };
  A.decideClaim = function (shiftId, uid, approve, actorId, reason) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    var s = CT.shift(shiftId);
    var c = s && s.claims.filter(function (x) { return x.userId === uid && x.status === "pending"; })[0];
    if (!c) return fail("This request was already handled.");
    if (approve) {
      var clash = C.userShifts(uid, D.addDays(s.date, -1), D.addDays(s.date, 1)).filter(function (o) { return o.id !== s.id && C.shiftsOverlap(s, o); })[0];
      if (clash) return fail(CT.userName(uid) + " now has an overlapping shift on " + D.fmt(clash.date, "ddd MMM D") + ".");
    } else if (!String(reason || "").trim()) return fail("Add a reason for declining.", { field: "reason" });
    CT.mut(function () {
      c.status = approve ? "approved" : "declined";
      if (approve) { s.userIds.push(uid); s.openSpots = Math.max(0, s.openSpots - 1); s.confirm[uid] = "confirmed"; }
      CT.pushTo(uid, approve ? "Open shift approved" : "Open shift declined", (s.title || "Shift") + " on " + D.fmt(s.date, "ddd MMM D") + (approve ? " is yours." : ": " + reason.trim()), "shift");
      CT.audit((approve ? "Approved" : "Declined") + " open shift request", CT.userName(uid), (s.title || "Shift") + " " + s.date, actor);
    });
    return ok();
  };

  /* ---------------- replacements: swap, offer, drop ---------------- */
  A.requestReplacement = function (o) {
    var uid = o.fromUserId;
    var s = CT.shift(o.shiftId);
    if (!s || s.userIds.indexOf(uid) === -1) return fail("This isn't your shift.");
    var sc = CT.scheduler(s.schedulerId);
    if (o.kind === "swap" && !sc.settings.swap) return fail("Shift swaps are turned off for this schedule.");
    if ((o.kind === "offer" || o.kind === "drop") && !sc.settings.offer) return fail("Offering shifts is turned off for this schedule.");
    if (C.shiftStart(s) < CT.now()) return fail("This shift already started.");
    if (CT.S().replacements.some(function (r) { return r.shiftId === s.id && r.fromUserId === uid && (r.status === "pending_peer" || r.status === "pending_admin"); })) return fail("There is already a pending request for this shift.");
    if (o.kind !== "drop" && !o.toUserId) return fail("Choose who to " + (o.kind === "swap" ? "swap with." : "offer it to."), { field: "toUserId" });
    var other = null;
    if (o.kind === "swap") {
      other = CT.shift(o.swapShiftId);
      if (!other || other.userIds.indexOf(o.toUserId) === -1) return fail("Choose one of their shifts to swap with.", { field: "swapShiftId" });
    }
    if (o.kind !== "swap" && o.toUserId) {
      var clash = C.userShifts(o.toUserId, D.addDays(s.date, -1), D.addDays(s.date, 1)).filter(function (x) { return C.shiftsOverlap(s, x); })[0];
      if (clash) return fail(CT.firstName(o.toUserId) + " already works at that time.");
    }
    var r = { id: CT.nid("rp"), kind: o.kind, shiftId: s.id, fromUserId: uid, toUserId: o.toUserId || null, swapShiftId: o.swapShiftId || null, status: o.kind === "drop" ? "pending_admin" : "pending_peer", createdAt: CT.now(), note: o.note || "" };
    CT.mut(function (S) {
      S.replacements.push(r);
      if (r.status === "pending_peer") CT.pushTo(r.toUserId, o.kind === "swap" ? "Shift swap request" : "Shift offered to you", CT.userName(uid) + (o.kind === "swap" ? " wants to swap " : " offered ") + (s.title || "a shift") + " on " + D.fmt(s.date, "ddd MMM D") + ".", "shift", "#/m/schedule");
      else CT.notify("shiftSwap", CT.userName(uid) + " asked to drop a shift on " + D.fmt(s.date, "ddd MMM D") + ".", { userId: uid, link: "#/scheduling/" + sc.id, actor: uid });
    });
    return ok({ request: r });
  };
  A.respondReplacement = function (id, accept, uid, reason) {
    var r = CT.S().replacements.filter(function (x) { return x.id === id; })[0];
    if (!r || r.status !== "pending_peer") return fail("This request was already handled.");
    if (r.toUserId !== uid) return fail("This request is for someone else.");
    var s = CT.shift(r.shiftId);
    var sc = CT.scheduler(s.schedulerId);
    var toAdmin = sc.settings.replApproval;
    CT.mut(function () {
      if (!accept) { r.status = "declined_peer"; r.reason = reason || ""; CT.pushTo(r.fromUserId, "Request declined", CT.userName(uid) + " declined your " + r.kind + " request.", "shift"); return; }
      if (toAdmin) { r.status = "pending_admin"; CT.notify("shiftSwap", CT.userName(r.fromUserId) + " and " + CT.userName(uid) + " agreed to a " + r.kind + ". Waiting for approval.", { userId: uid, link: "#/scheduling/" + sc.id, actor: uid }); }
      else applyReplacement(r);
    });
    return ok({ pendingAdmin: accept && toAdmin });
  };
  function applyReplacement(r) {
    var s = CT.shift(r.shiftId);
    s.userIds = s.userIds.filter(function (u) { return u !== r.fromUserId; });
    delete s.confirm[r.fromUserId];
    if (r.toUserId) { s.userIds.push(r.toUserId); s.confirm[r.toUserId] = "confirmed"; }
    else s.openSpots += 1;
    if (r.kind === "swap" && r.swapShiftId) {
      var o = CT.shift(r.swapShiftId);
      o.userIds = o.userIds.filter(function (u) { return u !== r.toUserId; });
      o.userIds.push(r.fromUserId);
      delete o.confirm[r.toUserId];
      o.confirm[r.fromUserId] = "confirmed";
    }
    r.status = "approved";
    r.decidedAt = CT.now();
    [r.fromUserId, r.toUserId].forEach(function (u) { if (u) CT.pushTo(u, "Shift change approved", "Your " + r.kind + " for " + D.fmt(s.date, "ddd MMM D") + " is done.", "shift"); });
  }
  A.decideReplacement = function (id, approve, o) {
    var opts = o || {};
    var actor = opts.actor || CT.meId();
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    var r = CT.S().replacements.filter(function (x) { return x.id === id; })[0];
    if (!r || r.status !== "pending_admin") return fail("This request was already handled.");
    var s = CT.shift(r.shiftId);
    if (approve) {
      var to = r.toUserId || opts.replacementId || null;
      if (r.kind === "drop" && !to && !opts.leaveOpen) return fail("Pick a replacement, or choose to leave the shift open.", { code: "needReplacement" });
      if (to) {
        var clash = C.userShifts(to, D.addDays(s.date, -1), D.addDays(s.date, 1)).filter(function (x) { return x.id !== r.swapShiftId && C.shiftsOverlap(s, x); })[0];
        if (clash) return fail(CT.userName(to) + " already works on " + D.fmt(clash.date, "ddd MMM D") + " at that time.");
      }
      CT.mut(function () { r.toUserId = to; applyReplacement(r); CT.audit("Approved shift " + r.kind, CT.userName(r.fromUserId), D.fmt(s.date, "MMM D"), actor); });
    } else {
      if (!String(opts.reason || "").trim()) return fail("Add a reason for declining.", { field: "reason" });
      CT.mut(function () { r.status = "declined"; r.reason = opts.reason.trim(); [r.fromUserId, r.toUserId].forEach(function (u) { if (u) CT.pushTo(u, "Shift change declined", "Your " + r.kind + " for " + D.fmt(s.date, "ddd MMM D") + " was declined: " + r.reason, "shift"); }); CT.audit("Declined shift " + r.kind, CT.userName(r.fromUserId), D.fmt(s.date, "MMM D"), actor); });
    }
    return ok();
  };
  A.cancelReplacement = function (id, uid) {
    var r = CT.S().replacements.filter(function (x) { return x.id === id; })[0];
    if (!r || r.fromUserId !== uid) return fail("This isn't your request.");
    if (r.status !== "pending_peer" && r.status !== "pending_admin") return fail("This request was already handled.");
    CT.mut(function () { r.status = "cancelled"; });
    return ok();
  };
  A.confirmShift = function (shiftId, uid, state, note) {
    var s = CT.shift(shiftId);
    if (!s || s.userIds.indexOf(uid) === -1) return fail("This isn't your shift.");
    if (state === "rejected" && !String(note || "").trim() && CT.scheduler(s.schedulerId).settings.rejectConfirm) return fail("Tell your manager why you can't make it.", { field: "note" });
    CT.mut(function () {
      s.confirm[uid] = state;
      if (note) s.confirmNote = Object.assign(s.confirmNote || {}, (function () { var o = {}; o[uid] = note; return o; })());
      if (state === "rejected") CT.notify("shiftRejected", CT.userName(uid) + " rejected the shift on " + D.fmt(s.date, "ddd MMM D") + (note ? ": " + note : "."), { userId: uid, link: "#/scheduling/" + s.schedulerId, actor: uid });
    });
    return ok();
  };
  A.addAvailability = function (rec) {
    var errs = {};
    if (!rec.allDay) { if (!rec.from) errs.from = "Choose a start time."; if (!rec.to) errs.to = "Choose an end time."; if (rec.from && rec.to && rec.to <= rec.from) errs.to = "End time must be after the start."; }
    if (rec.repeat ? rec.dow == null || rec.dow === "" : !rec.date) errs[rec.repeat ? "dow" : "date"] = rec.repeat ? "Choose a weekday." : "Choose a date.";
    if (!rec.repeat && rec.date && rec.date < CT.today()) errs.date = "Choose today or a future date.";
    if (Object.keys(errs).length) return fail("Fix the highlighted fields.", { fieldErrors: errs });
    var r = Object.assign({ id: CT.nid("av"), kind: "unavailable", note: "" }, rec);
    if (rec.repeat) r.dow = +rec.dow;
    CT.mut(function (S) { S.availability.push(r); });
    return ok({ rec: r });
  };
  A.deleteAvailability = function (id, uid) {
    var a = CT.S().availability.filter(function (x) { return x.id === id; })[0];
    if (!a) return fail("This entry no longer exists.");
    if (a.userId !== uid && !CT.can("schedEdit", { actor: uid })) return fail("You can only remove your own availability.");
    CT.mut(function (S) { S.availability = S.availability.filter(function (x) { return x.id !== id; }); });
    return ok();
  };
  A.markAttendance = function (shiftId, uid, mark, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("schedEdit", { actor: actor })) return fail("");
    var s = CT.shift(shiftId);
    if (!s) return fail("This shift no longer exists.");
    CT.mut(function () { s.attend = s.attend || {}; if (mark) s.attend[uid] = mark; else delete s.attend[uid]; });
    return ok();
  };
})();
