/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: weekly timesheet model (working copy, cell rules, validation, save, submit, templates).
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const C = T.C;
  const A = T.A;
  const W = (T.W = { cur: null });

  W.blankRow = () => ({ id: T.id("r"), projectId: null, taskId: null, activityId: null, workplace: "Office", taskStatus: null, billable: false, hours: {}, comments: {}, note: "", attachments: [], custom: {} });
  W.newTs = (uid, ws) => ({ id: "ts_" + uid + "_" + ws, userId: uid, weekStart: ws, rows: [], flows: {}, history: [], createdAt: T.now() });
  W.load = (uid, ws) => {
    const ts = T.findTs(uid, ws);
    const c = ts ? T.clone(ts) : W.newTs(uid, ws);
    if (!c.rows.length) c.rows.push(W.blankRow());
    return c;
  };
  W.caps = (uid) => {
    const r = T.s().settings.features.restrict;
    if (!r.enabled) return { daily: Infinity, weekly: Infinity };
    let d = r.maxDaily;
    let w = r.maxWeekly;
    if (r.byRules) {
      const u = T.user(uid) || {};
      const rule = (r.rules || []).find((x) => x.dept === u.dept);
      if (rule) {
        d = rule.maxDaily;
        w = rule.maxWeekly;
      }
    }
    return { daily: d, weekly: w };
  };
  W.canActFor = (viewer, uid) => viewer === uid || T.P.logAsUsers(viewer).some((u) => u.id === uid);
  W.trackDates = (ws) => T.weekDates(ws).filter(C.isTrackDay);

  /** State of a single day cell. */
  W.cellState = (ts, row, date) => {
    const S = T.s();
    const uid = ts.userId;
    if (!C.isTrackDay(date)) return { off: true, why: "Not a time tracking day" };
    const h = C.holiday(uid, date);
    if (h) return { off: true, why: h, kind: "holiday" };
    const lk = C.lockedOn(date);
    if (lk) return { off: true, why: "Timesheet for this period is locked" + (lk.reason ? " (" + lk.reason + ")" : ""), kind: "locked" };
    const od = C.offDay(row && row.projectId, date);
    if (od) return { off: true, why: "Project off day: " + od, kind: "offday" };
    const lv = C.leaveInfo(uid, date);
    if (lv.min > 0 && lv.min >= C.dailyTarget(date)) return { off: true, why: lv.names.join(", ") + " (approved leave)", kind: "leave" };
    const today = T.today();
    if (date > today && T.weekStartOf(date) === T.weekStartOf(today) && !S.settings.features.permissions.upcomingDays) return { off: true, why: "Upcoming days in the current week are not open for entry", kind: "future" };
    if (row && row.projectId) {
      const p = T.project(row.projectId);
      if (p && p.start && date < p.start) return { off: true, why: "Before the project start date (" + T.fd(p.start) + ")", kind: "outside" };
      if (p && p.end && date > p.end && T.has("projectEnd")) return { off: true, why: "After the project end date (" + T.fd(p.end) + ")", kind: "outside" };
    }
    return { off: false };
  };
  W.rowEditable = (ts, row, viewer) => {
    const pm = T.s().settings.features.permissions;
    const isAdm = T.P.role(viewer) === "Admin";
    if (!W.canActFor(viewer, ts.userId)) return false;
    const tsSt = T.tsStatus(ts);
    const st = T.rowStatus(ts, row);
    if (tsSt === "Partially Approved") return isAdm && pm.adminEditApproved;
    if (st === "Draft" || st === "Rejected") return true;
    if (st === "Submitted") return pm.userEditSubmitted;
    if (st === "Approved") return isAdm && pm.adminEditApproved;
    return false;
  };
  W.rowTotals = (ts) => {
    const days = {};
    let all = 0;
    ts.rows.forEach((r) => {
      for (const d in r.hours) {
        days[d] = (days[d] || 0) + r.hours[d];
        all += r.hours[d];
      }
    });
    return { days, all };
  };
  W.leaveMap = (uid, ws) => {
    const m = {};
    T.weekDates(ws).forEach((d) => {
      const l = C.leaveInfo(uid, d);
      if (l.min) m[d] = l;
    });
    return m;
  };
  W.taskUsed = (taskId, excludeTsId) => {
    let t = 0;
    T.s().timesheets.forEach((ts) => {
      if (ts.id === excludeTsId) return;
      ts.rows.forEach((r) => {
        if (r.taskId === taskId) t += T.rowMinutes(r);
      });
    });
    return t;
  };
  W.minHours = () => T.s().settings.features.customization.minHours || 0;

  /** Live validation list: {rowId?, date?, msg}. Empty means the timesheet can be submitted. */
  W.issues = (ts) => {
    const S = T.s();
    const out = [];
    const cu = S.settings.features.customization;
    const caps = W.caps(ts.userId);
    const dates = W.trackDates(ts.weekStart);
    const lv = W.leaveMap(ts.userId, ts.weekStart);
    const min = W.minHours();
    ts.rows.forEach((r, i) => {
      const n = i + 1;
      const m = T.rowMinutes(r);
      if (m > 0 && !r.projectId) out.push({ row: r.id, msg: "Select " + T.title("client") + " : " + T.title("project") + " in row " + n + "." });
      if (m > 0 && r.projectId && cu.mandatoryTask && S.settings.features.fields.tasks && !r.taskId) out.push({ row: r.id, msg: "Select a " + T.title("task") + " in row " + n + " (mandatory task selection is on)." });
      if (m > 0) S.customFields.filter((f) => f.category === "Weekly Timesheets" && f.showInTimesheet && f.required && T.has("customColumns")).forEach((f) => {
        if (r.custom[f.id] == null || r.custom[f.id] === "") out.push({ row: r.id, msg: f.name + " is required in row " + n + "." });
      });
      dates.forEach((d) => {
        const v = r.hours[d] || 0;
        if (v > 0 && v < min) out.push({ row: r.id, date: d, msg: "Minimum time that can be added is " + T.hm(min, true) + " (row " + n + ", " + D.fmt(d, "ddd D MMM") + ")." });
      });
      const task = r.taskId ? T.task(r.taskId) : null;
      if (task && task.allocated && (task.disallowExceed || cu.disallowExceed)) {
        const used = W.taskUsed(task.id, ts.id) + ts.rows.filter((x) => x.taskId === task.id).reduce((a, x) => a + T.rowMinutes(x), 0);
        if (used > task.allocated && m > 0) out.push({ row: r.id, msg: "Row " + n + ": the allocated " + T.hm(task.allocated, true) + " for " + task.name + " would be exceeded (" + T.hm(used, true) + " tracked)." });
      }
    });
    ts.rows.forEach((r, i) => {
      if (!r.projectId) return;
      const dup = W.dupOf(ts, r);
      const j = dup ? ts.rows.indexOf(dup) : -1;
      if (dup && j < i) out.push({ row: r.id, msg: "Row " + (i + 1) + " duplicates row " + (j + 1) + " (same " + T.title("project").toLowerCase() + ", " + T.title("task").toLowerCase() + ", " + T.title("activity").toLowerCase() + " and workplace). Change one of them." });
    });
    const tot = W.rowTotals(ts);
    dates.forEach((d) => {
      const dayTot = (tot.days[d] || 0) + (lv[d] ? lv[d].min : 0);
      if (dayTot > caps.daily) out.push({ date: d, msg: "Maximum daily hours exceeded: " + T.hm(dayTot, true) + " on " + D.fmt(d, "ddd D MMM") + " (limit " + T.hm(caps.daily, true) + ")." });
    });
    const weekTot = tot.all + Object.keys(lv).reduce((a, d) => a + lv[d].min, 0);
    if (weekTot > caps.weekly) out.push({ msg: "Maximum weekly hours exceeded: " + T.hm(weekTot, true) + " (limit " + T.hm(caps.weekly, true) + ")." });
    return out;
  };

  /** Apply a typed value to a cell. Returns {ok,error,minutes}. */
  W.setCell = (ts, row, date, text, viewer) => {
    const m = T.parseDur(text);
    if (m == null || m < 0 || m > 1440) return { ok: false, error: "Enter time as hh:mm (for example 08:00, 7.5 or 1h30)." };
    const st = W.cellState(ts, row, date);
    if (st.off) return { ok: false, error: st.why + "." };
    if (!W.rowEditable(ts, row, viewer)) return { ok: false, error: "This row is read-only because it is " + T.rowStatus(ts, row).toLowerCase() + "." };
    if (m > 0 && m < W.minHours()) return { ok: false, error: "Minimum time that can be added is " + T.hm(W.minHours(), true) + "." };
    const task = row.taskId ? T.task(row.taskId) : null;
    if (m > 0 && task && task.allocated && (task.disallowExceed || T.s().settings.features.customization.disallowExceed)) {
      const used = W.taskUsed(task.id, ts.id) + ts.rows.filter((x) => x.taskId === task.id).reduce((a, x) => a + T.rowMinutes(x), 0) - (row.hours[date] || 0) + m;
      if (used > task.allocated) return { ok: false, error: "Allocated hours for " + task.name + " (" + T.hm(task.allocated, true) + ") would be exceeded." };
    }
    if (m === 0) delete row.hours[date];
    else row.hours[date] = m;
    return { ok: true, minutes: m };
  };

  /** Fill defaults after a project/task change. */
  W.applyProject = (row, pid, uid) => {
    const p = T.project(pid);
    row.projectId = pid;
    row.taskId = null;
    row.activityId = null;
    const tasks = C.tasksFor(uid, pid);
    if (tasks.length === 1 && T.s().settings.features.customization.mandatoryTask) row.taskId = tasks[0].id;
    row.billable = !!(p && p.billable && T.has("billable") && !T.s().settings.advance.disableBillables);
    const wp = T.s().settings.features.workplaceOptions;
    row.workplace = wp.includes(row.workplace) ? row.workplace : wp[0];
    if (p && p.kind === "field" && wp.includes("Onsite")) row.workplace = "Onsite";
  };
  W.dupOf = (ts, row) => ts.rows.find((r) => r !== row && r.projectId && T.rowKey(r) === T.rowKey(row)) || null;

  /* ---------- persistence ---------- */
  const sameHours = (a, b) => JSON.stringify(Object.keys(a || {}).sort().map((k) => [k, a[k]])) === JSON.stringify(Object.keys(b || {}).sort().map((k) => [k, b[k]]));
  W.persist = (work, by) => {
    const S = T.s();
    let ts = T.findTs(work.userId, work.weekStart);
    const isNew = !ts;
    if (!ts) {
      ts = W.newTs(work.userId, work.weekStart);
      S.timesheets.push(ts);
    }
    const before = {};
    ts.rows.forEach((r) => (before[r.id] = r));
    const rows = work.rows.filter((r) => r.projectId || T.rowMinutes(r) > 0).map((r) => T.clone(r));
    const at = T.now();
    const editedApproved = [];
    const dropFlows = [];
    rows.forEach((r) => {
      const old = before[r.id];
      if (!old || !r.projectId) return;
      const st = T.rowStatus(ts, r);
      if (!sameHours(old.hours, r.hours) || old.taskId !== r.taskId || old.activityId !== r.activityId) {
        if (st === "Approved") editedApproved.push(r);
        else if (st === "Submitted") dropFlows.push(r.projectId);
      }
    });
    ts.rows = rows;
    T.uniq(dropFlows).forEach((pid) => {
      delete ts.flows[pid];
      ts.history.push({ at, by, action: "Edited", detail: T.project(pid).name + ": edited after submission, returned to Draft" });
    });
    Object.keys(ts.flows).forEach((pid) => {
      if (!rows.some((r) => r.projectId === pid) && ts.flows[pid].status === "Rejected") delete ts.flows[pid];
    });
    if (editedApproved.length) {
      ts.history.push({ at, by, action: "Edited by Admin", detail: "Approved timesheet edited by " + T.uname(by) + " (" + T.uniq(editedApproved.map((r) => T.project(r.projectId).name)).join(", ") + ")" });
      T.notify({ key: "sys-edited", to: [ts.userId], ctx: { ts, approverName: T.uname(by) }, channel: "Email", refTs: ts.id });
    }
    ts.savedAt = at;
    ts.isNew = false;
    ts.lastBy = by;
    if (isNew) ts.createdBy = by;
    return ts;
  };
  W.saveDraft = (work, by, silent) => {
    const ts = W.persist(work, by);
    if (!silent) ts.history.push({ at: T.now(), by, action: "Draft saved", detail: "Saved as draft by " + T.uname(by) + (by !== ts.userId ? " on behalf of " + T.uname(ts.userId) : "") });
    C.checkBudgets();
    T.save();
    return ts;
  };
  W.submit = (work, by) => {
    const iss = W.issues(work);
    if (iss.length) return { ok: false, errors: iss.map((i) => i.msg) };
    if (!W.rowTotals(work).all) return { ok: false, errors: ["Please enter time before submitting the timesheet."] };
    const win = C.weekWindowError(work.weekStart, by);
    if (win) return { ok: false, errors: [win] };
    if (!W.canActFor(by, work.userId)) return { ok: false, errors: ["You cannot submit this timesheet."] };
    const ts = W.persist(work, by);
    const at = T.now();
    const pids = T.uniq(ts.rows.filter((r) => r.projectId && T.rowMinutes(r) > 0).map((r) => r.projectId)).filter((pid) => !ts.flows[pid] || ts.flows[pid].status === "Rejected");
    if (!pids.length) return { ok: false, errors: ["Nothing new to submit: every project in this timesheet is already submitted or approved."] };
    ts.history.push({ at, by, action: "Submitted", detail: "Submitted by " + T.uname(by) + (by !== ts.userId ? " on behalf of " + T.uname(ts.userId) : "") + " (" + pids.map((p) => T.project(p).name).join(", ") + ")" });
    pids.forEach((pid) => {
      ts.flows[pid] = A.buildFlow(ts, pid, at);
    });
    T.notify({ key: "usr-submit", to: [ts.userId], ctx: { ts }, channel: "Email", refTs: ts.id, at });
    C.checkBudgets();
    T.save();
    return { ok: true, ts, status: T.tsStatus(ts) };
  };
  W.cancel = (tsId, by) => {
    const ts = T.byId(T.s().timesheets, tsId);
    if (!ts) return { ok: false, error: "Timesheet not found." };
    if (!W.canActFor(by, ts.userId)) return { ok: false, error: "You cannot cancel this timesheet." };
    const r = A.cancel(ts, by);
    if (r.ok) T.save();
    return r;
  };

  /** Store-direct helper for monthly view, Outlook sync, daily submit, imports. */
  W.withTs = (uid, ws, fn) => {
    let ts = T.findTs(uid, ws);
    if (!ts) {
      ts = W.newTs(uid, ws);
      T.s().timesheets.push(ts);
    }
    fn(ts);
    T.save();
    return ts;
  };
  W.rowFor = (ts, spec) => {
    const probe = { projectId: spec.projectId, taskId: spec.taskId || null, activityId: spec.activityId || null, workplace: spec.workplace || "Office" };
    let r = ts.rows.find((x) => T.rowKey(x) === T.rowKey(probe));
    if (!r) {
      r = Object.assign(W.blankRow(), probe, { billable: spec.billable != null ? spec.billable : !!(T.project(spec.projectId) || {}).billable });
      ts.rows.push(r);
    }
    return r;
  };
  /** Add minutes to a cell directly in the store. Returns {ok,error}. */
  W.addMinutes = (uid, date, spec, minutes, viewer, o) => {
    const ws = T.weekStartOf(date);
    const probeTs = T.findTs(uid, ws) || W.newTs(uid, ws);
    const probeRow = probeTs.rows.find((x) => T.rowKey(x) === T.rowKey({ projectId: spec.projectId, taskId: spec.taskId || null, activityId: spec.activityId || null, workplace: spec.workplace || "Office" })) || { projectId: spec.projectId, hours: {} };
    const st = W.cellState(probeTs, probeRow, date);
    if (st.off) return { ok: false, error: D.fmt(date, "ddd D MMM") + ": " + st.why + "." };
    if (probeRow.id && !W.rowEditable(probeTs, probeRow, viewer)) return { ok: false, error: "The row for " + T.cpLabel(spec.projectId) + " is already " + T.rowStatus(probeTs, probeRow).toLowerCase() + " for that week." };
    if (!probeRow.id && !W.canActFor(viewer, uid)) return { ok: false, error: "You cannot edit this timesheet." };
    if (T.tsStatus(probeTs) === "Partially Approved") return { ok: false, error: "That week is partially approved and cannot be edited." };
    const total = (probeRow.hours[date] || 0) + minutes;
    if (total > 0 && total < W.minHours()) return { ok: false, error: "Minimum time that can be added is " + T.hm(W.minHours(), true) + "." };
    const dayTot = probeTs.rows.reduce((a, r) => a + (r.hours[date] || 0), 0) + minutes + (C.leaveInfo(uid, date).min || 0);
    if (dayTot > W.caps(uid).daily) return { ok: false, error: "Maximum daily hours exceeded on " + D.fmt(date, "ddd D MMM") + "." };
    const task = spec.taskId ? T.task(spec.taskId) : null;
    if (task && task.allocated && (task.disallowExceed || T.s().settings.features.customization.disallowExceed)) {
      const used = W.taskUsed(task.id, probeTs.id) + probeTs.rows.filter((x) => x.taskId === task.id).reduce((a, x) => a + T.rowMinutes(x), 0) + minutes;
      if (used > task.allocated) return { ok: false, error: "Allocated hours for " + task.name + " would be exceeded." };
    }
    W.withTs(uid, ws, (ts) => {
      const r = W.rowFor(ts, spec);
      r.hours[date] = (r.hours[date] || 0) + minutes;
      if (o && o.comment) r.comments[date] = o.comment;
      if (T.rowStatus(ts, r) === "Rejected") delete ts.flows[r.projectId];
      ts.history.push({ at: T.now(), by: viewer, action: "Edited", detail: (o && o.source ? o.source + ": " : "") + T.hm(minutes, true) + " on " + D.fmt(date, "ddd D MMM") + " (" + T.cpLabel(spec.projectId) + ")" });
    });
    C.checkBudgets();
    return { ok: true };
  };

  /* ---------- templates, copy previous week ---------- */
  W.templatesFor = (uid) => T.s().templates.filter((t) => t.userId === uid);
  W.saveTemplate = (work, name, uid) => {
    const rows = work.rows.filter((r) => r.projectId).map((r) => ({ projectId: r.projectId, taskId: r.taskId, activityId: r.activityId, workplace: r.workplace, billable: r.billable }));
    if (!rows.length) return { ok: false, error: "Add at least one row with a " + T.title("project") + " before saving a template." };
    const S = T.s();
    const ex = S.templates.find((t) => t.userId === uid && t.name.toLowerCase() === name.toLowerCase());
    if (ex) ex.rows = rows;
    else S.templates.push({ id: T.id("tpl"), userId: uid, name, rows });
    T.save();
    return { ok: true };
  };
  W.applyRows = (work, rows, o) => {
    const uid = work.userId;
    let added = 0;
    let skipped = 0;
    work.rows = work.rows.filter((r) => r.projectId || T.rowMinutes(r) > 0);
    rows.forEach((src) => {
      const p = T.project(src.projectId);
      if (!p || p.status !== "Active" || p.archived || !C.pickableProjects(uid).some((x) => x.id === p.id)) return void skipped++;
      const row = Object.assign(W.blankRow(), { projectId: src.projectId, taskId: src.taskId, activityId: src.activityId, workplace: src.workplace || "Office", billable: src.billable && T.has("billable"), custom: Object.assign({}, src.custom || {}) });
      if (row.taskId && !C.tasksFor(uid, row.projectId).some((t) => t.id === row.taskId)) row.taskId = null;
      if (W.dupOf(work, row)) return void skipped++;
      if (o && o.hours && src.hours) {
        const srcDates = Object.keys(src.hours);
        srcDates.forEach((d) => {
          const idx = D.diffDays(o.fromWeek, d);
          const nd = D.addDays(work.weekStart, idx);
          if (idx >= 0 && idx < 7 && !W.cellState(work, row, nd).off) row.hours[nd] = src.hours[d];
        });
      }
      work.rows.push(row);
      added++;
    });
    if (!work.rows.length) work.rows.push(W.blankRow());
    return { added, skipped };
  };
  W.copyPrev = (work, withHours) => {
    const prev = T.findTs(work.userId, D.addDays(work.weekStart, -7));
    if (!prev || !prev.rows.some((r) => r.projectId)) return { ok: false, error: "There is no timesheet for the previous week to copy." };
    const r = W.applyRows(work, prev.rows.filter((x) => x.projectId), { hours: withHours, fromWeek: prev.weekStart });
    return Object.assign({ ok: true }, r);
  };
})();
