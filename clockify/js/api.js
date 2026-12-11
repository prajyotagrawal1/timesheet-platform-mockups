/*
 * Clockify mock-up: the action layer. Every mutation of time, approvals and time off goes through
 * here so permissions, locks, required fields and side effects (audit, notifications, webhooks)
 * are enforced in the action, not only hidden in the UI.
 */
(function () {
  "use strict";
  var D = TS.d;
  var A = CK.api;
  var C = CK.calc;
  var F = CK.fmt;

  function ok(data) {
    return { ok: true, data: data };
  }
  function fail(error, extra) {
    var r = { ok: false, error: error };
    if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
    return r;
  }
  A.ok = ok;
  A.fail = fail;
  A.nextEntryId = function () {
    var s = CK.S();
    var n = s.nextEntryN || 100000;
    s.nextEntryN = n + 1;
    return "e" + n;
  };
  A.defaultBillable = function (projectId) {
    if (!CK.plan.has("billable")) return false;
    var p = projectId ? CK.proj(projectId) : null;
    if (p) return !!p.billable;
    return !!CK.S().ws.settings.general.defaultBillable;
  };
  A.tzMismatch = function (u) {
    u = u || CK.me();
    return (u.tz || CK.S().ws.timezone) !== CK.S().ws.browserTz;
  };
  A.running = function (userId) {
    var list = CK.S().entries.filter(function (e) {
      return e.userId === userId && !e.end;
    });
    return list[list.length - 1] || null;
  };
  function validateProject(user, projectId, taskId) {
    if (!projectId) return null;
    var p = CK.proj(projectId);
    if (!p) return "That project no longer exists.";
    if (p.archived) return "Archived projects cannot be used for new time entries.";
    if (!C.canTrackOn(user, p)) return "You are not a member of the private project " + p.name + ".";
    if (taskId) {
      var t = CK.task(taskId);
      if (!t || t.projectId !== projectId) return "That task does not belong to the selected project.";
      if (t.status === "DONE") return "The task " + t.name + " is marked done.";
    }
    var tags = [];
    return tags.length ? "" : null;
  }
  function validateTags(tagIds) {
    for (var i = 0; i < (tagIds || []).length; i++) {
      var t = CK.tag(tagIds[i]);
      if (!t) return "A selected tag no longer exists.";
      if (t.archived) return "Archived tag " + t.name + " cannot be used on new entries.";
    }
    return null;
  }
  function hook(event, entry) {
    CK.fire(event, { id: entry.id, userId: entry.userId, start: entry.start, end: entry.end, projectId: entry.projectId });
  }
  A.describe = function (e) {
    var p = CK.proj(e.projectId);
    return (e.note || "(no description)") + (p ? " [" + p.name + "]" : "");
  };

  /* ================= timer ================= */
  A.startTimer = function (userId, data, source) {
    var d = data || {};
    var user = CK.user(userId);
    if (!user || user.status !== "ACTIVE") return fail("This account is not active.");
    var actor = CK.me();
    if (userId !== actor.id && !CK.perm.canEditOthers(actor, userId)) return fail("You do not have permission to track time for others.");
    var t = CK.today();
    var edit = C.dateEditState(userId, t, actor);
    if (!edit.ok) return fail(edit.reason);
    var pe = validateProject(user, d.projectId, d.taskId) || validateTags(d.tags);
    if (pe) return fail(pe);
    var run = A.running(userId);
    if (run) {
      var st = A.stopTimer(userId);
      if (!st.ok) return fail("Stop the running timer first: " + st.error, { missing: st.missing, entryId: run.id });
    }
    var gps = null;
    if ((source === "mobile" || d.gps) && CK.plan.has("gps") && CK.S().ws.settings.activity.gps && user.prefs.gpsAgreed) {
      var fix = TS.geo.current();
      if (fix.permission === "granted") gps = { lat: fix.lat, lng: fix.lng, name: fix.name, at: CK.now() };
    }
    var billable = d.billable == null ? A.defaultBillable(d.projectId) : !!d.billable;
    if (!CK.plan.has("billable")) billable = false;
    var e = {
      id: A.nextEntryId(), userId: userId, start: CK.now(), end: null, projectId: d.projectId || "", taskId: d.taskId || "", billable: billable,
      note: String(d.note || "").slice(0, 3000), tags: (d.tags || []).slice(), source: source || "timer", type: d.type || "REGULAR", kioskId: d.kioskId || "",
      gps: gps, customFields: d.customFields || {}, createdAt: CK.now(),
    };
    CK.S().entries.push(e);
    hook("NEW_TIMER_STARTED", e);
    CK.persist();
    return ok(e);
  };
  A.stopTimer = function (userId, opts) {
    var e = A.running(userId);
    if (!e) return fail("No timer is running.");
    var o = opts || {};
    if (e.type !== "BREAK") {
      var miss = C.missingRequired(e);
      if (miss.length && !o.force) return fail("Required fields are missing: " + miss.join(", ") + ".", { missing: miss, entryId: e.id });
    }
    var end = o.at || CK.now();
    if (end <= e.start) end = D.addMin(e.start, 0) + ":01";
    if (end <= e.start) end = D.date(e.start) + "T" + D.fromMin(D.hm(D.time(e.start)) + 1) + ":00";
    e.end = end;
    hook("TIMER_STOPPED", e);
    CK.persist();
    return ok(e);
  };
  /** Change the running entry's details (description, project, tags, billable, start time). */
  A.updateRunning = function (userId, patch) {
    var e = A.running(userId);
    if (!e) return fail("No timer is running.");
    if (patch.start != null) {
      if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer")) return fail("Force timer is on: the start time cannot be edited.");
      if (patch.start >= CK.now()) return fail("The start time must be before now.");
      var lock = C.dateEditState(userId, D.date(patch.start), CK.me());
      if (!lock.ok) return fail(lock.reason);
      e.start = patch.start;
    }
    if ("projectId" in patch) {
      var u = CK.user(userId);
      var pe = validateProject(u, patch.projectId, patch.taskId);
      if (pe) return fail(pe);
      var changed = patch.projectId !== e.projectId;
      e.projectId = patch.projectId || "";
      e.taskId = patch.taskId || "";
      if (changed && !("billable" in patch)) e.billable = A.defaultBillable(patch.projectId);
    }
    if ("billable" in patch) e.billable = CK.plan.has("billable") ? !!patch.billable : false;
    if ("note" in patch) e.note = String(patch.note || "").slice(0, 3000);
    if ("tags" in patch) {
      var te = validateTags(patch.tags.filter(function (id) { return (e.tags || []).indexOf(id) === -1; }));
      if (te) return fail(te);
      e.tags = patch.tags.slice();
    }
    CK.persist();
    return ok(e);
  };
  A.discardTimer = function (userId) {
    var e = A.running(userId);
    if (!e) return fail("No timer is running.");
    var s = CK.S();
    s.entries = s.entries.filter(function (x) { return x.id !== e.id; });
    CK.persist();
    return ok(e);
  };
  /** Restart a timer with the same data as an existing entry (the continue triangle). */
  A.continueEntry = function (userId, entryId, source) {
    var e = CK.entry(entryId);
    if (!e) return fail("That entry no longer exists.");
    return A.startTimer(userId, { note: e.note, projectId: e.projectId, taskId: e.taskId, tags: (e.tags || []).filter(function (t) { var tg = CK.tag(t); return tg && !tg.archived; }), billable: e.billable, type: e.type }, source);
  };

  /* ================= entries ================= */
  /** Build start/end from a date and clock times. End at or before start rolls to the next day (overnight). */
  A.mkTimes = function (date, startHM, endHM) {
    var start = date + "T" + startHM;
    var endDate = endHM <= startHM ? D.addDays(date, 1) : date;
    return { start: start, end: endDate + "T" + endHM };
  };
  A.addEntry = function (actor, data, opts) {
    var d = data;
    var o = opts || {};
    var user = CK.user(d.userId);
    if (!user) return fail("Choose a user.");
    if (user.status !== "ACTIVE") return fail("Time cannot be added for an inactive user.");
    if (!d.start || !d.end) return fail("Enter a start and end time.");
    if (d.end <= d.start) return fail("The end time must be after the start time.");
    if (D.diffSec(d.start, d.end) > 24 * 3600 * 4) return fail("An entry cannot be longer than 96 hours.");
    var ws = CK.S().ws.settings;
    if (ws.timeTracking.forceTimer && CK.plan.has("forceTimer") && !o.via) return fail("Force timer is on: manual entries are disabled.");
    var ed = C.dateEditState(d.userId, D.date(d.start), actor);
    if (!ed.ok) return fail(ed.reason);
    var pe = validateProject(user, d.projectId, d.taskId) || validateTags(d.tags);
    if (pe && !(o.via === "detailed" && CK.perm.isAdmin(actor) && /private project/.test(pe))) return fail(pe);
    var billable = d.billable == null ? A.defaultBillable(d.projectId) : !!d.billable;
    if (!CK.plan.has("billable")) billable = false;
    var e = {
      id: A.nextEntryId(), userId: d.userId, start: d.start, end: d.end, projectId: d.projectId || "", taskId: d.taskId || "", billable: billable,
      note: String(d.note || "").slice(0, 3000), tags: (d.tags || []).slice(), source: d.source || "manual", type: d.type || "REGULAR", kioskId: d.kioskId || "",
      gps: d.gps || null, customFields: d.customFields || {}, createdAt: CK.now(),
    };
    var miss = e.type === "BREAK" ? [] : C.missingRequired(e);
    if (miss.length) return fail("Required fields are missing: " + miss.join(", ") + ".", { missing: miss });
    CK.S().entries.push(e);
    hook("NEW_TIME_ENTRY", e);
    if (e.userId !== actor.id) CK.audit("Time entries", "Created entry for " + CK.userName(e.userId), A.describe(e), "", F.durHM(C.sec(e)));
    else CK.audit("Time entries", "Created time entry", A.describe(e), "", F.durHM(C.sec(e)));
    CK.persist();
    return ok(e);
  };
  A.updateEntry = function (actor, id, patch) {
    var e = CK.entry(id);
    if (!e) return fail("That entry no longer exists.");
    var st = C.editState(e, actor);
    if (!st.ok) return fail(st.reason, { kind: st.kind });
    var next = Object.assign({}, e, patch);
    var ws = CK.S().ws.settings;
    var force = ws.timeTracking.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(actor);
    if (force && patch.start && patch.start !== e.start) return fail("Force timer is on: start times cannot be edited.");
    if (patch.start || patch.end) {
      if (next.end && next.end <= next.start) return fail("The end time must be after the start time.");
      if (next.end && D.diffSec(next.start, next.end) > 24 * 3600 * 4) return fail("An entry cannot be longer than 96 hours.");
      var nd = C.dateEditState(e.userId, D.date(next.start), actor);
      if (!nd.ok && D.date(next.start) !== D.date(e.start)) return fail(nd.reason);
    }
    if ("projectId" in patch && patch.projectId !== e.projectId) {
      var pe = validateProject(CK.user(e.userId), patch.projectId, patch.taskId);
      if (pe) return fail(pe);
      if (!("billable" in patch)) next.billable = A.defaultBillable(patch.projectId);
      if (!("taskId" in patch)) next.taskId = "";
    } else if ("taskId" in patch && patch.taskId && patch.taskId !== e.taskId) {
      var pe2 = validateProject(CK.user(e.userId), next.projectId, patch.taskId);
      if (pe2) return fail(pe2);
    }
    if ("tags" in patch) {
      var te = validateTags((patch.tags || []).filter(function (t) { return (e.tags || []).indexOf(t) === -1; }));
      if (te) return fail(te);
    }
    if (!CK.plan.has("billable")) next.billable = false;
    if (next.end) {
      var miss = e.type === "BREAK" ? [] : C.missingRequired(next);
      if (miss.length) return fail("Required fields are missing: " + miss.join(", ") + ".", { missing: miss });
    }
    if ("note" in patch) next.note = String(patch.note || "").slice(0, 3000);
    var before = F.durHM(C.sec(e));
    Object.keys(patch).forEach(function (k) {
      e[k] = next[k];
    });
    e.billable = next.billable;
    e.taskId = next.taskId;
    hook("TIME_ENTRY_UPDATED", e);
    CK.audit("Time entries", "Updated time entry", A.describe(e), before, F.durHM(C.sec(e)));
    CK.persist();
    return ok(e);
  };
  A.deleteEntry = function (actor, id) {
    var e = CK.entry(id);
    if (!e) return fail("That entry no longer exists.");
    var st = C.editState(e, actor);
    if (!st.ok) return fail(st.reason, { kind: st.kind });
    var s = CK.S();
    var copy = TS.clone(e);
    s.entries = s.entries.filter(function (x) { return x.id !== id; });
    hook("TIME_ENTRY_DELETED", e);
    CK.audit("Time entries", "Deleted time entry", A.describe(e), F.durHM(C.sec(e)), "");
    CK.persist();
    return ok(copy);
  };
  A.restoreEntries = function (copies) {
    var s = CK.S();
    [].concat(copies).forEach(function (c) {
      if (!s.entries.some(function (x) { return x.id === c.id; })) {
        s.entries.push(c);
        hook("TIME_ENTRY_RESTORED", c);
      }
    });
    CK.persist();
  };
  A.splitEntry = function (actor, id, splitAt) {
    var e = CK.entry(id);
    if (!e) return fail("That entry no longer exists.");
    if (!e.end) return fail("Stop the timer before splitting the entry.");
    if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer")) return fail("Force timer is on: entries cannot be split.");
    var st = C.editState(e, actor);
    if (!st.ok) return fail(st.reason);
    if (C.sec(e) < 120) return fail("Entries shorter than 2 minutes cannot be split.");
    var at = splitAt.length === 5 ? D.date(e.start) + "T" + splitAt : splitAt;
    if (at <= e.start || at >= e.end) return fail("Choose a split time between the start and the end of the entry.");
    var second = TS.clone(e);
    second.id = A.nextEntryId();
    second.start = at;
    e.end = at;
    CK.S().entries.push(second);
    hook("TIME_ENTRY_SPLIT", e);
    CK.audit("Time entries", "Split time entry", A.describe(e), "", "at " + F.time(at));
    CK.persist();
    return ok([e, second]);
  };
  A.duplicateEntry = function (actor, id) {
    var e = CK.entry(id);
    if (!e) return fail("That entry no longer exists.");
    if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(actor)) return fail("Force timer is on: entries cannot be duplicated.");
    if (!e.end) return fail("Stop the timer before duplicating the entry.");
    var ed = C.dateEditState(e.userId, D.date(e.start), actor);
    if (!ed.ok) return fail(ed.reason);
    var c = TS.clone(e);
    c.id = A.nextEntryId();
    c.invoiceId = "";
    c.createdAt = CK.now();
    CK.S().entries.push(c);
    hook("NEW_TIME_ENTRY", c);
    CK.audit("Time entries", "Duplicated time entry", A.describe(c), "", F.durHM(C.sec(c)));
    CK.persist();
    return ok(c);
  };
  /** Bulk edit. patch.tagsMode "add" merges tags, "replace" overwrites. Returns {updated, failed}. */
  A.bulkUpdate = function (actor, ids, patch) {
    var updated = [];
    var failed = [];
    ids.forEach(function (id) {
      var e = CK.entry(id);
      if (!e) return;
      var p = {};
      ["note", "projectId", "taskId", "billable"].forEach(function (k) {
        if (k in patch && patch[k] !== undefined) p[k] = patch[k];
      });
      if (patch.tags) p.tags = patch.tagsMode === "add" ? TS.uniq((e.tags || []).concat(patch.tags)) : patch.tags.slice();
      if (patch.date) {
        var len = D.diffSec(e.start, e.end || CK.now());
        p.start = patch.date + "T" + D.time(e.start);
        if (e.end) p.end = D.addMin(p.start, Math.round(len / 60));
      }
      if (patch.startHM) {
        p.start = D.date(p.start || e.start) + "T" + patch.startHM;
      }
      if (patch.endHM) {
        var sd = D.date(p.start || e.start);
        var sh = D.time(p.start || e.start);
        p.end = (patch.endHM <= sh ? D.addDays(sd, 1) : sd) + "T" + patch.endHM;
      }
      var r = A.updateEntry(actor, id, p);
      if (r.ok) updated.push(id);
      else failed.push({ id: id, reason: r.error });
    });
    return { updated: updated, failed: failed };
  };
  A.bulkDelete = function (actor, ids) {
    var removed = [];
    var failed = [];
    ids.forEach(function (id) {
      var r = A.deleteEntry(actor, id);
      if (r.ok) removed.push(r.data);
      else failed.push({ id: id, reason: r.error });
    });
    return { removed: removed, failed: failed };
  };

  /* ================= timesheet grid ================= */
  A.dayEntries = function (userId, date) {
    return CK.S().entries
      .filter(function (e) { return e.userId === userId && D.date(e.start) === date && e.type !== "BREAK"; })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  };
  A.rowKey = function (projectId, taskId) {
    return (projectId || "") + "|" + (taskId || "");
  };
  /** Set the total minutes of a timesheet cell (project/task row on one day). */
  A.setCell = function (actor, userId, projectId, taskId, date, minutes, extra) {
    var ed = C.dateEditState(userId, date, actor);
    if (!ed.ok) return fail(ed.reason);
    var cell = A.dayEntries(userId, date).filter(function (e) { return e.projectId === (projectId || "") && (e.taskId || "") === (taskId || "") && e.end; });
    var cur = TS.sum(cell, function (e) { return Math.round(C.sec(e) / 60); });
    for (var i = 0; i < cell.length; i++) {
      var st = C.editState(cell[i], actor);
      if (!st.ok) return fail(st.reason);
    }
    if (minutes === cur) return ok(cell);
    if (minutes < 0) return fail("Enter a positive duration.");
    if (minutes > 24 * 60) return fail("A single day cannot have more than 24 hours.");
    var dayTotal = TS.sum(A.dayEntries(userId, date), function (e) { return Math.round(C.sec(e) / 60); });
    if (dayTotal - cur + minutes > 24 * 60) return fail("That would put more than 24 hours on " + F.dayShort(date) + ".");
    var diff = minutes - cur;
    if (diff > 0) {
      if (cell.length) {
        var last = cell[cell.length - 1];
        last.end = D.addMin(last.end, diff);
      } else {
        var dayAll = A.dayEntries(userId, date);
        var startMin = 9 * 60;
        if (dayAll.length) startMin = Math.max.apply(null, dayAll.map(function (e) { return D.hm(D.time(e.end || CK.now())) + (D.date(e.end || e.start) > date ? 1440 : 0); }));
        if (startMin + diff > 1440) startMin = Math.max(0, 1440 - diff);
        var s = date + "T" + D.fromMin(startMin);
        var r = A.addEntry(actor, Object.assign({ userId: userId, start: s, end: D.addMin(s, diff), projectId: projectId, taskId: taskId, source: "timesheet" }, extra || {}), { via: "timesheet" });
        if (!r.ok) return r;
        return ok([r.data]);
      }
    } else {
      var remove = -diff;
      for (var k = cell.length - 1; k >= 0 && remove > 0; k--) {
        var en = cell[k];
        var len = Math.round(C.sec(en) / 60);
        if (len <= remove) {
          remove -= len;
          CK.S().entries = CK.S().entries.filter(function (x) { return x.id !== en.id; });
        } else {
          en.end = D.addMin(en.end, -remove);
          remove = 0;
        }
      }
    }
    CK.audit("Time entries", "Edited timesheet cell", (CK.proj(projectId) || { name: "No project" }).name + " " + date, F.durHM(cur * 60), F.durHM(minutes * 60));
    CK.persist();
    return ok(cell);
  };
  A.rowsFor = function (userId, weekStart) {
    var s = CK.S();
    var end = D.addDays(weekStart, 6);
    var map = {};
    var order = [];
    s.entries.forEach(function (e) {
      if (e.userId !== userId || e.type === "BREAK" || !e.end) return;
      var d = D.date(e.start);
      if (d < weekStart || d > end) return;
      var k = A.rowKey(e.projectId, e.taskId);
      if (!map[k]) {
        map[k] = { projectId: e.projectId || "", taskId: e.taskId || "" };
        order.push(k);
      }
    });
    var extra = (s.tsRows[userId + "|" + weekStart] || []);
    extra.forEach(function (r) {
      var k = A.rowKey(r.projectId, r.taskId);
      if (!map[k]) {
        map[k] = { projectId: r.projectId || "", taskId: r.taskId || "" };
        order.push(k);
      }
    });
    return order.map(function (k) { return map[k]; }).sort(function (a, b) {
      var pa = CK.proj(a.projectId);
      var pb = CK.proj(b.projectId);
      var na = (pa ? pa.name : "~") + "|" + ((CK.task(a.taskId) || {}).name || "");
      var nb = (pb ? pb.name : "~") + "|" + ((CK.task(b.taskId) || {}).name || "");
      return na < nb ? -1 : na > nb ? 1 : 0;
    });
  };
  A.addRow = function (userId, weekStart, projectId, taskId) {
    var s = CK.S();
    var key = userId + "|" + weekStart;
    s.tsRows[key] = s.tsRows[key] || [];
    if (!projectId) return fail("Select a project for the row.");
    if (A.rowsFor(userId, weekStart).some(function (r) { return r.projectId === projectId && (r.taskId || "") === (taskId || ""); })) return fail("That project and task already have a row this week.");
    s.tsRows[key].push({ projectId: projectId, taskId: taskId || "" });
    CK.persist();
    return ok();
  };
  A.deleteRow = function (actor, userId, weekStart, projectId, taskId) {
    var end = D.addDays(weekStart, 6);
    var del = CK.S().entries.filter(function (e) {
      var d = D.date(e.start);
      return e.userId === userId && e.projectId === (projectId || "") && (e.taskId || "") === (taskId || "") && d >= weekStart && d <= end && e.type !== "BREAK";
    });
    for (var i = 0; i < del.length; i++) {
      var st = C.editState(del[i], actor);
      if (!st.ok) return fail(st.reason);
    }
    var ids = del.map(function (e) { return e.id; });
    var copies = del.map(function (e) { return TS.clone(e); });
    CK.S().entries = CK.S().entries.filter(function (e) { return ids.indexOf(e.id) === -1; });
    var key = userId + "|" + weekStart;
    CK.S().tsRows[key] = (CK.S().tsRows[key] || []).filter(function (r) { return !(r.projectId === (projectId || "") && (r.taskId || "") === (taskId || "")); });
    CK.audit("Time entries", "Deleted timesheet row", (CK.proj(projectId) || { name: "No project" }).name, String(ids.length) + " entries", "");
    CK.persist();
    return ok(copies);
  };
  A.copyLastWeek = function (actor, userId, weekStart, mode) {
    var ap = CK.S().ws.settings.approval;
    if (CK.plan.has("approval") && ap.enabled && ap.period !== "weekly") return fail("Copy last week needs a weekly approval period. Change the approval period in Workspace settings.");
    var prev = D.addDays(weekStart, -7);
    var rows = A.rowsFor(userId, prev);
    if (!rows.length) return fail("There is no time in the previous week to copy.");
    var s = CK.S();
    var added = 0;
    var key = userId + "|" + weekStart;
    s.tsRows[key] = s.tsRows[key] || [];
    rows.forEach(function (r) {
      var p = CK.proj(r.projectId);
      if (p && (p.archived || !C.canTrackOn(CK.user(userId), p))) return;
      if (!A.rowsFor(userId, weekStart).some(function (x) { return x.projectId === r.projectId && x.taskId === r.taskId; })) {
        s.tsRows[key].push({ projectId: r.projectId, taskId: r.taskId });
        added += 1;
      }
    });
    var copied = 0;
    if (mode === "time") {
      var from = prev;
      var to = D.addDays(prev, 6);
      TS.clone(s.entries.filter(function (e) {
        var d = D.date(e.start);
        return e.userId === userId && e.type !== "BREAK" && e.end && d >= from && d <= to;
      })).forEach(function (e) {
        var np = CK.proj(e.projectId);
        if (np && np.archived) return;
        var ns = D.addDays(D.date(e.start), 7) + "T" + D.time(e.start);
        var ne = D.addDays(D.date(e.end), 7) + "T" + D.time(e.end);
        if (ns >= CK.now()) return;
        var r = A.addEntry(actor, { userId: userId, start: ns, end: ne, projectId: e.projectId, taskId: e.taskId, billable: e.billable, note: e.note, tags: e.tags, source: "timesheet" }, { via: "timesheet" });
        if (r.ok) copied += 1;
      });
    }
    CK.persist();
    return ok({ rows: added, entries: copied });
  };
  A.saveTemplate = function (userId, weekStart, name) {
    if (!String(name || "").trim()) return fail("Enter a template name.");
    var rows = A.rowsFor(userId, weekStart);
    if (!rows.length) return fail("Add at least one row before saving a template.");
    var cells = [];
    rows.forEach(function (r) {
      D.range(weekStart, D.addDays(weekStart, 6)).forEach(function (d, i) {
        var m = TS.sum(A.dayEntries(userId, d).filter(function (e) { return e.projectId === r.projectId && (e.taskId || "") === r.taskId && e.end; }), function (e) { return Math.round(C.sec(e) / 60); });
        if (m) cells.push({ projectId: r.projectId, taskId: r.taskId, day: i, minutes: m });
      });
    });
    var s = CK.S();
    s.tsTemplates.push({ id: CK.id("tpl"), userId: userId, name: String(name).trim(), rows: rows, cells: cells });
    CK.persist();
    return ok();
  };
  A.applyTemplate = function (actor, userId, weekStart, tplId, conflict) {
    var t = TS.byId(CK.S().tsTemplates, tplId);
    if (!t) return fail("Template not found.");
    var s = CK.S();
    var key = userId + "|" + weekStart;
    s.tsRows[key] = s.tsRows[key] || [];
    var skipped = 0;
    var applied = 0;
    t.rows.forEach(function (r) {
      var exists = A.rowsFor(userId, weekStart).some(function (x) { return x.projectId === r.projectId && x.taskId === r.taskId; });
      if (!exists) s.tsRows[key].push({ projectId: r.projectId, taskId: r.taskId });
    });
    t.cells.forEach(function (c) {
      var d = D.addDays(weekStart, c.day);
      if (d >= CK.today()) return;
      var has = A.dayEntries(userId, d).some(function (e) { return e.projectId === c.projectId && (e.taskId || "") === c.taskId; });
      if (has && conflict === "skip") {
        skipped += 1;
        return;
      }
      var existing = TS.sum(A.dayEntries(userId, d).filter(function (e) { return e.projectId === c.projectId && (e.taskId || "") === c.taskId; }), function (e) { return Math.round(C.sec(e) / 60); });
      var target = has && conflict === "add" ? existing + c.minutes : c.minutes;
      var r = A.setCell(actor, userId, c.projectId, c.taskId, d, target);
      if (r.ok) applied += 1;
    });
    CK.persist();
    return ok({ applied: applied, skipped: skipped });
  };

  /* ================= approvals ================= */
  A.approvalEnabled = function () {
    return CK.plan.has("approval") && CK.S().ws.settings.approval.enabled;
  };
  A.levels = function () {
    var l = CK.S().ws.settings.approval.levels;
    return l && l.length ? l : [["tm"]];
  };
  /** Can this actor decide this request at its current level? */
  A.canApprove = function (actor, req) {
    if (!actor || req.state !== "PENDING") return false;
    if (CK.perm.isAdmin(actor)) return true;
    if (actor.id === req.userId) return false;
    var roles = A.levels()[Math.min((req.level || 1) - 1, A.levels().length - 1)] || ["tm"];
    var kindKey = req.kind === "EXPENSE" ? "approveExpenses" : "approveTimesheets";
    if (req.level === 1 || !req.level) {
      var first = CK.S().ws.settings.permissions[kindKey];
      roles = first === "pm" ? ["pm"] : first === "tm" ? ["tm"] : roles;
    }
    if (roles.indexOf("tm") !== -1 && CK.perm.manages(actor, req.userId)) return true;
    if (roles.indexOf("pm") !== -1 && CK.perm.isPM(actor)) {
      var managed = CK.perm.managedProjects(actor).map(function (p) { return p.id; });
      var used = A.requestEntries(req).some(function (e) { return managed.indexOf(e.projectId) !== -1; });
      var usedExp = req.kind === "EXPENSE" && CK.S().expenses.some(function (x) { return x.userId === req.userId && x.date >= req.start && x.date <= req.end && managed.indexOf(x.projectId) !== -1; });
      return used || usedExp;
    }
    return false;
  };
  A.canWithdrawApproval = function (actor, req) {
    if (req.state !== "APPROVED") return false;
    if (CK.perm.isAdmin(actor)) return true;
    return CK.perm.isTM(actor) && CK.perm.manages(actor, req.userId);
  };
  A.requestEntries = function (req) {
    return CK.S().entries.filter(function (e) {
      var d = D.date(e.start);
      return e.userId === req.userId && d >= req.start && d <= req.end && e.type !== "BREAK" && e.end;
    });
  };
  A.requestSeconds = function (req) {
    return TS.sum(A.requestEntries(req), function (e) { return C.sec(e); });
  };
  A.approversOf = function (userId, kind) {
    var probe = { userId: userId, state: "PENDING", level: 1, kind: kind || "TIMESHEET", start: "0000-01-01", end: "9999-12-31" };
    return CK.S().users.filter(function (u) { return u.status === "ACTIVE" && u.id !== userId && A.canApprove(u, probe); });
  };
  function periodEnabled(period) {
    return period;
  }
  A.submit = function (actor, userId, date, kind) {
    kind = kind || "TIMESHEET";
    if (!A.approvalEnabled()) return fail("Time approval is not turned on for this workspace.");
    var user = CK.user(userId);
    if (!user) return fail("User not found.");
    if (userId !== actor.id) {
      if (!CK.plan.has("bulkSubmit")) { CK.plan.upsell("bulkSubmit"); return fail("Submitting for others needs the Pro plan."); }
      if (!CK.perm.isAdmin(actor) && !CK.perm.manages(actor, userId)) return fail("You can only submit for people you manage.");
    }
    if (userId === actor.id && A.tzMismatch(user)) return fail("Your profile time zone differs from your browser. Fix the time zone before submitting.");
    var per = C.periodOf(date, userId);
    var existing = C.requestFor(userId, date, kind);
    if (existing && existing.state === "APPROVED") return fail("This period is already approved.");
    if (kind === "TIMESHEET") {
      var ents = CK.S().entries.filter(function (e) {
        var d = D.date(e.start);
        return e.userId === userId && d >= per.start && d <= per.end && e.type !== "BREAK" && e.end;
      });
      if (!ents.length) return fail("There is no tracked time to submit for " + F.dayShort(per.start) + " - " + F.dayShort(per.end) + ".");
      var bad = ents.filter(function (e) { return C.missingRequired(e).length; });
      if (bad.length) return fail(bad.length + " entries are missing required fields. Fix them before submitting.", { fix: bad.map(function (e) { return e.id; }) });
      if (CK.S().entries.some(function (e) { return e.userId === userId && !e.end && D.date(e.start) >= per.start && D.date(e.start) <= per.end && per.end >= CK.today(); }) && false) return fail("Stop the running timer first.");
    } else {
      var exps = CK.S().expenses.filter(function (x) { return x.userId === userId && x.date >= per.start && x.date <= per.end; });
      if (!exps.length) return fail("There are no expenses to submit for this period.");
    }
    var s = CK.S();
    if (existing && existing.state === "PENDING") {
      existing.updatedAt = CK.now();
      existing.submittedAt = CK.now();
      existing.changes = (existing.changes || 0) + 1;
      existing.history.push({ at: CK.now(), by: actor.id, action: "Submitted changes", note: "" });
      CK.notify(A.approversOf(userId, kind).map(function (u) { return u.id; }), user.name + " submitted changes to a " + kind.toLowerCase() + " request", "/approvals", "approval");
      CK.persist();
      return ok(existing);
    }
    var req = {
      id: CK.id("ar"), kind: kind, userId: userId, start: per.start, end: per.end, periodType: per.type, state: "PENDING", level: 1, submittedBy: actor.id,
      submittedAt: CK.now(), updatedAt: CK.now(), updatedBy: actor.id, note: "", history: [{ at: CK.now(), by: actor.id, action: "Submitted", note: "" }],
    };
    s.approvals.push(req);
    var appr = A.approversOf(userId, kind);
    CK.notify(appr.map(function (u) { return u.id; }), user.name + " submitted a " + (kind === "EXPENSE" ? "expense report" : "timesheet") + " for " + F.dayShort(per.start) + " - " + F.dayShort(per.end), "/approvals", "approval");
    appr.forEach(function (u) {
      if (CK.wantsEmail(u.id, "approvals")) CK.email(u.email, "Approval request: " + user.name, user.name + " submitted time for " + F.date(per.start) + " - " + F.date(per.end) + ".", "approval");
    });
    CK.fire("NEW_APPROVAL_REQUEST", { id: req.id, userId: userId });
    CK.audit("Approvals", "Submitted for approval", user.name + " " + per.start + " - " + per.end, "", "PENDING");
    CK.persist();
    return ok(req);
  };
  function decide(actor, id, newState, note, action) {
    var req = TS.byId(CK.S().approvals, id);
    if (!req) return fail("Request not found.");
    req.state = newState;
    req.updatedAt = CK.now();
    req.updatedBy = actor.id;
    req.note = note || "";
    req.history.push({ at: CK.now(), by: actor.id, action: action, note: note || "" });
    CK.fire("APPROVAL_REQUEST_STATUS_UPDATED", { id: req.id, state: newState });
    CK.audit("Approvals", action, CK.userName(req.userId) + " " + req.start + " - " + req.end, "", newState);
    return req;
  }
  A.approve = function (actor, id) {
    var req = TS.byId(CK.S().approvals, id);
    if (!req) return fail("Request not found.");
    if (!A.canApprove(actor, req)) return fail("You cannot approve this request.");
    var levels = A.levels().length;
    if ((req.level || 1) < levels && !CK.perm.isAdmin(actor)) {
      req.level = (req.level || 1) + 1;
      req.updatedAt = CK.now();
      req.history.push({ at: CK.now(), by: actor.id, action: "Approved level " + (req.level - 1), note: "" });
      CK.notify(A.approversOf(req.userId, req.kind).map(function (u) { return u.id; }), CK.userName(req.userId) + "'s timesheet needs level " + req.level + " approval", "/approvals", "approval");
      CK.persist();
      return ok(req);
    }
    decide(actor, id, "APPROVED", "", "Approved");
    CK.notify(req.userId, "Your " + (req.kind === "EXPENSE" ? "expenses" : "timesheet") + " for " + F.dayShort(req.start) + " - " + F.dayShort(req.end) + " was approved by " + actor.name, "/timesheet?week=" + req.start, "approval");
    if (CK.wantsEmail(req.userId, "approvals")) CK.email(CK.user(req.userId).email, "Your timesheet was approved", "Approved by " + actor.name + ". The entries are now locked.", "approval");
    CK.persist();
    return ok(req);
  };
  A.reject = function (actor, id, note) {
    var req = TS.byId(CK.S().approvals, id);
    if (!req) return fail("Request not found.");
    if (!A.canApprove(actor, req)) return fail("You cannot reject this request.");
    if (!String(note || "").trim()) return fail("Add a note explaining why the request is rejected.");
    decide(actor, id, "REJECTED", note, "Rejected");
    CK.notify(req.userId, "Your " + (req.kind === "EXPENSE" ? "expenses" : "timesheet") + " for " + F.dayShort(req.start) + " - " + F.dayShort(req.end) + " was rejected: " + note, "/timesheet?week=" + req.start, "approval");
    if (CK.wantsEmail(req.userId, "approvals")) CK.email(CK.user(req.userId).email, "Your timesheet was rejected", "Rejected by " + actor.name + ": " + note, "approval");
    CK.persist();
    return ok(req);
  };
  A.withdrawPending = function (actor, id) {
    var req = TS.byId(CK.S().approvals, id);
    if (!req || req.state !== "PENDING") return fail("Only pending requests can be withdrawn.");
    if (req.userId !== actor.id && req.submittedBy !== actor.id && !CK.perm.isAdmin(actor)) return fail("Only the submitter can withdraw a pending request.");
    decide(actor, id, "WITHDRAWN_SUBMISSION", "", "Withdrawn by submitter");
    CK.persist();
    return ok(req);
  };
  A.withdrawApproval = function (actor, id, note) {
    var req = TS.byId(CK.S().approvals, id);
    if (!req) return fail("Request not found.");
    if (!A.canWithdrawApproval(actor, req)) return fail("You cannot withdraw this approval.");
    if (!String(note || "").trim()) return fail("Add a note explaining why the approval is withdrawn.");
    decide(actor, id, "WITHDRAWN_APPROVAL", note, "Approval withdrawn");
    CK.notify(req.userId, "Approval of your " + F.dayShort(req.start) + " - " + F.dayShort(req.end) + " timesheet was withdrawn: " + note, "/timesheet?week=" + req.start, "approval");
    CK.persist();
    return ok(req);
  };
  /** Users with time in an approval period that has no active request (the Unsubmitted tab). */
  A.unsubmitted = function (kind) {
    kind = kind || "TIMESHEET";
    var s = CK.S();
    var out = [];
    var today = CK.today();
    var seen = {};
    s.users.forEach(function (u) {
      if (u.status === "LIMITED") return;
      if (kind === "TIMESHEET") {
        s.entries.forEach(function (e) {
          if (e.userId !== u.id || e.type === "BREAK" || !e.end) return;
          var d = D.date(e.start);
          var per = C.periodOf(d, u.id);
          if (per.end >= today) return;
          var k = u.id + per.start;
          if (seen[k]) return;
          var req = C.requestFor(u.id, d, kind);
          if (req) return;
          seen[k] = { userId: u.id, start: per.start, end: per.end, kind: kind };
          out.push(seen[k]);
        });
      } else {
        s.expenses.forEach(function (x) {
          if (x.userId !== u.id) return;
          var per = C.periodOf(x.date, u.id);
          var k = u.id + per.start + "x";
          if (seen[k]) return;
          if (C.requestFor(u.id, x.date, "EXPENSE")) return;
          seen[k] = { userId: u.id, start: per.start, end: per.end, kind: kind };
          out.push(seen[k]);
        });
      }
    });
    return out.sort(function (a, b) { return a.start < b.start ? 1 : -1; });
  };
  A.changeApprovalPeriod = function (period) {
    var pend = CK.S().approvals.filter(function (r) { return r.state === "PENDING"; });
    if (pend.length) return fail(pend.length + " pending approval requests must be withdrawn or decided before the approval period can change.");
    CK.S().ws.settings.approval.period = period;
    CK.audit("Workspace settings", "Changed approval period", "", "", period);
    CK.persist();
    return ok();
  };

  /* ================= time off ================= */
  A.requestTimeOff = function (actor, data) {
    var pol = CK.policy(data.policyId);
    if (!pol || pol.archived) return fail("Choose an active policy.");
    var userId = data.userId || actor.id;
    var user = CK.user(userId);
    if (!user) return fail("Choose who the request is for.");
    if (userId !== actor.id && !CK.perm.isAdmin(actor) && !CK.perm.manages(actor, userId)) return fail("You can only request time off for yourself.");
    if (!CK.plan.has("timeoff")) return fail("Time off is not available on this plan.");
    if (!C.policyApplies(pol, userId)) return fail(user.name + " is not assigned to the " + pol.name + " policy.");
    if (!data.from || !data.to) return fail("Choose the first and last day.");
    if (data.to < data.from) return fail("Time off period invalid: the last day is before the first day.");
    if (data.halfDay && !pol.halfDay) return fail("This policy does not allow half days.");
    if (data.halfDay && data.from !== data.to) return fail("A half day request must be a single day.");
    var s = CK.S();
    var clash = s.timeOff.filter(function (r) {
      return r.userId === userId && (r.status === "PENDING" || r.status === "APPROVED") && r.from <= data.to && data.from <= r.to;
    })[0];
    if (clash) return fail("There is already a " + clash.status.toLowerCase() + " time off request on those dates.");
    var req = { id: CK.id("to"), userId: userId, policyId: pol.id, type: pol.name, from: data.from, to: data.to, halfDay: !!data.halfDay, status: "PENDING", note: data.note || "", hoursPerDay: pol.unit === "hours" ? C.capacityHours(user) : C.capacityHours(user), requestedAt: CK.now(), requestedBy: actor.id };
    var days = C.requestAmount(req);
    if (days <= 0) return fail("Those dates are all holidays or non-working days, so there is nothing to request.");
    var bal = C.balance(userId, pol.id);
    if (!(pol.negative && pol.negative.allowed) && days > bal.available + 1e-9) return fail("Not enough balance: " + days + " " + pol.unit + " requested, " + bal.available + " available.");
    if (pol.negative && pol.negative.allowed && pol.negative.limit && days - bal.available > pol.negative.limit) return fail("This would exceed the negative balance limit of " + pol.negative.limit + " " + pol.unit + ".");
    if (pol.limitPerPeriod && days > pol.limitPerPeriod) return fail("This policy limits a request to " + pol.limitPerPeriod + " " + pol.unit + ".");
    if (!pol.requiresApproval) {
      req.status = "APPROVED";
      req.decidedBy = actor.id;
      req.decidedAt = CK.now();
      s.timeOff.push(req);
      A.timeOffEntries(req, true);
    } else {
      s.timeOff.push(req);
      var appr = s.users.filter(function (u) { return u.status === "ACTIVE" && u.id !== userId && A.canDecideTimeOff(u, req); }).map(function (u) { return u.id; });
      CK.notify(appr, user.name + " requested " + pol.name + " " + F.date(req.from) + (req.from !== req.to ? " - " + F.date(req.to) : ""), "/time-off", "timeoff");
    }
    CK.fire("TIME_OFF_REQUESTED", { id: req.id, userId: userId });
    CK.audit("Time off", "Requested time off", user.name + " " + pol.name, "", req.from + " - " + req.to);
    CK.persist();
    return ok(req);
  };
  A.canDecideTimeOff = function (actor, req) {
    if (CK.perm.isAdmin(actor)) return true;
    var pol = CK.policy(req.policyId);
    if (!pol || !pol.requiresApproval) return false;
    var ap = pol.approvers || {};
    if ((ap.userIds || []).indexOf(actor.id) !== -1) return true;
    if (ap.tm && CK.perm.manages(actor, req.userId)) return true;
    return false;
  };
  /** Create (or remove) time entries for approved time off when the policy asks for them. */
  A.timeOffEntries = function (req, create) {
    var pol = CK.policy(req.policyId);
    var s = CK.S();
    s.entries = s.entries.filter(function (e) { return e.timeOffId !== req.id; });
    if (!create || !pol || !pol.autoEntries || !pol.autoEntries.enabled) return;
    var u = CK.user(req.userId);
    D.range(req.from, req.to).forEach(function (d) {
      if (!C.workingDay(u, d) || C.holidayOn(u.id, d) || d >= CK.today()) return;
      var hrs = req.halfDay ? C.capacityHours(u) / 2 : C.capacityHours(u);
      var st = d + "T09:00";
      s.entries.push({ id: A.nextEntryId(), userId: u.id, start: st, end: D.addMin(st, Math.round(hrs * 60)), projectId: pol.autoEntries.projectId || "", taskId: pol.autoEntries.taskId || "", billable: false, note: pol.name, tags: [], source: "timeoff", type: "TIMEOFF", timeOffId: req.id, customFields: {} });
    });
  };
  A.decideTimeOff = function (actor, id, approve, note) {
    var s = CK.S();
    var req = TS.byId(s.timeOff, id);
    if (!req) return fail("Request not found.");
    if (!A.canDecideTimeOff(actor, req)) return fail("You cannot decide this request.");
    if (approve && req.status !== "PENDING") return fail("Only pending requests can be approved.");
    if (!approve && req.status !== "PENDING" && req.status !== "APPROVED") return fail("This request is already closed.");
    if (!approve && !String(note || "").trim()) return fail("Add a note explaining why the request is rejected.");
    req.status = approve ? "APPROVED" : "REJECTED";
    req.decidedBy = actor.id;
    req.decidedAt = CK.now();
    req.decisionNote = note || "";
    A.timeOffEntries(req, approve);
    CK.notify(req.userId, "Your " + req.type + " request for " + F.date(req.from) + " was " + req.status.toLowerCase() + (note ? ": " + note : ""), "/time-off", "timeoff");
    if (CK.wantsEmail(req.userId, "timeoff")) CK.email(CK.user(req.userId).email, "Time off request " + req.status.toLowerCase(), req.type + " " + req.from + " - " + req.to + (note ? ". Note: " + note : ""), "timeoff");
    CK.fire(approve ? "TIME_OFF_REQUEST_APPROVED" : "TIME_OFF_REQUEST_REJECTED", { id: req.id });
    CK.audit("Time off", approve ? "Approved time off" : "Rejected time off", CK.userName(req.userId) + " " + req.type, "", req.status);
    CK.persist();
    return ok(req);
  };
  A.withdrawTimeOff = function (actor, id) {
    var req = TS.byId(CK.S().timeOff, id);
    if (!req) return fail("Request not found.");
    if (req.userId !== actor.id && !CK.perm.isAdmin(actor)) return fail("Only the requester can withdraw a request.");
    if (req.status === "APPROVED" && actor.id === req.userId && !CK.perm.isAdmin(actor) && req.from <= CK.today()) return fail("Approved time off that already started cannot be withdrawn.");
    if (req.status !== "PENDING" && req.status !== "APPROVED") return fail("This request is already closed.");
    req.status = "WITHDRAWN";
    A.timeOffEntries(req, false);
    CK.fire("TIME_OFF_REQUEST_WITHDRAWN", { id: req.id });
    CK.persist();
    return ok(req);
  };

  /* ================= housekeeping on every render ================= */
  /**
   * Long-running timers, team reminders, scheduled reports, recurring invoices, overdue reminders and
   * trial expiry, evaluated against the simulated clock.
   */
  A.housekeeping = function () {
    var s = CK.S();
    var now = CK.now();
    var today = CK.today();
    var changed = false;
    // long running timers (8 h)
    s.entries.forEach(function (e) {
      if (e.end || e.type === "BREAK" || e.longNotified) return;
      if (D.diffSec(e.start, now) >= 8 * 3600) {
        e.longNotified = true;
        CK.notify(e.userId, "Your timer has been running for more than 8 hours", "/tracker", "timer");
        if (CK.wantsEmail(e.userId, "longTimer")) CK.email(CK.user(e.userId).email, "Long running timer", "Your timer started " + F.time(e.start) + " is still running.", "timer");
        changed = true;
      }
    });
    // team reminders
    if (CK.plan.has("reminders")) {
      (s.reminders || []).forEach(function (r) {
        if (!r.enabled || r.lastRun === today) return;
        var due = false;
        var dow = D.dow(today);
        if (r.repeat === "daily") due = now.slice(11, 16) >= r.time && dow >= 1 && dow <= 5;
        else if (r.repeat === "weekly") due = now.slice(11, 16) >= r.time && dow === +r.day;
        else due = now.slice(11, 16) >= r.time && D.parts(today).d === +r.day;
        if (!due) return;
        r.lastRun = today;
        changed = true;
        var from = r.repeat === "daily" ? today : r.repeat === "weekly" ? D.weekStart(today, F.weekStart()) : D.monthStart(today);
        A.reminderRecipients(r).forEach(function (u) {
          var cap = C.capacityHours(u) * 3600 * (r.repeat === "daily" ? 1 : r.repeat === "weekly" ? 5 : 21);
          var thr = r.basis === "capacity" ? cap : r.thresholdH * 3600;
          var tracked = TS.sum(s.entries.filter(function (e) { return e.userId === u.id && e.type !== "BREAK" && D.date(e.start) >= from && D.date(e.start) <= today; }), function (e) { return C.sec(e); });
          if (r.repeat === "daily" && (C.timeOffHours(u.id, today) > 0 || C.holidayOn(u.id, today))) return;
          if (tracked < thr) {
            CK.notify(u.id, "Reminder: you have tracked " + F.durHM(tracked) + " of " + F.durHM(thr) + " " + (r.repeat === "daily" ? "today" : r.repeat === "weekly" ? "this week" : "this month"), "/tracker", "reminder");
            CK.email(u.email, "Timesheet reminder", "You have tracked " + F.durHM(tracked) + " of the expected " + F.durHM(thr) + ".", "reminder");
          }
        });
      });
    }
    // scheduled reports
    (s.scheduled || []).forEach(function (sr) {
      if (!sr.enabled || !sr.nextRun || sr.nextRun > now.slice(0, 16)) return;
      sr.lastSent = now;
      sr.sentCount = (sr.sentCount || 0) + 1;
      sr.recipients.forEach(function (to) {
        CK.email(to, "Scheduled report: " + sr.name, "Your " + sr.frequency + " " + sr.reportType + " report (" + sr.format.toUpperCase() + ") is ready. Date range: " + sr.range + ".", "report");
      });
      sr.nextRun = A.nextRun(sr, now);
      changed = true;
    });
    // recurring invoices
    ((s.invoiceSettings && s.invoiceSettings.recurring) || []).forEach(function (ri) {
      if (!ri.enabled || !ri.next || ri.next > today) return;
      if (CK.api.createRecurringInvoice) CK.api.createRecurringInvoice(ri);
      changed = true;
    });
    // overdue invoice reminders
    s.invoices.forEach(function (inv) {
      if (C.invoiceStatus(inv) === "OVERDUE" && !inv.overdueNotified) {
        inv.overdueNotified = true;
        var admins = s.users.filter(function (u) { return CK.perm.isAdmin(u); }).map(function (u) { return u.id; });
        CK.notify(admins, "Invoice " + inv.number + " is overdue", "/invoices/" + inv.id, "invoice");
        var cl = CK.client(inv.clientId);
        if (cl && cl.email && s.invoiceSettings.emails.autoReminders) CK.email(cl.email, "Payment reminder: invoice " + inv.number, s.invoiceSettings.emails.reminderBody.replace("{number}", inv.number), "invoice");
        changed = true;
      }
    });
    // trial expiry
    var t = s.ws.trial;
    if (t && t.active && today >= t.endsAt) {
      A.expireTrial();
      changed = true;
    }
    if (changed) CK.persist();
  };
  A.reminderRecipients = function (r) {
    var s = CK.S();
    var rc = r.recipients || { everyone: true };
    return s.users.filter(function (u) {
      if (u.status !== "ACTIVE") return false;
      if (rc.everyone) return true;
      if ((rc.userIds || []).indexOf(u.id) !== -1) return true;
      return (rc.groupIds || []).some(function (gid) {
        var g = CK.group(gid);
        return g && g.memberIds.indexOf(u.id) !== -1;
      });
    });
  };
  A.nextRun = function (sr, fromDT) {
    var d = fromDT.slice(0, 10);
    var t = sr.time || "08:00";
    var next;
    if (sr.frequency === "daily") next = D.addDays(d, 1);
    else if (sr.frequency === "weekly") {
      next = D.addDays(d, 1);
      while (D.dow(next) !== +sr.day) next = D.addDays(next, 1);
    } else {
      next = D.addMonths(d.slice(0, 8) + "01", 1).slice(0, 8) + CK.pad(Math.min(+sr.day || 1, 28));
    }
    return next + "T" + t;
  };
  /** Trial ended: drop to Free and deactivate everyone beyond the owner and the first four invitees. */
  A.expireTrial = function () {
    var s = CK.S();
    s.ws.trial.active = false;
    s.ws.plan = "free";
    var off = A.enforceFreeCap();
    s.ws.trial.expiredNotice = { at: CK.now(), deactivated: off };
  };
  /** Dry-run: names that would be deactivated on Free (owner + 4 seats). */
  A.previewTrialDowngrade = function () {
    var s = CK.S();
    var seats = s.users.filter(function (u) { return u.status === "ACTIVE" || u.status === "INVITED"; });
    var keep = seats.filter(function (u) { return u.owner; }).concat(seats.filter(function (u) { return !u.owner; }).slice(0, 4));
    return seats.filter(function (u) { return keep.indexOf(u) === -1; }).map(function (u) { return u.name; });
  };
  A.enforceFreeCap = function () {
    var s = CK.S();
    var seats = s.users.filter(function (u) { return u.status === "ACTIVE" || u.status === "INVITED"; });
    var keep = seats.filter(function (u) { return u.owner; }).concat(seats.filter(function (u) { return !u.owner; }).slice(0, 4));
    var off = [];
    seats.forEach(function (u) {
      if (keep.indexOf(u) === -1) {
        u.status = "INACTIVE";
        u.deactivatedByPlan = true;
        var r = A.running(u.id);
        if (r) r.end = CK.now();
        off.push(u.name);
      }
    });
    return off;
  };
  void periodEnabled;
})();
