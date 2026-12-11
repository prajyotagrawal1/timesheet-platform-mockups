/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: Timesheets summary tab (progress bar, summary table, bulk actions, Job Insights)
 * and the Pending Requests drawer with the day-timeline preview.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var W = CT.w;
  var K = CT.K;

  CT.canSeePay = function (uid) {
    var S = CT.S();
    if (!S.company.payRatesEnabled || !CT.plan.has("payRates")) return false;
    var me = CT.meId();
    if (uid && me === uid && CT.cfgOf(uid).general.showPayRates === "users") return true;
    return CT.can("payRatesView", { actor: me, target: uid || undefined });
  };
  function tsv(clockId) {
    CT.V.ts = CT.V.ts || {};
    return (CT.V.ts[clockId] = CT.V.ts[clockId] || { q: "", sel: {}, cols: {}, issuesOnly: false, adm: "", sub: "", group: "", dept: "", mgr: "", paytype: "", sort: { key: "name", dir: "asc" }, daily: false, scale: false, insights: "jobs", allSel: false });
  }
  CT.tsState = tsv;
  var SUM_COLS = [["break", "Break hours", false], ["sched", "Scheduled vs worked", false], ["daily", "Daily totals", false], ["scale", "Color scale", false], ["days", "Days worked", false]];

  CT.periodButton = function (clock, period) {
    return h`<button type="button" class="ts-btn ct-datebtn" data-a="periodPick" data-clock="${clock.id}" aria-haspopup="menu">${CT.i("calendar", 14)} ${period.custom ? "Custom: " : ""}${C.periodLabel(period)} ${CT.i("chevD", 13)}</button>`;
  };
  CT.on("periodPick", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var cur = CT.curPeriod(clock.id);
    var cap = CT.plan.has("history") ? 12 : 1;
    var periods = C.periodsAround(clock.id, CT.today(), cap, 0);
    if (!CT.plan.has("payrollPeriod")) periods = [C.period(clock.id, CT.today())];
    var items = periods.slice().reverse().map(function (p) {
      return { label: C.periodLabel(p) + (p.start === C.period(clock.id, CT.today()).start ? " (current)" : ""), checked: p.start === cur.start && !cur.custom, onClick: function () { CT.setPeriod(clock.id, p.start, p.end, false); } };
    });
    items.push({ divider: true });
    items.push({ label: "Custom range\u2026", onClick: function () {
      TS.ui.datePicker(el, { mode: "range", range: { from: cur.start, to: cur.end }, weekStart: 1, onRange: function (a, b) { if (!CT.plan.has("history") && D.diffDays(a, CT.today()) > 30) { CT.upgradeModal("history"); return; } CT.setPeriod(clock.id, a, b, true); } });
    } });
    TS.ui.menu(el, items, { width: 260 });
  });

  /* ---------------- summary rows ---------------- */
  function ruleCols(rows) {
    var ids = {};
    rows.forEach(function (r) { Object.keys(r.totals.buckets).forEach(function (k) { ids[k] = true; }); Object.keys(r.totals.additional).forEach(function (k) { ids[k] = true; }); });
    return Object.keys(ids).map(C.rule).filter(function (r) { return r && r.type !== "regular"; });
  }
  function buildRows(clock, period, s) {
    var rows = C.summaryRows(clock.id, period.start, period.end, period.custom ? null : period.start);
    var depts = {};
    return rows.filter(function (r) {
      var u = r.user;
      if (s.q && (u.name + " " + u.title).toLowerCase().indexOf(s.q.toLowerCase()) === -1) return false;
      if (s.group && !CT.inGroup(u.id, s.group)) return false;
      if (s.dept && u.dept !== s.dept) return false;
      if (s.mgr && u.managerId !== s.mgr) return false;
      if (s.paytype && u.payType !== s.paytype) return false;
      if (s.issuesOnly && !r.issues.length) return false;
      if (s.adm === "Approved" && !r.status.approved) return false;
      if (s.adm === "Open" && r.status.approved) return false;
      if (s.sub === "Submitted" && !r.status.submitted) return false;
      if (s.sub === "Open" && r.status.submitted) return false;
      return r.totals.net > 0 || r.totals.ptoPaidMin > 0 || r.totals.ptoUnpaidMin > 0 || !u.archived;
    });
  }
  CT.sortRows = function (rows, s, getters) {
    var g = getters[s.sort.key] || getters.name;
    var d = s.sort.dir === "asc" ? 1 : -1;
    return rows.slice().sort(function (a, b) { var x = g(a); var y = g(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * d; });
  };
  function th(label, key, s, cls) {
    var on = s.sort.key === key;
    return h`<th class="${cls || ""}" aria-sort="${on ? (s.sort.dir === "asc" ? "ascending" : "descending") : "none"}"><button type="button" class="ct-th" data-a="tsSort" data-k="${key}">${label}${on ? CT.i(s.sort.dir === "asc" ? "chevU" : "chevD", 12) : ""}</button></th>`;
  }
  CT.thSort = th;

  CT.timesheetsSummary = function (clock, route) {
    var s = tsv(clock.id);
    var period = CT.curPeriod(clock.id);
    var cfg = CT.cfg(clock.id);
    var me = CT.meId();
    var rows = buildRows(clock, period, s);
    var all = C.summaryRows(clock.id, period.start, period.end, period.custom ? null : period.start);
    var rc = ruleCols(rows);
    var showPay = CT.canSeePay();
    var getters = {
      name: function (r) { return r.user.name; }, total: function (r) { return r.totals.paidMin; }, regular: function (r) { return r.totals.regMin; }, ot: function (r) { return r.totals.otMin; }, pto: function (r) { return r.totals.ptoPaidMin; }, pay: function (r) { return r.totals.pay; }, issues: function (r) { return r.issues.length; },
      sub: function (r) { return r.status.submitted ? 1 : 0; }, adm: function (r) { return r.status.approved ? 1 : 0; },
    };
    var sorted = CT.sortRows(rows, s, getters);
    var colOn = function (k) { return s.cols[k] != null ? s.cols[k] : false; };
    var dayList = D.range(period.start, period.end).slice(0, 31);
    var approvalOn = cfg.payroll.approvalOn && CT.plan.has("tsApproval");
    var isPeriod = !period.custom;
    var needSubmit = all.filter(function (r) { return !r.status.submitted && !r.status.approved && (r.totals.net > 0); }).length;
    var subCount = all.filter(function (r) { return r.status.submitted || r.status.approved; }).length;
    var apprCount = all.filter(function (r) { return r.status.approved; }).length;
    var sel = Object.keys(s.sel).filter(function (k) { return s.sel[k]; });
    var allVisibleSel = sorted.length > 0 && sorted.every(function (r) { return s.sel[r.user.id]; });
    var tot = { paid: 0, reg: 0, ot: 0, pto: 0, unpaid: 0, pay: 0 };
    rows.forEach(function (r) { tot.paid += r.totals.paidMin; tot.reg += r.totals.regMin; tot.ot += r.totals.otMin; tot.pto += r.totals.ptoPaidMin; tot.unpaid += r.totals.ptoUnpaidMin; tot.pay += r.totals.pay; });
    var closed = isPeriod && C.isClosed(clock.id, period.start);
    var canClose = CT.plan.has("closePeriods") && cfg.payroll.closePeriods && isPeriod;
    var pend = CT.pendingCount(clock.id);
    var depts = CT.S().users.map(function (u) { return u.dept; }).filter(function (d, i, a) { return d && a.indexOf(d) === i; });
    var filterOn = s.group || s.dept || s.mgr || s.paytype || s.adm || s.sub;
    var head = h`<div class="ct-toolbar">${CT.periodButton(clock, period)}${isPeriod && closed ? h`${CT.badge("Pay period closed", "gray")}` : ""}<button type="button" class="ts-btn ${filterOn ? "is-on" : ""}" data-a="tsFilter" data-clock="${clock.id}">${CT.i("filter", 14)} Filters${filterOn ? " (on)" : ""}</button>${W.search("tsQ-" + clock.id, s.q, "Search users")}
      <label class="ct-check ct-toggle-s ${CT.plan.has("tsIssues") ? "" : "is-locked"}"><input type="checkbox" data-c="tsIssuesOnly" data-clock="${clock.id}" ${s.issuesOnly ? TS.raw("checked") : ""}> <span>Unresolved issues only ${W.lockPill("tsIssues")}</span></label><span class="ct-sp"></span>
      ${W.btn("Columns", "tsCols", { icon: "columns", attrs: 'data-clock="' + clock.id + '"' })}${W.btn("Export", "exportMenu", { icon: "download", attrs: 'data-clock="' + clock.id + '"' })}
      ${approvalOn && isPeriod ? W.btn("Approve all submitted", "tsApproveAll", { primary: true, attrs: 'data-clock="' + clock.id + '"', icon: "check" }) : ""}${canClose && isPeriod ? W.btn(closed ? "Reopen Pay Period" : "Close Pay Period", closed ? "periodReopen" : "periodClose", { attrs: 'data-clock="' + clock.id + '"', icon: closed ? "unlock" : "lock" }) : ""}</div>
      <p class="ct-hint" data-testid="tz-label">Times shown in ${CT.tzLabel()} (${CT.S().company.timezone})</p>`;
    var progress = approvalOn ? h`<div class="ct-progress" data-testid="approval-progress"><div class="ct-progress-t"><strong>Approval progress</strong><span>${subCount} of ${all.length} submitted</span><span>${apprCount} of ${all.length} approved</span>${needSubmit && cfg.payroll.requireSubmit ? h`<span class="ct-red">${needSubmit} still need to submit</span>` : ""}</div><div class="ct-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${apprCount}" aria-label="Approved timesheets"><i class="ct-bar-sub" style="width:${all.length ? (subCount / all.length) * 100 : 0}%"></i><i class="ct-bar-app" style="width:${all.length ? (apprCount / all.length) * 100 : 0}%"></i></div>
      <div class="ct-progress-f"><span class="ct-hint">Filter:</span>${["Submitted", "Open"].map(function (v) { return h`<button type="button" class="ct-chip ${s.sub === v ? "is-on" : ""}" data-a="tsSub" data-v="${v}" data-clock="${clock.id}">User: ${v}</button>`; })}${["Approved", "Open"].map(function (v) { return h`<button type="button" class="ct-chip ${s.adm === v ? "is-on" : ""}" data-a="tsAdm" data-v="${v}" data-clock="${clock.id}">Admin: ${v}</button>`; })}${W.iconBtn("message", "tsChatOpen", "Message users who haven't submitted", 'data-clock="' + clock.id + '"')}</div></div>` : "";
    var tiles = h`<div class="ct-tiles"><div class="ct-tile"><span>Total paid hours</span><strong>${CT.hrs(tot.paid)}</strong></div><div class="ct-tile"><span>Regular</span><strong>${CT.hrs(tot.reg)}</strong></div><div class="ct-tile"><span>Overtime</span><strong class="${tot.ot ? "ct-red" : ""}">${CT.hrs(tot.ot)}</strong></div><div class="ct-tile"><span>Paid time off</span><strong class="ct-green">${CT.hrs(tot.pto)}</strong></div><div class="ct-tile"><span>Unpaid time off</span><strong>${CT.hrs(tot.unpaid)}</strong></div>${showPay ? h`<div class="ct-tile"><span>Total pay</span><strong>${CT.money(tot.pay)}</strong></div>` : ""}</div>`;
    var banner = sel.length ? h`<div class="ct-actionbar" role="region" aria-label="Bulk actions"><strong>${sel.length} selected</strong>${!s.allSel && allVisibleSel && sorted.length < all.length ? h`<button type="button" class="ct-linkbtn" data-a="tsSelectAllN" data-clock="${clock.id}">Select all ${all.length} users</button>` : ""}${W.btn("Actions", "tsActions", { primary: true, attrs: 'data-clock="' + clock.id + '"', icon: "chevD" })}<button type="button" class="ct-linkbtn" data-a="tsSelClear" data-clock="${clock.id}">Clear selection</button></div>` : "";
    var tbl = h`<div class="ct-tablewrap" data-scroll="tstbl"><table class="ct-table ct-ts" data-testid="ts-table"><thead><tr><th class="ct-chk"><input type="checkbox" data-c="tsSelAll" data-clock="${clock.id}" ${allVisibleSel ? TS.raw("checked") : ""} aria-label="Select all users"></th>${th("Name", "name", s)}${th("Total hours", "total", s, "ct-r")}${th("Regular hours", "regular", s, "ct-r")}${rc.map(function (r) { return h`<th class="ct-r" title="${r.name}">${r.name}</th>`; })}${th("Paid time off", "pto", s, "ct-r")}<th class="ct-r">Unpaid time off</th>${colOn("break") ? h`<th class="ct-r">Break hours</th>` : ""}${colOn("days") ? h`<th class="ct-r">Days worked</th>` : ""}${colOn("sched") ? h`<th class="ct-r">Scheduled vs worked</th>` : ""}${showPay ? th("Total pay", "pay", s, "ct-r") : ""}${approvalOn ? h`${th("User Submission", "sub", s)}${th("Admin Approval", "adm", s)}` : ""}${CT.plan.has("tsIssues") ? th("Issues", "issues", s) : ""}${colOn("daily") ? dayList.map(function (d) { return h`<th class="ct-r ct-day" title="${D.fmt(d, "dddd, MMM D")}">${D.fmt(d, "ddd D")}</th>`; }) : ""}</tr></thead>
      <tbody>${sorted.map(function (r) {
        var u = r.user;
        var t = r.totals;
        var stdMin = cfg.general.workHours[1] * 60 * 5 || 2400;
        var schedTot = r.sched;
        var diff = t.net - schedTot;
        return h`<tr class="${s.sel[u.id] ? "is-sel" : ""}" data-testid="ts-row" data-uid="${u.id}"><td class="ct-chk"><input type="checkbox" data-c="tsSel" data-uid="${u.id}" data-clock="${clock.id}" ${s.sel[u.id] ? TS.raw("checked") : ""} aria-label="Select ${u.name}"></td>
          <td><a class="ct-person-link" href="#/timeclock/${clock.id}/timesheets/${u.id}">${W.avatarName(u, u.archived ? "Archived" : u.title)}</a></td>
          <td class="ct-r ct-num"><strong>${CT.hrs(t.paidMin)}</strong></td><td class="ct-r ct-num">${CT.hrs(t.regMin)}</td>${rc.map(function (rule) { var m = (t.buckets[rule.id] || 0) + (t.additional[rule.id] || 0); return h`<td class="ct-r ct-num ${m ? "ct-red" : "ct-muted"}">${m ? CT.hrs(m) : "0:00"}</td>`; })}
          <td class="ct-r ct-num ${t.ptoPaidMin ? "ct-green" : "ct-muted"}">${CT.hrs(t.ptoPaidMin)}</td><td class="ct-r ct-num ${t.ptoUnpaidMin ? "" : "ct-muted"}">${CT.hrs(t.ptoUnpaidMin)}</td>
          ${colOn("break") ? h`<td class="ct-r ct-num">${CT.hrs(t.breakPaid + t.breakUnpaid + t.breakAuto)}</td>` : ""}${colOn("days") ? h`<td class="ct-r ct-num">${t.daysWorked}</td>` : ""}${colOn("sched") ? h`<td class="ct-r">${schedTot || t.net ? h`<span class="ct-diff ${diff > 0 ? "is-plus" : diff < 0 ? "is-minus" : ""}" title="Scheduled ${CT.hrs(schedTot)} vs worked ${CT.hrs(t.net)}">${diff > 0 ? "+" : diff < 0 ? "\u2212" : ""}${CT.hrs(Math.abs(diff))}</span>` : ""}</td>` : ""}
          ${showPay ? h`<td class="ct-r ct-num">${t.missingRate ? h`<span class="ct-red" title="Missing pay rate">No rate</span>` : CT.money(t.pay)}</td>` : ""}
          ${approvalOn ? h`<td>${r.status.submitted || r.status.approved ? h`<span class="ct-pill ct-pill-blue" ${r.status.a.submittedAt ? TS.raw('title="Submitted ' + CT.esc(D.fmt(r.status.a.submittedAt, "MMM D, h:mm A")) + '"') : ""}>Submitted</span>` : h`<span class="ct-pill">Open</span>`}</td><td>${r.status.approved ? h`<span class="ct-pill ct-pill-green">${CT.i("check", 12)} Approved</span>${r.status.exported ? h`<span class="ct-pill ct-pill-purple">Exported</span>` : ""}` : h`<span class="ct-pill">Open</span>`}</td>` : ""}
          ${CT.plan.has("tsIssues") ? h`<td>${r.issues.length ? h`<a class="ct-issue-ic" href="#/timeclock/${clock.id}/timesheets/${u.id}?issues=1" title="${r.issues.length} unresolved issue${r.issues.length > 1 ? "s" : ""}">${CT.i("alertCircle", 15)} ${r.issues.length}</a>` : ""}</td>` : ""}
          ${colOn("daily") ? r.ts.days.slice(0, 31).map(function (d) { var m = d.day.net; var pct = Math.min(1, m / ((cfg.general.workHours[d.dow] || 8) * 60 || 480)); return h`<td class="ct-r ct-num ${colOn("scale") && m ? "" : ""}" ${colOn("scale") && m ? TS.raw('style="background:rgba(45,108,246,' + (0.08 + pct * 0.4).toFixed(2) + ')"') : ""}>${m ? CT.hrs(m) : d.timeOff.approved.length ? h`<span class="ct-green" title="Time off">PTO</span>` : d.workDay && d.date <= CT.today() && !d.holiday ? h`<span class="ct-muted" title="No work recorded">\u2013</span>` : ""}${d.openIssues.length ? h`<i class="ct-bang ct-bang-s" title="Issue">!</i>` : ""}</td>`; }) : ""}</tr>`;
      })}${sorted.length ? "" : h`<tr><td colspan="14">${CT.empty("users", "No timesheets match", "Change the filters, pay period or search.")}</td></tr>`}</tbody>
      ${sorted.length ? h`<tfoot><tr><td></td><td><strong>Totals</strong></td><td class="ct-r ct-num"><strong>${CT.hrs(tot.paid)}</strong></td><td class="ct-r ct-num">${CT.hrs(tot.reg)}</td>${rc.map(function () { return h`<td></td>`; })}<td class="ct-r ct-num">${CT.hrs(tot.pto)}</td><td class="ct-r ct-num">${CT.hrs(tot.unpaid)}</td>${colOn("break") ? h`<td></td>` : ""}${colOn("days") ? h`<td></td>` : ""}${colOn("sched") ? h`<td></td>` : ""}${showPay ? h`<td class="ct-r ct-num"><strong>${CT.money(tot.pay)}</strong></td>` : ""}<td colspan="6"></td></tr></tfoot>` : ""}</table></div>`;
    return h`<div class="ct-pad">${head}${progress}${tiles}${banner}${tbl}${jobInsights(clock, period, rows, s)}<p class="ct-hint ct-incomplete">${period.custom ? h`${CT.i("info", 13)} Custom range selected: Approve and Close Pay Period are only available for pay periods.` : ""}</p></div>`;
  };
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el && el.getAttribute && /^tsQ-/.test(el.getAttribute("data-fk") || "")) { tsv(el.getAttribute("data-fk").slice(4)).q = el.value; CT.scheduleRender(); }
  });
  CT.on("tsSort", function (el) { var cid = TS.route.parse().parts[1]; var s = tsv(cid); var k = el.getAttribute("data-k"); if (s.sort.key === k) s.sort.dir = s.sort.dir === "asc" ? "desc" : "asc"; else s.sort = { key: k, dir: k === "name" ? "asc" : "desc" }; CT.scheduleRender(); });
  CT.onChange("tsIssuesOnly", function (el) { if (!CT.gate("tsIssues")) { el.checked = false; return; } tsv(el.getAttribute("data-clock")).issuesOnly = el.checked; CT.scheduleRender(); });
  CT.on("tsSub", function (el) { var s = tsv(el.getAttribute("data-clock")); var v = el.getAttribute("data-v"); s.sub = s.sub === v ? "" : v; CT.scheduleRender(); });
  CT.on("tsAdm", function (el) { var s = tsv(el.getAttribute("data-clock")); var v = el.getAttribute("data-v"); s.adm = s.adm === v ? "" : v; CT.scheduleRender(); });
  CT.onChange("tsSelAll", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tsv(clock.id);
    buildRows(clock, CT.curPeriod(clock.id), s).forEach(function (r) { s.sel[r.user.id] = el.checked; });
    s.allSel = false;
    CT.scheduleRender();
  });
  CT.onChange("tsSel", function (el) { var s = tsv(el.getAttribute("data-clock")); s.sel[el.getAttribute("data-uid")] = el.checked; s.allSel = false; CT.scheduleRender(); });
  CT.on("tsSelClear", function (el) { var s = tsv(el.getAttribute("data-clock")); s.sel = {}; s.allSel = false; CT.scheduleRender(); });
  CT.on("tsSelectAllN", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tsv(clock.id);
    C.summaryRows(clock.id, CT.curPeriod(clock.id).start, CT.curPeriod(clock.id).end, null).forEach(function (r) { s.sel[r.user.id] = true; });
    s.allSel = true;
    CT.scheduleRender();
  });
  CT.on("tsCols", function (el) {
    var s = tsv(el.getAttribute("data-clock"));
    var items = SUM_COLS.map(function (c) { return { id: c[0], label: c[1] }; });
    TS.ui.picker(el, { items: items, multi: true, search: false, selected: SUM_COLS.filter(function (c) { return s.cols[c[0]]; }).map(function (c) { return c[0]; }), width: 240, onChange: function (ids) {
      if ((ids.indexOf("daily") !== -1 || ids.indexOf("scale") !== -1 || ids.indexOf("sched") !== -1) && !CT.plan.has("bulkActions") && false) return;
      SUM_COLS.forEach(function (c) { s.cols[c[0]] = ids.indexOf(c[0]) !== -1; });
      if (s.cols.scale) s.cols.daily = true;
      CT.scheduleRender();
    } });
  });
  CT.on("tsFilter", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tsv(clock.id);
    var depts = CT.S().users.map(function (u) { return u.dept; }).filter(function (d, i, a) { return d && a.indexOf(d) === i; });
    var mgrs = CT.S().users.filter(function (u) { return CT.S().users.some(function (x) { return x.managerId === u.id; }); });
    CT.form({
      title: "Filters",
      fields: [
        { name: "group", label: "Smart Group", type: "select", options: [{ value: "", label: "All" }].concat(CT.S().smartGroups.map(function (g) { return { value: g.id, label: g.name }; })), value: s.group, half: true },
        { name: "dept", label: "Department", type: "select", options: [{ value: "", label: "All" }].concat(depts.map(function (d) { return { value: d, label: d }; })), value: s.dept, half: true },
        { name: "mgr", label: "Direct manager", type: "select", options: [{ value: "", label: "All" }].concat(mgrs.map(function (u) { return { value: u.id, label: u.name }; })), value: s.mgr, half: true },
        { name: "paytype", label: "Pay type", type: "select", options: [{ value: "", label: "All" }, { value: "hourly", label: "Hourly" }, { value: "salary", label: "Salary" }], value: s.paytype, half: true },
        { name: "sub", label: "Employee submission", type: "select", options: [{ value: "", label: "All" }, "Submitted", "Open"], value: s.sub, half: true },
        { name: "adm", label: "Admin approval", type: "select", options: [{ value: "", label: "All" }, "Approved", "Open"], value: s.adm, half: true },
      ],
      submitLabel: "Apply",
      cancelLabel: "Reset all",
      onCancel: function () { s.group = s.dept = s.mgr = s.paytype = s.sub = s.adm = ""; CT.scheduleRender(); },
      onSubmit: function (v) { Object.assign(s, { group: v.group, dept: v.dept, mgr: v.mgr, paytype: v.paytype, sub: v.sub, adm: v.adm }); CT.scheduleRender(); return true; },
    });
  });
  CT.on("tsChatOpen", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var uids = C.summaryRows(clock.id, period.start, period.end, period.start).filter(function (r) { return !r.status.submitted && !r.status.approved && r.totals.net > 0; }).map(function (r) { return r.user.id; });
    if (!uids.length) { CT.toast("Everyone with hours has submitted."); return; }
    CT.chatModal(uids, false);
  });
  CT.on("tsApproveAll", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var rows = C.summaryRows(clock.id, period.start, period.end, period.start).filter(function (r) { return r.status.submitted && !r.status.approved; });
    if (!rows.length) { CT.toast("No submitted timesheets are waiting for approval."); return; }
    CT.approveFlow(rows.map(function (r) { return r.user.id; }), period);
  });
  /** Shared approve flow with the "Pay period isn't over yet" confirmation. */
  CT.approveFlow = function (uids, period, after) {
    var go = function (anyway) {
      var r = uids.length === 1 ? CT.act.approve(uids[0], period.start, { anyway: anyway }) : CT.act.approveMany(uids, period.start, { anyway: anyway });
      if (r.needsConfirm) {
        CT.ask({ title: "Pay period isn't over yet", message: "The pay period ends on " + D.fmt(period.end, "dddd, MMM D") + ". Approving now locks every day in the period, so later hours can't be added without reopening.", confirmLabel: "Approve anyway", cancelLabel: "Cancel" }).then(function (yes) { if (yes) go(true); });
        return;
      }
      if (uids.length === 1) { if (!r.ok) { if (r.error) CT.err(r.error); return; } CT.toast("Approved " + CT.userName(uids[0]) + "'s timesheet. Every day in the period is now locked."); }
      else {
        if (r.count) CT.toast("Approved " + CT.plural(r.count, "timesheet") + "." + (r.errors.length ? " " + r.errors.length + " skipped." : ""));
        if (r.errors.length) CT.err(r.errors.slice(0, 3).join(" "));
        if (!r.count && !r.errors.length) CT.toast("Nothing to approve.");
      }
      if (after) after();
    };
    go(false);
  };
  CT.on("periodClose", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var p = CT.curPeriod(clock.id);
    CT.ask({ title: "Close this pay period?", message: "Closing " + C.periodLabel(p) + " freezes the whole period for every user: no clock-ins, edits, requests or time off changes. A Payroll Manager can reopen it.", confirmLabel: "Close Pay Period" }).then(function (yes) {
      if (!yes) return;
      var r = CT.act.closePeriod(clock.id, p.start);
      if (r.ok) CT.toast("Pay period closed."); else if (r.error) CT.err(r.error);
    });
  });
  CT.on("periodReopen", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var p = CT.curPeriod(clock.id);
    CT.ask({ title: "Reopen this pay period?", message: "Users and admins can change timesheets in " + C.periodLabel(p) + " again (approved timesheets stay approved).", confirmLabel: "Reopen Pay Period" }).then(function (yes) {
      if (!yes) return;
      var r = CT.act.reopenPeriod(clock.id, p.start);
      if (r.ok) CT.toast("Pay period reopened."); else CT.err(r.error);
    });
  });
  CT.on("tsActions", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tsv(clock.id);
    var period = CT.curPeriod(clock.id);
    var uids = Object.keys(s.sel).filter(function (k) { return s.sel[k]; });
    var items = [
      { label: "Add Shift", onClick: function () { if (CT.gate("bulkActions")) CT.bulkAddShift(uids, clock.id, CT.today(), "shift"); } },
      { label: "Add Break", onClick: function () { if (CT.gate("bulkActions")) CT.bulkAddShift(uids, clock.id, CT.today(), "break"); } },
      { label: "Export as PDF", onClick: function () { CT.exportPdf(clock, period, uids, false); } },
      { label: "Export multiple PDFs", onClick: function () { CT.exportPdf(clock, period, uids, true); } },
      { label: "Approve", onClick: function () { if (period.custom) { CT.err("Choose a pay period to approve. Approval isn't available for custom ranges."); return; } CT.approveFlow(uids, period, function () { s.sel = {}; }); } },
      { label: "Send a chat message", onClick: function () { CT.chatModal(uids, false); } },
      { label: "Create team chat", onClick: function () { CT.chatModal(uids, true); } },
      { label: "Create task", onClick: function () { CT.taskFromTimesheets(uids); } },
    ];
    TS.ui.menu(el, items, { width: 220 });
  });

  /* ---------------- Job Insights ---------------- */
  function jobInsights(clock, period, rows, s) {
    var byJob = {};
    var byUser = {};
    var showPay = CT.canSeePay();
    rows.forEach(function (r) {
      C.entriesIn(r.user.id, period.start, period.end).forEach(function (e) {
        if (e.type !== "shift") return;
        var m = C.entryMin(e);
        var jid = e.jobId || "none";
        var j = (byJob[jid] = byJob[jid] || { id: jid, min: 0, shifts: 0, users: {}, subs: {}, pay: 0 });
        j.min += m;
        j.shifts += 1;
        j.users[r.user.id] = (j.users[r.user.id] || 0) + m;
        var sk = e.subJobId || "";
        if (sk) j.subs[sk] = (j.subs[sk] || 0) + m;
        var rate = C.hourly(r.user.id, D.date(e.start), e.jobId);
        if (rate != null) j.pay += (m / 60) * rate;
        var u = (byUser[r.user.id] = byUser[r.user.id] || { id: r.user.id, min: 0, shifts: 0, jobs: {} });
        u.min += m;
        u.shifts += 1;
        u.jobs[jid] = (u.jobs[jid] || 0) + m;
      });
    });
    var list = Object.keys(byJob).map(function (k) { return byJob[k]; }).sort(function (a, b) { return b.min - a.min; });
    var ulist = Object.keys(byUser).map(function (k) { return byUser[k]; }).sort(function (a, b) { return b.min - a.min; });
    var maxMin = Math.max.apply(null, list.map(function (x) { return x.min; }).concat([1]));
    return h`<section class="ct-card ct-insights" aria-label="Job Insights"><div class="ct-card-h"><h3>Job Insights</h3><div class="ct-seg" role="group" aria-label="Insights view"><button type="button" class="${s.insights === "jobs" ? "is-on" : ""}" data-a="insView" data-v="jobs" data-clock="${clock.id}">View by Jobs</button><button type="button" class="${s.insights === "users" ? "is-on" : ""}" data-a="insView" data-v="users" data-clock="${clock.id}">View by Users</button></div><span class="ct-hint">${C.periodLabel(period)} \u00b7 hours include break hours</span><span class="ct-sp"></span>${W.btn("View All", "insAll", { attrs: 'data-clock="' + clock.id + '"' })}</div>
      ${s.insights === "jobs" ? (list.length ? h`<table class="ct-table ct-table-s"><thead><tr><th>${CT.S().company.resourceLabelSingular}</th><th class="ct-r">Total hours</th><th>Share</th>${showPay ? h`<th class="ct-r">Total pay</th>` : ""}<th class="ct-r">Shifts</th><th class="ct-r">Avg hours / shift</th><th class="ct-r">Employees</th><th></th></tr></thead><tbody>${list.map(function (j) { var jb = CT.job(j.id); return h`<tr><td><span class="ct-dot" style="background:${jb ? jb.color : "#999"}"></span> <strong>${jb ? jb.name : "No job"}</strong>${Object.keys(j.subs).length ? h`<div class="ct-subs">${Object.keys(j.subs).map(function (k) { return h`<span class="ct-chip-s">${CT.job(k) ? CT.job(k).name : k}: ${CT.hrs(j.subs[k])}</span>`; })}</div>` : ""}</td><td class="ct-r ct-num">${CT.hrs(j.min)}</td><td><div class="ct-mini"><i style="width:${(j.min / maxMin) * 100}%;background:${jb ? jb.color : "#999"}"></i></div></td>${showPay ? h`<td class="ct-r ct-num">${CT.money(j.pay)}</td>` : ""}<td class="ct-r ct-num">${j.shifts}</td><td class="ct-r ct-num">${CT.hrs(j.min / j.shifts)}</td><td class="ct-r ct-num">${Object.keys(j.users).length}</td><td><button type="button" class="ct-linkbtn" data-a="insUsage" data-job="${j.id}" data-clock="${clock.id}">View Job Usage</button></td></tr>`; })}</tbody></table>` : CT.empty("briefcase", "No job hours in this period", "Hours appear here as users clock into jobs.")) : (ulist.length ? h`<table class="ct-table ct-table-s"><thead><tr><th>User</th><th class="ct-r">Total hours</th><th class="ct-r">Shifts</th><th>Jobs</th></tr></thead><tbody>${ulist.map(function (u) { return h`<tr><td>${W.avatarName(CT.user(u.id))}</td><td class="ct-r ct-num">${CT.hrs(u.min)}</td><td class="ct-r ct-num">${u.shifts}</td><td>${Object.keys(u.jobs).map(function (k) { return h`<span class="ct-chip-s">${CT.job(k) ? CT.job(k).name : "No job"}: ${CT.hrs(u.jobs[k])}</span>`; })}</td></tr>`; })}</tbody></table>` : CT.empty("users", "No hours in this period", ""))}</section>`;
  }
  CT.on("insView", function (el) { tsv(el.getAttribute("data-clock")).insights = el.getAttribute("data-v"); CT.scheduleRender(); });
  CT.on("insAll", function (el) { CT.toast("Showing all jobs for this period."); });
  CT.on("insUsage", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var period = CT.curPeriod(clock.id);
    var jid = el.getAttribute("data-job");
    var items = [];
    CT.allClockUsers(clock.id).forEach(function (u) {
      C.entriesIn(u.id, period.start, period.end).filter(function (e) { return e.type === "shift" && (e.jobId || "none") === jid; }).forEach(function (e) { items.push({ u: u, e: e }); });
    });
    items.sort(function (a, b) { return a.e.start < b.e.start ? -1 : 1; });
    CT.layer({ title: "Job Usage: " + (CT.job(jid) ? CT.job(jid).name : "No job"), size: "lg", body: h`<div class="ct-tablewrap"><table class="ct-table ct-table-s"><thead><tr><th>User</th><th>Date</th><th>Start</th><th>End</th><th class="ct-r">Hours</th><th>Notes and attachments</th></tr></thead><tbody>${items.map(function (x) { return h`<tr><td>${x.u.name}</td><td>${D.fmt(x.e.start, "ddd MMM D")}</td><td>${D.fmtTime(x.e.start)}</td><td>${x.e.end ? D.fmtTime(x.e.end) : "Running"}</td><td class="ct-r ct-num">${CT.hrs(C.entryMin(x.e))}</td><td>${x.e.employeeNote || ""}${Object.keys(x.e.att || {}).map(function (k) { return h` <span class="ct-chip-s">${k.replace("sf_", "")}: ${String(x.e.att[k]).slice(0, 18)}</span>`; })}</td></tr>`; })}${items.length ? "" : h`<tr><td colspan="6">No usage in this period.</td></tr>`}</tbody></table></div>`.toString(), actions: [{ label: "Close", primary: true }] });
  });

  /* ---------------- Pending Requests drawer ---------------- */
  var TYPE_LABEL = { shift: "Shift request", edit: "Shift edit request", break: "Break request", fence: "Clock-out outside geofence" };
  CT.requestSummary = function (r) {
    var p = r.payload || {};
    if (r.type === "edit" && p.delete) return "Delete entry from " + D.fmt(D.date(r.original.start), "MMM D") + " " + D.fmtTime(r.original.start) + " to " + (r.original.end ? D.fmtTime(r.original.end) : "running");
    if (r.type === "edit") return D.fmtTime(r.original.start) + " \u2013 " + (r.original.end ? D.fmtTime(r.original.end) : "?") + "  \u2192  " + D.fmtTime(p.start) + " \u2013 " + D.fmtTime(p.end) + " on " + D.fmt(D.date(p.start), "ddd MMM D");
    if (r.type === "fence") return "Clocked out " + D.fmtTime(p.end) + " outside the allowed area on " + D.fmt(p.date, "ddd MMM D");
    return D.fmt(p.date, "ddd MMM D") + ": " + D.fmtTime(p.start) + " \u2013 " + D.fmtTime(p.end) + (p.jobId ? " \u00b7 " + CT.jobName(p.jobId, p.subJobId) : "") + (p.breakId && C.breakRule(p.breakId) ? " \u00b7 " + C.breakRule(p.breakId).name : "");
  };
  function dayTimeline(r) {
    var uid = r.userId;
    var p = r.payload || {};
    var date = p.date || D.date(p.start || r.original && r.original.start || CT.today());
    var existing = C.entriesOn(uid, date).filter(function (e) { return e.type === "shift"; }).map(function (e) { var x = C.eff(e); return { s: x.start, e: x.end, id: e.id, label: CT.jobName(e.jobId) }; });
    var orig = existing.filter(function (x) { return x.id === r.targetEntryId || !r.targetEntryId; });
    var after = existing.filter(function (x) { return x.id !== r.targetEntryId; }).concat(r.type === "edit" && p.delete ? [] : [{ s: p.start, e: p.end, id: "new", label: "Requested" }]);
    var sched = C.schedFor(uid, date, true).map(function (x) { return { s: date + "T" + x.start, e: date + "T" + x.end, id: x.id, label: x.title }; });
    var conflict = after.some(function (a, i) { return after.some(function (b, j) { return j > i && a.s < b.e && b.s < a.e; }); });
    var pos = function (dt) { return Math.max(0, Math.min(100, (D.diffMin(date + "T00:00", dt) / 1440) * 100)); };
    function row(label, segs, tone, key) {
      if (CT.V.tl && CT.V.tl[key] === false) return "";
      return h`<div class="ct-tl-row"><span class="ct-tl-l">${label}</span><div class="ct-tl-bar">${[6, 12, 18].map(function (hh) { return h`<i class="ct-tl-tick" style="left:${(hh / 24) * 100}%"></i>`; })}${segs.map(function (g) { return h`<b class="ct-tl-seg ct-tl-${tone}" style="left:${pos(g.s)}%;width:${Math.max(1, pos(g.e) - pos(g.s))}%" title="${g.label}: ${D.fmtTime(g.s)} to ${D.fmtTime(g.e)}"></b>`; })}</div></div>`;
    }
    var vis = function (k) { return !(CT.V.tl && CT.V.tl[k] === false); };
    return h`<div class="ct-timeline-box" data-testid="day-timeline"><div class="ct-tl-h"><strong>${D.fmt(date, "dddd, MMM D")}</strong><span class="ct-tl-ticks"><i>12 AM</i><i>6 AM</i><i>12 PM</i><i>6 PM</i></span></div>
      ${row("After Approval", after, conflict ? "bad" : "new", "after")}${row("Original Times", orig, "orig", "orig")}${sched.length ? row("Scheduled", sched, "sched", "sched") : ""}
      <div class="ct-tl-eyes">${[["after", "After Approval"], ["orig", "Original Times"], ["sched", "Scheduled"]].map(function (x) { return h`<button type="button" class="ct-chip ${vis(x[0]) ? "is-on" : ""}" data-a="tlEye" data-k="${x[0]}" aria-pressed="${vis(x[0]) ? "true" : "false"}" aria-label="Toggle ${x[1]}">${CT.i(vis(x[0]) ? "eye" : "eyeOff", 12)} ${x[1]}</button>`; })}</div>
      ${conflict ? h`<p class="ct-conflict-note">${CT.i("alertCircle", 14)} Approving this would create an overlapping shift (conflict).</p>` : ""}</div>`;
  }
  CT.on("tlEye", function (el) {
    CT.V.tl = CT.V.tl || {};
    var k = el.getAttribute("data-k");
    CT.V.tl[k] = CT.V.tl[k] === false;
    var d = el.closest(".ct-req-prev");
    if (d && CT.V.curReq) d.innerHTML = reqPreview(CT.V.curReq).toString();
  });
  function reqPreview(rid) {
    var r = CT.S().requests.filter(function (x) { return x.id === rid; })[0];
    if (!r) return "";
    var u = CT.user(r.userId);
    var canDecide = r.status === "pending";
    var lockedDay = (function () { var d = (r.payload && (r.payload.date || D.date(r.payload.start || ""))) || null; return d ? C.lockState(r.userId, d).locked : false; })();
    return h`<div class="ct-req-head"><button type="button" class="ct-ib" data-a="reqBack" aria-label="Back to the list">${CT.i("arrowLeft", 16)}</button>${W.avatarName(u, TYPE_LABEL[r.type])}<span class="ct-sp"></span>${r.status === "pending" ? CT.badge("Pending", "amber") : CT.badge(r.status === "approved" ? "Approved" : "Declined", r.status === "approved" ? "green" : "red")}</div>
      <div class="ct-req-body"><h4>${TYPE_LABEL[r.type]}</h4><p class="ct-req-sum">${CT.requestSummary(r)}</p><div class="ct-note"><span>Employee note</span><p>${r.note || "No note added."}</p></div>${r.declineReason ? h`<div class="ct-note"><span>Decline reason</span><p>${r.declineReason}</p></div>` : ""}<div class="ct-req-meta">Sent ${D.fmt(r.createdAt, "ddd MMM D, h:mm A")}${r.decidedBy ? " \u00b7 " + (r.status === "approved" ? "Approved" : "Declined") + " by " + CT.userName(r.decidedBy) : ""}</div>
      ${lockedDay && canDecide ? h`<p class="ct-conflict-note">${CT.i("lock", 14)} This request falls on a locked day. Unlock the day before approving.</p>` : ""}
      ${r.type !== "fence" ? dayTimeline(r) : ""}</div>
      ${canDecide ? h`<div class="ct-req-actions"><button type="button" class="ts-btn" data-a="reqDecline" data-id="${r.id}">Decline</button><button type="button" class="ts-btn ts-btn-primary" data-a="reqApprove" data-id="${r.id}">Approve</button></div>` : ""}`;
  }
  CT.openRequests = function (clockId, uidFilter) {
    CT.V.reqTab = CT.V.reqTab || "pending";
    CT.V.reqClock = clockId;
    CT.V.reqUser = uidFilter || null;
    CT.V.curReq = null;
    var hd = W.drawer({ title: "Pending Requests", body: "<div class='ct-reqs' data-testid='requests-drawer'></div>", size: "lg", actions: [{ label: "Close", id: "close" }], onClose: function () { CT.V.reqOpen = false; if (/\/requests$/.test(location.hash)) CT.go("timeclock/" + clockId + "/timesheets"); CT.V.reqHandle = null; } });
    CT.V.reqHandle = hd;
    drawReqs();
  };
  function drawReqs() {
    var hd = CT.V.reqHandle;
    if (!hd) return;
    var box = hd.body.querySelector(".ct-reqs");
    if (!box) return;
    var me = CT.meId();
    var tab = CT.V.reqTab;
    var all = CT.S().requests.filter(function (r) { return (!CT.V.reqClock || r.clockId === CT.V.reqClock) && (!CT.V.reqUser || r.userId === CT.V.reqUser) && CT.canManage(me, r.userId); });
    var pend = all.filter(function (r) { return r.status === "pending"; });
    var hist = all.filter(function (r) { return r.status !== "pending"; }).sort(function (a, b) { return (b.decidedAt || "") < (a.decidedAt || "") ? -1 : 1; });
    var list = tab === "pending" ? pend : hist;
    if (CT.V.curReq) { box.innerHTML = '<div class="ct-req-prev">' + reqPreview(CT.V.curReq).toString() + "</div>"; return; }
    box.innerHTML = h`<div class="ct-tabs ct-tabs-s"><button type="button" class="ct-tab ${tab === "pending" ? "is-active" : ""}" data-a="reqTab" data-t="pending">Pending <span class="ct-count">${pend.length}</span></button><button type="button" class="ct-tab ${tab === "history" ? "is-active" : ""}" data-a="reqTab" data-t="history">History <span class="ct-count">${hist.length}</span></button></div>
      ${list.length ? h`<ul class="ct-reqlist">${list.map(function (r) { var u = CT.user(r.userId); return h`<li><button type="button" class="ct-reqitem" data-a="reqOpen" data-id="${r.id}" data-testid="request-item">${CT.avatar(u, 34)}<span class="ct-reqitem-t"><strong>${u.name}</strong><em>${TYPE_LABEL[r.type]}</em><small>${CT.requestSummary(r)}</small></span><span class="ct-reqitem-s">${r.status === "pending" ? CT.badge("Pending", "amber") : CT.badge(r.status === "approved" ? "Approved" : "Declined", r.status === "approved" ? "green" : "red")}</span></button></li>`; })}</ul>` : CT.empty("inbox", tab === "pending" ? "No pending requests" : "No request history", tab === "pending" ? "When employees add or edit shifts, requests show up here." : "")}`.toString();
  }
  CT.on("reqTab", function (el) { CT.V.reqTab = el.getAttribute("data-t"); drawReqs(); });
  CT.on("reqOpen", function (el) { CT.V.curReq = el.getAttribute("data-id"); drawReqs(); });
  CT.on("reqBack", function () { CT.V.curReq = null; drawReqs(); });
  CT.on("reqApprove", function (el) {
    var id = el.getAttribute("data-id");
    var r = CT.act.decide(id, true);
    if (!r.ok) { CT.err(r.error); return; }
    CT.toast("Request approved. The employee was notified.");
    CT.V.curReq = null;
    drawReqs();
  });
  CT.on("reqDecline", function (el) {
    var id = el.getAttribute("data-id");
    CT.form({ title: "Decline request", fields: [{ name: "reason", label: "Reason (shown to the employee)", type: "textarea", rows: 3, required: true, maxlength: 300 }], submitLabel: "Decline request", danger: true, onSubmit: function (v) {
      var r = CT.act.decide(id, false, { reason: v.reason });
      if (!r.ok) return r.error;
      CT.toast("Request declined.");
      CT.V.curReq = null;
      drawReqs();
      return true;
    } });
  });
  CT.on("openReqs", function (el) { CT.openRequests(el.getAttribute("data-clock")); });
  CT.store.subscribe(function () { if (CT.V.reqHandle) drawReqs(); });
})();
