/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Home tabs Status, My Task, Task status and Approval.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const h = T.h;
  const U = T.ui;
  const P = T.P;
  const A = T.A;

  /** Which people's timesheets a viewer may see in lists. */
  T.visibleUser = (viewer, uid, pid) => {
    if (viewer === uid) return true;
    const r = P.role(viewer);
    if (r === "Admin" || r === "Project Coordinator") return true;
    if (r === "User" || r === "No access") return false;
    return !pid || P.reportScope(viewer).includes(pid);
  };
  T.openTs = (uid, ws) => T.go("/home/weekly", Object.assign({ week: ws }, uid !== T.session.uid ? { u: uid } : {}));
  T.act("open-ts", (el) => T.openTs(el.getAttribute("data-u"), el.getAttribute("data-w")));

  /* ================= Status ================= */
  const stat = (T.rt.status = { mode: "weekly", year: "" });
  T.def("home/status", {
    title: "Status",
    render: () => {
      const me = T.session.uid;
      const S = T.s();
      const years = T.uniq(S.timesheets.map((t) => T.weekInfo(t.weekStart).year).concat([T.weekInfo(T.weekStartOf(T.today())).year])).sort().reverse();
      if (!stat.year) stat.year = String(T.weekInfo(T.weekStartOf(T.today())).year);
      const multi = P.role(me) !== "User";
      let body;
      if (stat.mode === "weekly") {
        const rows = [];
        S.timesheets.forEach((ts) => {
          if (String(T.weekInfo(ts.weekStart).year) !== stat.year) return;
          const pids = T.uniq(ts.rows.filter((r) => r.projectId).map((r) => r.projectId));
          pids.forEach((pid) => {
            if (!T.visibleUser(me, ts.userId, pid)) return;
            rows.push({ id: ts.id + "|" + pid, ts, pid, status: T.rowStatus(ts, ts.rows.find((r) => r.projectId === pid)), weekNo: T.weekInfo(ts.weekStart).no });
          });
        });
        rows.sort((a, b) => (a.ts.weekStart < b.ts.weekStart ? 1 : a.ts.weekStart > b.ts.weekStart ? -1 : T.cmp(a.ts.userId, b.ts.userId)));
        const cols = [
          { k: "wn", label: "Week No", get: (r) => T.weekNoLabel(r.ts.weekStart), sortVal: (r) => r.weekNo },
          { k: "wk", label: "Week", get: (r) => T.weekRange(r.ts.weekStart), sortVal: (r) => r.ts.weekStart },
        ];
        if (multi) cols.push({ k: "emp", label: "Employee", get: (r) => T.uname(r.ts.userId) });
        cols.push({ k: "cl", label: T.title("client"), get: (r) => (T.client(T.project(r.pid).clientId) || {}).name }, { k: "pr", label: T.title("project"), get: (r) => T.project(r.pid).name }, { k: "st", label: "Status", get: (r) => r.status, html: (r) => T.status(r.status) });
        body = U.grid({ id: "status-w", cols, rows, rowId: (r) => r.id, rowAct: "status-open", empty: "No Data Available" });
      } else {
        const rows = S.daily.filter((d) => d.date.slice(0, 4) === stat.year && T.visibleUser(me, d.userId, d.projectId));
        rows.sort((a, b) => (a.date < b.date ? 1 : -1));
        const cols = [{ k: "d", label: "Date", get: (r) => T.fd(r.date), sortVal: (r) => r.date }];
        if (multi) cols.push({ k: "emp", label: "Employee", get: (r) => T.uname(r.userId) });
        cols.push({ k: "wn", label: "Week No", get: (r) => T.weekNoLabel(T.weekStartOf(r.date)) }, { k: "cl", label: T.title("client"), get: (r) => (T.client(T.project(r.projectId).clientId) || {}).name }, { k: "pr", label: T.title("project"), get: (r) => T.project(r.projectId).name }, { k: "tk", label: T.title("task"), get: (r) => (T.task(r.taskId) || {}).name || "" }, { k: "sp", label: "Spent Time", get: (r) => T.hm(r.entries.reduce((a, e) => a + e.minutes, 0)) }, { k: "st", label: "Status", get: (r) => r.status, html: (r) => T.status(r.status) });
        body = U.grid({ id: "status-d", cols, rows, rowId: (r) => r.id, rowAct: "status-open-d", empty: "No Data Available" });
      }
      return h`<div class="t-page">${T.homeTabs("status")}${U.pageHead("Status", { sub: "Your submission history. Click a row to open the timesheet." })}<div class="t-toolbar"><div class="t-radios">${U.radio("smode", "weekly", stat.mode === "weekly", "Weekly", { a: { "data-change": "status-mode" } })}${U.radio("smode", "daily", stat.mode === "daily", "Daily", { a: { "data-change": "status-mode" } })}</div><label class="t-inl">Year ${U.sel("syear", years.map(String), stat.year, { a: { "data-change": "status-year" }, cls: "t-sel-s", label: "Year" })}</label></div>${body}</div>`;
    },
  });
  T.act("status-mode", (el) => {
    stat.mode = el.value;
    T.render();
  });
  T.act("status-year", (el) => {
    stat.year = el.value;
    T.render();
  });
  T.act("status-open", (el) => {
    const [tsId] = el.getAttribute("data-id").split("|");
    const ts = T.byId(T.s().timesheets, tsId);
    if (ts) T.openTs(ts.userId, ts.weekStart);
  });
  T.act("status-open-d", (el) => {
    const d = T.byId(T.s().daily, el.getAttribute("data-id"));
    if (d) T.go("/home/track", { date: d.date, u: d.userId });
  });

  /* ================= My Task ================= */
  const myTasks = (uid) => {
    const S = T.s();
    return S.tasks.filter((t) => !t.global && t.status !== "Closed" && ((t.assignees && t.assignees.includes(uid)) || ((!t.assignees || !t.assignees.length) && T.project(t.projectId) && T.project(t.projectId).team.some((m) => m.userId === uid))));
  };
  T.def("home/mytask", {
    title: "My Task",
    render: () => {
      const uid = T.session.uid;
      const facts = T.C.facts();
      const tasks = myTasks(uid);
      const rows = tasks.map((t) => ({ t, p: T.project(t.projectId), tracked: T.C.taskTracked(t.id, facts) }));
      const cu = T.s().settings.features.customization;
      const cols = [
        { k: "cl", label: T.title("client"), get: (r) => (T.client(r.p.clientId) || {}).name },
        { k: "pr", label: T.title("project") + " Name", get: (r) => r.p.name },
        { k: "tk", label: T.title("task"), get: (r) => r.t.name },
        { k: "al", label: "Task Allocated Hours", get: (r) => (r.t.allocated ? T.hm(r.t.allocated) : ""), sortVal: (r) => r.t.allocated },
        { k: "tr", label: "Task Tracked Time", get: (r) => T.hm(r.tracked), sortVal: (r) => r.tracked },
        { k: "dl", label: "Task Deadline", get: (r) => (r.t.end ? T.fd(r.t.end) : ""), sortVal: (r) => r.t.end || "9999" },
      ];
      const btn = cu.selfAssign ? (T.has("selfAssign") ? U.btn("+ Self Assign", "self-assign", { primary: true }) : U.btn("+ Self Assign", "upgrade", { sec: true, a: { "data-f": "selfAssign" } })) : "";
      return h`<div class="t-page">${T.homeTabs("mytask")}${U.pageHead("My Task", { sub: "Tasks assigned to you. Click a task to start logging time on it.", actions: btn })}${U.grid({ id: "mytask", cols, rows, rowId: (r) => r.t.id, rowAct: "mytask-open", empty: "No Data Available" })}</div>`;
    },
  });
  T.act("mytask-open", (el) => {
    const t = T.task(el.getAttribute("data-id"));
    T.rt.prefill = { projectId: t.projectId, taskId: t.id };
    T.go("/home/weekly");
  });
  T.act("self-assign", () => {
    const uid = T.session.uid;
    const projects = T.C.pickableProjects(uid);
    const cu = T.s().settings.features.customization;
    if (!projects.length) return T.err("You are not on any project.");
    const hnd = U.panel({
      title: "Self Assign Task",
      body: h`<div class="t-form">${U.fld(T.title("project"), U.combo("projectId", U.projectItems(projects), "", { ph: "Select " + T.title("project") }), { req: true, err: "projectId" })}${U.fld("Task Name", U.in("name"), { req: true, err: "name" })}${U.cols(2, [U.fld("Task Start Date", U.date("start", T.today()), { req: true, err: "start" }), U.fld("Task End Date", U.date("end", ""), { err: "end" })])}${U.fld("Allocated Task Hours", U.in("alloc", "", { ph: "hh:mm" }), { err: "alloc" })}${cu.selfAssignBillable ? U.fld("Billable", U.tog("billable", false)) : ""}</div>`,
      actions: [
        { label: "Cancel" },
        {
          label: "Assign to me",
          primary: true,
          onClick: (hd, v) => {
            const errs = {};
            if (!v.projectId) errs.projectId = "Select a " + T.title("project").toLowerCase() + ".";
            if (!String(v.name || "").trim()) errs.name = "Enter a task name.";
            const st = U.dv(v.start);
            const en = U.dv(v.end);
            if (st.bad || !st.iso) errs.start = "Enter a valid start date.";
            if (en.bad) errs.end = "Enter a valid end date.";
            if (en.iso && st.iso && en.iso < st.iso) errs.end = "End date cannot be before the start date.";
            const al = T.parseDur(v.alloc);
            if (al == null) errs.alloc = "Enter hours as hh:mm.";
            if (Object.keys(errs).length) return U.showErrors(hd.el, errs) && false;
            const p = T.project(v.projectId);
            const S = T.s();
            S.tasks.push({ id: T.id("t"), projectId: p.id, clientId: p.clientId, code: "TSK-" + ("000" + (S.tasks.length + 1)).slice(-4), name: v.name.trim(), status: "Open", start: st.iso, end: en.iso, allocated: al, assignees: [uid], departments: [], memo: "", billable: !!v.billable && p.billable, remark: "Self assigned", disallowExceed: false, global: false, source: "self", custom: {} });
            T.audit("Task self-assigned", "Task", v.name.trim() + " on " + p.name);
            T.save();
            T.ok("Task assigned to you.");
            T.render();
          },
        },
      ],
    });
    void hnd;
  });

  /* ================= Task status ================= */
  T.def("home/taskstatus", {
    title: "Task status",
    render: () => {
      const me = T.session.uid;
      const role = P.role(me);
      const facts = T.C.facts();
      let tasks = T.s().tasks.filter((t) => !t.global);
      if (role === "User") tasks = tasks.filter((t) => (t.assignees || []).includes(me));
      else if (role !== "Admin" && role !== "Project Coordinator") tasks = tasks.filter((t) => P.reportScope(me).includes(t.projectId));
      const rows = tasks.map((t) => ({ t, p: T.project(t.projectId), tracked: T.C.taskTracked(t.id, facts) }));
      const canNotify = ["Admin", "Project Manager", "Program Manager"].includes(role);
      const cols = [
        { k: "cl", label: T.title("client"), get: (r) => (T.client(r.p.clientId) || {}).name },
        { k: "pr", label: T.title("project"), get: (r) => r.p.name },
        { k: "tk", label: T.title("task"), get: (r) => r.t.name },
        { k: "as", label: "Assigned To", get: (r) => ((r.t.assignees || []).length ? r.t.assignees.map(T.uname).join(", ") : "All team members") },
        { k: "sd", label: "Task Start Date", get: (r) => T.fd(r.t.start), sortVal: (r) => r.t.start },
        { k: "ed", label: "Task End Date", get: (r) => T.fd(r.t.end), sortVal: (r) => r.t.end || "9999" },
        { k: "al", label: "Allocated", get: (r) => (r.t.allocated ? T.hm(r.t.allocated) : ""), sortVal: (r) => r.t.allocated },
        { k: "tr", label: "Tracked", get: (r) => T.hm(r.tracked), sortVal: (r) => r.tracked },
        { k: "st", label: "Status", get: (r) => r.t.status, html: (r) => T.status(r.t.status) },
      ];
      return h`<div class="t-page">${T.homeTabs("taskstatus")}${U.pageHead("Task status", { sub: canNotify ? "Nudge people about their tasks with Notify." : "Read-only view of tasks.", actions: U.ib("download", "Export to Excel", "grid-export", { "data-grid": "taskstatus", "data-file": "Task_status" }) })}${U.grid({
        id: "taskstatus",
        cols,
        rows,
        rowId: (r) => r.t.id,
        actions: (r) => (canNotify && r.t.status !== "Closed" ? U.btn("Notify", "task-notify", { sec: true, a: { "data-id": r.t.id } }) : h`<span class="t-muted">-</span>`),
        empty: "No Data Available",
      })}</div>`;
    },
  });
  T.act("task-notify", (el) => {
    const t = T.task(el.getAttribute("data-id"));
    const ppl = (t.assignees && t.assignees.length ? t.assignees : T.project(t.projectId).team.map((m) => m.userId)).filter((u) => u !== T.session.uid);
    U.modal({
      title: "Send notification",
      body: h`<p>Notify ${ppl.map(T.uname).join(", ") || "nobody"} about <b>${t.name}</b>.</p>${U.fld("Message", U.ta("msg", "Please update your time on " + t.name + " and complete it by " + (t.end ? T.fd(t.end) : "the agreed date") + ".", { rows: 4 }), { req: true, err: "msg" })}`,
      actions: [
        { label: "Cancel" },
        {
          label: "Send",
          primary: true,
          onClick: (hd, v) => {
            if (!String(v.msg || "").trim()) return U.showErrors(hd.el, { msg: "Enter a message." }) && false;
            if (!ppl.length) {
              T.err("There is nobody to notify on this task.");
              return;
            }
            T.notify({ key: null, to: ppl, subject: "Task reminder: " + t.name, body: v.msg.trim(), templateName: "Task notification", channel: "Both", refProject: t.projectId });
            T.save();
            T.ok("Notification sent to " + T.plural(ppl.length, "person", "people") + ".");
          },
        },
      ],
    });
  });

  /* ================= Approval ================= */
  const af = (T.rt.appr = { emp: "", year: "", month: "", week: "", pendingOnly: true, open: {} });
  const key = (it) => it.ts.id + "|" + it.projectId;
  const apprRows = () => {
    const me = T.session.uid;
    let items = A.items(me);
    if (af.pendingOnly) items = items.filter((i) => i.flow.status === "Submitted");
    if (af.emp) items = items.filter((i) => i.ts.userId === af.emp);
    if (af.year) items = items.filter((i) => String(T.weekInfo(i.ts.weekStart).year) === af.year);
    if (af.month) items = items.filter((i) => D.addDays(i.ts.weekStart, 3).slice(5, 7) === af.month);
    if (af.week) items = items.filter((i) => String(T.weekInfo(i.ts.weekStart).no) === af.week);
    items.sort((a, b) => (a.ts.weekStart < b.ts.weekStart ? 1 : a.ts.weekStart > b.ts.weekStart ? -1 : T.cmp(T.uname(a.ts.userId), T.uname(b.ts.userId))));
    return items;
  };
  T.apprDetail = (it) => {
    const ts = it.ts;
    const u = T.user(ts.userId);
    const rows = ts.rows.filter((r) => r.projectId === it.projectId && T.rowMinutes(r) > 0);
    const dates = T.weekDates(ts.weekStart);
    const total = rows.reduce((a, r) => a + T.rowMinutes(r), 0);
    const entries = rows.reduce((a, r) => a + Object.keys(r.hours).filter((d) => r.hours[d] > 0).length, 0);
    const k = key(it);
    const fl = it.flow;
    const lv = fl.levels
      .map((l) => {
        const dec = l.decisions.map((d) => (d.action === "Approved" ? "Approved" : "Rejected") + " by " + T.uname(d.by) + (d.onBehalfOf ? " on behalf of " + T.uname(d.onBehalfOf) : d.override ? " (administrator)" : "") + " on " + T.fdt(d.at) + (d.comment ? " - " + d.comment : ""));
        return h`<li class="t-lv t-lv-${l.status.toLowerCase()}"><b>Level ${l.idx + 1}</b> <span class="t-chip t-chip-gray">${l.mode}</span> ${l.status === "Skipped" ? h`<i>Skipped: ${l.reason}</i>` : h`${l.approvers.length ? T.j(l.approvers.map((a) => A.approverLabel(a)), ", ") : "no approver"}`} ${l.status === "Pending" ? T.status("Submitted") : l.status === "Waiting" ? h`<span class="t-muted">waiting</span>` : l.status === "Skipped" ? "" : T.status(l.status)}${dec.length ? h`<ul class="t-lv-d">${T.j(dec.map((d) => h`<li>${d}</li>`))}</ul>` : ""}</li>`;
      })
      .join("");
    void lv;
    const chain = fl.auto ? h`<p class="t-muted">${fl.workflowName}</p>` : h`<ol class="t-lvs">${T.j(fl.levels.map((l) => {
      const dec = l.decisions.map((d) => (d.action === "Approved" ? "Approved" : "Rejected") + " by " + T.uname(d.by) + (d.onBehalfOf ? " on behalf of " + T.uname(d.onBehalfOf) : d.override ? " (administrator)" : "") + " on " + T.fdt(d.at) + (d.comment ? " - " + d.comment : ""));
      return h`<li class="t-lv"><b>Level ${l.idx + 1}</b> <span class="t-chip t-chip-gray">${l.mode}</span> ${l.status === "Skipped" ? h`<i>Skipped: ${l.reason}</i>` : T.j(l.approvers.map((a) => A.approverLabel(a)), ", ")} ${l.status === "Pending" ? T.status("Submitted") : l.status === "Waiting" ? h`<span class="t-muted">waiting</span>` : l.status === "Skipped" ? "" : T.status(l.status)}${dec.length ? h`<ul class="t-lv-d">${T.j(dec.map((d) => h`<li>${d}</li>`))}</ul>` : ""}</li>`;
    }))}</ol>`;
    const actions =
      fl.status === "Submitted" && it.actionable
        ? h`<div class="t-appr-act"><label class="t-lbl" for="cm-${k}">Comments</label><textarea class="t-in t-ta" id="cm-${k}" rows="2" data-cm="${k}" placeholder="Comments (required when rejecting)"></textarea><div class="t-err" data-err="cm-${k}"></div><div class="t-btnrow">${U.btn("Approve", "appr-decide", { cls: "t-btn-ok", a: { "data-ts": ts.id, "data-p": it.projectId, "data-do": "Approved" } })}${U.btn("Reject", "appr-decide", { danger: true, a: { "data-ts": ts.id, "data-p": it.projectId, "data-do": "Rejected" } })}${it.onBehalfOf ? h`<span class="t-muted">Acting for ${T.uname(it.onBehalfOf)} (delegation)</span>` : it.override ? h`<span class="t-muted">Administrator override</span>` : ""}</div></div>`
        : fl.status === "Submitted"
          ? h`<p class="t-muted">Waiting on ${A.waitingOn(fl)}. You can follow this timesheet but not act on it.</p>`
          : "";
    return h`<div class="t-appr"><div class="t-appr-card">${T.avatar(ts.userId, 48)}<div><div class="t-appr-n">${u.name}</div><div class="t-muted">${u.title}</div></div><dl class="t-dl"><dt>Total tracked</dt><dd>${T.hm(total)}</dd><dt>Entries</dt><dd>${entries}</dd><dt>Week</dt><dd>${T.weekNoLabel(ts.weekStart)}, ${T.weekRange(ts.weekStart)}</dd><dt>Submitted</dt><dd>${fl.submittedAt ? T.fdt(fl.submittedAt) : ""}</dd></dl></div><div class="t-gwrap" data-keep="appr-${k}"><table class="t-tbl t-tbl-s"><thead><tr><th>${T.title("task")}</th><th>${T.title("activity")}</th><th>Billable</th>${T.j(dates.map((d) => h`<th class="t-right">${T.dowShort(d)}<br /><small>${D.fmt(d, "DD MMM")}</small></th>`))}<th class="t-right">Total</th></tr></thead><tbody>${T.j(rows.map((r) => h`<tr><td>${(T.task(r.taskId) || {}).name || "-"}</td><td>${(T.activity(r.activityId) || {}).name || "-"}</td><td>${r.billable ? "Yes" : "No"}</td>${T.j(dates.map((d) => h`<td class="t-right" title="${r.comments[d] || ""}">${r.hours[d] ? T.hm(r.hours[d]) : ""}${r.comments[d] ? h`<sup class="t-cm" title="${r.comments[d]}">\u22EE</sup>` : ""}</td>`))}<td class="t-right"><b>${T.hm(T.rowMinutes(r))}</b></td></tr>`))}</tbody></table></div><h4 class="t-h4">Approval chain: ${fl.workflowName}</h4>${chain}${actions}</div>`;
  };
  T.def("home/approval", {
    title: "Approval",
    perm: () => P.nav("approval"),
    render: () => {
      const me = T.session.uid;
      const all = A.items(me);
      const emps = T.uniq(all.map((i) => i.ts.userId));
      const years = T.uniq(all.map((i) => String(T.weekInfo(i.ts.weekStart).year))).sort();
      const rows = apprRows();
      const pending = rows.filter((r) => r.actionable).length;
      const cols = [
        { k: "x", label: "", nosort: true, nosearch: true, get: () => "", html: (r) => U.ib(af.open[key(r)] ? "chevd" : "chevr", af.open[key(r)] ? "Collapse" : "Expand", "appr-open", { "data-id": key(r) }) },
        { k: "wn", label: "Week No", get: (r) => T.weekNoLabel(r.ts.weekStart), sortVal: (r) => r.ts.weekStart },
        { k: "wk", label: "Week", get: (r) => T.weekRange(r.ts.weekStart), sortVal: (r) => r.ts.weekStart },
        { k: "emp", label: "Employee Name", get: (r) => T.uname(r.ts.userId), html: (r) => T.person(r.ts.userId, 22) },
        { k: "pr", label: T.title("project"), get: (r) => T.project(r.projectId).name },
        { k: "st", label: "Status", get: (r) => r.flow.status, html: (r) => h`${T.status(r.flow.status)}${r.flow.status === "Submitted" ? h`<small class="t-wait">${A.waitingOn(r.flow)}</small>` : ""}` },
      ];
      return h`<div class="t-page">${T.homeTabs("approval")}${U.pageHead("Approval", { sub: pending + " timesheet(s) waiting for you" })}<div class="t-filters"><label class="t-inl">Employee ${U.sel("emp", [{ value: "", label: "All Users" }].concat(emps.map((e) => ({ value: e, label: T.uname(e) }))), af.emp, { label: "Employee" })}</label><label class="t-inl">Year ${U.sel("year", [{ value: "", label: "All" }].concat(years.map((y) => ({ value: y, label: y }))), af.year, { label: "Year" })}</label><label class="t-inl">Month ${U.sel("month", [{ value: "", label: "All" }].concat(D.MONTHS.map((m, i) => ({ value: T.pad2(i + 1), label: m }))), af.month, { label: "Month" })}</label><label class="t-inl">Week ${U.sel("week", [{ value: "", label: "All" }].concat(Array.from({ length: 53 }, (_, i) => ({ value: String(i + 1), label: T.weekLabel(i + 1) }))), af.week, { label: "Week" })}</label>${U.btn("Apply", "appr-apply", { primary: true, icon: "filter", title: "Apply filters" })}<span class="t-sp"></span><label class="t-inl">${U.tog("pendingOnly", af.pendingOnly, { label: "Show Approval Pending Timesheets", a: { "data-change": "appr-pending" } })}</label></div><div class="t-toolbar"><button type="button" class="t-btn t-btn-ok" data-act="appr-bulk" id="appr-bulk">Approve selected</button><span class="t-muted" id="appr-selcount"></span></div>${U.grid({ id: "approval", cols, rows, rowId: key, sel: true, detail: T.apprDetail, isOpen: (r) => !!af.open[key(r)], empty: "No Data Available" })}</div>`;
    },
    after: () => syncBulk(),
  });
  const syncBulk = () => {
    const b = document.getElementById("appr-bulk");
    if (!b) return;
    const ids = U.gridSelected("approval");
    b.textContent = "Approve selected" + (ids.length ? " (" + ids.length + ")" : "");
    b.disabled = !ids.length;
  };
  document.addEventListener("t-sel", (e) => e.detail === "approval" && syncBulk());
  T.act("appr-open", (el, e) => {
    e.stopPropagation();
    const k = el.getAttribute("data-id");
    af.open[k] = !af.open[k];
    T.render();
  });
  T.act("appr-apply", (el) => {
    const root = el.closest(".t-filters");
    const v = U.readForm ? U.readForm(root) : TS.ui.readForm(root);
    af.emp = v.emp;
    af.year = v.year;
    af.month = v.month;
    af.week = v.week;
    T.dtState.approval && (T.dtState.approval.page = 0);
    T.render();
  });
  T.act("appr-pending", (el) => {
    af.pendingOnly = el.checked;
    T.render();
  });
  T.act("appr-decide", (el) => {
    const tsId = el.getAttribute("data-ts");
    const pid = el.getAttribute("data-p");
    const doIt = el.getAttribute("data-do");
    const k = tsId + "|" + pid;
    const box = document.querySelector('[data-cm="' + k + '"]');
    const comment = box ? box.value : "";
    const err = document.querySelector('[data-err="cm-' + k + '"]');
    if (doIt === "Rejected" && !comment.trim()) {
      if (err) err.textContent = "A comment is required when rejecting a timesheet.";
      if (box) {
        box.classList.add("is-bad");
        box.focus();
      }
      return;
    }
    const r = A.decide({ tsId, projectId: pid, actor: T.session.uid, action: doIt, comment });
    if (!r.ok) return T.err(r.error);
    T.save();
    T.ok(doIt === "Approved" ? "Timesheet approved." : "Timesheet rejected. " + T.uname(T.byId(T.s().timesheets, tsId).userId) + " was notified with your comment.");
    T.render();
  });
  T.act("appr-bulk", () => {
    const ids = U.gridSelected("approval");
    const items = ids.map((k) => ({ tsId: k.split("|")[0], projectId: k.split("|")[1] }));
    U.confirm({ title: "Approve selected", message: "Approve " + T.plural(items.length, "timesheet") + "? Items you cannot act on are skipped and reported.", confirmLabel: "Approve" }).then((ok) => {
      if (!ok) return;
      const r = A.bulkApprove(items, T.session.uid, "");
      T.save();
      T.dtState.approval.sel = {};
      if (r.errors.length) U.alertBox("Bulk approval finished", r.ok + " approved. Skipped: " + r.errors.join(" | "));
      else T.ok(r.ok + " timesheet(s) approved.");
      T.render();
    });
  });
})();
