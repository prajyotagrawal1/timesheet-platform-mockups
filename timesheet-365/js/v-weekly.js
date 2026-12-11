/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Weekly Timesheet grid and its dialogs (comments, attachments, audit log, templates, calendar sync, columns).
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

  const ATT_OK = ["pdf", "png", "jpg", "jpeg", "gif", "doc", "docx", "xls", "xlsx", "csv", "txt", "msg", "eml", "pptx"];
  const ATT_MAX = 5 * 1048576;
  const ATT_COUNT = 5;

  /* ---------- working copy ---------- */
  const snap = (work) => JSON.stringify(work.rows.filter((r) => r.projectId || T.rowMinutes(r) > 0).map((r) => [r.projectId, r.taskId, r.activityId, r.workplace, r.billable, r.hours, r.comments, r.note, r.attachments.length, r.custom, r.taskStatus]));
  W.invalidate = () => {
    W.cur = null;
  };
  W.isDirty = () => !!W.cur && !W.cur.viewOnly && snap(W.cur.work) !== W.cur.snap;
  const envFor = (r) => {
    const me = T.session.uid;
    const q = (r && r.query) || {};
    const uid = q.u && T.user(q.u) ? q.u : me;
    const ws = T.weekStartOf(/^\d{4}-\d{2}-\d{2}$/.test(q.week || "") ? q.week : T.today());
    return { me, uid, ws };
  };
  const ensure = (env) => {
    const c = W.cur;
    if (c && c.uid === env.uid && c.ws === env.ws && c.me === env.me) return c;
    const work = W.load(env.uid, env.ws);
    W.cur = { me: env.me, uid: env.uid, ws: env.ws, work, snap: "", viewOnly: !W.canActFor(env.me, env.uid), tpl: "", savedAt: "" };
    W.cur.snap = snap(work);
    return W.cur;
  };
  const rowById = (id) => (W.cur ? W.cur.work.rows.find((r) => r.id === id) : null);
  const dateFor = (el) => el.getAttribute("data-date");
  const fmt = (m) => (m ? T.hm(m) : "");
  const winErrFor = (c) => (c.viewOnly ? "" : C.weekWindowError(c.ws, c.me) || "");

  /** Unsaved changes prompt used by every navigation (links, week arrows, persona switch). */
  T.rt.guardFn = (fn) => {
    if (!W.isDirty()) return fn();
    U.modal({
      title: "Unsaved changes",
      size: "sm",
      body: h`<p class="ts-confirm-msg">You have changes in this timesheet that are not saved. What would you like to do?</p>`,
      actions: [
        { label: "Stay on this page" },
        {
          label: "Discard changes",
          danger: true,
          onClick: () => {
            W.invalidate();
            fn();
          },
        },
        {
          label: "Save as Draft and leave",
          primary: true,
          onClick: () => {
            if (!saveDraft(true)) return false;
            fn();
          },
        },
      ],
    });
  };

  /* ---------- columns ---------- */
  const colDefs = () => {
    const S = T.s();
    const f = S.settings.features.fields;
    return [
      { id: "task", label: T.title("task"), avail: f.tasks },
      { id: "activity", label: T.title("activity"), avail: f.activities && T.has("activities") },
      { id: "alloc", label: "Task Allocated Hours", avail: f.tasks },
      { id: "tracked", label: "Task Tracked Time", avail: f.tasks },
      { id: "workplace", label: "Workplace", avail: f.workplace },
      { id: "taskStatus", label: "Task Status", avail: f.tasks && f.taskStatus },
      { id: "custom", label: "Custom columns", avail: T.has("customColumns") && S.customFields.some((cf) => cf.category === "Weekly Timesheets" && cf.showInTimesheet) },
      { id: "status", label: "Timesheet Status", avail: true },
      { id: "billable", label: "Billable", avail: T.has("billable") && !S.settings.advance.disableBillables },
      { id: "appr", label: "Comments from approver", avail: true },
    ];
  };
  const hiddenCols = () => {
    const S = T.s();
    if (S.settings.features.customization.columnLayoutAll && S.ui.columnsAll) return S.ui.columnsAll;
    return (S.ui.columns && S.ui.columns[T.session.uid]) || [];
  };
  const customCols = () => T.s().customFields.filter((cf) => cf.category === "Weekly Timesheets" && cf.showInTimesheet);

  /* ---------- helpers for row rendering ---------- */
  const withCurrent = (items, id, label) => (id && !items.some((i) => i.id === id) ? items.concat([{ id, label }]) : items);
  const rejectInfo = (ts, row) => {
    const fl = row.projectId ? T.projectFlow(ts, row.projectId) : null;
    if (!fl || fl.status !== "Rejected") return null;
    let by = "";
    fl.levels.forEach((l) => l.decisions.forEach((d) => d.action === "Rejected" && (by = d.by || d.approverId)));
    return { comment: fl.rejectComment || "", by };
  };
  const dayHead = (d, uid) => {
    const hol = C.holiday(uid, d);
    return '<th class="t-wk-d' + (d === T.today() ? " is-today" : "") + (hol ? " is-hol" : "") + '" title="' + e(hol || D.fmt(d, "dddd, MMM D")) + '"><div>' + e(D.dayName(d, true)) + '</div><div class="t-wk-dd">' + e(D.fmt(d, "MMM D")) + "</div>" + (hol ? '<div class="t-wk-hol">' + e(T.trunc(hol, 12)) + "</div>" : "") + "</th>";
  };
  const totalClass = (v, exp, cap) => (v > cap ? "is-over" : v === 0 ? "is-zero" : exp && v > exp ? "is-ot" : exp && v === exp ? "is-ok" : v > exp ? "is-more" : "is-less");

  const cellHtml = (c, row, d, ed) => {
    const st = W.cellState(c.work, row, d);
    const dis = st.off || !ed;
    const cm = row.comments[d];
    const ph = st.kind === "holiday" ? "Holiday" : st.kind === "leave" ? "Leave" : st.kind === "locked" ? "Locked" : st.kind === "offday" ? "Off day" : st.off ? "-" : "";
    const title = st.off ? st.why : !ed ? "This row is read-only (" + T.rowStatus(c.work, row).toLowerCase() + ")" : "";
    const dayLabel = D.fmt(d, "ddd D MMM");
    return (
      '<td class="t-wk-c' + (st.off ? " is-off is-" + st.kind : "") + '"><span class="t-wk-cw"><input class="t-cell" type="text" inputmode="decimal" autocomplete="off" aria-label="' + e(dayLabel + ", row " + (c.work.rows.indexOf(row) + 1)) + '" value="' + e(fmt(row.hours[d])) + '" placeholder="' + e(ph) + '" data-row="' + e(row.id) + '" data-date="' + d + '" data-input="wk-in" data-change="wk-chg" data-key="wk-key"' + (dis || c.winErr ? " disabled" : "") + (title ? ' title="' + e(title) + '"' : "") + " />" +
      (!dis && !c.winErr ? '<button type="button" class="t-cm' + (cm ? " has" : "") + '" data-act="wk-cmt" data-row="' + e(row.id) + '" data-date="' + d + '" title="' + (cm ? e(cm) : "Add comment") + '" aria-label="' + (cm ? "Edit comment" : "Add comment") + " for " + e(dayLabel) + '">' + T.icon("dots", 13).s + "</button>" : cm ? '<button type="button" class="t-cm has" data-act="wk-cmt" data-row="' + e(row.id) + '" data-date="' + d + '" title="' + e(cm) + '" aria-label="View comment for ' + e(dayLabel) + '">' + T.icon("dots", 13).s + "</button>" : "") +
      "</span></td>"
    );
  };

  const rowHtml = (c, row, i, env) => {
    const uid = c.uid;
    const ed = !c.viewOnly && W.rowEditable(c.work, row, c.me) && !c.winErr;
    const p = row.projectId ? T.project(row.projectId) : null;
    const f = T.s().settings.features;
    const tasks = p ? withCurrent(C.tasksFor(uid, p.id, true).map((t) => ({ id: t.id, label: t.name, sub: t.status })), row.taskId, (T.task(row.taskId) || {}).name) : [];
    const acts = p ? withCurrent(C.activitiesFor(uid, p.id, row.taskId).map((a) => ({ id: a.id, label: a.name })), row.activityId, (T.activity(row.activityId) || {}).name) : [];
    const projItems = withCurrent(U.projectItems(C.pickableProjects(uid)), row.projectId, row.projectId ? T.cpLabel(row.projectId) : "");
    const task = row.taskId ? T.task(row.taskId) : null;
    const rej = rejectInfo(c.work, row);
    const st = T.rowStatus(c.work, row);
    const show = env.show;
    const noTaskItem = f.tasks && !T.s().settings.features.customization.mandatoryTask ? [{ id: "", label: "(No " + T.title("task").toLowerCase() + ")" }] : [];
    const rid = e(row.id);
    const wp = f.workplaceOptions;
    const cells = [];
    cells.push('<td class="t-wk-p t-sticky">' + U.combo("proj_" + row.id, projItems, row.projectId || "", { ph: "Select " + T.title("client") + " : " + T.title("project"), disabled: !ed, searchPh: "Search " + T.titleP("project").toLowerCase(), width: 320, a: { "data-change": "wk-proj", "data-row": row.id }, title: p && p.status !== "Active" ? "Project is not active" : "" }).s + "</td>");
    if (show.task) cells.push('<td class="t-wk-t">' + U.combo("task_" + row.id, noTaskItem.concat(tasks), row.taskId || "", { ph: "Select " + T.title("task"), disabled: !ed || !p, searchPh: "Search " + T.titleP("task").toLowerCase(), a: { "data-change": "wk-task", "data-row": row.id } }).s + "</td>");
    if (show.activity) cells.push('<td class="t-wk-t">' + U.combo("act_" + row.id, [{ id: "", label: "(No " + T.title("activity").toLowerCase() + ")" }].concat(acts), row.activityId || "", { ph: "Select " + T.title("activity"), disabled: !ed || !p, a: { "data-change": "wk-act", "data-row": row.id } }).s + "</td>");
    if (show.alloc) cells.push('<td class="t-wk-n">' + (task && task.allocated ? e(T.hm(task.allocated)) : "") + "</td>");
    if (show.tracked) {
      const tr = task ? env.tracked[task.id] || 0 : 0;
      const over = task && task.allocated && tr > task.allocated;
      cells.push('<td class="t-wk-n' + (over ? " is-over" : "") + '" title="' + (over ? "Tracked time exceeds the allocated hours" : "Saved time on this task by everyone") + '">' + (task ? e(T.hm(tr)) : "") + "</td>");
    }
    if (show.workplace) cells.push('<td class="t-wk-w">' + U.sel("wp_" + row.id, wp, row.workplace, { disabled: !ed, cls: "t-sel-s", label: "Workplace", a: { "data-change": "wk-wp", "data-row": row.id } }).s + "</td>");
    if (show.taskStatus) cells.push('<td class="t-wk-w">' + (task ? U.sel("tstat_" + row.id, ["Open", "Ongoing", "Closed"], row.taskStatus || task.status, { disabled: !ed, cls: "t-sel-s", label: "Task status", a: { "data-change": "wk-tstat", "data-row": row.id } }).s : "") + "</td>");
    if (show.custom) {
      customCols().forEach((cf) => {
        const v = row.custom[cf.id];
        const dis = !ed || (cf.editableBy === "Admin" && !P.isAdmin(c.me));
        let ctl;
        if (cf.type === "Dropdown") ctl = U.sel("cf_" + cf.id + "_" + row.id, [{ value: "", label: "" }].concat(cf.options.map((o) => ({ value: o, label: o }))), v == null ? "" : v, { disabled: dis, cls: "t-sel-s", label: cf.name, a: { "data-change": "wk-cf", "data-row": row.id, "data-cf": cf.id } }).s;
        else if (cf.type === "Yes/No") ctl = '<input type="checkbox" aria-label="' + e(cf.name) + '"' + (v ? " checked" : "") + (dis ? " disabled" : "") + ' data-change="wk-cf" data-row="' + rid + '" data-cf="' + e(cf.id) + '" />';
        else if (cf.type === "Person") ctl = U.sel("cf_" + cf.id + "_" + row.id, [{ value: "", label: "" }].concat(T.activeUsers().map((u) => ({ value: u.id, label: u.name }))), v == null ? "" : v, { disabled: dis, cls: "t-sel-s", label: cf.name, a: { "data-change": "wk-cf", "data-row": row.id, "data-cf": cf.id } }).s;
        else ctl = '<input class="t-in t-in-s" type="' + (cf.type === "Number" ? "number" : cf.type === "Date" ? "date" : "text") + '" aria-label="' + e(cf.name) + '" value="' + e(v == null ? "" : v) + '"' + (dis ? " disabled" : "") + ' data-change="wk-cf" data-row="' + rid + '" data-cf="' + e(cf.id) + '"' + (cf.required ? " required" : "") + " />";
        cells.push('<td class="t-wk-w">' + ctl + "</td>");
      });
    }
    env.dates.forEach((d) => cells.push(cellHtml(c, row, d, ed)));
    cells.push('<td class="t-wk-tot t-wk-rt" data-rt="' + rid + '">' + e(T.hmZ(T.rowMinutes(row))) + "</td>");
    if (show.status) cells.push('<td class="t-wk-s">' + (row.projectId ? T.status(st).s : "") + "</td>");
    if (show.billable) {
      const nb = !p || !p.billable;
      cells.push('<td class="t-wk-b"><input type="checkbox" aria-label="Billable"' + (row.billable ? " checked" : "") + (!ed || nb ? " disabled" : "") + ' data-change="wk-bill" data-row="' + rid + '"' + (p && nb ? ' title="This project is non-billable"' : "") + " /></td>");
    }
    if (show.appr) cells.push('<td class="t-wk-a">' + (rej ? '<span class="t-rej" title="' + e((rej.by ? T.uname(rej.by) + ": " : "") + rej.comment) + '">' + e(T.trunc(rej.comment || "Rejected", 60)) + "</span>" : "") + "</td>");
    const stored = T.findTs(c.uid, c.ws);
    const cancel = !ed && stored && A.canCancel(stored) && row.projectId && T.rowStatus(stored, row) === "Submitted";
    cells.push(
      '<td class="t-wk-x"><span class="t-wk-xi">' +
        U.ib("clip", row.attachments.length ? row.attachments.length + " attachment(s)" : "Attachments", "wk-att", { "data-row": row.id }, row.attachments.length ? "has" : "").s +
        U.ib("notebook", row.note ? "Row comment: " + row.note : "Row comment", "wk-note", { "data-row": row.id }, row.note ? "has" : "").s +
        (ed && f.fields && T.s().settings.features.customization.showClone && T.has("clone") ? U.ib("copy", "Clone row", "wk-clone", { "data-row": row.id }).s : "") +
        (row.projectId && stored && stored.rows.some((x) => x.id === row.id) ? U.ib("eye", "View audit log", "wk-audit", { "data-row": row.id }).s : "") +
        (ed ? U.ib("trash", "Delete row", "wk-del", { "data-row": row.id }, "danger").s : cancel ? U.ib("undo", "Cancel submitted timesheet", "wk-cancel", { "data-row": row.id }, "danger").s : "") +
        "</span></td>"
    );
    return '<tr class="t-wk-r' + (rej ? " is-rej" : "") + (ed ? "" : " is-ro") + '" data-rowid="' + rid + '">' + cells.join("") + "</tr>";
  };

  /* ---------- the whole grid ---------- */
  const gridHtml = (c, env) => {
    const hid = hiddenCols();
    const defs = colDefs();
    const rejected = c.work.rows.some((r) => rejectInfo(c.work, r));
    const show = {};
    defs.forEach((d) => (show[d.id] = d.avail && !hid.includes(d.id)));
    if (!rejected) show.appr = false;
    show.custom = show.custom && customCols().length > 0;
    env.show = show;
    env.dates = W.trackDates(c.ws);
    const facts = C.facts();
    env.tracked = {};
    facts.forEach((f) => f.taskId && (env.tracked[f.taskId] = (env.tracked[f.taskId] || 0) + f.minutes));
    const lv = W.leaveMap(c.uid, c.ws);
    env.lv = lv;
    const head = [
      '<th class="t-wk-p t-sticky">' + e(T.title("client")) + " : " + e(T.title("project")) + "</th>",
      show.task ? "<th>" + e(T.title("task")) + "</th>" : "",
      show.activity ? "<th>" + e(T.title("activity")) + "</th>" : "",
      show.alloc ? '<th class="t-wk-n">Task Allocated Hours</th>' : "",
      show.tracked ? '<th class="t-wk-n">Task Tracked Time</th>' : "",
      show.workplace ? "<th>Workplace</th>" : "",
      show.taskStatus ? "<th>Task Status</th>" : "",
      show.custom ? customCols().map((cf) => "<th>" + e(cf.name) + (cf.required ? " *" : "") + "</th>").join("") : "",
      env.dates.map((d) => dayHead(d, c.uid)).join(""),
      '<th class="t-wk-tot">Total</th>',
      show.status ? "<th>Timesheet Status</th>" : "",
      show.billable ? '<th class="t-wk-b">Billable</th>' : "",
      show.appr ? "<th>Comments from approver</th>" : "",
      '<th class="t-wk-x">Action</th>',
    ].join("");
    const left = 1 + (show.task ? 1 : 0) + (show.activity ? 1 : 0) + (show.alloc ? 1 : 0) + (show.tracked ? 1 : 0) + (show.workplace ? 1 : 0) + (show.taskStatus ? 1 : 0) + (show.custom ? customCols().length : 0);
    const right = (show.status ? 1 : 0) + (show.billable ? 1 : 0) + (show.appr ? 1 : 0) + 1;
    const body = c.work.rows.map((r, i) => rowHtml(c, r, i, env)).join("");
    const holDates = env.dates.filter((d) => C.holiday(c.uid, d));
    const leaveRow =
      Object.keys(lv).length || holDates.length
        ? '<tr class="t-wk-lv"><td class="t-wk-p t-sticky" colspan="' + left + '">' + T.icon("plane", 14).s + " Time off and holidays</td>" +
          env.dates.map((d) => '<td class="t-wk-c' + (C.holiday(c.uid, d) ? " is-hol" : "") + '" title="' + e(C.holiday(c.uid, d) || (lv[d] ? lv[d].names.join(", ") : "")) + '">' + (C.holiday(c.uid, d) ? '<span class="t-wk-lvl">Holiday</span>' : lv[d] ? '<span class="t-wk-lvl">' + e(T.hm(lv[d].min)) + "</span>" : "") + "</td>").join("") +
          '<td class="t-wk-tot">' + e(T.hmZ(Object.keys(lv).reduce((a, d) => a + lv[d].min, 0))) + '</td><td colspan="' + right + '" class="t-muted t-wk-lvn">From Time Off Manager 365 (approved) and public holidays. Not editable here.</td></tr>'
        : "";
    const caps = W.caps(c.uid);
    const totals =
      '<tr class="t-wk-sum"><td class="t-wk-p t-sticky" colspan="' + left + '">Total :</td>' +
      env.dates.map((d) => '<td class="t-wk-c t-wk-dt" data-dt="' + d + '"></td>').join("") +
      '<td class="t-wk-tot t-wk-gt" data-gt="1"></td><td colspan="' + right + '" class="t-wk-sumn" id="wk-sumn"></td></tr>';
    const exp =
      '<tr class="t-wk-exp"><td class="t-wk-p t-sticky" colspan="' + left + '">Expected :</td>' +
      env.dates.map((d) => '<td class="t-wk-c">' + (C.holiday(c.uid, d) ? "00:00" : e(T.hm(C.dailyTarget(d)))) + "</td>").join("") +
      '<td class="t-wk-tot">' + e(T.hm(C.availableMin(c.uid, c.ws, D.addDays(c.ws, 6)))) + '</td><td colspan="' + right + '" class="t-muted">' + (caps.daily < Infinity ? "Limit " + e(T.hm(caps.daily, true)) + " per day, " + e(T.hm(caps.weekly, true)) + " per week" : "") + "</td></tr>";
    return '<div class="t-wk-scroll" data-keep="wk-grid"><table class="t-wk-tbl" role="grid" aria-label="Weekly timesheet"><thead><tr>' + head + "</tr></thead><tbody>" + body + leaveRow + totals + exp + "</tbody></table></div>";
  };

  /* ---------- live totals (patched in place so typing never loses focus) ---------- */
  const patch = (ov) => {
    const c = W.cur;
    if (!c) return;
    const dates = W.trackDates(c.ws);
    const caps = W.caps(c.uid);
    const lv = W.leaveMap(c.uid, c.ws);
    const adj = (r, d) => (ov && r.id + "|" + d in ov ? ov[r.id + "|" + d] : r.hours[d] || 0);
    let grand = 0;
    c.work.rows.forEach((r) => {
      let rt = 0;
      const keys = Object.keys(r.hours);
      dates.forEach((d) => keys.indexOf(d) === -1 && ov && r.id + "|" + d in ov && keys.push(d));
      keys.forEach((d) => (rt += adj(r, d)));
      grand += rt;
      const el = document.querySelector('[data-rt="' + r.id + '"]');
      if (el) el.textContent = T.hmZ(rt);
    });
    const leaveTot = Object.keys(lv).reduce((a, d) => a + lv[d].min, 0);
    dates.forEach((d) => {
      const tot = c.work.rows.reduce((a, r) => a + adj(r, d), 0) + (lv[d] ? lv[d].min : 0);
      const el = document.querySelector('[data-dt="' + d + '"]');
      if (!el) return;
      const exp = C.holiday(c.uid, d) ? 0 : C.dailyTarget(d);
      el.textContent = T.hmZ(tot);
      el.className = "t-wk-c t-wk-dt " + totalClass(tot, exp, caps.daily);
      el.title = tot > caps.daily ? "Over the daily limit of " + T.hm(caps.daily, true) : exp && tot === exp ? "Matches the expected hours" : "";
    });
    const g = document.querySelector("[data-gt]");
    if (g) {
      g.textContent = T.hmZ(grand + leaveTot);
      g.className = "t-wk-tot t-wk-gt " + (grand + leaveTot > caps.weekly ? "is-over" : "");
    }
    const sn = document.getElementById("wk-sumn");
    if (sn) sn.textContent = leaveTot ? "Includes " + T.hm(leaveTot, true) + " of approved leave" : "";
    const dirty = document.getElementById("wk-dirty");
    if (dirty) dirty.hidden = !W.isDirty();
  };
  const issuesHtml = (c) => {
    if (c.viewOnly) return "";
    const iss = W.issues(c.work);
    if (!iss.length) return "";
    return '<div class="t-note t-note-error" role="alert"><b>' + T.icon("warn", 15).s + " " + T.plural(iss.length, "issue") + " to fix before this timesheet can be submitted</b><ul>" + iss.map((i) => "<li>" + e(i.msg) + "</li>").join("") + "</ul></div>";
  };
  const refreshIssues = () => {
    const box = document.getElementById("wk-issues");
    if (box && W.cur) box.innerHTML = issuesHtml(W.cur);
  };

  /* ---------- navigation ---------- */
  const nav = (ws, uid) => T.go("/home/weekly", Object.assign({ week: ws }, uid && uid !== T.session.uid ? { u: uid } : {}));
  T.act("wk-year", (el) => {
    const c = W.cur;
    const y = Number(el.value);
    const no = Math.min(T.weekInfo(c.ws).no, T.weeksInYear(y));
    nav(T.weekFromYN(y, no), c.uid);
  });
  T.act("wk-weekno", (el) => nav(T.weekFromYN(T.weekInfo(W.cur.ws).year, Number(el.value)), W.cur.uid));
  T.act("wk-prev", () => nav(D.addDays(W.cur.ws, -7), W.cur.uid));
  T.act("wk-next", () => nav(D.addDays(W.cur.ws, 7), W.cur.uid));
  T.act("wk-this", () => nav(T.weekStartOf(T.today()), W.cur.uid));
  T.act("wk-range", (el) =>
    TS.ui.datePicker(el, {
      value: W.cur.ws,
      weekStart: T.weekStartDay(),
      highlightWeek: true,
      onPick: (d) => nav(T.weekStartOf(d), W.cur.uid),
    })
  );
  T.act("wk-logas", (el) => nav(W.cur.ws, el.value));

  /* ---------- cell editing ---------- */
  T.act("wk-in", (el) => {
    const m = T.parseDur(el.value);
    el.classList.toggle("is-bad", m == null);
    if (m == null || m > 1440) return;
    patch({ [el.getAttribute("data-row") + "|" + dateFor(el)]: m });
  });
  T.act("wk-chg", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!c || !row) return;
    const d = dateFor(el);
    const r = W.setCell(c.work, row, d, el.value, c.me);
    if (!r.ok) {
      T.err(r.error);
      el.value = fmt(row.hours[d]);
      el.classList.remove("is-bad");
      patch();
      return;
    }
    el.value = fmt(r.minutes);
    el.classList.remove("is-bad");
    patch();
    refreshIssues();
    autosaveSoon();
  });
  T.act("wk-key", (el, ev) => {
    if (!["Enter", "ArrowDown", "ArrowUp"].includes(ev.key)) return;
    ev.preventDefault();
    const d = dateFor(el);
    const list = Array.prototype.slice.call(document.querySelectorAll('.t-cell[data-date="' + d + '"]:not(:disabled)'));
    const i = list.indexOf(el);
    const next = list[ev.key === "ArrowUp" ? i - 1 : i + 1];
    el.blur();
    if (next) {
      next.focus();
      next.select();
    }
  });
  document.addEventListener("focusin", (ev) => {
    if (ev.target && ev.target.classList && ev.target.classList.contains("t-cell")) ev.target.select();
  });

  /* ---------- row fields (re-render so combos and totals stay in step) ---------- */
  const changed = () => {
    autosaveSoon();
    T.render();
  };
  T.act("wk-proj", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    W.applyProject(row, el.value, c.uid);
    if (W.dupOf(c.work, row)) T.toast("Another row already uses this combination. Choose a different " + T.title("task").toLowerCase() + ", " + T.title("activity").toLowerCase() + " or workplace.", "info");
    T.rt.focusRow = row.id;
    changed();
  });
  T.act("wk-task", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    row.taskId = el.value || null;
    row.taskStatus = null;
    if (row.activityId && !C.activitiesFor(c.uid, row.projectId, row.taskId).some((a) => a.id === row.activityId)) row.activityId = null;
    if (W.dupOf(c.work, row)) T.toast("Another row already uses this combination.", "info");
    changed();
  });
  T.act("wk-act", (el) => {
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    row.activityId = el.value || null;
    if (W.dupOf(W.cur.work, row)) T.toast("Another row already uses this combination.", "info");
    changed();
  });
  T.act("wk-wp", (el) => {
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    row.workplace = el.value;
    if (W.dupOf(W.cur.work, row)) T.toast("Another row already uses this combination.", "info");
    changed();
  });
  T.act("wk-tstat", (el) => {
    const row = rowById(el.getAttribute("data-row"));
    if (row) row.taskStatus = el.value;
    changed();
  });
  T.act("wk-bill", (el) => {
    const row = rowById(el.getAttribute("data-row"));
    if (row) row.billable = el.checked;
    autosaveSoon();
    patch();
  });
  T.act("wk-cf", (el) => {
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    row.custom[el.getAttribute("data-cf")] = el.type === "checkbox" ? el.checked : el.value;
    autosaveSoon();
    patch();
    refreshIssues();
  });
  T.act("wk-add", () => {
    const c = W.cur;
    const row = W.blankRow();
    row.workplace = T.s().settings.features.workplaceOptions[0];
    c.work.rows.push(row);
    T.rt.focusRow = row.id;
    T.render();
  });
  T.act("wk-clone", (el) => {
    const c = W.cur;
    const src = rowById(el.getAttribute("data-row"));
    if (!src) return;
    const row = Object.assign(W.blankRow(), { projectId: src.projectId, workplace: src.workplace, billable: src.billable, custom: T.clone(src.custom) });
    c.work.rows.splice(c.work.rows.indexOf(src) + 1, 0, row);
    T.rt.focusRow = row.id;
    T.ok("Row cloned without its hours. Pick the " + T.title("task").toLowerCase() + " or " + T.title("activity").toLowerCase() + " for the new row.");
    changed();
  });
  T.act("wk-clone-last", () => {
    const c = W.cur;
    const src = c.work.rows.filter((r) => r.projectId).slice(-1)[0];
    if (!src) return T.err("Add a row with a " + T.title("project").toLowerCase() + " first, then clone it.");
    const row = Object.assign(W.blankRow(), { projectId: src.projectId, workplace: src.workplace, billable: src.billable, custom: T.clone(src.custom) });
    c.work.rows.push(row);
    T.rt.focusRow = row.id;
    T.ok("Last row cloned without its hours.");
    changed();
  });
  T.act("wk-del", async (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    const m = T.rowMinutes(row);
    if (m > 0 && !(await U.confirm({ title: "Delete row", message: "Delete this row and its " + T.hm(m, true) + " of time? Save the draft to keep the change.", confirmLabel: "Delete row", danger: true }))) return;
    c.work.rows = c.work.rows.filter((r) => r !== row);
    if (!c.work.rows.length) c.work.rows.push(W.blankRow());
    changed();
  });
  T.act("wk-cancel", async () => {
    const c = W.cur;
    const ts = T.findTs(c.uid, c.ws);
    if (!ts) return;
    if (!(await U.confirm({ title: "Cancel submitted timesheet", message: "Cancel the submission for " + T.weekNoLabel(c.ws) + "? It returns to Draft so you can edit and submit it again. This is only possible while no approver has acted on it.", confirmLabel: "Cancel submission", cancelLabel: "Keep submitted" }))) return;
    const r = W.cancel(ts.id, c.me);
    if (!r.ok) return T.err(r.error);
    W.invalidate();
    T.ok("Submission cancelled. The timesheet is back in Draft.");
    T.render();
  });

  /* ---------- save / submit ---------- */
  let autoTimer = null;
  function autosaveSoon() {
    const c = W.cur;
    if (!c || c.viewOnly || !T.s().settings.features.customization.autosave) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      const cc = W.cur;
      if (!cc || !W.isDirty() || winErrFor(cc)) return;
      W.saveDraft(cc.work, cc.me, true);
      finishTaskStatus(cc.work);
      cc.snap = snap(cc.work);
      cc.savedAt = D.fmt(T.now(), "h:mm A");
      const el = document.getElementById("wk-autosaved");
      if (el) el.textContent = "Autosaved at " + cc.savedAt;
      patch();
    }, 900);
  }
  const finishTaskStatus = (work) =>
    work.rows.forEach((r) => {
      if (r.taskStatus && r.taskId) {
        const t = T.task(r.taskId);
        if (t && t.status !== r.taskStatus) {
          t.status = r.taskStatus;
          T.audit("Task status changed", "Task", t.name + " set to " + r.taskStatus + " from the weekly timesheet");
        }
      }
    });
  function saveDraft(quiet) {
    const c = W.cur;
    if (!c || c.viewOnly) return false;
    const win = winErrFor(c);
    if (win) {
      T.err(win);
      return false;
    }
    const dup = W.issues(c.work).find((i) => /duplicates row/.test(i.msg));
    if (dup) {
      T.err(dup.msg);
      return false;
    }
    clearTimeout(autoTimer);
    const was = T.tsStatus(T.findTs(c.uid, c.ws) || { rows: [], flows: {} });
    W.saveDraft(c.work, c.me);
    finishTaskStatus(c.work);
    W.invalidate();
    if (!quiet) T.ok(was === "Approved" ? "Changes saved. " + T.uname(c.uid) + " was notified that the approved timesheet was edited." : "Timesheet saved as Draft.");
    else T.ok("Draft saved.");
    T.render();
    return true;
  }
  T.act("wk-save", () => saveDraft(false));
  T.act("wk-submit", () => {
    const c = W.cur;
    if (!c || c.viewOnly) return;
    const r = W.submit(c.work, c.me);
    if (!r.ok) {
      T.err(r.errors[0] + (r.errors.length > 1 ? " (+" + (r.errors.length - 1) + " more)" : ""));
      refreshIssues();
      return;
    }
    finishTaskStatus(c.work);
    W.invalidate();
    T.ok(r.status === "Approved" ? "Timesheet submitted and approved automatically." : "Timesheet submitted for approval.");
    T.render();
  });

  /* ---------- cell and row comments ---------- */
  T.act("wk-cmt", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    const d = dateFor(el);
    if (!row) return;
    const ed = !c.viewOnly && W.rowEditable(c.work, row, c.me) && !W.cellState(c.work, row, d).off;
    U.modal({
      title: "Comments - " + D.fmt(d, "dddd, MMM D"),
      size: "sm",
      body: h`<div class="t-fld"><label class="t-lbl">${row.projectId ? T.cpLabel(row.projectId) : "Row"}</label>${U.ta("comment", row.comments[d] || "", { rows: 4, disabled: !ed, a: { maxlength: 250, "aria-label": "Comment" } })}<div class="t-hint">${ed ? "Up to 250 characters. The comment is saved with the timesheet and shown to approvers." : "This comment is read-only."}</div></div>`,
      actions: ed
        ? [
            { label: "Cancel" },
            {
              label: "Save comment",
              primary: true,
              onClick: (hd, v) => {
                const t = String(v.comment || "").trim();
                if (t) row.comments[d] = t;
                else delete row.comments[d];
                changed();
              },
            },
          ]
        : [{ label: "Close" }],
    });
  });
  T.act("wk-note", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    const ed = !c.viewOnly && W.rowEditable(c.work, row, c.me);
    U.modal({
      title: "Row comment",
      size: "sm",
      body: h`<div class="t-fld"><label class="t-lbl">${row.projectId ? T.cpLabel(row.projectId) : "Row"}${row.taskId ? " / " + T.task(row.taskId).name : ""}</label>${U.ta("note", row.note || "", { rows: 4, disabled: !ed, a: { maxlength: 400, "aria-label": "Row comment" } })}<div class="t-hint">One comment for the whole row, visible to approvers.</div></div>`,
      actions: ed
        ? [
            { label: "Cancel" },
            {
              label: "Save comment",
              primary: true,
              onClick: (hd, v) => {
                row.note = String(v.note || "").trim();
                changed();
              },
            },
          ]
        : [{ label: "Close" }],
    });
  });

  /* ---------- attachments ---------- */
  const attHtml = (row, ed) =>
    (row.attachments.length
      ? '<table class="t-tbl t-tbl-s"><thead><tr><th>File name</th><th>Size</th><th>Added</th><th></th></tr></thead><tbody>' +
        row.attachments.map((a, i) => "<tr><td>" + T.icon("file", 14).s + " " + e(a.name) + "</td><td>" + e(T.fileSize(a.size)) + "</td><td>" + e(T.fd(a.at.slice(0, 10))) + '</td><td class="t-td-act">' + U.ib("download", "Download " + a.name, "wk-att-dl", { "data-i": i }).s + (ed ? U.ib("trash", "Remove " + a.name, "wk-att-rm", { "data-i": i }, "danger").s : "") + "</td></tr>").join("") +
        "</tbody></table>"
      : '<div class="t-empty"><div class="t-empty-t">No attachments</div></div>') +
    (ed ? '<div class="t-att-add"><button type="button" class="t-btn t-btn-sec" data-act="wk-att-add">' + T.icon("upload", 15).s + ' Upload file</button><span class="t-hint">Up to ' + ATT_COUNT + " files, 5 MB each: " + ATT_OK.join(", ") + "</span></div>" : "");
  let attCtx = null;
  T.act("wk-att", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    if (!row) return;
    const ed = !c.viewOnly && W.rowEditable(c.work, row, c.me);
    const hd = U.modal({
      title: "Attachments" + (row.projectId ? " - " + T.cpLabel(row.projectId) : ""),
      size: "md",
      body: raw0(attHtml(row, ed)),
      actions: [{ label: "Done", primary: true, onClick: () => changed() }],
    });
    attCtx = { row, ed, hd };
  });
  const raw0 = T.raw;
  const redrawAtt = () => {
    if (attCtx) attCtx.hd.body.innerHTML = attHtml(attCtx.row, attCtx.ed);
  };
  T.act("wk-att-add", async () => {
    const row = attCtx.row;
    const files = await T.pickFile("." + ATT_OK.join(",."), true);
    for (const f of files) {
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      if (!ATT_OK.includes(ext)) {
        T.err(f.name + ": file type ." + ext + " is not allowed.");
        continue;
      }
      if (f.size > ATT_MAX) {
        T.err(f.name + " is " + T.fileSize(f.size) + ". The limit is 5 MB per file.");
        continue;
      }
      if (row.attachments.length >= ATT_COUNT) {
        T.err("A row can have at most " + ATT_COUNT + " attachments.");
        break;
      }
      let data = null;
      if (f.size < 200000) {
        try {
          data = await T.readText(f);
        } catch (er) {
          data = null;
        }
      }
      row.attachments.push({ name: f.name, size: f.size, at: T.now(), data });
    }
    redrawAtt();
  });
  T.act("wk-att-rm", (el) => {
    attCtx.row.attachments.splice(Number(el.getAttribute("data-i")), 1);
    redrawAtt();
  });
  T.act("wk-att-dl", (el) => {
    const a = attCtx.row.attachments[Number(el.getAttribute("data-i"))];
    T.dlText(a.name, a.data != null ? a.data : "Attachment " + a.name + " (" + T.fileSize(a.size) + "). The mock-up does not keep large file contents.");
  });

  /* ---------- audit log ---------- */
  T.act("wk-audit", (el) => {
    const c = W.cur;
    const row = rowById(el.getAttribute("data-row"));
    const ts = T.findTs(c.uid, c.ws);
    if (!row || !ts) return;
    const p = T.project(row.projectId);
    const fl = T.projectFlow(ts, row.projectId);
    const hist = ts.history.slice().sort((a, b) => (a.at < b.at ? 1 : -1));
    const chain = fl && fl.levels.length
      ? '<h3 class="t-sec-t">Approval chain (' + e(fl.workflowName || "Default approver") + ')</h3><table class="t-tbl t-tbl-s"><thead><tr><th>Level</th><th>Approver</th><th>Status</th><th>Decided by</th><th>Date</th><th>Comment</th></tr></thead><tbody>' +
        fl.levels.map((l) => "<tr><td>L" + (l.idx + 1) + " (" + e(l.mode) + ")</td><td>" + e(l.approvers.map((a) => A.approverLabel(a)).join(l.mode === "All" ? " and " : " or ") || "-") + "</td><td>" + (l.skipped ? "Skipped" : T.status(l.status === "Waiting" ? "Draft" : l.status === "Pending" ? "Submitted" : l.status).s) + "</td><td>" + e(l.decisions.map((d) => T.uname(d.by) + (d.onBehalfOf ? " (for " + T.uname(d.onBehalfOf) + ")" : "")).join(", ")) + "</td><td>" + e(l.decisions.length ? T.fd(l.decisions[l.decisions.length - 1].at.slice(0, 10)) : "") + "</td><td>" + e(l.decisions.map((d) => d.comment).filter(Boolean).join(" / ")) + "</td></tr>").join("") +
        "</tbody></table>"
      : "";
    U.panel({
      title: "Audit Log",
      size: "lg",
      body: raw0(
        '<div class="t-al-meta"><div><span class="t-muted">Employee</span><b>' + e(T.uname(ts.userId)) + '</b></div><div><span class="t-muted">Week</span><b>' + e(T.weekNoLabel(ts.weekStart)) + " (" + e(T.weekRange(ts.weekStart)) + ')</b></div><div><span class="t-muted">' + e(T.title("project")) + '</span><b>' + e(p ? T.cpLabel(p.id) : "") + '</b></div><div><span class="t-muted">' + e(T.title("task")) + "</span><b>" + e((T.task(row.taskId) || {}).name || "-") + '</b></div><div><span class="t-muted">Status</span>' + T.status(T.rowStatus(ts, row)).s + "</div></div>" +
          chain +
          '<h3 class="t-sec-t">History</h3>' +
          (hist.length ? '<ol class="t-tl">' + hist.map((x) => '<li class="' + (p && x.detail && x.detail.indexOf(p.name) !== -1 ? "is-hit" : "") + '"><div class="t-tl-h"><b>' + e(x.action) + "</b><span>" + e(T.fdt(x.at)) + '</span></div><div class="t-tl-b">' + e(x.detail || "") + (x.by && x.by !== "system" ? ' <span class="t-muted">by ' + e(T.uname(x.by)) + "</span>" : x.by === "system" ? ' <span class="t-muted">by the system</span>' : "") + "</div></li>").join("") + "</ol>" : '<div class="t-empty"><div class="t-empty-t">No history yet</div></div>')
      ),
      actions: [{ label: "Close", primary: true }],
    });
  });

  /* ---------- templates ---------- */
  T.act("wk-tpl", (el) => {
    W.cur.tpl = el.value;
    T.render();
  });
  const tplPreview = (tpl) =>
    '<p class="t-muted">Read-only preview — ' +
    tpl.rows.length +
    ' row(s), no hours saved.</p><table class="t-tbl t-tbl-s"><thead><tr><th>' +
    e(T.title("client")) +
    " : " +
    e(T.title("project")) +
    "</th><th>" +
    e(T.title("task")) +
    "</th><th>" +
    e(T.title("activity")) +
    "</th><th>Workplace</th><th>Billable</th></tr></thead><tbody>" +
    tpl.rows.map((r) => "<tr><td>" + e(T.cpLabel(r.projectId)) + "</td><td>" + e((T.task(r.taskId) || {}).name || "") + "</td><td>" + e((T.activity(r.activityId) || {}).name || "") + "</td><td>" + e(r.workplace || "") + "</td><td>" + (r.billable ? "Yes" : "No") + "</td></tr>").join("") +
    "</tbody></table>";
  T.act("wk-tpl-prev", () => {
    const c = W.cur;
    const tpl = T.byId(T.s().templates, c.tpl);
    if (!tpl) return;
    U.modal({
      title: "Template Preview - " + tpl.name,
      size: "lg",
      body: raw0(tplPreview(tpl)),
      actions: [
        {
          label: "Delete template",
          danger: true,
          onClick: async () => {
            if (!(await U.confirm({ title: "Delete template", message: 'Delete the template "' + tpl.name + '"? This cannot be undone.', confirmLabel: "Delete", danger: true }))) return;
            T.commit((s) => (s.templates = s.templates.filter((x) => x.id !== tpl.id)));
            c.tpl = "";
            T.ok("Template deleted.");
          },
        },
        { label: "Close" },
        {
          label: "Apply template",
          primary: true,
          onClick: () => applyTemplate(tpl),
        },
      ],
    });
  });
  const applyTemplate = (tpl) => {
    const c = W.cur;
    const r = W.applyRows(c.work, tpl.rows);
    T.ok("Template applied: " + T.plural(r.added, "row") + " added" + (r.skipped ? ", " + r.skipped + " skipped (duplicate or " + T.title("project").toLowerCase() + " not available)" : "") + ".");
    changed();
  };
  T.act("wk-tpl-apply", () => {
    const tpl = T.byId(T.s().templates, W.cur.tpl);
    if (tpl) applyTemplate(tpl);
  });
  T.act("wk-tpl-save", () => {
    const c = W.cur;
    U.modal({
      title: "Save as Template",
      size: "sm",
      body: h`<p class="t-muted">Saves the ${T.titleP("project").toLowerCase()}, ${T.titleP("task").toLowerCase()}, ${T.titleP("activity").toLowerCase()}, workplace and billable settings of this week, without hours.</p>${U.fld("Template name", U.in("name", "", { maxlength: 60, a: { autofocus: true } }), { req: true, err: "name" })}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Save template",
          primary: true,
          onClick: (hd, v) => {
            const name = String(v.name || "").trim();
            if (!name) return U.showErrors(hd.body, { name: "Enter a template name." });
            const r = W.saveTemplate(c.work, name, c.uid);
            if (!r.ok) return U.showErrors(hd.body, { name: r.error });
            c.tpl = (T.s().templates.find((t) => t.userId === c.uid && t.name.toLowerCase() === name.toLowerCase()) || {}).id || "";
            T.ok('Template "' + name + '" saved.');
            T.render();
          },
        },
      ],
    });
  });

  /* ---------- copy previous week ---------- */
  T.act("wk-copy", () => {
    const c = W.cur;
    const prev = T.findTs(c.uid, D.addDays(c.ws, -7));
    U.modal({
      title: "Copy Previous Week",
      size: "sm",
      body: h`<p>Copy the rows of ${T.weekNoLabel(D.addDays(c.ws, -7))} (${T.weekRange(D.addDays(c.ws, -7))}) into this week. Rows that already exist here, or ${T.titleP("project").toLowerCase()} you can no longer log time to, are skipped.</p>${prev ? U.note("Previous week has " + T.plural(prev.rows.filter((r) => r.projectId).length, "row") + " and " + T.hm(T.W.rowTotals(prev).all, true) + " logged.") : U.note("There is no timesheet for the previous week.", "warn")}${U.chk("hours", false, "Also copy the hours")}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Copy rows",
          primary: true,
          onClick: (hd, v) => {
            const r = W.copyPrev(c.work, !!v.hours);
            if (!r.ok) {
              T.err(r.error);
              return false;
            }
            T.ok("Copied " + T.plural(r.added, "row") + (r.skipped ? ", skipped " + r.skipped : "") + ".");
            changed();
          },
        },
      ],
    });
  });

  /* ---------- column chooser ---------- */
  T.act("wk-cols", () => {
    const S = T.s();
    const cu = S.settings.features.customization;
    const adm = P.isAdmin(T.session.uid);
    const locked = cu.columnLayoutAll && !adm;
    const hid = hiddenCols();
    U.modal({
      title: "Choose columns",
      size: "sm",
      body: h`<p class="t-muted">Pick the columns shown in your weekly timesheet. Client : Project, days, Total and Action are always shown.</p>${locked ? U.note("Your administrator applied one column layout to all users.", "info") : ""}<div class="t-chklist">${T.j(colDefs().filter((d) => d.avail).map((d) => U.chk("col", !hid.includes(d.id), d.label, { value: d.id, disabled: locked })))}</div>${adm ? h`<div class="t-fld">${U.chk("applyAll", !!cu.columnLayoutAll, "Apply this layout to all users")}<div class="t-hint">Administrators only. Employees can no longer change their own columns.</div></div>` : ""}`,
      actions: locked
        ? [{ label: "Close" }]
        : [
            { label: "Cancel" },
            {
              label: "Save layout",
              primary: true,
              onClick: (hd, v) => {
                const on = v.col || [];
                const hidden = colDefs().filter((d) => d.avail && !on.includes(d.id)).map((d) => d.id);
                T.commit((s) => {
                  s.ui.columns = s.ui.columns || {};
                  s.ui.columns[T.session.uid] = hidden;
                  if (adm) {
                    s.settings.features.customization.columnLayoutAll = !!v.applyAll;
                    s.ui.columnsAll = v.applyAll ? hidden : null;
                  }
                });
                T.audit("Column layout saved", "Weekly Timesheet", hidden.length ? "Hidden: " + hidden.join(", ") : "All columns shown");
                T.ok(adm && v.applyAll ? "Layout saved and applied to all users." : "Column layout saved.");
              },
            },
          ],
    });
  });

  /* ---------- Outlook calendar sync ---------- */
  const SY = { checked: {}, proj: {}, task: {}, hd: null };
  const tmin = (s) => Number(String(s).slice(0, 2)) * 60 + Number(String(s).slice(3, 5));
  const syncEvents = (c) => T.s().calendarEvents.filter((ev) => ev.userId === c.uid && ev.date >= c.ws && ev.date <= D.addDays(c.ws, 6)).sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1));
  const syncBody = () => {
    const c = W.cur;
    const S = T.s();
    const evs = syncEvents(c);
    const rows = evs.map((ev) => {
      const done = S.syncedEvents[ev.id];
      const dur = tmin(ev.end) - tmin(ev.start);
      const pid = SY.proj[ev.id] || "";
      const tasks = pid ? C.tasksFor(c.uid, pid).map((t) => ({ id: t.id, label: t.name })) : [];
      const dis = !!done;
      return (
        '<tr class="' + (done ? "is-done" : "") + '"><td><input type="checkbox" data-change="sy-chk" data-id="' + e(ev.id) + '" aria-label="Select ' + e(ev.subject) + '"' + (SY.checked[ev.id] ? " checked" : "") + (dis ? " disabled" : "") + " /></td><td><b>" + e(ev.subject) + "</b>" + (done ? '<div class="t-muted">Already synced</div>' : "") + "</td><td>" +
        U.combo("sp_" + ev.id, U.projectItems(C.pickableProjects(c.uid)), pid, { disabled: dis, ph: "Select " + T.title("project"), a: { "data-change": "sy-proj", "data-id": ev.id } }).s + "</td><td>" +
        U.combo("st_" + ev.id, tasks, SY.task[ev.id] || "", { disabled: dis || !pid, ph: "Select " + T.title("task"), a: { "data-change": "sy-task", "data-id": ev.id } }).s +
        "</td><td>" + e(T.fd(ev.date)) + "</td><td>" + e(T.fd(ev.date)) + "</td><td>" + e(ev.start) + "</td><td>" + e(ev.end) + "</td><td>" + e(T.hm(dur, true)) + "</td><td>" + T.person(ev.organizerId, 20).s + '</td><td><span class="t-avs">' + ev.attendeeIds.slice(0, 4).map((u) => T.avatar(u, 22).s).join("") + (ev.attendeeIds.length > 4 ? '<span class="t-muted">+' + (ev.attendeeIds.length - 4) + "</span>" : "") + "</span></td></tr>"
      );
    });
    const n = Object.keys(SY.checked).filter((k) => SY.checked[k]).length;
    return (
      '<p class="t-muted">Meetings from your Outlook calendar for ' + e(T.weekNoLabel(c.ws)) + ". Choose a " + e(T.title("project").toLowerCase()) + (S.settings.features.customization.mandatoryTask ? " and " + e(T.title("task").toLowerCase()) : "") + ' for each meeting you want to log. Synced meetings are added to this timesheet as time with the subject as a comment.</p><div class="t-sy-n" id="sy-n">' + T.plural(n, "event") + " selected</div>" +
      (evs.length ? '<div class="t-gwrap"><table class="t-tbl t-tbl-s t-sy"><thead><tr><th></th><th>Subject</th><th>' + e(T.title("client")) + " : " + e(T.title("project")) + "</th><th>" + e(T.title("task")) + "</th><th>Start Date</th><th>End Date</th><th>Start Time</th><th>End Time</th><th>Duration</th><th>Organizer</th><th>Attendees</th></tr></thead><tbody>" + rows.join("") + "</tbody></table></div>" : '<div class="t-empty"><div class="t-empty-t">No calendar events this week</div></div>') +
      '<div id="sy-err" class="t-note t-note-error" hidden></div>'
    );
  };
  T.act("wk-sync", () => {
    const c = W.cur;
    if (!T.has("calendarSync")) return U.upgradePrompt("calendarSync");
    SY.checked = {};
    SY.proj = {};
    SY.task = {};
    const S = T.s();
    syncEvents(c).forEach((ev) => {
      const prev = S.syncMap && S.syncMap[ev.subject];
      if (prev) {
        SY.proj[ev.id] = prev.projectId;
        SY.task[ev.id] = prev.taskId || "";
      }
    });
    SY.hd = U.modal({
      title: "Sync Calender Events",
      size: "xl",
      body: raw0(syncBody()),
      actions: [
        { label: "Cancel" },
        {
          label: "Sync Event(s)",
          primary: true,
          onClick: () => doSync(),
        },
      ],
    });
  });
  const redrawSync = () => {
    if (SY.hd) SY.hd.body.innerHTML = syncBody();
  };
  T.act("sy-chk", (el) => {
    SY.checked[el.getAttribute("data-id")] = el.checked;
    const n = Object.keys(SY.checked).filter((k) => SY.checked[k]).length;
    const box = document.getElementById("sy-n");
    if (box) box.textContent = T.plural(n, "event") + " selected";
  });
  T.act("sy-proj", (el) => {
    const id = el.getAttribute("data-id");
    SY.proj[id] = el.value;
    SY.task[id] = "";
    redrawSync();
  });
  T.act("sy-task", (el) => {
    SY.task[el.getAttribute("data-id")] = el.value;
  });
  /** Add minutes to the working copy (not the store) with the same rules as a typed cell. */
  const addToWork = (work, uid, d, spec, minutes, viewer, comment) => {
    const probe = { projectId: spec.projectId, taskId: spec.taskId || null, activityId: spec.activityId || null, workplace: spec.workplace || T.s().settings.features.workplaceOptions[0] };
    let row = work.rows.find((r) => r.projectId && T.rowKey(r) === T.rowKey(probe));
    const tmp = row || Object.assign(W.blankRow(), probe);
    const st = W.cellState(work, tmp, d);
    if (st.off) return st.why;
    if (row && !W.rowEditable(work, row, viewer)) return "the row for " + T.cpLabel(spec.projectId) + " is already " + T.rowStatus(work, row).toLowerCase();
    const total = (tmp.hours[d] || 0) + minutes;
    if (total < W.minHours()) return "the minimum time that can be added is " + T.hm(W.minHours(), true);
    const dayTot = work.rows.reduce((a, r) => a + (r.hours[d] || 0), 0) + minutes + C.leaveInfo(uid, d).min;
    if (dayTot > W.caps(uid).daily) return "the daily limit of " + T.hm(W.caps(uid).daily, true) + " would be exceeded";
    if (!row) {
      row = tmp;
      row.billable = !!(T.project(spec.projectId) || {}).billable && T.has("billable") && !T.s().settings.advance.disableBillables;
      work.rows = work.rows.filter((r) => r.projectId || T.rowMinutes(r) > 0);
      work.rows.push(row);
    }
    row.hours[d] = total;
    if (comment) row.comments[d] = row.comments[d] && row.comments[d].indexOf(comment) === -1 ? row.comments[d] + "; " + comment : comment;
    return "";
  };
  function doSync() {
    const c = W.cur;
    const S = T.s();
    const ids = Object.keys(SY.checked).filter((k) => SY.checked[k]);
    const errBox = document.getElementById("sy-err");
    const fail = (m) => {
      if (errBox) {
        errBox.hidden = false;
        errBox.innerHTML = m;
      }
      return false;
    };
    if (!ids.length) return fail("Select at least one event to sync.");
    const mandatory = S.settings.features.customization.mandatoryTask && S.settings.features.fields.tasks;
    const work = T.clone(c.work);
    const errs = [];
    const synced = [];
    const meet = S.activities.find((a) => /meeting/i.test(a.name));
    ids.forEach((id) => {
      const ev = S.calendarEvents.find((x) => x.id === id);
      const pid = SY.proj[id];
      if (!pid) return errs.push("<li>" + e(ev.subject) + ": select a " + e(T.title("project").toLowerCase()) + ".</li>");
      if (mandatory && !SY.task[id]) return errs.push("<li>" + e(ev.subject) + ": select a " + e(T.title("task").toLowerCase()) + ".</li>");
      const aid = meet && C.activitiesFor(c.uid, pid, SY.task[id] || null).some((a) => a.id === meet.id) ? meet.id : null;
      const msg = addToWork(work, c.uid, ev.date, { projectId: pid, taskId: SY.task[id] || null, activityId: aid }, tmin(ev.end) - tmin(ev.start), c.me, ev.subject);
      if (msg) errs.push("<li>" + e(ev.subject) + " (" + e(D.fmt(ev.date, "ddd D MMM")) + "): " + e(msg) + ".</li>");
      else synced.push(ev);
    });
    if (errs.length) return fail("<b>Nothing was synced.</b> Fix these events and try again:<ul>" + errs.join("") + "</ul>");
    c.work.rows = work.rows;
    T.commit((s) => {
      s.syncMap = s.syncMap || {};
      synced.forEach((ev) => {
        s.syncedEvents[ev.id] = { userId: c.uid, date: ev.date, at: T.now() };
        s.syncMap[ev.subject] = { projectId: SY.proj[ev.id], taskId: SY.task[ev.id] || null };
      });
    });
    W.saveDraft(c.work, c.me, true);
    c.work.rows.forEach((r) => (r.__s = 1));
    W.invalidate();
    T.ok("Synced " + T.plural(synced.length, "event") + " into the timesheet and saved the draft.");
    T.render();
    return undefined;
  }

  /* ---------- mark prefill ---------- */
  const applyPrefill = (c) => {
    const pf = T.rt.prefill;
    if (!pf || c.viewOnly) return;
    T.rt.prefill = null;
    if (!C.pickableProjects(c.uid).some((p) => p.id === pf.projectId)) return;
    const row = Object.assign(W.blankRow(), { projectId: pf.projectId, taskId: pf.taskId || null });
    W.applyProject(row, pf.projectId, c.uid);
    row.taskId = pf.taskId || null;
    if (W.dupOf(c.work, row)) return;
    c.work.rows = c.work.rows.filter((r) => r.projectId || T.rowMinutes(r) > 0);
    c.work.rows.push(row);
    T.rt.focusRow = row.id;
  };

  /* ---------- the page ---------- */
  T.def("home/weekly", {
    title: "Weekly Timesheet",
    render: (r) => {
      const env = envFor(r);
      const S = T.s();
      if (!W.canActFor(env.me, env.uid) && !T.visibleUser(env.me, env.uid)) return T.deniedPage("this timesheet", "You can only open your own timesheet, or the timesheets of people you may Log as or approve.");
      const c = ensure(env);
      c.winErr = winErrFor(c);
      applyPrefill(c);
      const cu = S.settings.features.customization;
      const f = S.settings.features;
      const stored = T.findTs(c.uid, c.ws);
      const ts = c.work;
      const stat = T.tsStatus(stored || ts);
      const wi = T.weekInfo(c.ws);
      const years = T.uniq(S.timesheets.map((x) => T.weekInfo(x.weekStart).year).concat([wi.year, wi.year - 1, wi.year + 1, T.weekInfo(T.weekStartOf(T.today())).year])).sort();
      const weeks = [];
      for (let n = 1; n <= T.weeksInYear(wi.year); n++) weeks.push({ value: n, label: T.weekLabel(n) });
      const logUsers = P.logAsUsers(c.me);
      const tpls = W.templatesFor(c.uid);
      const tplSel = T.byId(tpls, c.tpl);
      const locked = !C.isTrackDay(c.ws) && false;
      const lockedDates = W.trackDates(c.ws).filter((d) => C.lockedOn(d));
      const expected = C.availableMin(c.uid, c.ws, D.addDays(c.ws, 6));
      const lv = W.leaveMap(c.uid, c.ws);
      const leaveTot = Object.keys(lv).reduce((a, d) => a + lv[d].min, 0);
      const logged = W.rowTotals(ts).all;
      const notes = [];
      if (c.viewOnly) notes.push(U.note("You are viewing " + T.uname(c.uid) + "'s timesheet in read-only mode.", "info"));
      else if (c.uid !== c.me) notes.push(U.note("You are filling this timesheet on behalf of " + T.uname(c.uid) + " (Log as). Saves and submissions are recorded under both names.", "info"));
      if (c.winErr) notes.push(U.note(c.winErr, "warn"));
      if (lockedDates.length) notes.push(U.note("Time entry is locked for " + T.fd(lockedDates[0]) + (lockedDates.length > 1 ? " to " + T.fd(lockedDates[lockedDates.length - 1]) : "") + " by an administrator (" + (C.lockedOn(lockedDates[0]).reason || "period closed") + ").", "warn"));
      if (stat === "Approved" && P.can(c.me, "editApproved") && !c.viewOnly) notes.push(U.note("This timesheet is approved. As administrator you can still edit it; " + T.uname(c.uid) + " is notified when you save.", "info"));
      Object.keys((stored || { flows: {} }).flows).forEach((pid) => {
        const fl = stored.flows[pid];
        if (fl.status === "Submitted") notes.push(U.note(T.cpLabel(pid) + ": waiting for " + A.waitingOn(fl) + ".", "info"));
        if (fl.status === "Rejected") notes.push(U.note(T.cpLabel(pid) + " was rejected" + (rejectInfo(stored, { projectId: pid }) && rejectInfo(stored, { projectId: pid }).by ? " by " + T.uname(rejectInfo(stored, { projectId: pid }).by) : "") + ": " + (fl.rejectComment || "no comment") + ". Correct the rows below and submit again.", "error"));
      });
      if (!C.pickableProjects(c.uid).length) notes.push(U.note("You are not a member of any active " + T.title("project").toLowerCase() + ". Ask an administrator to add you to one.", "warn"));
      if (!locked && W.leaveMap(c.uid, c.ws) && Object.keys(lv).length) notes.push(U.note("Approved leave in this week is shown on the Time off row: " + T.uniq([].concat.apply([], Object.keys(lv).map((d) => lv[d].names))).join(", ") + ".", "info"));
      const grid = gridHtml(c, env);
      const editableAny = !c.viewOnly && !c.winErr;
      const canSubmit = editableAny && ts.rows.some((x) => x.projectId && W.rowEditable(ts, x, c.me) && T.rowStatus(ts, x) !== "Approved");
      const saveLabel = stat === "Approved" && P.can(c.me, "editApproved") ? "Save changes" : "Draft";
      const sync = T.has("calendarSync") && S.settings.integration.calendarSync;
      return h`<div class="t-page t-wk">${T.homeTabs("weekly")}<div class="t-wkbar"><div class="t-wkbar-g"><label class="t-inl">Year ${U.sel("wk-year", years.map(String), String(wi.year), { cls: "t-sel-s", label: "Year", a: { "data-change": "wk-year" } })}</label><label class="t-inl">Week No ${U.sel("wk-no", weeks, wi.no, { cls: "t-sel-s", label: "Week number", a: { "data-change": "wk-weekno" } })}</label><span class="t-wk-nav"><button type="button" class="t-ib" data-act="wk-prev" title="Previous week" aria-label="Previous week">${T.icon("chevl", 16)}</button><button type="button" class="t-btn t-btn-sec t-wk-range" data-act="wk-range" aria-label="Week range, choose another week">${T.icon("calendar", 15)} ${T.weekRange(c.ws)}</button><button type="button" class="t-ib" data-act="wk-next" title="Next week" aria-label="Next week">${T.icon("chevr", 16)}</button>${c.ws !== T.weekStartOf(T.today()) ? U.btn("This week", "wk-this", { sec: true }) : ""}</span></div><div class="t-wkbar-g">${
        cu.showTemplate && !c.viewOnly
          ? h`<label class="t-inl">Template <select class="t-in t-sel t-sel-s" aria-label="Select Template" data-change="wk-tpl"><option value="">Select Template</option>${T.raw(tpls.map((t) => '<option value="' + e(t.id) + '"' + (t.id === c.tpl ? " selected" : "") + ">" + e(t.name) + "</option>").join(""))}</select></label>${U.ib("eye", "Template Preview", "wk-tpl-prev", tplSel ? null : { disabled: true })}${U.btn("Apply", "wk-tpl-apply", { sec: true, disabled: !tplSel || !editableAny })}`
          : ""
      }${logUsers.length > 1 ? h`<label class="t-inl">Log as <select class="t-in t-sel t-sel-s" aria-label="Log as" data-change="wk-logas">${T.raw(logUsers.map((u) => '<option value="' + e(u.id) + '"' + (u.id === c.uid ? " selected" : "") + ">" + e(u.id === c.me ? u.name + " (me)" : u.name) + "</option>").join(""))}</select></label>` : ""}${sync && !c.viewOnly ? U.ib("sync", "Sync Calender Events", "wk-sync") : ""}${U.ib("columns", "Choose columns", "wk-cols")}</div></div><div class="t-wkstat">${T.status(stat)}<span>${T.hm(logged + leaveTot, true)} logged of ${T.hm(expected, true)} expected</span>${leaveTot ? h`<span class="t-muted">includes ${T.hm(leaveTot, true)} approved leave</span>` : ""}<span class="t-dirty" id="wk-dirty" ${W.isDirty() ? "" : "hidden"}>${T.icon("warn", 13)} Unsaved changes</span><span class="t-muted" id="wk-autosaved">${c.savedAt ? "Autosaved at " + c.savedAt : cu.autosave ? "Autosave is on" : ""}</span></div>${T.j(notes)}${T.raw(grid)}<div id="wk-issues">${T.raw(issuesHtml(c))}</div><div class="t-wk-tools">${
        editableAny
          ? h`${U.btn("+ Add More", "wk-add", { sec: true })}${cu.showCopyPrev ? U.btn("Copy Previous Week", "wk-copy", { sec: true }) : ""}${cu.showClone ? (T.has("clone") ? U.btn("Clone", "wk-clone-last", { sec: true, title: "Clone the last row without its hours" }) : U.btn("Clone", "upgrade", { sec: true, a: { "data-f": "clone" } })) : ""}${cu.showTemplate ? U.btn("Save as Template", "wk-tpl-save", { sec: true }) : ""}<span class="t-sp"></span>${U.btn(saveLabel, "wk-save", { sec: true, icon: "save" })}${U.btn("Submit", "wk-submit", { primary: true, icon: "send", disabled: !canSubmit, title: canSubmit ? "" : "Nothing to submit: every row is already submitted or approved" })}`
          : ""
      }</div></div>`;
    },
    after: () => {
      const c = W.cur;
      if (!c) return;
      patch();
      const tbl = document.querySelector(".t-wk-tbl");
      if (tbl && !tbl._wkKeys) {
        tbl._wkKeys = true;
        tbl.addEventListener("keydown", (ev) => {
          const el = ev.target.closest(".t-cell");
          if (!el || el.disabled) return;
          const cells = Array.from(tbl.querySelectorAll(".t-cell:not([disabled])"));
          const i = cells.indexOf(el);
          if (i < 0) return;
          let n = i;
          if (ev.key === "ArrowRight" || (ev.key === "Tab" && !ev.shiftKey)) n = Math.min(cells.length - 1, i + 1);
          else if (ev.key === "ArrowLeft" || (ev.key === "Tab" && ev.shiftKey)) n = Math.max(0, i - 1);
          else if (ev.key === "ArrowDown") n = Math.min(cells.length - 1, i + 7);
          else if (ev.key === "ArrowUp") n = Math.max(0, i - 7);
          else return;
          ev.preventDefault();
          cells[n].focus();
        });
      }
      if (T.rt.focusRow) {
        const tr = document.querySelector('[data-rowid="' + T.rt.focusRow + '"]');
        const target = tr && tr.querySelector(".t-combo:not([disabled])");
        if (target && !document.querySelector(".ts-backdrop")) target.focus();
        T.rt.focusRow = null;
      }
    },
  });
})();
