/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Track Time (stopwatch, Log Time, daily submit), Monthly Timesheet, Pending Weekly Timesheet.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const h = T.h;
  const e = T.e;
  const U = T.ui;
  const P = T.P;
  const C = T.C;
  const A = T.A;
  const W = T.W;

  /* ================= daily model ================= */
  const DY = (T.DAILY = {});
  const TIMER_KEY = "t365-timers";
  const timers = () => {
    const S = T.s();
    S.timers = S.timers || {};
    return S.timers;
  };
  const syncTimers = () => {
    try {
      sessionStorage.setItem(TIMER_KEY, JSON.stringify(timers()));
    } catch (er) {
      /* offline / private mode */
    }
    T.save();
  };
  T.restoreTimers = () => {
    try {
      const raw = sessionStorage.getItem(TIMER_KEY);
      if (raw) Object.assign(timers(), JSON.parse(raw));
    } catch (er) {
      /* ignore */
    }
  };
  DY.spent = (row) => row.entries.reduce((a, x) => a + x.minutes, 0);
  DY.unsubmitted = (row) => row.entries.filter((x) => !x.submitted).reduce((a, x) => a + x.minutes, 0);
  DY.rows = (uid, date) => T.s().daily.filter((r) => r.userId === uid && r.date === date);
  DY.find = (uid, date, spec) => T.s().daily.find((r) => r.userId === uid && r.date === date && T.rowKey(r) === T.rowKey(spec)) || null;
  /** Minutes already planned for a date: weekly cells, unsubmitted daily entries and approved leave. */
  DY.dayLoad = (uid, date, exceptEntry) => {
    const ts = T.findTs(uid, T.weekStartOf(date));
    const wk = ts ? ts.rows.reduce((a, r) => a + (r.hours[date] || 0), 0) : 0;
    const dl = DY.rows(uid, date).reduce((a, r) => a + r.entries.filter((x) => !x.submitted && x.id !== exceptEntry).reduce((b, x) => b + x.minutes, 0), 0);
    return wk + dl + C.leaveInfo(uid, date).min;
  };
  DY.rowStatus = (row) => (row.entries.length && row.entries.every((x) => x.submitted) ? "Submitted" : "Draft");
  DY.canAdd = (uid, date, minutes, viewer) => {
    if (!W.canActFor(viewer, uid)) return "You cannot edit this person's time.";
    if (!C.isTrackDay(date)) return "Time cannot be logged on a non-working day.";
    const hol = C.holiday(uid, date);
    if (hol) return "Time cannot be logged on " + hol + ".";
    const lk = C.lockedOn(date);
    if (lk) return "Timesheet for this period is locked" + (lk.reason ? " (" + lk.reason + ")" : "") + ".";
    const win = C.weekWindowError(T.weekStartOf(date), viewer);
    if (win) return win;
    const pm = T.s().settings.features.permissions;
    if (date > T.today() && !pm.upcomingDays) return "Time cannot be logged for a future date.";
    if (DY.dayLoad(uid, date) + minutes > W.caps(uid).daily) return "Maximum daily hours exceeded: the limit is " + T.hm(W.caps(uid).daily, true) + " for " + D.fmt(date, "ddd D MMM") + ".";
    return "";
  };
  DY.addEntry = (row, minutes, memo, source, viewer) => {
    const err = DY.canAdd(row.userId, row.date, minutes, viewer);
    if (err) return { ok: false, error: err };
    if (minutes <= 0) return { ok: false, error: "Enter a time greater than 00:00." };
    row.entries.push({ id: T.id("e"), minutes, memo: memo || "", source: source || "Manual", at: T.now(), submitted: false });
    row.status = DY.rowStatus(row);
    T.save();
    return { ok: true };
  };
  DY.ensureRow = (uid, date, spec) => {
    let r = DY.find(uid, date, spec);
    if (!r) {
      r = { id: T.id("dy"), userId: uid, date, projectId: spec.projectId, taskId: spec.taskId || null, activityId: spec.activityId || null, workplace: spec.workplace || T.s().settings.features.workplaceOptions[0], billable: !!spec.billable, entries: [], status: "Draft" };
      T.s().daily.push(r);
    }
    return r;
  };
  /** Stop the user's running timer and book the time. */
  DY.stop = (uid, viewer) => {
    const t = timers()[uid];
    if (!t) return { ok: false, error: "No timer is running." };
    const mins = Math.round(D.diffSec(t.start, T.now()) / 60);
    delete timers()[uid];
    syncTimers();
    if (mins < 1) {
      return { ok: true, note: "The timer ran for less than a minute and was not recorded." };
    }
    const row = DY.ensureRow(uid, t.date, t);
    const r = DY.addEntry(row, mins, t.memo || "", "Stopwatch", viewer);
    if (!r.ok) {
      timers()[uid] = t;
      return r;
    }
    return { ok: true, minutes: mins };
  };
  T.timerPill = () => {
    const t = timers()[T.session.uid];
    if (!t) return "";
    return h`<button type="button" class="t-timer" data-act="go" data-path="/home/track" title="Timer running on ${T.cpLabel(t.projectId)}. Click to open Track Time.">${T.icon("timer", 15)}<span data-live-since="${t.start}">00:00:00</span><span class="t-timer-p">${(T.project(t.projectId) || {}).code}</span></button>`;
  };

  /* ================= Track Time ================= */
  const TR = (T.rt.track = { fresh: {}, tpl: "" });
  const trEnv = (r) => {
    const me = T.session.uid;
    const uid = r.query.u && T.user(r.query.u) ? r.query.u : me;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.query.date || "") ? r.query.date : T.today();
    return { me, uid, date, key: uid + "|" + date };
  };
  const trNav = (date, uid) => T.go("/home/track", Object.assign({ date }, uid && uid !== T.session.uid ? { u: uid } : {}));
  const cur = () => trEnv(TS.route.parse());
  const freshRows = (env) => (TR.fresh[env.key] = TR.fresh[env.key] || []);
  const rowView = (env) => {
    const stored = DY.rows(env.uid, env.date).map((r) => ({ id: r.id, row: r, stored: true }));
    const fresh = freshRows(env).map((r) => ({ id: r.id, row: r, stored: false }));
    return stored.concat(fresh);
  };
  const findRow = (id) => {
    const env = cur();
    const v = rowView(env).find((x) => x.id === id);
    return v ? Object.assign({ env }, v) : null;
  };

  T.def("home/track", {
    title: "Track Time",
    perm: () => T.s().settings.features.customization.dailyTracking,
    render: (r) => {
      const env = trEnv(r);
      const S = T.s();
      if (!W.canActFor(env.me, env.uid)) return T.deniedPage("Track Time", "You can only track time for yourself or for people you may Log as.");
      const cu = S.settings.features.customization;
      const f = S.settings.features;
      const logUsers = P.logAsUsers(env.me);
      const tpls = W.templatesFor(env.uid);
      const running = timers()[env.uid];
      const view = rowView(env);
      if (!view.length && !running) freshRows(env).push({ id: T.id("nr"), projectId: null, taskId: null, activityId: null, workplace: f.workplaceOptions[0], billable: false, entries: [] });
      const facts = C.facts();
      const rows = rowView(env);
      const dateErr = DY.canAdd(env.uid, env.date, 0, env.me);
      const body = rows
        .map((v, i) => {
          const row = v.row;
          const p = row.projectId ? T.project(row.projectId) : null;
          const spent = DY.spent(row);
          const locked = spent > 0;
          const task = row.taskId ? T.task(row.taskId) : null;
          const tracked = task ? C.taskTracked(task.id, facts) : 0;
          const isRun = running && running.projectId === row.projectId && T.rowKey(running) === T.rowKey(row);
          const sub = row.entries.length && DY.rowStatus(row) === "Submitted";
          const tasks = p ? C.tasksFor(env.uid, p.id).map((t) => ({ id: t.id, label: t.name })) : [];
          const acts = p ? C.activitiesFor(env.uid, p.id, row.taskId).map((a) => ({ id: a.id, label: a.name })) : [];
          const dis = locked || !!dateErr;
          return (
            '<tr class="t-wk-r' + (sub ? " is-ro" : "") + '" data-rowid="' + e(v.id) + '"><td class="t-wk-p">' +
            U.combo("p_" + v.id, withCur(U.projectItems(C.pickableProjects(env.uid)), row.projectId), row.projectId || "", { ph: "Select " + T.title("client") + " : " + T.title("project"), disabled: dis, a: { "data-change": "tr-proj", "data-id": v.id }, title: locked ? "Delete the row to change the project" : "" }).s + "</td>" +
            (f.fields.tasks ? '<td class="t-wk-t">' + U.combo("t_" + v.id, tasks, row.taskId || "", { ph: "Select " + T.title("task"), disabled: dis || !p, a: { "data-change": "tr-task", "data-id": v.id } }).s + "</td>" : "") +
            (f.fields.activities && T.has("activities") ? '<td class="t-wk-t">' + U.combo("a_" + v.id, [{ id: "", label: "(None)" }].concat(acts), row.activityId || "", { ph: "Select " + T.title("activity"), disabled: dis || !p, a: { "data-change": "tr-act", "data-id": v.id } }).s + "</td>" : "") +
            '<td class="t-wk-n">' + (task && task.allocated ? e(T.hm(task.allocated)) : "") + '</td><td class="t-wk-n" title="Saved time on this task by everyone">' + (task ? e(T.hm(tracked)) : "") + "</td>" +
            '<td class="t-trk">' +
            (isRun
              ? '<span class="t-run"><span class="t-run-dot"></span><b data-live-since="' + e(running.start) + '">00:00:00</b>' + U.btn("Stop", "tr-stop", { cls: "t-btn-s", danger: true, icon: "stop" }).s + "</span>"
              : '<span class="t-trk-in"><input class="t-in t-in-s" type="text" placeholder="Enter time" aria-label="Enter time, row ' + (i + 1) + '" data-id="' + e(v.id) + '" data-key="tr-key"' + (dateErr || !p ? " disabled" : "") + " />" + U.ib("save", "Save time", "tr-save", { "data-id": v.id, disabled: !!dateErr || !p }).s + '</span><span class="t-trk-l"><button type="button" class="t-link" data-act="tr-start" data-id="' + e(v.id) + '"' + (dateErr || !p || running || env.date !== T.today() ? " disabled" : "") + (running ? ' title="A timer is already running. Stop it first."' : env.date !== T.today() ? ' title="The stopwatch runs on today only. Use Log Time for other dates."' : "") + ">Track Time</button> <button type=\"button\" class=\"t-link\" data-act=\"tr-log\" data-id=\"" + e(v.id) + '"' + (dateErr || !p ? " disabled" : "") + ">Log Time</button></span>") +
            '</td><td class="t-wk-n"><b>' + e(T.hmZ(spent)) + "</b>" + (row.entries.length ? ' <button type="button" class="t-link" data-act="tr-entries" data-id="' + e(v.id) + '">(' + row.entries.length + ")</button>" : "") + '</td><td class="t-wk-b"><input type="checkbox" aria-label="Billable"' + (row.billable ? " checked" : "") + (!p || !p.billable || sub || !T.has("billable") ? " disabled" : "") + ' data-change="tr-bill" data-id="' + e(v.id) + '" /></td><td class="t-wk-s">' + (row.entries.length ? T.status(DY.rowStatus(row)).s : "") + '</td><td class="t-wk-x"><span class="t-wk-xi">' + (!sub ? U.ib("trash", "Delete row", "tr-del", { "data-id": v.id }, "danger").s : "") + "</span></td></tr>"
          );
        })
        .join("");
      const total = rows.reduce((a, v) => a + DY.spent(v.row), 0);
      const draftMin = rows.reduce((a, v) => a + DY.unsubmitted(v.row), 0);
      const notes = [];
      if (env.uid !== env.me) notes.push(U.note("You are tracking time on behalf of " + T.uname(env.uid) + " (Log as).", "info"));
      if (dateErr) notes.push(U.note(dateErr + " Pick another date.", "warn"));
      if (running) notes.push(U.note("A timer is running on " + T.cpLabel(running.projectId) + " since " + D.fmt(running.start, "h:mm A") + ". It keeps running while you move around the app.", "info"));
      return h`<div class="t-page t-wk">${T.homeTabs("track")}<div class="t-wkbar"><div class="t-wkbar-g"><span class="t-wk-nav"><button type="button" class="t-ib" data-act="tr-prev" aria-label="Previous day" title="Previous day">${T.icon("chevl", 16)}</button><button type="button" class="t-btn t-btn-sec t-wk-range" data-act="tr-pick" aria-label="Date, choose another day">${T.icon("calendar", 15)} ${D.fmt(env.date, "ddd")}, ${T.fd(env.date)}</button><button type="button" class="t-ib" data-act="tr-next" aria-label="Next day" title="Next day">${T.icon("chevr", 16)}</button>${env.date !== T.today() ? U.btn("Today", "tr-today", { sec: true }) : ""}</span>${logUsers.length > 1 ? h`<label class="t-inl">Log as <select class="t-in t-sel t-sel-s" aria-label="Log as" data-change="tr-logas">${T.raw(logUsers.map((u) => '<option value="' + e(u.id) + '"' + (u.id === env.uid ? " selected" : "") + ">" + e(u.id === env.me ? u.name + " (me)" : u.name) + "</option>").join(""))}</select></label>` : ""}</div><div class="t-wkbar-g">${
        cu.showTemplate
          ? h`<label class="t-inl">Template <select class="t-in t-sel t-sel-s" aria-label="Select Template" data-change="tr-tpl"><option value="">Select Template</option>${T.raw(tpls.map((t) => '<option value="' + e(t.id) + '"' + (t.id === TR.tpl ? " selected" : "") + ">" + e(t.name) + "</option>").join(""))}</select></label>${U.btn("Apply", "tr-tpl-apply", { sec: true, disabled: !T.byId(tpls, TR.tpl) })}`
          : ""
      }</div></div>${T.j(notes)}<div class="t-wk-scroll" data-keep="tr-grid"><table class="t-wk-tbl" aria-label="Track time"><thead><tr><th class="t-wk-p">${T.title("client")} : ${T.title("project")}</th>${f.fields.tasks ? h`<th>${T.title("task")}</th>` : ""}${f.fields.activities && T.has("activities") ? h`<th>${T.title("activity")}</th>` : ""}<th class="t-wk-n">Task Allocated Hours</th><th class="t-wk-n" title="Saved time on this task by everyone">Task Tracked Time ${T.icon("info", 12)}</th><th>Tracker</th><th class="t-wk-n">Spent Time</th><th class="t-wk-b">Billable</th><th>Status</th><th class="t-wk-x">Action</th></tr></thead><tbody>${T.raw(body)}<tr class="t-wk-sum"><td colspan="${3 + (f.fields.tasks ? 1 : 0) + (f.fields.activities && T.has("activities") ? 1 : 0)}">Total :</td><td class="t-wk-n">${T.hmZ(total)}</td><td colspan="3" class="t-wk-sumn">${draftMin ? T.hm(draftMin, true) + " waiting to be added to the weekly timesheet" : ""}</td></tr></tbody></table></div><div class="t-wk-tools">${U.btn("+ Add More", "tr-add", { sec: true, disabled: !!dateErr })}<span class="t-sp"></span>${U.btn("Draft", "tr-draft", { sec: true, icon: "save", disabled: !!dateErr })}${U.btn("Submit", "tr-submit", { primary: true, icon: "send", disabled: !!dateErr || !draftMin })}</div></div>`;
    },
  });
  const withCur = (items, id) => (id && !items.some((i) => i.id === id) ? items.concat([{ id, label: T.cpLabel(id) }]) : items);
  T.act("tr-prev", () => trNav(D.addDays(cur().date, -1), cur().uid));
  T.act("tr-next", () => trNav(D.addDays(cur().date, 1), cur().uid));
  T.act("tr-today", () => trNav(T.today(), cur().uid));
  T.act("tr-pick", (el) => TS.ui.datePicker(el, { value: cur().date, weekStart: T.weekStartDay(), onPick: (d) => trNav(d, cur().uid) }));
  T.act("tr-logas", (el) => trNav(cur().date, el.value));
  T.act("tr-tpl", (el) => {
    TR.tpl = el.value;
    T.render();
  });
  T.act("tr-tpl-apply", () => {
    const env = cur();
    const tpl = T.byId(W.templatesFor(env.uid), TR.tpl);
    if (!tpl) return;
    let n = 0;
    tpl.rows.forEach((src) => {
      if (!C.pickableProjects(env.uid).some((p) => p.id === src.projectId)) return;
      if (rowView(env).some((v) => T.rowKey(v.row) === T.rowKey(src))) return;
      const row = { id: T.id("nr"), projectId: src.projectId, taskId: src.taskId, activityId: src.activityId, workplace: src.workplace, billable: src.billable, entries: [] };
      DY.ensureRow(env.uid, env.date, row);
      n++;
    });
    T.save();
    T.ok(n ? "Template applied: " + T.plural(n, "row") + " added." : "Nothing added: the template rows already exist or are not available to you.");
    T.render();
  });
  T.act("tr-add", () => {
    const env = cur();
    freshRows(env).push({ id: T.id("nr"), projectId: null, taskId: null, activityId: null, workplace: T.s().settings.features.workplaceOptions[0], billable: false, entries: [] });
    T.render();
  });
  /** Persist the row choice: fresh rows become stored rows once they have a project. */
  const commitRow = (v) => {
    const env = v.env;
    const row = v.row;
    if (!row.projectId) return;
    const dup = rowView(env).find((x) => x.id !== v.id && x.row.projectId && T.rowKey(x.row) === T.rowKey(row));
    if (dup) {
      T.err("A row for " + T.cpLabel(row.projectId) + " with the same " + T.title("task").toLowerCase() + ", " + T.title("activity").toLowerCase() + " and workplace already exists.");
      return false;
    }
    if (!v.stored) {
      const st = DY.ensureRow(env.uid, env.date, row);
      TR.fresh[env.key] = freshRows(env).filter((x) => x.id !== v.id);
      st.billable = row.billable;
    }
    T.save();
    return true;
  };
  T.act("tr-proj", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    const p = T.project(el.value);
    v.row.projectId = el.value;
    v.row.taskId = null;
    v.row.activityId = null;
    v.row.billable = !!(p && p.billable && T.has("billable") && !T.s().settings.advance.disableBillables);
    commitRow(v);
    T.render();
  });
  T.act("tr-task", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    v.row.taskId = el.value || null;
    commitRow(v);
    T.render();
  });
  T.act("tr-act", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    v.row.activityId = el.value || null;
    commitRow(v);
    T.render();
  });
  T.act("tr-bill", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (v) v.row.billable = el.checked;
    T.save();
  });
  T.act("tr-del", async (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    if (DY.spent(v.row) > 0 && !(await U.confirm({ title: "Delete row", message: "Delete this row and its " + T.hm(DY.spent(v.row), true) + " of tracked time?", confirmLabel: "Delete row", danger: true }))) return;
    if (v.stored) T.commit((s) => (s.daily = s.daily.filter((x) => x.id !== v.id)));
    else TR.fresh[v.env.key] = freshRows(v.env).filter((x) => x.id !== v.id);
    T.render();
  });
  const saveTyped = (id, text) => {
    const v = findRow(id);
    if (!v) return;
    const m = T.parseDur(text);
    if (m == null || m < 0) return T.err("Enter time as hh:mm (for example 01:30, 1.5 or 1h30).");
    if (!m) return T.err("Enter a time greater than 00:00.");
    if (!v.row.projectId) return T.err("Select a " + T.title("project").toLowerCase() + " first.");
    if (!commitRow(v)) return;
    const st = DY.ensureRow(v.env.uid, v.env.date, v.row);
    const r = DY.addEntry(st, m, "", "Duration", v.env.me);
    if (!r.ok) return T.err(r.error);
    T.ok("Added " + T.hm(m, true) + " to Spent Time.");
    T.render();
  };
  T.act("tr-save", (el) => saveTyped(el.getAttribute("data-id"), el.parentElement.querySelector("input").value));
  T.act("tr-key", (el, ev) => {
    if (ev.key === "Enter") saveTyped(el.getAttribute("data-id"), el.value);
  });
  T.act("tr-start", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v || !v.row.projectId) return;
    if (timers()[v.env.uid]) return T.err("A timer is already running. Stop it first.");
    const err = DY.canAdd(v.env.uid, v.env.date, 1, v.env.me);
    if (err) return T.err(err);
    commitRow(v);
    timers()[v.env.uid] = { projectId: v.row.projectId, taskId: v.row.taskId, activityId: v.row.activityId, workplace: v.row.workplace, billable: v.row.billable, date: v.env.date, start: T.now() };
    syncTimers();
    T.ok("Timer started on " + T.cpLabel(v.row.projectId) + ".");
    T.render();
  });
  T.act("tr-stop", () => {
    const env = cur();
    const r = DY.stop(env.uid, env.me);
    if (!r.ok) return T.err(r.error);
    T.ok(r.note || "Timer stopped. Added " + T.hm(r.minutes, true) + " to Spent Time.");
    T.render();
  });
  T.act("tr-log", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    let mode = "dur";
    const hd = U.modal({
      title: "Log Time - " + T.cpLabel(v.row.projectId),
      size: "sm",
      body: h`<div class="t-radios">${U.radio("mode", "dur", true, "Duration", { a: { "data-change": "tr-logmode" } })}${U.radio("mode", "se", false, "Start and end time", { a: { "data-change": "tr-logmode" } })}</div><div id="tr-l-dur">${U.fld("Duration", U.in("dur", "", { ph: "hh:mm", a: { autofocus: true } }), { req: true, err: "dur", hint: "For example 01:30, 1.5 or 1h30" })}</div><div id="tr-l-se" hidden><div class="t-cols t-cols-2">${U.fld("Start time", U.in("start", "", { ph: "09:00" }), { req: true, err: "start" })}${U.fld("End time", U.in("end", "", { ph: "10:30" }), { req: true, err: "end" })}</div><div class="t-hint">Start and end times also feed the Login-Logout report.</div></div>${U.fld("Memo", U.ta("memo", "", { rows: 2, a: { maxlength: 200 } }), { err: "memo" })}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Add entry",
          primary: true,
          onClick: (hd2, vals) => {
            mode = vals.mode || "dur";
            let m = 0;
            let login = "";
            let logout = "";
            if (mode === "dur") {
              m = T.parseDur(vals.dur);
              if (!m || m < 0) return U.showErrors(hd2.body, { dur: "Enter a duration greater than 00:00 (hh:mm)." });
            } else {
              login = T.parseHm(String(vals.start).replace(/^(\d):/, "0$1:"));
              logout = T.parseHm(String(vals.end).replace(/^(\d):/, "0$1:"));
              const errs = {};
              if (login == null) errs.start = "Enter the start as hh:mm.";
              if (logout == null) errs.end = "Enter the end as hh:mm.";
              if (!Object.keys(errs).length && logout <= login) errs.end = "End time must be after the start time.";
              if (Object.keys(errs).length) return U.showErrors(hd2.body, errs);
              m = logout - login;
            }
            if (!commitRow(v)) return false;
            const st = DY.ensureRow(v.env.uid, v.env.date, v.row);
            const r = DY.addEntry(st, m, String(vals.memo || "").trim(), mode === "dur" ? "Duration" : "Login-Logout", v.env.me);
            if (!r.ok) return U.showErrors(hd2.body, mode === "dur" ? { dur: r.error } : { end: r.error });
            if (mode === "se") DY.logSpan(v.env.uid, v.env.date, login, logout);
            T.ok("Added " + T.hm(m, true) + " to Spent Time.");
            T.render();
          },
        },
      ],
    });
    void hd;
  });
  T.act("tr-logmode", (el) => {
    const d = document.getElementById("tr-l-dur");
    const s = document.getElementById("tr-l-se");
    if (d && s) {
      d.hidden = el.value !== "dur";
      s.hidden = el.value === "dur";
    }
  });
  const hmStr = (min) => T.pad2(Math.floor(min / 60)) + ":" + T.pad2(min % 60);
  /** Record first login and last logout for the day. */
  DY.logSpan = (uid, date, login, logout) => {
    const S = T.s();
    let r = S.loginLogout.find((x) => x.userId === uid && x.date === date);
    if (!r) {
      r = { id: T.id("ll"), userId: uid, date, login: hmStr(login), logout: hmStr(logout), minutes: logout - login, note: "" };
      S.loginLogout.push(r);
    } else {
      r.login = r.login < hmStr(login) ? r.login : hmStr(login);
      r.logout = r.logout > hmStr(logout) ? r.logout : hmStr(logout);
      r.minutes = D.hm(r.logout) - D.hm(r.login);
    }
    T.save();
  };
  T.act("tr-entries", (el) => {
    const v = findRow(el.getAttribute("data-id"));
    if (!v) return;
    const draw = () =>
      '<table class="t-tbl t-tbl-s"><thead><tr><th>Added</th><th>Source</th><th class="t-right">Time</th><th>Memo</th><th></th></tr></thead><tbody>' +
      v.row.entries.map((x) => "<tr><td>" + e(T.fdt(x.at)) + "</td><td>" + e(x.source) + '</td><td class="t-right">' + e(T.hm(x.minutes)) + "</td><td>" + e(x.memo) + '</td><td class="t-td-act">' + (x.submitted ? '<span class="t-muted">Submitted</span>' : U.ib("trash", "Remove entry", "tr-entry-rm", { "data-e": x.id }, "danger").s) + "</td></tr>").join("") +
      '</tbody></table><p class="t-hint">Entries marked Submitted were already appended to the weekly timesheet.</p>';
    const hd = U.modal({ title: "Tracked entries - " + T.cpLabel(v.row.projectId), size: "md", body: T.raw(draw()), actions: [{ label: "Close", primary: true, onClick: () => T.render() }] });
    TR.entriesCtx = { v, hd, draw };
  });
  T.act("tr-entry-rm", (el) => {
    const c = TR.entriesCtx;
    c.v.row.entries = c.v.row.entries.filter((x) => x.id !== el.getAttribute("data-e"));
    c.v.row.status = DY.rowStatus(c.v.row);
    T.save();
    c.hd.body.innerHTML = c.draw();
  });
  T.act("tr-draft", () => {
    const env = cur();
    T.save();
    T.ok("Draft saved. " + T.plural(DY.rows(env.uid, env.date).length, "row") + " for " + T.fd(env.date) + ".");
  });
  T.act("tr-submit", () => {
    const env = cur();
    const rows = DY.rows(env.uid, env.date).filter((r) => DY.unsubmitted(r) > 0);
    const errs = [];
    let ok = 0;
    rows.forEach((row) => {
      const mins = DY.unsubmitted(row);
      const memos = row.entries.filter((x) => !x.submitted && x.memo).map((x) => x.memo);
      const r = W.addMinutes(env.uid, env.date, row, mins, env.me, { comment: memos.join("; "), source: "Daily" });
      if (!r.ok) return errs.push(T.cpLabel(row.projectId) + ": " + r.error);
      row.entries.forEach((x) => (x.submitted = true));
      row.status = "Submitted";
      ok++;
    });
    if (ok) {
      W.invalidate();
      if (T.s().settings.notifications.dailyReport) {
        const ts = T.findTs(env.uid, T.weekStartOf(env.date));
        T.notify({ key: "usr-daily", to: [env.uid], ctx: { ts }, channel: "Email", refTs: ts && ts.id });
      }
      T.save();
    }
    if (errs.length) U.modal({ title: ok ? "Some rows were not added" : "Nothing was added", size: "sm", body: h`<p>${ok ? ok + " row(s) were added to the weekly timesheet. These were not:" : "The weekly timesheet did not accept:"}</p><ul>${T.j(errs.map((x) => h`<li>${x}</li>`))}</ul>`, actions: [{ label: "Close", primary: true }] });
    else T.ok("Submitted. " + T.plural(ok, "row") + " added to " + T.weekNoLabel(T.weekStartOf(env.date)) + " of the weekly timesheet.");
    T.render();
  });

  /* ================= Monthly Timesheet ================= */
  const MO = (T.rt.month = { ym: "" });
  const moEnv = (r) => {
    const me = T.session.uid;
    const uid = r.query.u && T.user(r.query.u) ? r.query.u : me;
    const ym = /^\d{4}-\d{2}$/.test(r.query.m || "") ? r.query.m : T.today().slice(0, 7);
    return { me, uid, ym, from: ym + "-01", to: D.monthEnd(ym + "-01") };
  };
  const moKeys = (uid, from, to) => {
    const map = {};
    const wss = T.uniq(D.range(from, to).map((d) => T.weekStartOf(d)));
    wss.forEach((ws) => {
      const ts = T.findTs(uid, ws);
      if (!ts) return;
      ts.rows.forEach((r) => {
        if (!r.projectId) return;
        const dates = D.range(from, to);
        if (!dates.some((d) => r.hours[d] > 0) && !MO.added[uid + "|" + T.rowKey(r)]) return;
        map[T.rowKey(r)] = { projectId: r.projectId, taskId: r.taskId, activityId: r.activityId, workplace: r.workplace, billable: r.billable };
      });
    });
    Object.keys(MO.added).forEach((k) => k.indexOf(uid + "|") === 0 && (map[k.slice(uid.length + 1)] = MO.added[k]));
    return Object.keys(map).map((k) => map[k]);
  };
  MO.added = {};
  const moStatus = (uid, spec, from, to) => {
    const sts = [];
    T.uniq(D.range(from, to).map((d) => T.weekStartOf(d))).forEach((ws) => {
      const ts = T.findTs(uid, ws);
      const r = ts && ts.rows.find((x) => T.rowKey(x) === T.rowKey(spec));
      if (r && T.rowMinutes(r) > 0) sts.push(T.rowStatus(ts, r));
    });
    const u = T.uniq(sts);
    if (!u.length) return "";
    if (u.length === 1) return u[0];
    if (u.includes("Rejected")) return "Partially Rejected";
    if (u.includes("Approved")) return "Partially Approved";
    return "Submitted";
  };
  T.def("timesheet/monthly", {
    title: "Monthly Timesheet",
    feature: "monthly",
    perm: () => T.s().settings.features.customization.monthly,
    render: (r) => {
      const env = moEnv(r);
      if (!W.canActFor(env.me, env.uid)) return T.deniedPage("Monthly Timesheet");
      const S = T.s();
      const dates = D.range(env.from, env.to);
      const logUsers = P.logAsUsers(env.me);
      const keys = moKeys(env.uid, env.from, env.to);
      const years = [D.parts(T.today()).y - 1, D.parts(T.today()).y, D.parts(T.today()).y + 1];
      const [yy, mm] = env.ym.split("-").map(Number);
      const caps = W.caps(env.uid);
      const cellOf = (spec, d) => {
        const ws = T.weekStartOf(d);
        const ts = T.findTs(env.uid, ws) || W.newTs(env.uid, ws);
        const row = ts.rows.find((x) => T.rowKey(x) === T.rowKey(spec)) || Object.assign(W.blankRow(), spec);
        const st = W.cellState(ts, row, d);
        const ed = !st.off && (ts.rows.includes(row) ? W.rowEditable(ts, row, env.me) : W.canActFor(env.me, env.uid) && T.tsStatus(ts) !== "Partially Approved") && !C.weekWindowError(ws, env.me);
        return { v: row.hours[d] || 0, off: st.off || !ed, why: st.off ? st.why : !ed ? "Read-only: " + T.rowStatus(ts, row).toLowerCase() : "" };
      };
      const tots = {};
      const leaveBy = {};
      dates.forEach((d) => (leaveBy[d] = C.leaveInfo(env.uid, d).min));
      const rowsHtml = keys
        .map((spec, i) => {
          let sum = 0;
          const cells = dates
            .map((d) => {
              const c = cellOf(spec, d);
              sum += c.v;
              tots[d] = (tots[d] || 0) + c.v;
              return '<td class="t-mo-c' + (D.isWeekend(d) || !C.isTrackDay(d) ? " is-we" : "") + '"><input class="t-cell t-cell-s" type="text" inputmode="decimal" aria-label="' + e(T.cpLabel(spec.projectId) + " " + D.fmt(d, "ddd D MMM")) + '" value="' + e(c.v ? T.hm(c.v) : "") + '" data-i="' + i + '" data-date="' + d + '" data-change="mo-chg"' + (c.off ? " disabled" : "") + (c.why ? ' title="' + e(c.why) + '"' : "") + " /></td>";
            })
            .join("");
          const st = moStatus(env.uid, spec, env.from, env.to);
          return '<tr class="t-wk-r"><td class="t-wk-p t-sticky">' + e(T.cpLabel(spec.projectId)) + '<div class="t-muted">' + e([(T.task(spec.taskId) || {}).name, (T.activity(spec.activityId) || {}).name, spec.workplace].filter(Boolean).join(" / ")) + "</div></td>" + cells + '<td class="t-wk-tot">' + e(T.hmZ(sum)) + '</td><td class="t-wk-s">' + (st ? T.status(st).s : "") + "</td></tr>";
        })
        .join("");
      const grand = dates.reduce((a, d) => a + (tots[d] || 0) + leaveBy[d], 0);
      const foot =
        '<tr class="t-wk-sum"><td class="t-wk-p t-sticky">Total :</td>' +
        dates.map((d) => {
          const v = (tots[d] || 0) + leaveBy[d];
          const exp = C.holiday(env.uid, d) ? 0 : C.dailyTarget(d);
          const cls = v > caps.daily ? "is-over" : !v ? "is-zero" : exp && v === exp ? "is-ok" : "is-more";
          return '<td class="t-wk-dt ' + cls + '">' + e(v ? T.hm(v) : "") + "</td>";
        }).join("") + '<td class="t-wk-tot">' + e(T.hmZ(grand)) + "</td><td></td></tr>";
      const head = "<tr><th class=\"t-wk-p t-sticky\">" + e(T.title("client")) + " : " + e(T.title("project")) + "</th>" + dates.map((d) => '<th class="t-mo-h' + (D.isWeekend(d) ? " is-we" : "") + (d === T.today() ? " is-today" : "") + '" title="' + e(D.fmt(d, "dddd, MMM D")) + '"><div>' + D.parts(d).d + "</div><small>" + e(D.dayName(d, true)) + "</small></th>").join("") + '<th class="t-wk-tot">Total</th><th>Status</th></tr>';
      const pend = keys.some((spec) => moStatus(env.uid, spec, env.from, env.to) === "" || moStatus(env.uid, spec, env.from, env.to) === "Draft");
      void S;
      return h`<div class="t-page t-wk"><div class="t-ph"><div><h1 class="t-h1">Monthly Timesheet</h1><div class="t-sub">The same timesheet as the weekly view, shown by day for a whole month. Changes are saved as Draft; Submit sends every week in the month for approval.</div></div></div><div class="t-wkbar"><div class="t-wkbar-g"><label class="t-inl">Month ${U.sel("mo-m", D.MONTHS.map((n, i) => ({ value: i + 1, label: n })), mm, { cls: "t-sel-s", label: "Month", a: { "data-change": "mo-nav" } })}</label><label class="t-inl">Year ${U.sel("mo-y", years.map(String), String(yy), { cls: "t-sel-s", label: "Year", a: { "data-change": "mo-nav" } })}</label>${logUsers.length > 1 ? h`<label class="t-inl">Log as <select class="t-in t-sel t-sel-s" aria-label="Log as" data-change="mo-logas">${T.raw(logUsers.map((u) => '<option value="' + e(u.id) + '"' + (u.id === env.uid ? " selected" : "") + ">" + e(u.id === env.me ? u.name + " (me)" : u.name) + "</option>").join(""))}</select></label>` : ""}</div><div class="t-wkbar-g">${U.btn("Export to Excel", "mo-export", { sec: true, icon: "download" })}</div></div><div class="t-wk-scroll" data-keep="mo-grid"><table class="t-wk-tbl t-mo" aria-label="Monthly timesheet"><thead>${T.raw(head)}</thead><tbody>${T.raw(rowsHtml || '<tr><td colspan="' + (dates.length + 3) + '" class="t-td-empty">No time logged this month. Add a row to start.</td></tr>')}${T.raw(foot)}</tbody></table></div><div class="t-wk-tools">${U.btn("+ Add More", "mo-add", { sec: true })}<span class="t-sp"></span>${U.btn("Draft", "mo-draft", { sec: true, icon: "save" })}${U.btn("Submit", "mo-submit", { primary: true, icon: "send", disabled: !pend })}</div></div>`;
    },
  });
  T.act("mo-nav", () => {
    const m = document.querySelector('[name="mo-m"]').value;
    const y = document.querySelector('[name="mo-y"]').value;
    const q = { m: y + "-" + T.pad2(Number(m)) };
    const env = moEnv(TS.route.parse());
    if (env.uid !== env.me) q.u = env.uid;
    T.go("/timesheet/monthly", q);
  });
  T.act("mo-logas", (el) => T.go("/timesheet/monthly", Object.assign({ m: moEnv(TS.route.parse()).ym }, el.value !== T.session.uid ? { u: el.value } : {})));
  T.act("mo-chg", (el) => {
    const env = moEnv(TS.route.parse());
    const spec = moKeys(env.uid, env.from, env.to)[Number(el.getAttribute("data-i"))];
    const d = el.getAttribute("data-date");
    const ws = T.weekStartOf(d);
    const m = T.parseDur(el.value);
    if (m == null || m < 0 || m > 1440) {
      T.err("Enter time as hh:mm (for example 08:00, 7.5 or 1h30).");
      return T.render();
    }
    const ts = T.findTs(env.uid, ws) || W.newTs(env.uid, ws);
    const existing = ts.rows.find((x) => T.rowKey(x) === T.rowKey(spec));
    const row = existing || Object.assign(W.blankRow(), spec);
    const copy = T.clone(ts);
    if (!copy.rows.some((x) => x.id === row.id)) copy.rows.push(T.clone(row));
    const crow = copy.rows.find((x) => x.id === row.id);
    const r = W.setCell(copy, crow, d, el.value, env.me);
    if (!r.ok) {
      T.err(r.error);
      return T.render();
    }
    const iss = W.issues(copy).filter((i) => i.date === d && /Maximum daily/.test(i.msg));
    if (iss.length) {
      T.err(iss[0].msg);
      return T.render();
    }
    W.withTs(env.uid, ws, (live) => {
      let lr = live.rows.find((x) => x.id === row.id);
      if (!lr) {
        lr = row;
        live.rows.push(lr);
      }
      if (m) lr.hours[d] = m;
      else delete lr.hours[d];
      if (T.rowStatus(live, lr) === "Rejected" && live.flows[lr.projectId]) delete live.flows[lr.projectId];
      live.history.push({ at: T.now(), by: env.me, action: "Edited", detail: "Monthly view: " + T.cpLabel(lr.projectId) + " " + D.fmt(d, "ddd D MMM") + " set to " + (m ? T.hm(m, true) : "00:00") });
    });
    C.checkBudgets();
    W.invalidate();
    T.render();
  });
  T.act("mo-add", () => {
    const env = moEnv(TS.route.parse());
    const items = U.projectItems(C.pickableProjects(env.uid));
    const hd = U.modal({
      title: "Add row",
      size: "sm",
      body: h`${U.fld(T.title("client") + " : " + T.title("project"), U.combo("p", items, "", { ph: "Select " + T.title("project"), a: { "data-change": "mo-add-proj" } }), { req: true, err: "p" })}<div id="mo-add-t">${U.fld(T.title("task"), U.combo("t", [], "", { ph: "Select " + T.title("task"), disabled: true }), { err: "t" })}</div>${U.fld("Workplace", U.sel("wp", T.s().settings.features.workplaceOptions, T.s().settings.features.workplaceOptions[0]))}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Add row",
          primary: true,
          onClick: (hd2, v) => {
            if (!v.p) return U.showErrors(hd2.body, { p: "Select a " + T.title("project").toLowerCase() + "." });
            const p = T.project(v.p);
            const spec = { projectId: v.p, taskId: v.t || null, activityId: null, workplace: v.wp, billable: !!(p && p.billable && T.has("billable")) };
            if (T.s().settings.features.customization.mandatoryTask && T.s().settings.features.fields.tasks && !spec.taskId && C.tasksFor(env.uid, v.p).length) return U.showErrors(hd2.body, { t: "Select a " + T.title("task").toLowerCase() + "." });
            MO.added[env.uid + "|" + T.rowKey(spec)] = spec;
            T.render();
          },
        },
      ],
    });
    void hd;
  });
  T.act("mo-add-proj", (el) => {
    const env = moEnv(TS.route.parse());
    const box = document.getElementById("mo-add-t");
    if (box) box.innerHTML = U.fld(T.title("task"), U.combo("t", C.tasksFor(env.uid, el.value).map((t) => ({ id: t.id, label: t.name })), "", { ph: "Select " + T.title("task") }), { err: "t" }).s;
  });
  T.act("mo-draft", () => {
    T.save();
    T.ok("Draft saved. Changes in the monthly view are kept as Draft in each week.");
  });
  T.act("mo-submit", () => {
    const env = moEnv(TS.route.parse());
    const wss = T.uniq(D.range(env.from, env.to).map((d) => T.weekStartOf(d)));
    const done = [];
    const errs = [];
    wss.forEach((ws) => {
      const ts = T.findTs(env.uid, ws);
      if (!ts || !ts.rows.some((r) => T.rowMinutes(r) > 0 && T.rowStatus(ts, r) === "Draft")) return;
      const r = W.submit(W.load(env.uid, ws), env.me);
      if (r.ok) done.push(T.weekNoLabel(ws));
      else errs.push(T.weekNoLabel(ws) + ": " + r.errors[0]);
    });
    W.invalidate();
    U.modal({ title: "Monthly submit", size: "sm", body: h`<p>${done.length ? "Submitted for approval: " + done.join(", ") + "." : "Nothing was submitted."}</p>${errs.length ? h`<div class="t-note t-note-error"><ul>${T.j(errs.map((x) => h`<li>${x}</li>`))}</ul></div>` : ""}`, actions: [{ label: "Close", primary: true, onClick: () => T.render() }] });
  });
  T.act("mo-export", () => {
    const env = moEnv(TS.route.parse());
    const dates = D.range(env.from, env.to);
    const rows = [[T.title("client") + " : " + T.title("project"), T.title("task"), T.title("activity"), "Workplace"].concat(dates.map((d) => T.fd(d)), ["Total", "Status"])];
    moKeys(env.uid, env.from, env.to).forEach((spec) => {
      let sum = 0;
      const vals = dates.map((d) => {
        const ts = T.findTs(env.uid, T.weekStartOf(d));
        const r = ts && ts.rows.find((x) => T.rowKey(x) === T.rowKey(spec));
        const v = r ? r.hours[d] || 0 : 0;
        sum += v;
        return v ? T.hm(v) : "";
      });
      rows.push([T.cpLabel(spec.projectId), (T.task(spec.taskId) || {}).name || "", (T.activity(spec.activityId) || {}).name || "", spec.workplace].concat(vals, [T.hm(sum, true), moStatus(env.uid, spec, env.from, env.to)]));
    });
    T.dlXlsx("Monthly_Timesheet_" + env.ym + "_" + T.slug(T.uname(env.uid)) + ".xlsx", rows, "Monthly Timesheet");
    T.ok("Exported the monthly timesheet to Excel.");
  });

  /* ================= Pending Weekly Timesheet ================= */
  const PW = (T.rt.pending = { ws: "", dept: "", status: "" });
  T.def("timesheet/pending", {
    title: "Pending Weekly Timesheet",
    feature: "pendingReminders",
    perm: () => P.can(T.session.uid, "pending") && T.s().settings.features.customization.pendingWeekly,
    render: () => {
      const S = T.s();
      const me = T.session.uid;
      if (!PW.ws) PW.ws = D.addDays(T.weekStartOf(T.today()), -7);
      const expected = A.expectedUsers().filter((u) => T.visibleUser(me, u.id) && (!PW.dept || u.dept === PW.dept));
      const rows = expected
        .map((u) => {
          const ts = T.findTs(u.id, PW.ws);
          const st = ts ? T.tsStatus(ts) : "Draft";
          const logged = ts ? W.rowTotals(ts).all : 0;
          const rem = S.notifications.filter((n) => n.toId === u.id && n.action === "weekly" && n.refTs === (ts ? ts.id : "ts_" + u.id + "_" + PW.ws));
          return { u, ts, st, logged, state: !ts || !logged ? "Not started" : "Draft", last: rem[0] ? rem[0].at : "", exp: C.availableMin(u.id, PW.ws, D.addDays(PW.ws, 6)), od: C.overdue(u.id, PW.ws) };
        })
        .filter((x) => x.st === "Draft" && (!PW.status || x.state === PW.status));
      const wsList = [0, 1, 2, 3, 4, 5, 6].map((i) => D.addDays(T.weekStartOf(T.today()), -7 * i));
      const cols = [
        { k: "emp", label: "Employee", get: (r) => r.u.name, html: (r) => T.person(r.u.id, 22) },
        { k: "dept", label: "Department", get: (r) => r.u.dept },
        { k: "mgr", label: "Manager", get: (r) => (T.managerOf(r.u.id) || {}).name || "" },
        { k: "st", label: "Status", get: (r) => r.state, html: (r) => T.raw('<span class="t-st t-st-' + (r.state === "Draft" ? "ongoing" : "draft") + '">' + e(r.state) + "</span>") },
        { k: "lg", label: "Logged", get: (r) => T.hm(r.logged), sortVal: (r) => r.logged },
        { k: "ex", label: "Expected", get: (r) => T.hm(r.exp), sortVal: (r) => r.exp },
        { k: "od", label: "Overdue", get: (r) => (r.od ? r.od.days + " day(s)" : ""), html: (r) => (r.od ? T.raw('<span class="t-st t-st-rejected">' + r.od.days + " day(s) overdue</span>") : "") },
        { k: "lr", label: "Last reminder", get: (r) => (r.last ? T.fdt(r.last) : ""), sortVal: (r) => r.last },
      ];
      return h`<div class="t-page">${U.pageHead("Pending Weekly Timesheet", { sub: "Employees who have not submitted the selected week. Send a reminder by e-mail and Teams.", actions: h`${U.btn("Send Reminder", "pw-remind", { primary: true, icon: "bell" })}${U.btn("Export", "pw-export", { sec: true, icon: "download" })}` })}<div class="t-toolbar"><label class="t-inl">Week ${U.sel("pwws", wsList.map((w) => ({ value: w, label: T.weekNoLabel(w) + " (" + T.weekRange(w) + ")" })), PW.ws, { cls: "t-sel-s", label: "Week", a: { "data-change": "pw-ws" } })}</label><label class="t-inl">Department ${U.sel("pwd", [{ value: "", label: "All" }].concat(S.departments.map((d) => ({ value: d.name, label: d.name }))), PW.dept, { cls: "t-sel-s", label: "Department", a: { "data-change": "pw-dept" } })}</label><label class="t-inl">Status ${U.sel("pws", ["", "Not started", "Draft"].map((x) => ({ value: x, label: x || "All" })), PW.status, { cls: "t-sel-s", label: "Status", a: { "data-change": "pw-status" } })}</label></div>${U.grid({ id: "pending", cols, rows, rowId: (r) => r.u.id, sel: true, actions: (r) => h`${U.ib("bell", "Remind " + r.u.name, "pw-one", { "data-id": r.u.id })}${r.ts ? U.ib("eye", "Open timesheet", "open-ts", { "data-u": r.u.id, "data-w": PW.ws }) : ""}`, empty: "Everyone has submitted this week." })}</div>`;
    },
  });
  T.act("pw-ws", (el) => {
    PW.ws = el.value;
    T.render();
  });
  T.act("pw-dept", (el) => {
    PW.dept = el.value;
    T.render();
  });
  T.act("pw-status", (el) => {
    PW.status = el.value;
    T.render();
  });
  const remindIds = (ids) => {
    if (!ids.length) return T.err("Select at least one employee, or use the row bell.");
    let n = 0;
    ids.forEach((id) => {
      if (A.remind(id, PW.ws, "usr-pending", T.session.uid).length) n++;
    });
    T.audit("Reminder sent", "Pending Weekly Timesheet", n + " reminder(s) for " + T.weekNoLabel(PW.ws));
    T.save();
    T.ok("Reminder sent to " + T.plural(n, "person", "people") + " by e-mail and Teams.");
    T.render();
  };
  T.act("pw-one", (el) => remindIds([el.getAttribute("data-id")]));
  T.act("pw-remind", () => remindIds(U.gridSelected("pending")));
  T.act("pw-export", () => U.gridExport("pending", "Pending_Weekly_Timesheets_" + PW.ws, "xlsx"));
})();
