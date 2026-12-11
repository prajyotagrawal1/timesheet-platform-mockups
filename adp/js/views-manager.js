/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: supervisor workflows. Team Dashboard, Exceptions By Employee, Totals Summary approval grid, Group Timecard and
 * Group Edit, Pending Changes, Time Off (requests, calendar, balances), Attendance, Pay Period Close Genie, practitioner Home. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var raw = UI.raw;
  var V = ADP.V;
  var R = ADP.route;
  var views = (ADP.views = ADP.views || {});
  function S() { return ADP.st(); }
  function today() { return TS.clock.today(); }
  function uid() { return S().session.userId; }
  function team() { return E.visibleEmps(uid(), ADP.role()); }
  function selPeriod(q) { var pid = (q && q.period) || V.mgrPeriod; if (!pid || !E.period(pid)) pid = E.curPeriod().id; V.mgrPeriod = pid; return pid; }
  function periodBar(pid, act, extra) {
    var s = S();
    return h`<div class="adp-pp"><button type="button" class="adp-ic-btn" data-act="${act}-pp" data-dir="-1" aria-label="Previous pay period" ${s.periods.indexOf(E.period(pid)) <= 0 ? "disabled" : ""}>${UI.icon("chevron", 14, "flip")}</button>${UI.periodSelect("mper", pid, act + "-per")}<button type="button" class="adp-ic-btn" data-act="${act}-pp" data-dir="1" aria-label="Next pay period" ${s.periods.indexOf(E.period(pid)) >= s.periods.length - 1 ? "disabled" : ""}>${UI.icon("chevron", 14)}</button>${extra || ""}</div>`;
  }
  function wirePeriod(act, path) {
    ADP.onChange(act + "-per", function (el) { V.mgrPeriod = el.value; UI.go(path, { period: el.value }); });
    ADP.on(act + "-pp", function (el) { var s = S(); var i = s.periods.indexOf(E.period(V.mgrPeriod || E.curPeriod().id)) + parseInt(el.getAttribute("data-dir"), 10); if (s.periods[i]) { V.mgrPeriod = s.periods[i].id; UI.go(path, { period: V.mgrPeriod }); } });
  }
  function exceptionsFor(empId, pid, includeMsg) {
    return E.unresolved(E.timecard(empId, pid)).filter(function (e) { return includeMsg || e.severity !== "Message"; });
  }

  /* ---------------- Team Dashboard ---------------- */
  function todoCard(role) {
    var list = ADP.thingsToDo(uid(), role);
    return UI.card("Things To Do", list.length ? h`<ul class="adp-todo">${list.map(function (t) { return h`<li><div><b>${t.title}</b><span class="adp-muted">${t.sub}</span></div>${UI.nav(t.cta, t.link.split("?")[0], t.link.indexOf("?") === -1 ? {} : Object.fromEntries(new URLSearchParams(t.link.split("?")[1])), "adp-btn sm")}</li>`; })}</ul>` : UI.empty("You are all caught up", "No timecards need attention."), null, "adp-tile");
  }
  function exceptionsByEmployee(role, scope) {
    var cur = E.curPeriod();
    var nxt = E.nextPeriod();
    var t = team();
    var curList = t.filter(function (id) { return exceptionsFor(id, cur.id).length; });
    var nxtList = nxt ? t.filter(function (id) { return exceptionsFor(id, nxt.id).length; }) : [];
    return UI.card("Exceptions By Employee", h`<div class="adp-flex">${curList.length ? UI.nav("Employees in Current Pay Period (" + curList.length + ")", "/team/exceptions", { period: cur.id }) : ""}${nxtList.length ? UI.nav("Employees in Next Pay Period (" + nxtList.length + ")", "/team/exceptions", { period: nxt.id }) : ""}</div>${curList.length ? UI.table([{ label: "Employee", render: function (id) { return UI.nav(E.name(id), "/time/individual", { emp: id, period: cur.id }); } }, { label: "Time Pair Exceptions", cls: "r", render: function (id) { return UI.nav(String(exceptionsFor(id, cur.id).length), "/team/exceptions", { emp: id, period: cur.id }); } }, { label: "Errors", cls: "r", render: function (id) { var n = exceptionsFor(id, cur.id).filter(function (e) { return e.severity === "Error"; }).length; return n ? raw('<b class="adp-bad-t">' + n + "</b>") : "0"; } }], curList, { cls: "adp-tbl-sm" }) : UI.empty("No exceptions", "No timecards need attention.")}`, null, "adp-tile");
  }
  views.teamDashboard = function () {
    var per = E.curPeriod();
    var t = team();
    var stats = { total: t.length, empAppr: 0, mgrAppr: 0, signed: 0 };
    t.forEach(function (id) { var st = E.status(id, per.id); if (st.empApproved) stats.empAppr += 1; if (st.mgr === "Approved") stats.mgrAppr += 1; if (st.signedOff) stats.signed += 1; });
    var clockedIn = t.filter(function (id) { return !!E.openPair(id); });
    return h`<div class="adp-page"><h1 class="adp-h1">Team Dashboard</h1><p class="adp-sub">${ADP.me().name}'s team | Pay period ${UI.periodLabel(per)} | Check date ${UI.date(per.checkDate)}</p>
      <div class="adp-grid g4 adp-stats"><div class="adp-card"><div class="adp-card-b adp-stat"><b>${stats.total}</b><span>Employees</span></div></div><div class="adp-card"><div class="adp-card-b adp-stat"><b>${stats.empAppr}</b><span>Employees approved</span></div></div><div class="adp-card"><div class="adp-card-b adp-stat"><b>${stats.mgrAppr}</b><span>Manager approved</span></div></div><div class="adp-card"><div class="adp-card-b adp-stat"><b>${clockedIn.length}</b><span>Clocked in now</span></div></div></div>
      <div class="adp-grid g2">${todoCard("Manager")}${exceptionsByEmployee("Manager")}</div>
      ${UI.card("Who is working", clockedIn.length ? UI.table([{ label: "Employee", render: function (id) { return E.name(id); } }, { label: "Since", render: function (id) { return UI.time(E.openPair(id).inAt); } }, { label: "Source", render: function (id) { return E.openPair(id).source; } }, { label: "Location stamp", render: function (id) { var g = E.openPair(id).geo; return g ? g.name : ""; } }], clockedIn, { cls: "adp-tbl-sm" }) : UI.empty("Nobody on your team is clocked in right now"), null, "adp-tile")}
    </div>`;
  };
  R("/team/dashboard", { title: "Team Dashboard", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Team Dashboard"], render: function () { return views.teamDashboard(); } });

  /* ---------------- Practitioner Home ---------------- */
  views.practHome = function () {
    var s = S();
    var per = E.curPeriod();
    var cyc = A.cycleFor(per.id);
    var daysLeft = D.diffDays(today(), per.end);
    return h`<div class="adp-page"><h1 class="adp-h1">Practitioner Home</h1><p class="adp-sub">${ADP.me().name} | ${s.company.name}</p>
      ${per.status === "Open" && daysLeft <= 1 ? UI.callout("warn", h`<b>Pay period ends ${daysLeft <= 0 ? "today" : "tomorrow"}.</b> The end-of-period reminder was sent to practitioners. Start Prepare for Payroll when timecards are approved.`) : ""}
      <div class="adp-grid g3">
        <a class="adp-bigtile" href="#/prepare" data-nav>${UI.icon("doc", 34)}<b>Prepare for Payroll</b><span>${per.status === "Open" ? "Check timecards, create the payroll export" : "Pay cycle " + per.status}</span></a>
        <a class="adp-bigtile" href="#/time/cycles" data-nav>${UI.icon("calendar", 34)}<b>Pay Cycles</b><span>${UI.periodLabel(per)}: ${per.status}</span></a>
        <a class="adp-bigtile" href="#/time/reconciliation" data-nav>${UI.icon("dollar", 34)}<b>Projected Payroll and Reconciliation</b><span>Compare to the exported batch</span></a>
      </div>
      <div class="adp-grid g2">${todoCard("Practitioner")}${UI.card("Pay cycle status", h`${UI.kv([["Pay period", UI.periodLabel(per)], ["Status", UI.status(per.status)], ["Check date", UI.date(per.checkDate)], ["Payroll cycle", cyc ? cyc.step : "Not started"], ["Next pay period", E.nextPeriod() ? UI.periodLabel(E.nextPeriod()) : ""]])}<div class="adp-tile-f">${UI.nav("Open Prepare for Payroll", "/prepare", {}, "adp-btn sm primary")}${UI.nav("Run payroll (guided)", "/process/run", {}, "adp-btn sm")}</div>`, null, "adp-tile")}</div>
      ${UI.card("Company timecard status", (function () {
        var all = E.visibleEmps(uid(), "Practitioner");
        var c = { appr: 0, empOnly: 0, none: 0, exc: 0 };
        all.forEach(function (id) { var st = E.status(id, per.id); if (st.mgr === "Approved" || st.mgr === "Not required") c.appr += 1; else if (st.empApproved) c.empOnly += 1; else c.none += 1; c.exc += exceptionsFor(id, per.id).length; });
        return h`<div class="adp-grid g4"><div class="adp-stat"><b>${all.length}</b><span>Employees</span></div><div class="adp-stat"><b>${c.appr}</b><span>Ready for payroll</span></div><div class="adp-stat"><b>${c.empOnly}</b><span>Waiting for manager</span></div><div class="adp-stat"><b>${c.exc}</b><span>Open exceptions</span></div></div>`;
      })(), null, "adp-tile")}
    </div>`;
  };

  /* ---------------- Exceptions By Employee ---------------- */
  function schedLabel(e) {
    var per = E.periodOf(e.date);
    var tc = per ? E.timecard(e.empId, per.id) : null;
    var d = tc ? tc.dayMap[e.date] : null;
    return d && d.sched ? D.fmtTime(d.sched[0].start) + " - " + D.fmtTime(d.sched[d.sched.length - 1].end) : "";
  }
  R("/team/exceptions", {
    title: "Exceptions By Employee", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Exceptions By Employee"],
    help: "Choose a solution for each exception, then Submit. Note is permanent. Use Schedule replaces the punch with the scheduled time.",
    render: function (q) {
      var pid = selPeriod(q);
      var cur = E.curPeriod();
      var nxt = E.nextPeriod();
      var t = team();
      var showMsg = !!V.exMsg;
      var list = t.filter(function (id) { return exceptionsFor(id, pid, showMsg).length; });
      var emp = q.emp && list.indexOf(q.emp) !== -1 ? q.emp : V.exEmp && list.indexOf(V.exEmp) !== -1 ? V.exEmp : list[0];
      V.exEmp = emp;
      var items = emp ? exceptionsFor(emp, pid, showMsg) : [];
      return h`<div class="adp-page"><h1 class="adp-h1">Exceptions By Employee</h1>
        <div class="adp-toolbar"><span class="adp-radio" role="radiogroup" aria-label="Pay period"><label><input type="radio" name="expd" value="${cur.id}" ${pid === cur.id ? raw("checked") : ""} data-chg="x-period" /> Current Pay Period</label>${nxt ? h`<label><input type="radio" name="expd" value="${nxt.id}" ${pid === nxt.id ? raw("checked") : ""} data-chg="x-period" /> Next Pay Period</label>` : ""}</span><span class="sp"></span><label class="adp-chk"><input type="checkbox" data-chg="x-msg" ${showMsg ? raw("checked") : ""} /> Show Message-level exceptions</label></div>
        ${list.length ? h`<div class="adp-grid g12"><div class="adp-sidemenu"><h3>Employees with exceptions</h3>${list.map(function (id) { var n = exceptionsFor(id, pid, showMsg).length; return h`<a href="#/team/exceptions?emp=${id}&period=${pid}" data-nav class="${id === emp ? "on" : ""}">${E.name(id)} <span class="adp-count">${n}</span></a>`; })}</div>
        <div>${UI.card("Timecard for Employee with Exceptions: " + E.name(emp), h`${exceptionForm(items)}<div class="adp-tile-f">${UI.btn("Submit", "x-submit", { cls: "primary", id: "btn-submit-ex" })}${UI.nav("Open timecard", "/time/individual", { emp: emp, period: pid }, "adp-btn")}<span class="adp-hint">Errors block payroll. Warnings and messages do not.</span></div>`)}</div></div>` : UI.empty("You are all caught up", "No timecards need attention in this pay period.")}
      </div>`;
    },
  });
  function exceptionForm(items) {
    var sevTone = { Error: "red", Warning: "amber", Message: "blue" };
    return h`<div class="adp-tbl-wrap"><table class="adp-tbl"><thead><tr><th>Date</th><th>Exception</th><th>Severity</th><th>Description</th><th>Solution</th></tr></thead><tbody>${items.map(function (e) {
      var sl = schedLabel(e);
      var canUse = e.canSchedule && ["Overtime Worked", "Excess Hours", "Missed Meal Break", "Meal Attestation: Not Taken"].indexOf(e.type) === -1 && e.type !== "Unscheduled Shift" && e.type !== "Missed Shift";
      var opts = [{ value: "", label: "Select a solution" }, { value: "Note", label: "Note" }, { value: "Approve", label: "Approve" }].concat([{ value: "Use Schedule", label: "Use Schedule" + (sl ? " (" + sl + ")" : "") }]);
      return h`<tr><td>${UI.dayLabel(e.date)}</td><td><b>${e.type}</b></td><td>${UI.badge(e.severity, sevTone[e.severity])}</td><td>${e.desc}</td><td><select class="adp-sel" data-sol="${e.key}" aria-label="Solution for ${e.type} on ${e.date}">${opts.map(function (o) { return h`<option value="${o.value}" ${o.value === "Use Schedule" && !canUse ? raw("disabled") : ""} ${o.value === "Note" && e.severity === "Error" ? raw("disabled") : ""} ${o.value === "Approve" && e.severity === "Error" ? raw("disabled") : ""}>${o.label}${o.value === "Use Schedule" && !canUse ? " (not available)" : ""}</option>`; })}</select></td></tr>`;
    })}</tbody></table></div>`;
  }
  ADP.onChange("x-period", function (el) { V.mgrPeriod = el.value; UI.go("/team/exceptions", { period: el.value }); });
  ADP.onChange("x-msg", function (el) { V.exMsg = el.checked; ADP.render(); });
  ADP.on("x-submit", function () {
    var sels = TS.$$("select[data-sol]").filter(function (x) { return x.value; });
    if (!sels.length) { UI.flash({ ok: false, error: "Choose a solution for at least one exception, then Submit." }); return; }
    var go = function () {
      var okN = 0;
      var errs = [];
      sels.forEach(function (x) { var r = A.resolveException(x.getAttribute("data-sol"), x.value); if (r.ok) okN += 1; else errs.push(r.error); });
      if (errs.length) UI.flash({ ok: false, error: okN + " applied. " + errs.length + " failed: " + errs[0] });
      else UI.flash({ ok: true, message: okN + " exception" + (okN > 1 ? "s" : "") + " resolved. Reprocessing may create new exceptions." });
      ADP.render();
    };
    if (sels.some(function (x) { return x.value === "Note"; })) UI.confirm({ title: "Note is permanent", message: "Noting an exception marks it as reviewed and removes it from your list. It cannot be undone.", confirmLabel: "Submit" }).then(function (y) { if (y) go(); });
    else go();
  });

  /* ---------------- Totals Summary (approval grid) ---------------- */
  function csvOf(rows) { return rows; }
  R("/team/totals", {
    title: "Totals Summary", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Totals Summary"],
    help: "Select employees and approve their timecards. Approvals follow the order employee first, then manager.",
    render: function (q) {
      var pid = selPeriod(q);
      var per = E.period(pid);
      var t = team();
      var f = V.tsFilter || "all";
      var qs = (V.tsSearch || "").toLowerCase();
      var sel = V.tsSel || (V.tsSel = {});
      var rows = t.map(function (id) { return { id: id, st: E.status(id, pid), tc: E.timecard(id, pid), p: E.person(id) }; }).filter(function (r) {
        if (qs && r.p.name.toLowerCase().indexOf(qs) === -1) return false;
        if (f === "needs") return r.st.mgrRequired && r.st.mgr !== "Approved";
        if (f === "approved") return r.st.mgr === "Approved";
        if (f === "exc") return exceptionsFor(r.id, pid).length > 0;
        return true;
      });
      var nSel = rows.filter(function (r) { return sel[r.id]; }).length;
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Totals Summary</h1>${periodBar(pid, "ts")}</div>
        ${UI.callout("info", "Employees approve first, then you approve. If an employee has not approved, use Approve on behalf. After approval you can Sign Off.")}
        <div class="adp-filters"><label class="adp-field"><span class="adp-lbl">Find employee</span><input class="adp-in" type="search" name="tsq" value="${V.tsSearch || ""}" data-fk="tsq" data-enter="ts-find" placeholder="Name" /></label><label class="adp-field"><span class="adp-lbl">Show</span><select class="adp-sel" name="tsf" data-chg="ts-filter" aria-label="Show">${UI.opts([{ value: "all", label: "All employees" }, { value: "needs", label: "Needs manager approval" }, { value: "approved", label: "Manager approved" }, { value: "exc", label: "Has exceptions" }], f)}</select></label>${UI.btn("Find", "ts-find")}</div>
        <div class="adp-toolbar">${UI.btn("Approve selected", "ts-approve", { cls: "primary", disabled: !nSel })}${UI.btn("Approve on behalf of employee", "ts-approve-bh", { disabled: !nSel })}${UI.btn("Remove approval", "ts-unapprove", { disabled: !nSel })}${UI.btn("Remove all manager approvals", "ts-unapprove-all")}${UI.btn("Sign Off selected", "ts-signoff", { disabled: !nSel })}${UI.btn("Remove Sign-Off", "ts-unsignoff", { disabled: !nSel })}<span class="sp"></span>${UI.btn("Export CSV", "ts-export", { icon: "download" })}${UI.btn("Print", "ts-print", { icon: "print" })}</div>
        <div class="adp-card flush"><div class="adp-tbl-wrap"><table class="adp-tbl" aria-label="Totals Summary"><thead><tr><th><input type="checkbox" data-chg="ts-all" aria-label="Select all" ${nSel === rows.length && rows.length ? raw("checked") : ""} /></th><th>Employee</th><th>Employee approval</th><th>Manager approval</th><th>WFM status</th><th>Sign-off</th><th class="r">Exceptions</th><th class="r">Regular</th><th class="r">OT</th><th class="r">DT</th><th class="r">Other</th><th class="r">Total</th><th>Approved by</th></tr></thead><tbody>${rows.length ? rows.map(function (r) {
          var tot = r.tc.total;
          var other = tot.paid - tot.reg - tot.ot - tot.dt;
          var ex = exceptionsFor(r.id, pid);
          var errs = ex.filter(function (e) { return e.severity === "Error"; }).length;
          return h`<tr><td><input type="checkbox" data-chg="ts-sel" data-id="${r.id}" aria-label="Select ${r.p.name}" ${sel[r.id] ? raw("checked") : ""} /></td><td>${UI.nav(r.p.name, "/time/individual", { emp: r.id, period: pid })}</td><td>${r.st.empRequired ? (r.st.empApproved ? h`<span class="adp-ok">${UI.icon("check", 14)} ${UI.stamp(r.st.empApproved.at)}${r.st.empApproved.onBehalf ? " (on behalf)" : ""}</span>` : UI.badge("Not approved", "amber")) : UI.badge("Not required", "gray")}</td><td>${r.st.mgrRequired ? UI.badge(r.st.partial ? "Partial" : r.st.mgr, r.st.mgr === "Approved" ? "green" : r.st.partial ? "blue" : "amber") : UI.badge("Not required", "gray")}</td><td>${UI.status(r.st.wfm)}</td><td>${r.st.signedOff ? UI.badge("Signed off", "purple") : ""}</td><td class="r">${ex.length ? h`${UI.nav(String(ex.length), "/time/individual", { emp: r.id, period: pid })}${errs ? h` <span class="adp-bad-t" title="${errs} error(s) block payroll">${UI.icon("warn", 13)}</span>` : ""}` : "0"}</td><td class="r adp-num">${UI.hm(tot.reg)}</td><td class="r adp-num">${UI.hmBlank(tot.ot)}</td><td class="r adp-num">${UI.hmBlank(tot.dt)}</td><td class="r adp-num">${UI.hmBlank(other)}</td><td class="r adp-num"><b>${UI.hm(tot.paid)}</b></td><td>${r.st.approvers.map(E.name).join(", ")}</td></tr>`;
        }) : h`<tr><td colspan="13">${UI.empty("No matching employees")}</td></tr>`}</tbody><tfoot><tr class="tot"><td colspan="7">Total (${rows.length} employees)</td><td class="r">${UI.hm(TS.sum(rows, function (r) { return r.tc.total.reg; }))}</td><td class="r">${UI.hm(TS.sum(rows, function (r) { return r.tc.total.ot; }))}</td><td class="r">${UI.hm(TS.sum(rows, function (r) { return r.tc.total.dt; }))}</td><td class="r"></td><td class="r">${UI.hm(TS.sum(rows, function (r) { return r.tc.total.paid; }))}</td><td></td></tr></tfoot></table></div></div></div>`;
    },
  });
  wirePeriod("ts", "/team/totals");
  ADP.onChange("ts-filter", function (el) { V.tsFilter = el.value; ADP.render(); });
  ADP.on("ts-find", function () { var i = TS.$('input[name="tsq"]'); V.tsSearch = i ? i.value.trim() : ""; ADP.render(); });
  ADP.onChange("ts-sel", function (el) { V.tsSel = V.tsSel || {}; V.tsSel[el.getAttribute("data-id")] = el.checked; ADP.render(); });
  ADP.onChange("ts-all", function (el) { V.tsSel = V.tsSel || {}; TS.$$("input[data-chg='ts-sel']").forEach(function (c) { V.tsSel[c.getAttribute("data-id")] = el.checked; }); ADP.render(); });
  function selected() { return Object.keys(V.tsSel || {}).filter(function (k) { return V.tsSel[k]; }); }
  function bulkResult(title, results) {
    var bad = results.filter(function (r) { return !r.res.ok; });
    var good = results.length - bad.length;
    if (!bad.length) { UI.flash({ ok: true, message: title + ": " + good + " timecard" + (good === 1 ? "" : "s") + " done." }); ADP.render(); return; }
    ADP.render();
    UI.modal({ title: title + ": " + good + " succeeded, " + bad.length + " failed", size: "lg", body: h`${UI.table([{ label: "Employee", render: function (r) { return E.name(r.id); } }, { label: "Result", render: function (r) { return r.res.ok ? UI.badge("Done", "green") : UI.badge("Failed", "red"); } }, { label: "Details", render: function (r) { return r.res.ok ? "" : r.res.error; } }], results, { cls: "adp-tbl-sm" })}`, actions: [{ label: "Close", primary: true }] });
  }
  ADP.on("ts-approve", function () { var pid = V.mgrPeriod; bulkResult("Approve", selected().map(function (id) { return { id: id, res: A.mgrApprove(id, pid, { type: "timecard" }, {}) }; })); });
  ADP.on("ts-approve-bh", function () {
    var pid = V.mgrPeriod;
    UI.confirm({ title: "Approve on behalf of employees", message: "Approve the selected employees' timecards on their behalf, then approve as manager? Use this only for absent employees.", confirmLabel: "Approve on behalf" }).then(function (y) { if (y) bulkResult("Approve on behalf", selected().map(function (id) { return { id: id, res: A.mgrApprove(id, pid, { type: "timecard" }, { onBehalf: true }) }; })); });
  });
  ADP.on("ts-unapprove", function () { var pid = V.mgrPeriod; bulkResult("Remove approval", selected().map(function (id) { return { id: id, res: A.mgrRemoveApproval(id, pid, { type: "timecard" }) }; })); });
  ADP.on("ts-unapprove-all", function () {
    var pid = V.mgrPeriod;
    UI.confirm({ title: "Remove all manager approvals", message: "Remove manager approval from every timecard of your team in this pay period?", confirmLabel: "YES, REMOVE ALL", danger: true }).then(function (y) { if (y) bulkResult("Remove all approvals", team().map(function (id) { return { id: id, res: A.mgrRemoveApproval(id, pid, { type: "timecard" }) }; })); });
  });
  ADP.on("ts-signoff", function () {
    var pid = V.mgrPeriod;
    var ids = selected();
    var r = A.signOff(ids, pid);
    if (r.ok) { UI.flash(r); ADP.render(); }
    else UI.modal({ title: "Sign Off blocked", size: "md", body: h`${UI.callout("err", "Sign Off was not applied to any timecard. Fix the following first:")}<ul>${(r.list || [r.error]).map(function (x) { return h`<li>${x}</li>`; })}</ul>`, actions: [{ label: "Close", primary: true }] });
  });
  ADP.on("ts-unsignoff", function () { UI.flash(A.removeSignOff(selected(), V.mgrPeriod)); ADP.render(); });
  ADP.on("ts-export", function () {
    var pid = V.mgrPeriod;
    var rows = team().map(function (id) { var st = E.status(id, pid); var tc = E.timecard(id, pid); var p = E.person(id); return [p.empNo, p.name, st.empRequired ? (st.empApproved ? "Approved" : "Not approved") : "Not required", st.mgr, st.signedOff ? "Yes" : "No", TS.dur.dec(tc.total.reg), TS.dur.dec(tc.total.ot), TS.dur.dec(tc.total.dt), TS.dur.dec(tc.total.paid)]; });
    TS.download("adp-totals-summary-" + pid.replace("PP-", "") + ".csv", TS.csv(rows, ["Employee ID", "Name", "Employee approval", "Manager approval", "Signed off", "Regular hours", "OT hours", "DT hours", "Total hours"]));
    UI.flash({ ok: true, message: "Totals Summary exported." });
  });
  ADP.on("ts-print", function () { TS.print(); });

  /* ---------------- Group Timecard and Group Edit ---------------- */
  R("/team/group", {
    title: "Group Timecard", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Group Timecard"],
    help: "Review several employees side by side. Labor view shows department and job; the green check means the pair is processed.",
    render: function (q) {
      var pid = selPeriod(q);
      var per = E.period(pid);
      var t = team();
      var sel = V.gSel = V.gSel || {};
      if (!Object.keys(sel).length) t.forEach(function (id) { sel[id] = true; });
      var ids = t.filter(function (id) { return sel[id]; });
      var view = V.gView || "hours";
      var weeks = D.range(per.start, per.end);
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Group Timecard</h1>${periodBar(pid, "gt")}</div>
        <div class="adp-card"><div class="adp-card-b"><b>Employees</b> ${t.map(function (id) { return h`<label class="adp-chk"><input type="checkbox" data-chg="gt-sel" data-id="${id}" ${sel[id] ? raw("checked") : ""} /> ${E.name(id)}</label>`; })}</div></div>
        <div class="adp-toolbar">${UI.tabs([{ id: "hours", label: "Hours" }, { id: "labor", label: "Labor" }], view, "gt-view")}<span class="sp"></span>${UI.btn("Group Edit", "gt-edit", { cls: "primary", disabled: !ids.length })}${UI.btn("Print", "ts-print", { icon: "print" })}</div>
        <div class="adp-card flush"><div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm adp-gt" aria-label="Group timecard"><thead><tr><th>Employee</th>${weeks.map(function (d) { return h`<th class="c${D.isWeekend(d) ? " we" : ""}">${D.fmt(d, "dd")}<br />${D.fmt(d, "D")}</th>`; })}<th class="r">Total</th></tr></thead><tbody>${ids.map(function (id) {
          var tc = E.timecard(id, pid);
          return h`<tr><td>${UI.nav(E.name(id), "/time/individual", { emp: id, period: pid })}</td>${tc.days.map(function (d) {
            if (view === "hours") return h`<td class="c adp-num${D.isWeekend(d.date) ? " we" : ""}">${d.paid ? UI.hm(d.paid) : ""}</td>`;
            var rs = d.rows.filter(function (r) { return r.pair; });
            return h`<td class="c adp-small${D.isWeekend(d.date) ? " we" : ""}">${rs.length ? rs.map(function (r) { return h`<div title="${E.dept(r.pair.dept)} / ${E.job(r.pair.job)} / ${E.loc(r.pair.loc)}">${r.pair.dept}/${r.pair.loc}${r.open ? "" : h` <span class="adp-ok" title="Processed" aria-label="Processed">${UI.icon("check", 11)}</span>`}</div>`; }) : ""}</td>`;
          })}<td class="r adp-num"><b>${UI.hm(tc.total.paid)}</b></td></tr>`;
        })}</tbody></table></div></div>
        ${V.groupResult ? UI.card("Group Edit results", h`${UI.table([{ label: "Employee", render: function (r) { return E.name(r.id); } }, { label: "Result", render: function (r) { return r.ok ? UI.badge("Applied", "green") : UI.badge("Failed", "red"); } }, { label: "", render: function (r) { return r.ok ? "" : UI.link("Details", "gt-detail", { id: r.id }); } }], V.groupResult.rows, { cls: "adp-tbl-sm" })}`, UI.btn("Clear", "gt-clear", { cls: "sm" })) : ""}
      </div>`;
    },
  });
  wirePeriod("gt", "/team/group");
  ADP.onChange("gt-sel", function (el) { V.gSel[el.getAttribute("data-id")] = el.checked; ADP.render(); });
  ADP.on("gt-view", function (el) { V.gView = el.getAttribute("data-tab"); ADP.render(); });
  ADP.on("gt-clear", function () { V.groupResult = null; ADP.render(); });
  ADP.on("gt-detail", function (el) { var r = V.groupResult.rows.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0]; UI.modal({ title: "Group Edit: " + E.name(r.id), body: h`${UI.callout("err", r.error)}${(r.errors || []).length ? h`<ul>${r.errors.map(function (e) { return h`<li>${e.field}: ${e.msg}</li>`; })}</ul>` : ""}`, actions: [{ label: "Close", primary: true }] }); });
  ADP.on("gt-edit", function () {
    var s = S();
    var pid = V.mgrPeriod;
    var per = E.period(pid);
    var ids = team().filter(function (id) { return V.gSel[id]; });
    UI.formModal({
      title: "Group Edit (" + ids.length + " employees)", saveLabel: "Apply to all",
      body: h`<p class="adp-muted">Adds the same entry to every selected employee's timecard. Each employee is validated separately.</p><div class="adp-form">${UI.field("Date", UI.input("date", today() >= per.start && today() <= per.end ? today() : per.start, { type: "date" }))}${UI.field("Pay code", UI.select("code", s.payCodes.filter(function (c) { return c.active && !c.worked && c.type !== "units" && c.mgrEnter; }).map(function (c) { return { value: c.code, label: c.code + " " + c.name }; }).concat([{ value: "REG", label: "REG Regular (hours)" }]), "PTO"))}${UI.field("Hours", UI.input("hours", "8"))}${UI.field("Edit reason", UI.select("reason", s.editReasons.filter(function (r) { return r.active; }).map(function (r) { return { value: r.id, label: r.name }; }), ADP.me().defaultEditReason || s.defaultEditReason))}</div>`,
      save: function (v) {
        var mins = TS.dur.parse(v.hours) || Math.round((parseFloat(v.hours) || 0) * 60);
        if (!(mins > 0)) return { ok: false, error: "Enter hours greater than zero.", errors: { hours: "Enter hours greater than zero." } };
        var rows = ids.map(function (id) {
          var p = E.person(id);
          var r = A.saveTimecard(id, pid, { rows: [{ id: "new1", date: v.date, inT: "", outT: "", outType: "", payCode: v.code, minutes: mins, dept: p.deptCode, job: p.jobId, loc: p.locId, rateMod: "", shiftOvr: "", note: "Group edit", reason: v.reason }] }, { calculate: true });
          return { id: id, ok: r.ok, error: r.ok ? "" : r.error, errors: r.errors || [] };
        });
        V.groupResult = { rows: rows };
        var bad = rows.filter(function (r) { return !r.ok; }).length;
        return { ok: true, message: "Group Edit applied to " + (rows.length - bad) + " of " + rows.length + " employees." + (bad ? " Open Details on the failures." : "") };
      },
    });
  });

  /* ---------------- Pending Changes ---------------- */
  R("/team/pending", {
    title: "Pending Changes", roles: ["Manager", "Practitioner"], cap: "pending.approve", crumb: ["My Team", "Time & Attendance", "Pending Changes"],
    render: function () {
      var s = S();
      var t = team();
      var list = s.pendingChanges.filter(function (c) { return t.indexOf(c.empId) !== -1; });
      var pend = list.filter(function (c) { return c.status === "Pending"; });
      var done = list.filter(function (c) { return c.status !== "Pending"; });
      var cols = function (act) {
        return [{ label: "Employee", render: function (c) { return E.name(c.empId); } }, { label: "Date", render: function (c) { return UI.dayLabel(c.date); } }, { label: "Request", render: function (c) { return c.kind + ": " + (c.proposed.inT ? "In " + D.fmtTime(c.proposed.inT) + " " : "") + (c.proposed.outT ? "Out " + D.fmtTime(c.proposed.outT) : ""); } }, { label: "Reason", render: function (c) { return E.reason(c.reason); } }, { label: "Employee note", key: "note" }, { label: "Requested", render: function (c) { return UI.stamp(c.requestedAt); } }].concat(act ? [{ label: "", render: function (c) { return h`${UI.btn("Approve", "pc-ok", { cls: "sm primary", data: { id: c.id } })} ${UI.btn("Deny", "pc-no", { cls: "sm", data: { id: c.id } })}`; } }] : [{ label: "Status", render: function (c) { return UI.status(c.status); } }, { label: "Decided by", render: function (c) { return c.decidedBy ? E.name(c.decidedBy) + ", " + UI.stamp(c.decidedAt) + (c.comment ? ". " + c.comment : "") : ""; } }]);
      };
      return h`<div class="adp-page"><h1 class="adp-h1">Pending Changes</h1><p class="adp-sub">Timecard corrections your employees asked for. Approving applies the change and clears approvals.</p>${UI.card("Waiting for your decision (" + pend.length + ")", pend.length ? UI.table(cols(true), pend) : UI.empty("Nothing pending", "No correction requests are waiting."))}${UI.card("Decided", UI.table(cols(false), done, { emptyTitle: "No decided requests yet" }))}</div>`;
    },
  });
  ADP.on("pc-ok", function (el) {
    var id = el.getAttribute("data-id");
    UI.formModal({ title: "Approve correction", saveLabel: "Approve and apply", body: h`<div class="adp-form">${UI.field("Comment (optional)", UI.textarea("comment", "", { rows: 2 }))}</div>`, save: function (v) { return A.decidePending(id, true, v.comment); } });
  });
  ADP.on("pc-no", function (el) {
    var id = el.getAttribute("data-id");
    UI.formModal({ title: "Deny correction", saveLabel: "Deny", body: h`<div class="adp-form">${UI.field("Reason for denying (required)", UI.textarea("comment", "", { rows: 2 }))}</div>`, save: function (v) { if (!String(v.comment).trim()) return { ok: false, error: "Enter a reason so the employee knows why.", errors: { comment: "A reason is required." } }; return A.decidePending(id, false, v.comment); } });
  });

  /* ---------------- Time Off (manager) ---------------- */
  R("/team/timeoff", {
    title: "Time Off", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Time Off"],
    render: function (q) {
      var s = S();
      var t = team();
      var tab = q.tab || V.mtoTab || "requests";
      var reqs = s.timeOffReq.filter(function (r) { return t.indexOf(r.empId) !== -1; });
      var f = V.mtoF || "Pending";
      var list = reqs.filter(function (r) { return f === "All" || r.status === f; });
      var body;
      if (tab === "requests") {
        body = h`<div class="adp-filter"><span>Show</span> ${["Pending", "Approved", "Denied", "Cancelled", "All"].map(function (x) { return UI.btn(x, "mto-f", { cls: "sm" + (x === f ? " primary" : ""), data: { f: x } }); })}</div>${UI.card("", UI.table([{ label: "Employee", render: function (r) { return E.name(r.empId); } }, { label: "Dates", render: function (r) { return D.fmt(r.from, "ddd MMM D") + (r.to !== r.from ? " - " + D.fmt(r.to, "ddd MMM D") : ""); } }, { label: "Type", render: function (r) { return E.code(r.payCode).name; } }, { label: "Hours", cls: "r", render: function (r) { return (E.reqDates(r).length * r.hoursPerDay).toFixed(2); } }, { label: "Available balance", cls: "r", render: function (r) { var pol = r.policyId ? E.policy(r.policyId) : null; return pol ? E.balance(r.empId, pol.id, r.to).available.toFixed(2) : "n/a"; } }, { label: "Comment", key: "note" }, { label: "Status", render: function (r) { return h`${UI.status(r.status)}${r.partial ? h` ${UI.badge(r.partial.accepted ? "Partial (accepted)" : "Partial (awaiting employee)", "amber")}` : ""}${r.negative ? h` ${UI.badge("Negative balance", "red")}` : ""}`; } }, { label: "Timecard", render: function (r) { return r.status === "Approved" ? (r.postNote ? raw('<span class="adp-muted adp-small">' + TS.esc(r.postNote) + "</span>") : r.postedDates.length ? "Posted " + r.postedDates.length + " day(s)" : "Posts when period is open") : ""; } }, { label: "", render: function (r) { return r.status === "Pending" ? h`${UI.btn("Approve", "mto-ok", { cls: "sm primary", data: { id: r.id } })} ${UI.btn("Deny", "mto-no", { cls: "sm", data: { id: r.id } })}` : r.status === "Approved" ? UI.btn("Cancel", "mto-cancel", { cls: "sm", data: { id: r.id } }) : ""; } }], list, { emptyTitle: "No " + f.toLowerCase() + " requests", emptyText: "Requests from your team appear here." }))}`;
      } else if (tab === "calendar") body = calendarTab(t, reqs);
      else body = UI.card("Team balances", h`${t.map(function (id) { return h`<h3>${E.name(id)}</h3>${ADP.balanceTable(id, true)}`; })}`);
      return h`<div class="adp-page"><h1 class="adp-h1">Time Off</h1>${UI.tabs([{ id: "requests", label: "Requests", count: reqs.filter(function (r) { return r.status === "Pending"; }).length }, { id: "calendar", label: "Team Calendar" }, { id: "balances", label: "Balances" }], tab, "mto-tab")}${body}</div>`;
    },
  });
  function calendarTab(t, reqs) {
    var start = V.mtoFrom || D.weekStart(today(), 0);
    var days = D.range(start, D.addDays(start, 27));
    return h`<div class="adp-toolbar">${UI.btn("Previous 4 weeks", "mto-cal", { cls: "sm", data: { dir: "-28" } })}${UI.btn("Today", "mto-cal", { cls: "sm", data: { dir: "0" } })}${UI.btn("Next 4 weeks", "mto-cal", { cls: "sm", data: { dir: "28" } })}<span class="adp-muted">${D.fmt(start, "MMM D")} - ${D.fmt(days[days.length - 1], "MMM D, YYYY")}</span></div>
      <div class="adp-card flush"><div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm adp-gt" aria-label="Team time off calendar"><thead><tr><th>Employee</th>${days.map(function (d) { return h`<th class="c${D.isWeekend(d) ? " we" : ""}${d === today() ? " today" : ""}">${D.fmt(d, "dd")}<br />${D.fmt(d, "D")}</th>`; })}</tr></thead><tbody>${t.map(function (id) { return h`<tr><td>${E.name(id)}</td>${days.map(function (d) { var r = reqs.filter(function (x) { return x.empId === id && x.from <= d && x.to >= d && (x.status === "Approved" || x.status === "Pending") && E.reqDates(x).indexOf(d) !== -1; })[0]; var hol = S().holidays.filter(function (x) { return x.date === d; })[0]; return h`<td class="c${D.isWeekend(d) ? " we" : ""}${r ? " cal-" + r.status.toLowerCase() : ""}${hol ? " cal-hol" : ""}" ${r ? raw('title="' + TS.esc(E.code(r.payCode).name + ", " + r.status) + '"') : hol ? raw('title="' + TS.esc(hol.name) + '"') : ""}>${r ? r.payCode.slice(0, 1) : hol ? "H" : ""}</td>`; })}</tr>`; })}</tbody></table></div></div><p class="adp-hint"><span class="adp-sw cal-approved"></span> Approved <span class="adp-sw cal-pending"></span> Pending <span class="adp-sw cal-hol"></span> Holiday</p>`;
  }
  ADP.on("mto-tab", function (el) { V.mtoTab = el.getAttribute("data-tab"); UI.go("/team/timeoff", { tab: V.mtoTab }); });
  ADP.on("mto-f", function (el) { V.mtoF = el.getAttribute("data-f"); ADP.render(); });
  ADP.on("mto-cal", function (el) { var d = parseInt(el.getAttribute("data-dir"), 10); V.mtoFrom = d === 0 ? D.weekStart(today(), 0) : D.addDays(V.mtoFrom || D.weekStart(today(), 0), d); ADP.render(); });
  ADP.on("mto-cancel", function (el) { var id = el.getAttribute("data-id"); UI.confirm({ title: "Cancel approved request", message: "Cancel this approved time off? Hours already posted to open timecards are removed.", confirmLabel: "YES, CANCEL THIS" }).then(function (y) { if (y) { UI.flash(A.cancelRequest(id)); ADP.render(); } }); });
  ADP.on("mto-ok", function (el) {
    var s = S();
    var r = TS.byId(s.timeOffReq, el.getAttribute("data-id"));
    var days = D.range(r.from, r.to).filter(function (d) { return !D.isWeekend(d) && !s.holidays.some(function (h2) { return h2.date === d; }); });
    var pol = r.policyId ? E.policy(r.policyId) : null;
    var bal = pol ? E.balance(r.empId, pol.id, r.to) : null;
    UI.formModal({
      title: "Approve time off: " + E.name(r.empId), saveLabel: "Approve",
      body: h`<p>${E.code(r.payCode).name}, ${days.length} day(s) at ${r.hoursPerDay} hours. ${bal ? "Available balance through " + D.fmt(r.to, "MMM D") + ": " + bal.available.toFixed(2) + " hours." : ""}</p>${r.negative ? UI.callout("warn", "This request exceeds the available balance and was flagged for administrator review.") : ""}<fieldset class="adp-fieldset"><legend>Days to approve (clear a day for a partial approval)</legend>${days.map(function (d) { return h`<label class="adp-chk"><input type="checkbox" name="d_${d}" checked /> ${D.fmt(d, "ddd MMM D")}</label>`; })}</fieldset><div class="adp-form">${UI.field("Comment (optional)", UI.textarea("comment", "", { rows: 2 }))}</div>`,
      save: function (v) {
        var picked = days.filter(function (d) { return !!v["d_" + d]; });
        return A.decideRequest(r.id, "Approve", { dates: picked, comment: v.comment });
      },
    });
  });
  ADP.on("mto-no", function (el) {
    var id = el.getAttribute("data-id");
    UI.formModal({ title: "Deny time off", saveLabel: "Deny request", body: h`<div class="adp-form">${UI.field("Reason (required)", UI.textarea("comment", "", { rows: 2 }))}</div>`, save: function (v) { if (!String(v.comment).trim()) return { ok: false, error: "Enter a reason for denying the request.", errors: { comment: "A reason is required." } }; return A.decideRequest(id, "Deny", { comment: v.comment }); } });
  });

  /* ---------------- Attendance (manager) ---------------- */
  R("/team/attendance", {
    title: "Attendance", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Attendance"],
    render: function (q) {
      var s = S();
      var t = team();
      var tab = V.matTab || "notes";
      var only = q.emp || "";
      var ids = only && t.indexOf(only) !== -1 ? [only] : t;
      var notes = s.attendance.notes.filter(function (n) { return ids.indexOf(n.empId) !== -1; });
      var unread = notes.filter(function (n) { return !n.read; }).length;
      var rowsAll = [];
      ids.forEach(function (id) { var a = ADP.att(id); a.rows.forEach(function (r) { rowsAll.push(Object.assign({ empId: id, level: a.level }, r)); }); });
      var actions = s.attendance.actions.filter(function (a) { return ids.indexOf(a.empId) !== -1; });
      var body;
      if (tab === "notes") body = UI.card("", UI.table([{ label: "Status", render: function (n) { return n.read ? UI.badge("Read", "gray") : UI.badge("Unread", "red"); } }, { label: "Employee", render: function (n) { return E.name(n.empId); } }, { label: "Type", key: "type" }, { label: "Date", render: function (n) { return UI.date(n.date); } }, { label: "Expected", key: "expected" }, { label: "Reason", key: "reason" }, { label: "Confirmation", key: "conf" }, { label: "", render: function (n) { return UI.btn(n.read ? "Mark unread" : "Mark read", "mat-read", { cls: "sm", data: { id: n.id, r: n.read ? "0" : "1" } }); } }], notes, { emptyTitle: "No attendance notifications", emptyText: "Late Arrival and Absence reports from your employees appear here." }));
      else if (tab === "exc") body = UI.card("", UI.table([{ label: "Employee", render: function (r) { return E.name(r.empId); } }, { label: "Date", render: function (r) { return UI.date(r.date); } }, { label: "Tracking code", key: "code" }, { label: "Points", cls: "r", render: function (r) { return r.points.toFixed(2); } }, { label: "Occurrence", cls: "r", key: "occ" }, { label: "Infraction level", key: "level" }, { label: "Excused", render: function (r) { return r.excused ? "Excused by " + E.name(r.excused.by) : "No"; } }, { label: "", render: function (r) { return r.excused ? UI.btn("Remove excuse", "mat-excuse", { cls: "sm", data: { key: r.key, on: "0" } }) : UI.btn("Excuse", "mat-excuse", { cls: "sm", data: { key: r.key, on: "1" } }); } }], rowsAll, { emptyTitle: "No attendance exceptions", emptyText: "Late In, Early Out and Missed Shift exceptions with a tracking code appear here." }));
      else body = h`<div class="adp-toolbar">${UI.btn("Record corrective action", "mat-action", { cls: "primary" })}</div>${UI.card("", UI.table([{ label: "Employee", render: function (a) { return E.name(a.empId); } }, { label: "Level", key: "level" }, { label: "Note", key: "note" }, { label: "By", render: function (a) { return E.name(a.by); } }, { label: "Recorded", render: function (a) { return UI.stamp(a.at); } }], actions, { emptyTitle: "No corrective actions recorded" }))}`;
      return h`<div class="adp-page"><h1 class="adp-h1">Attendance</h1>${only ? UI.callout("info", h`Showing ${E.name(only)} only. ${UI.nav("Show the whole team", "/team/attendance")}`) : ""}${UI.tabs([{ id: "notes", label: "Notifications", count: unread || null }, { id: "exc", label: "Attendance Exceptions" }, { id: "act", label: "Corrective Actions" }], tab, "mat-tab")}${body}</div>`;
    },
  });
  ADP.on("mat-tab", function (el) { V.matTab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.on("mat-read", function (el) { UI.flash(A.markAttRead(el.getAttribute("data-id"), el.getAttribute("data-r") === "1")); ADP.render(); });
  ADP.on("mat-excuse", function (el) {
    var key = el.getAttribute("data-key");
    if (el.getAttribute("data-on") === "0") { UI.flash(A.attExcuse(key, false)); ADP.render(); return; }
    UI.formModal({ title: "Excuse exception", saveLabel: "Excuse", body: h`<div class="adp-form">${UI.field("Note (optional)", UI.textarea("note", "", { rows: 2 }))}</div>`, save: function (v) { return Object.assign(A.attExcuse(key, true, v.note), { message: "Exception excused. It no longer counts toward the infraction level." }); } });
  });
  ADP.on("mat-action", function () {
    var s = S();
    var t = team();
    var prog = s.attendance.programs[0];
    UI.formModal({ title: "Record corrective action", saveLabel: "Record", body: h`<div class="adp-form">${UI.field("Employee", UI.select("emp", t.map(function (id) { return { value: id, label: E.name(id) }; }), t[0]))}${UI.field("Action", UI.select("level", [{ value: "", label: "Select an action" }].concat(prog.levels.map(function (l) { return { value: l.name, label: l.name }; })), ""))}${UI.field("Note (required)", UI.textarea("note", "", { rows: 2 }))}</div>`, save: function (v) { var r = A.attAction(v.emp, v.level, v.note); if (!r.ok) r.errors = { level: !v.level ? "Choose an action." : undefined, note: !String(v.note).trim() ? "Enter a note." : undefined }; return r; } });
  });

  /* ---------------- Pay Period Close Genie ---------------- */
  R("/time/close", {
    title: "Pay Period Close", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Pay Period Close"],
    help: "Work down the list: resolve exceptions, get manager approval, then sign off so payroll can be prepared.",
    render: function (q) {
      var pid = selPeriod(q);
      var per = E.period(pid);
      var t = team();
      var rows = t.map(function (id) { var st = E.status(id, pid); return { id: id, st: st, ex: exceptionsFor(id, pid) }; });
      var allAppr = rows.every(function (r) { return !r.st.mgrRequired || r.st.mgr === "Approved"; });
      var noErr = rows.every(function (r) { return !r.st.errors; });
      var allSigned = rows.every(function (r) { return r.st.signedOff; });
      var step = function (n, title, done, text, btn) { return h`<div class="adp-step ${done ? "done" : ""}"><span class="n">${done ? UI.icon("check", 15) : n}</span><div class="b"><b>${title}</b><div class="adp-muted">${text}</div></div>${btn || ""}</div>`; };
      return h`<div class="adp-page"><div class="adp-ph"><h1 class="adp-h1">Pay Period Close</h1>${periodBar(pid, "pc")}</div>
        ${UI.card("Close checklist", h`${step(1, "Resolve exceptions", noErr && rows.every(function (r) { return !r.ex.length; }), noErr ? "No errors block payroll." : "Missed punches must be corrected.", UI.nav("Exceptions By Employee", "/team/exceptions", { period: pid }, "adp-btn sm"))}${step(2, "Manager approval", allAppr, "Every timecard needs your approval after the employee approves.", UI.nav("Totals Summary", "/team/totals", { period: pid }, "adp-btn sm"))}${step(3, "Sign off", allSigned, "Sign off prevents further edits. It requires approval.", UI.btn("Sign off all approved", "pcl-signoff", { cls: "sm primary", disabled: !allAppr || !noErr || allSigned || per.status === "Closed" }))}`)}
        <div class="adp-card flush"><div class="adp-tbl-wrap"><table class="adp-tbl"><thead><tr><th>Employee</th><th>Manager Approval</th><th>Employee approval</th><th class="r">Errors</th><th class="r">Warnings</th><th>Sign-off</th><th class="r">Total</th></tr></thead><tbody>${rows.map(function (r) { return h`<tr><td>${UI.nav(E.name(r.id), "/time/individual", { emp: r.id, period: pid })}</td><td>${r.st.mgrRequired ? UI.status(r.st.wfm) : UI.badge("Not required", "gray")}</td><td>${r.st.empRequired ? (r.st.empApproved ? UI.badge("Approved", "green") : UI.badge("Not approved", "amber")) : UI.badge("Not required", "gray")}</td><td class="r">${r.st.errors || ""}</td><td class="r">${r.st.warnings || ""}</td><td>${r.st.signedOff ? UI.badge("Signed off", "purple") : ""}</td><td class="r adp-num">${UI.hm(E.timecard(r.id, pid).total.paid)}</td></tr>`; })}</tbody></table></div></div></div>`;
    },
  });
  wirePeriod("pc", "/time/close");
  ADP.on("pcl-signoff", function () {
    var pid = V.mgrPeriod;
    var ids = team().filter(function (id) { var st = E.status(id, pid); return !st.signedOff && (!st.mgrRequired || st.mgr === "Approved"); });
    var r = A.signOff(ids, pid);
    if (r.ok) { UI.flash(r); ADP.render(); } else UI.modal({ title: "Sign Off blocked", body: h`${UI.callout("err", "Nothing was signed off.")}<ul>${(r.list || [r.error]).map(function (x) { return h`<li>${x}</li>`; })}</ul>`, actions: [{ label: "Close", primary: true }] });
  });
})(typeof window !== "undefined" ? window : globalThis);
