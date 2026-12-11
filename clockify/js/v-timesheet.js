/*
 * Clockify mock-up: TIMESHEET page (weekly grid, rows, copy last week, templates, submit for approval).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var flow = CK.flow;

  function ctx() {
    var me = CK.me();
    var q = TS.route.parse().query;
    var uid = q.user && CK.user(q.user) && (q.user === me.id || CK.perm.visibleUserIds(me).indexOf(q.user) !== -1) ? q.user : me.id;
    var wk = q.week ? D.weekStart(q.week, F.weekStart(uid)) : D.weekStart(CK.today(), F.weekStart(uid));
    return { me: me, uid: uid, user: CK.user(uid), wk: wk, days: D.range(wk, D.addDays(wk, 6)) };
  }
  function cellText(min) {
    if (!min) return "";
    return F.durMode() === "decimal" ? (min / 60).toFixed(2) : Math.floor(min / 60) + ":" + CK.pad(min % 60);
  }
  function go(query) {
    var q = Object.assign({}, TS.route.parse().query, query);
    Object.keys(q).forEach(function (k) { if (!q[k]) delete q[k]; });
    TS.route.go("/timesheet", q);
  }

  function rowMinutes(uid, row, date) {
    return TS.sum(A.dayEntries(uid, date).filter(function (e) { return e.projectId === row.projectId && (e.taskId || "") === (row.taskId || "") && e.end && e.type !== "TIMEOFF"; }), function (e) { return Math.round(C.sec(e) / 60); });
  }

  CK.views.timesheet = {
    render: function () {
      var c = ctx();
      var s = CK.S();
      var set = s.ws.settings;
      if (!set.timesheet.enabled) {
        return h`${U.pageHead("Timesheet")}<div class="ck-card ck-pad">${U.empty("list", "Timesheet is turned off", CK.perm.isAdmin(c.me) ? "Turn it on to enter time in a weekly grid. When Timesheet is on, a project is required on every entry." : "Ask a workspace admin to turn on Timesheet.", CK.perm.isAdmin(c.me) ? h`<button class="ck-btn ck-btn-primary" data-act="ts-enable">TURN ON TIMESHEET</button>` : "")}</div>`;
      }
      var rows = A.rowsFor(c.uid, c.wk);
      var editable = c.days.map(function (d) { return C.dateEditState(c.uid, d, c.me); });
      var req = C.requestFor(c.uid, c.wk) || C.requestFor(c.uid, D.addDays(c.wk, 6));
      var apState = A.approvalEnabled() && req ? req.state : "";
      var canSeeOthers = CK.plan.has("addTimeForOthers") && CK.perm.visibleUserIds(c.me).filter(function (id) { return id !== c.me.id; }).length > 0;
      var dayTotals = c.days.map(function (d) { return TS.sum(A.dayEntries(c.uid, d), function (e) { return e.end ? Math.round(C.sec(e) / 60) : 0; }); });
      var off = c.days.map(function (d) { return Math.round(C.timeOffHours(c.uid, d) * 60); });
      var isToday = c.wk === D.weekStart(CK.today(), F.weekStart(c.uid));
      var rowsHtml = rows.map(function (r) {
        var p = r.projectId ? CK.proj(r.projectId) : null;
        var t = r.taskId ? CK.task(r.taskId) : null;
        var cl = p && p.clientId ? CK.client(p.clientId) : null;
        var key = A.rowKey(r.projectId, r.taskId);
        var tot = 0;
        var cells = c.days.map(function (d, i) {
          var m = rowMinutes(c.uid, r, d);
          tot += m;
          var ed = editable[i];
          var wkend = D.isWeekend(d);
          return h`<td class="ck-tscell ${wkend ? "is-wkend" : ""} ${d === CK.today() ? "is-today" : ""} ${ed.ok ? "" : "is-locked"}"><input class="ck-input" data-chg="ts-cell" data-row="${key}" data-date="${d}" data-old="${m}" value="${cellText(m)}" placeholder="00:00" aria-label="${p ? p.name : "No project"} ${F.dayShort(d)}" ${ed.ok ? "" : "disabled"} ${ed.ok ? "" : h`title="${ed.reason}"`}>${ed.ok ? h`<button class="ck-cellmenu" data-act="ts-cellmenu" data-row="${key}" data-date="${d}" aria-label="Cell options" title="Cell options">${CK.icon("dots", 14)}</button>` : ""}</td>`;
        });
        return h`<tr><td class="ck-tsrow"><div class="ck-tsrow-in"><div class="ck-tsrow-t">${p ? h`<span class="ck-dot" style="background:${p.color}"></span><span class="ck-tsproj" style="color:${p.color}">${p.name}</span>` : h`<span class="ck-muted">No project</span>`}${t ? h`<span class="ck-task">: ${t.name}</span>` : ""}${apState === "APPROVED" ? h` <span class="ck-ap ck-ap-ok" title="Approved">${CK.icon("check", 14)}</span>` : apState === "PENDING" ? h` <span class="ck-ap ck-ap-pend" title="Pending approval">${CK.icon("check", 14)}</span>` : ""}</div>${cl ? h`<div class="ck-tsclient">${cl.name}</div>` : ""}</div><button class="ck-iconbtn ck-tsdel" data-act="ts-delrow" data-row="${key}" aria-label="Delete row" title="Delete row" ${editable.every(function (e) { return e.ok; }) ? "" : "disabled"}>${CK.icon("close", 15)}</button></td>${cells}<td class="ck-tstotal">${cellText(tot) || "0:00"}</td></tr>`;
      });
      var offRow = off.some(function (m) { return m > 0; }) ? h`<tr class="ck-tsoff"><td class="ck-tsrow"><div class="ck-tsrow-t"><span class="ck-ptoicon">${CK.icon("timeoff", 16)}</span> <strong>Time off</strong></div></td>${off.map(function (m, i) { return h`<td class="ck-tscell ${D.isWeekend(c.days[i]) ? "is-wkend" : ""}"><div class="ck-offcell">${m ? cellText(m) : ""}</div></td>`; })}<td class="ck-tstotal">${cellText(TS.sum(off, function (x) { return x; }))}</td></tr>` : "";
      var holRow = c.days.some(function (d) { return C.holidayOn(c.uid, d); }) ? h`<tr class="ck-tshol"><td class="ck-tsrow ck-muted">Holidays</td>${c.days.map(function (d) { var hd = C.holidayOn(c.uid, d); return h`<td class="ck-tscell ${D.isWeekend(d) ? "is-wkend" : ""}">${hd ? h`<div class="ck-holcell" title="${hd.name}">${hd.name}</div>` : ""}</td>`; })}<td></td></tr>` : "";
      var weekTotal = TS.sum(dayTotals, function (x) { return x; });
      var banner = "";
      if (req && req.state === "REJECTED") banner = h`<div class="ck-banner ck-banner-err">${CK.icon("warn", 16)}<span><strong>This timesheet was rejected</strong> by ${CK.userName(req.updatedBy)} on ${F.date(D.date(req.updatedAt))}. Note: ${req.note || "(no note)"} Fix your time and submit again.</span></div>`;
      else if (req && req.state === "APPROVED") banner = h`<div class="ck-banner ck-banner-ok">${CK.icon("check", 16)}<span><strong>Approved</strong> by ${CK.userName(req.updatedBy)} on ${F.date(D.date(req.updatedAt))}. The time is locked. Ask an approver to withdraw the approval to change it.</span></div>`;
      else if (req && req.state === "PENDING") banner = h`<div class="ck-banner ck-banner-warn">${CK.icon("check", 16)}<span><strong>Submitted for approval</strong> on ${F.date(D.date(req.submittedAt))}. You can still edit; use Submit changes to notify approvers.</span></div>`;
      var canSubmitFor = c.uid === c.me.id || CK.plan.has("bulkSubmit");
      var submitLabel = req && req.state === "PENDING" ? "SUBMIT CHANGES" : "SUBMIT FOR APPROVAL";
      var templates = s.tsTemplates.filter(function (t) { return t.userId === c.uid; });
      var tplSection = h`<div class="ck-tstpl">
        <div class="ck-tstpl-head">Templates</div>
        ${templates.length ? templates.map(function (t) {
          return h`<div class="ck-tstpl-row"><span class="ck-tstpl-name">${t.name}</span><div class="ck-grow"></div><button class="ck-link" data-act="ts-apply-tpl" data-id="${t.id}">Apply</button><button class="ck-iconbtn" data-act="ts-info-tpl" data-id="${t.id}" aria-label="Template info" title="Template info">${CK.icon("info", 15)}</button><button class="ck-iconbtn" data-act="ts-edit-tpl" data-id="${t.id}" aria-label="Rename template" title="Rename">${CK.icon("edit", 15)}</button><button class="ck-iconbtn" data-act="ts-del-tpl" data-id="${t.id}" aria-label="Delete template" title="Delete">${CK.icon("close", 15)}</button></div>`;
        }) : h`<div class="ck-tstpl-empty ck-muted">No templates yet. Save this week as a template to reuse it later.</div>`}
      </div>`;
      return h`<div class="ck-ts">
        <div class="ck-pagehead"><h1 class="ck-h1">Timesheet${c.uid !== c.me.id ? h` <span class="ck-muted">- ${c.user.name}</span>` : ""}</h1><div class="ck-pagehead-r">
          ${canSeeOthers ? h`<button class="ck-btn" data-act="ts-teammates" aria-haspopup="menu">${CK.icon("team", 16)} ${c.uid === c.me.id ? "Teammates" : c.user.name} ${CK.icon("chevD", 12)}</button>` : ""}
          ${set.timesheet.hideTrackerView ? "" : h`<a class="ck-btn ck-btn-icon" href="#/tracker" aria-label="Switch to the time tracker list view" title="Time tracker list view">${CK.icon("list", 18)}</a>`}
          <div class="ck-range"><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="ts-prev" aria-label="Previous week">${CK.icon("chevL", 14)}</button><button class="ck-btn ck-rangebtn" data-act="ts-pick" aria-haspopup="dialog">${CK.icon("calendar", 15)} ${isToday ? "This week" : F.weekRange(c.wk)} ${CK.icon("chevD", 12)}</button><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="ts-next" aria-label="Next week">${CK.icon("chevR", 14)}</button></div></div></div>
        <div class="ck-page">${banner}</div>
        <div class="ck-card ck-flush ck-tscard" style="margin:0 24px"><div class="ck-tswrap"><table class="ck-tstable"><thead><tr><th class="ck-tshead-l">Projects</th>${c.days.map(function (d, i) { var hd = C.holidayOn(c.uid, d); return h`<th class="ck-tsday ${D.isWeekend(d) ? "is-wkend" : ""} ${d === CK.today() ? "is-today" : ""}"><div>${F.dow[(D.dow(d) + 6) % 7]}, <span class="ck-muted">${D.fmt(d, "MMM D")}</span></div><div class="ck-tsday-t">${cellText(dayTotals[i] + 0) || "0:00"}${hd ? h` <span title="${hd.name}">${CK.icon("flag", 11)}</span>` : ""}</div></th>`; })}<th class="ck-tstotalh">Total</th></tr></thead>
        <tbody>${rowsHtml}${offRow}${holRow}${!rows.length ? h`<tr><td colspan="9" class="ck-tsempty">${U.empty("list", "No rows yet", "Add a row for each project and task you worked on this week, then type your hours into the day cells.")}</td></tr>` : ""}</tbody>
        <tfoot><tr><td class="ck-tsrow"><button class="ck-link" data-act="ts-addrow">+ Add new row</button></td>${dayTotals.map(function (m, i) { return h`<td class="ck-tscell ck-tsfoot ${D.isWeekend(c.days[i]) ? "is-wkend" : ""}">${cellText(m) || "0:00"}</td>`; })}<td class="ck-tstotal ck-tsfoot">${cellText(weekTotal) || "0:00"}</td></tr></tfoot></table></div></div>
        <div class="ck-tsactions"><button class="ck-btn" data-act="ts-addrow">${CK.icon("plus", 14)} Add new row</button><button class="ck-btn" data-act="ts-copy" aria-haspopup="menu">Copy last week ${CK.icon("chevD", 12)}</button><button class="ck-btn" data-act="ts-save-tpl">Save as template</button><div class="ck-grow"></div>${A.approvalEnabled() && canSubmitFor && apState !== "APPROVED" ? h`<button class="ck-btn ck-btn-primary" data-act="ts-submit" ${weekTotal ? "" : "disabled"}>${submitLabel}</button>` : ""}${apState === "PENDING" && c.uid === c.me.id ? h`<button class="ck-btn" data-act="wk-withdraw" data-id="${req.id}">WITHDRAW</button>` : ""}</div>
        <div class="ck-page" style="margin-top:18px">${tplSection}</div></div>`;
    },
  };

  /* ---------------- actions ---------------- */
  CK.act["ts-enable"] = function () {
    CK.commit(function (s) { s.ws.settings.timesheet.enabled = true; });
    U.toast("Timesheet is on. A project is now required on every time entry.");
  };
  CK.act["ts-prev"] = function () { var c = ctx(); go({ week: D.addDays(c.wk, -7) }); };
  CK.act["ts-next"] = function () { var c = ctx(); go({ week: D.addDays(c.wk, 7) }); };
  CK.act["ts-pick"] = function (el) {
    var c = ctx();
    U.pickDate(el, c.wk, function (d) { go({ week: D.weekStart(d, F.weekStart(c.uid)) }); }, { highlightWeek: true });
  };
  CK.act["ts-teammates"] = function (el) {
    var c = ctx();
    var ids = CK.perm.visibleUserIds(c.me).filter(function (id) { var u = CK.user(id); return u && u.status === "ACTIVE"; });
    var items = [{ label: "My timesheet", checked: c.uid === c.me.id, onClick: function () { go({ user: "" }); } }, { divider: true }].concat(ids.filter(function (id) { return id !== c.me.id; }).map(function (id) {
      return { label: CK.userName(id), checked: id === c.uid, onClick: function () { go({ user: id }); } };
    }));
    TS.ui.menu(el, items, { align: "right" });
  };
  CK.chg["ts-cell"] = function (el) {
    var c = ctx();
    var key = el.getAttribute("data-row").split("|");
    var min = CK.parse.cell(el.value);
    if (min == null) {
      U.error("Enter a duration such as 1.5, 1:30 or 1h30.");
      return CK.refresh();
    }
    var r = A.setCell(c.me, c.uid, key[0], key[1], el.getAttribute("data-date"), min);
    if (!r.ok) U.error(r.error);
    CK.refresh();
    var next = document.querySelector('[data-row="' + el.getAttribute("data-row") + '"][data-date="' + el.getAttribute("data-date") + '"]');
    void next;
  };
  CK.act["ts-addrow"] = function (el) {
    var c = ctx();
    var anchor = el;
    var ed = C.dateEditState(c.uid, c.wk, c.me);
    void ed;
    U.projectPicker(anchor, { userId: c.uid, requireProject: true, allowNone: false, requireTask: CK.reqFlags().task, onPick: function (pid, tid) {
      var r = A.addRow(c.uid, c.wk, pid, tid);
      if (!U.check(r)) return;
      CK.refresh();
    } });
  };
  CK.act["ts-delrow"] = function (el) {
    var c = ctx();
    var key = el.getAttribute("data-row").split("|");
    var p = key[0] ? CK.proj(key[0]) : null;
    U.confirmDelete("Delete the row " + (p ? p.name : "No project") + "? All time tracked on this row during this week is deleted too.", "Delete row").then(function (y) {
      if (!y) return;
      var r = A.deleteRow(c.me, c.uid, c.wk, key[0], key[1]);
      if (!U.check(r)) return;
      U.toast("Row deleted", { undo: function () { A.restoreEntries(r.data); A.addRow(c.uid, c.wk, key[0], key[1]); CK.refresh(); } });
      CK.refresh();
    });
  };
  CK.act["ts-copy"] = function (el) {
    var c = ctx();
    function run(mode) {
      var r = A.copyLastWeek(c.me, c.uid, c.wk, mode);
      if (!U.check(r)) return;
      U.toast(r.data.rows + " " + (r.data.rows === 1 ? "row" : "rows") + " copied" + (mode === "time" ? " with " + CK.pluralize(r.data.entries, "entry", "entries") : ""));
      CK.refresh();
    }
    TS.ui.menu(el, [{ label: "Copy activities only", onClick: function () { run("activities"); } }, { label: "Copy activities and time", onClick: function () { run("time"); } }]);
  };
  CK.act["ts-templates"] = function (el) {
    var c = ctx();
    var tpls = CK.S().tsTemplates.filter(function (t) { return t.userId === c.uid; });
    var items = [{ label: "Save as template", onClick: function () { saveTemplate(c); } }];
    if (tpls.length) items.push({ divider: true }, { header: "Apply template" });
    tpls.forEach(function (t) { items.push({ label: t.name, onClick: function () { applyTemplate(c, t); } }); });
    if (tpls.length) items.push({ divider: true }, { header: "Delete template" });
    tpls.forEach(function (t) { items.push({ label: "Delete " + t.name, danger: true, onClick: function () { CK.commit(function (s) { s.tsTemplates = s.tsTemplates.filter(function (x) { return x.id !== t.id; }); }); U.toast("Template deleted"); CK.refresh(); } }); });
    TS.ui.menu(el, items);
  };
  CK.act["ts-save-tpl"] = function () { saveTemplate(ctx()); };
  CK.act["ts-apply-tpl"] = function (el) {
    var c = ctx();
    var t = CK.S().tsTemplates.find(function (x) { return x.id === el.getAttribute("data-id"); });
    if (t) applyTemplate(c, t);
  };
  CK.act["ts-info-tpl"] = function (el) {
    var t = CK.S().tsTemplates.find(function (x) { return x.id === el.getAttribute("data-id"); });
    if (!t) return;
    var cells = (t.cells || []).length;
    U.modal({ title: t.name, size: "sm", body: h`<p class="ck-muted">This template fills ${cells} ${cells === 1 ? "cell" : "cells"} across the week when applied.</p>`, actions: [{ label: "CLOSE", primary: true }] });
  };
  CK.act["ts-edit-tpl"] = function (el) {
    var t = CK.S().tsTemplates.find(function (x) { return x.id === el.getAttribute("data-id"); });
    if (!t) return;
    U.modal({
      title: "Rename template", size: "sm",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="tp-rn">Template name</label><input id="tp-rn" class="ck-input" name="name" maxlength="60" value="${t.name}" autofocus></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
        var name = String(v.name || "").trim();
        if (!name) { U.error("Enter a name."); return false; }
        CK.commit(function () { t.name = name; });
        U.toast("Template renamed");
        CK.refresh();
      } }],
    });
  };
  CK.act["ts-del-tpl"] = function (el) {
    var id = el.getAttribute("data-id");
    U.confirmDelete("Delete this timesheet template?", "Delete template").then(function (y) {
      if (!y) return;
      CK.commit(function (s) { s.tsTemplates = s.tsTemplates.filter(function (x) { return x.id !== id; }); });
      U.toast("Template deleted");
      CK.refresh();
    });
  };
  function saveTemplate(c) {
    U.modal({
      title: "Save as template", size: "sm",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="tp-n">Template name</label><input id="tp-n" class="ck-input" name="name" maxlength="60" autofocus placeholder="e.g. Typical sprint week"></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "tpl-save", onClick: function (hd, v) {
        var r = A.saveTemplate(c.uid, c.wk, v.name);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Template saved");
        CK.refresh();
      } }],
    });
  }
  function applyTemplate(c, t) {
    U.modal({
      title: "Apply template: " + t.name, size: "sm",
      body: h`<div class="ck-form"><p class="ck-muted">If a cell already has time, what should happen?</p>${[["add", "Add to existing time"], ["replace", "Replace existing time"], ["skip", "Skip cells that already have time"]].map(function (o, i) { return h`<label class="ck-check ck-block"><input type="radio" name="conflict" value="${o[0]}" ${i === 0 ? "checked" : ""}><span>${o[1]}</span></label>`; })}<div class="ck-hint">Days in the future are not filled with time.</div></div>`,
      actions: [{ label: "CANCEL" }, { label: "APPLY", primary: true, id: "tpl-apply", onClick: function (hd, v) {
        var r = A.applyTemplate(c.me, c.uid, c.wk, t.id, v.conflict || "add");
        if (!U.check(r, "Template applied: " + (r.ok ? r.data.applied + " cells filled, " + r.data.skipped + " skipped" : ""))) return false;
        CK.refresh();
      } }],
    });
  }
  CK.act["ts-submit"] = function () {
    var c = ctx();
    flow.submit(c.uid, c.wk);
  };
  CK.act["ts-cellmenu"] = function (el) {
    var c = ctx();
    var key = el.getAttribute("data-row").split("|");
    var date = el.getAttribute("data-date");
    function cellEntries() {
      return A.dayEntries(c.uid, date).filter(function (e) { return e.projectId === key[0] && (e.taskId || "") === key[1] && e.end && e.type !== "TIMEOFF"; });
    }
    function need() {
      var list = cellEntries();
      if (!list.length) { U.error("Enter time in the cell first, then add details."); return null; }
      return list;
    }
    TS.ui.menu(el, [
      { label: "Add description", onClick: function () {
        var list = need();
        if (!list) return;
        U.modal({ title: "Description", size: "sm", body: h`<div class="ck-form"><input class="ck-input" name="note" value="${list[0].note}" maxlength="3000" placeholder="What have you worked on?" autofocus></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) {
          var r = A.updateEntry(c.me, list[0].id, { note: v.note });
          if (!r.ok) { U.error(r.error); return false; }
          U.toast("Description saved");
          CK.refresh();
        } }] });
      } },
      { label: "Add tags", onClick: function () {
        var list = need();
        if (!list) return;
        U.tagPicker(el, { selected: list[0].tags || [], onChange: function (ids) { list.forEach(function (e) { A.updateEntry(c.me, e.id, { tags: ids }); }); CK.refresh(); } });
      } },
      { label: "Billable", disabled: !CK.plan.has("billable"), onClick: function () {
        var list = need();
        if (!list) return;
        var nv = !list[0].billable;
        list.forEach(function (e) { A.updateEntry(c.me, e.id, { billable: nv }); });
        U.toast(nv ? "Marked billable" : "Marked non-billable");
        CK.refresh();
      } },
      { label: "Start - End time", onClick: function () {
        var list = need();
        if (!list) return;
        U.entryModal({ entry: list[0] });
      } },
    ], { align: "right" });
  };
})();
