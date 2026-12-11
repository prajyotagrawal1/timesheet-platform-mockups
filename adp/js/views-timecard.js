/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: the Workforce Now Individual Timecard grid for supervisors and practitioners, with tabs for Totals,
 * Schedule, Supplemental Pay Codes, Time Off Balances, Accruals, Audits, Approvals & Sign Offs, Historical Corrections and
 * Target Hours. Edits are held in a draft, validated by the action layer, and guarded when the user navigates away. */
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

  /* ---------------- preferences ---------------- */
  var DEF_PREFS = { dept: true, job: false, loc: true, reason: true, comment: true, fmt: "hm", view: "table", totCol: "daily" };
  var TOT_COLS = { daily: "Daily Total", shift: "Shift Total", cumulative: "Cumulative", all: "All" };
  function prefs() { var s = S(); return Object.assign({}, DEF_PREFS, (s.prefs[uid()] || {}).grid || {}); }
  function defReason() {
    var s = S();
    var p = ADP.me();
    return p.defaultEditReason || s.defaultEditReason;
  }
  function fmtH(min, pf) { return !min ? "" : pf.fmt === "dec" ? TS.dur.dec(min) : TS.dur.hm(min); }

  /* ---------------- selection ---------------- */
  function sel(q) {
    var list = team();
    var emp = q.emp || V.mEmp;
    if (!emp || list.indexOf(emp) === -1) emp = list[0];
    var pid = q.period || V.mPeriod;
    if (!pid || !E.period(pid)) pid = E.curPeriod().id;
    V.mEmp = emp; V.mPeriod = pid;
    return { emp: emp, pid: pid, list: list };
  }
  views.sel = sel;
  function draftFor(emp, pid) {
    if (!V.draft || V.draft.kind !== "tc" || V.draft.empId !== emp || V.draft.pid !== pid) return null;
    return V.draft;
  }
  function ensureDraft(emp, pid) {
    var d = draftFor(emp, pid);
    if (!d) d = V.draft = { kind: "tc", empId: emp, pid: pid, dirty: false, edits: {}, adds: [], dels: {}, reasons: {}, errors: [], seq: 0 };
    return d;
  }

  /* ---------------- shared bits ---------------- */
  views.statusChips = function (empId, pid) {
    var st = E.status(empId, pid);
    var ts = E.tcState(empId, pid);
    var chips = [];
    chips.push(st.empRequired ? (st.empApproved ? UI.badge("Employee approved", "green") : UI.badge("Employee not approved", "amber")) : UI.badge("Employee approval not required", "gray"));
    chips.push(st.mgrRequired ? UI.badge("Manager: " + (st.partial ? "Partially approved" : st.mgr), st.mgr === "Approved" ? "green" : st.partial ? "blue" : "amber") : UI.badge("Manager approval not required", "gray"));
    if (ts.signedOff) chips.push(UI.badge("Signed off", "purple"));
    if (ts.locked) chips.push(UI.badge("Locked", "red"));
    if (st.errors) chips.push(UI.badge(st.errors + " error" + (st.errors > 1 ? "s" : ""), "red"));
    if (st.warnings) chips.push(UI.badge(st.warnings + " warning" + (st.warnings > 1 ? "s" : ""), "amber"));
    if (st.dirty) chips.push(UI.badge(st.dirty + " unprocessed", "gray"));
    return h`<span class="adp-chips">${chips.map(function (c) { return h`${c} `; })}</span>`;
  };
  /** Exception list with the Note / Approve / Use Schedule solution dropdown (A-064..A-067). */
  views.exceptionTable = function (list, o) {
    o = o || {};
    if (!list.length) return UI.empty("No exceptions", "Nothing needs your attention in this pay period.");
    var sevTone = { Error: "red", Warning: "amber", Message: "blue" };
    return h`<div class="adp-tbl-wrap"><table class="adp-tbl"><thead><tr>${o.withEmp ? h`<th>Employee</th>` : ""}<th>Date</th><th>Exception</th><th>Severity</th><th>Description</th><th>Solution</th><th></th></tr></thead><tbody>${list.map(function (e) {
      var opts = [{ value: "Note", label: "Note" }, { value: "Approve", label: "Approve" }, { value: "Use Schedule", label: "Use Schedule" }];
      return h`<tr>${o.withEmp ? h`<td>${E.name(e.empId)}</td>` : ""}<td>${UI.dayLabel(e.date)}</td><td><b>${e.type}</b></td><td>${UI.badge(e.severity, sevTone[e.severity])}</td><td>${e.desc}</td><td>${e.resolved ? h`${UI.badge("Resolved: " + e.resolved.solution, "green")} <span class="adp-muted adp-small">${E.name(e.resolved.by)}</span>` : h`<select class="adp-sel" aria-label="Solution for ${e.type} on ${e.date}" data-sol="${e.key}">${UI.opts(opts, e.severity === "Error" ? "Use Schedule" : "Note")}</select>`}</td><td>${e.resolved ? "" : UI.btn("Apply", "x-resolve", { cls: "sm primary", data: { key: e.key } })}</td></tr>`;
    })}</tbody></table></div>`;
  };
  ADP.on("x-resolve", function (el) {
    var key = el.getAttribute("data-key");
    var row = el.closest("tr");
    var sol = row.querySelector("select[data-sol]").value;
    var doIt = function () { UI.flash(A.resolveException(key, sol)); ADP.render(); };
    if (sol === "Note") UI.confirm({ title: "Note this exception", message: "Noting an exception marks it as reviewed. This cannot be undone.", confirmLabel: "Note it" }).then(function (y) { if (y) doIt(); });
    else doIt();
  });

  /* ---------------- grid rows ---------------- */
  var ALLOW_FIELDS = { inT: 1, outT: 1, outType: 1, payCode: 1, minutes: 1, dept: 1, job: 1, loc: 1, note: 1, reason: 1, date: 1 };
  function srcOf(x) {
    return { date: x.date, inT: x.inAt ? D.fmtTime(x.inAt) : "", outT: x.outAt ? D.fmtTime(x.outAt) : "", outType: x.outType || "", payCode: x.payCode, minutes: x.inAt ? "" : x.units ? String(x.units) : x.minutes ? TS.dur.hm(x.minutes) : "", dept: x.dept, job: x.job, loc: x.loc, note: x.note || "" };
  }
  function errFor(dr, id, f) { return dr && dr.errors.filter(function (e) { return e.id === id && e.field === f; })[0]; }
  function cellIn(dr, id, f, val, ro, ph, label) {
    var bad = errFor(dr, id, f);
    var chg = dr && ((dr.edits[id] && dr.edits[id][f] !== undefined) || id.indexOf("new") === 0);
    return h`<input class="cell${bad ? " bad" : ""}${chg && !bad ? " chg" : ""}" data-chg="g-cell" data-row="${id}" data-f="${f}" value="${val}" ${ph ? raw('placeholder="' + TS.esc(ph) + '"') : ""} ${ro ? raw("disabled") : ""} aria-label="${label}" ${bad ? raw('title="' + TS.esc(bad.msg) + '"') : ""} autocomplete="off" />`;
  }
  function cellSel(dr, id, f, list, val, ro, label) {
    var bad = errFor(dr, id, f);
    var chg = dr && ((dr.edits[id] && dr.edits[id][f] !== undefined) || id.indexOf("new") === 0);
    return h`<select class="cell${bad ? " bad" : ""}${chg && !bad ? " chg" : ""}" data-chg="g-cell" data-row="${id}" data-f="${f}" ${ro ? raw("disabled") : ""} aria-label="${label}" ${bad ? raw('title="' + TS.esc(bad.msg) + '"') : ""}>${UI.opts(list, val)}</select>`;
  }
  function lists() {
    var s = S();
    return {
      codes: s.payCodes.filter(function (c) { return c.active; }).map(function (c) { return { value: c.code, label: c.code + " " + c.name }; }),
      depts: s.laborCats.depts.map(function (d) { return { value: d.code, label: d.code + " " + d.name }; }),
      jobs: s.laborCats.jobs.map(function (j) { return { value: j.id, label: j.name }; }),
      locs: s.laborCats.locs.filter(function (l) { return l.active; }).map(function (l) { return { value: l.id, label: l.code + " " + l.name }; }),
      out: ADP.OUT_TYPES.map(function (o) { return { value: o.v, label: o.l }; }),
      reasons: [{ value: "", label: "Select reason" }].concat(s.editReasons.filter(function (r) { return r.active; }).map(function (r) { return { value: r.id, label: r.name }; })),
    };
  }
  function rowState(tc, r) {
    var ex = tc.dayMap[r.date].exceptions.filter(function (e) { return e.pairId === r.id && !e.resolved; });
    if (r.pair && r.pair.adj) return "adjustment";
    if (r.pair && r.pair.dirty) return "unprocessed";
    if (ex.some(function (e) { return e.severity === "Error"; })) return "error";
    if (ex.some(function (e) { return e.severity === "Warning"; })) return "warning";
    return "processed";
  }
  function gridRows(tc, p, dr, can, pf, L) {
    var out = [];
    var signed = !!E.tcState(p.id, tc.periodId).signedOff;
    tc.days.forEach(function (d) {
      var rows = d.rows.filter(function (r) { return !(r.pair && r.pair.adj); });
      var dayEx = d.exceptions.filter(function (e) { return !e.resolved && !e.pairId; });
      var dayCls = "day-" + d.date;
      if (!rows.length) {
        var ghostT = d.sched ? D.fmtTime(d.sched[0].start) : "";
        var ghostO = d.sched ? D.fmtTime(d.sched[d.sched.length - 1].end) : "";
        out.push(h`<tr class="daysep${signed ? " signed" : ""}" id="${dayCls}"><td>${dateCell(d, can)}</td><td></td><td class="adp-ghost">${ghostT}</td><td></td><td class="adp-ghost">${ghostO}</td><td></td><td class="r"></td><td class="r">0:00</td>${extraCols(null, pf, null)}<td></td></tr>`);
        return;
      }
      var dayCum = 0;
      rows.forEach(function (r, i) {
        var x = r.pair;
        var id = r.id;
        var ed = x && dr && dr.edits[id] ? dr.edits[id] : {};
        var base = x ? srcOf(x) : null;
        var v = function (f) { return ed[f] !== undefined ? ed[f] : base ? base[f] : ""; };
        var del = dr && dr.dels[id];
        var ro = !can || !x || del || signed;
        var state = rowState(tc, r);
        var red = r.open && !(ed.outT);
        var last = i === rows.length - 1;
        var hoursRo = ro || !!(x && (x.inAt || ed.inT));
        var mins = r.minutes;
        dayCum += mins || 0;
        var totCell = "";
        if (pf.totCol === "all") totCell = (fmtH(mins, pf) || "0:00") + " / " + fmtH(dayCum, pf);
        else if (pf.totCol === "shift") totCell = fmtH(mins, pf) || "";
        else if (pf.totCol === "cumulative") totCell = fmtH(dayCum, pf);
        else if (last) totCell = fmtH(d.paid, pf) || "0:00";
        var tip = d.exceptions.filter(function (e) { return e.pairId === id && !e.resolved; }).map(function (e) { return e.type + ": " + e.desc; }).join(" ");
        out.push(h`<tr class="${i === 0 ? "daysep" : ""}${signed ? " signed" : ""}${del ? " adp-struck" : ""}" id="${i === 0 ? dayCls : ""}" data-row-id="${id}">
          <td>${i === 0 ? dateCell(d, can) : ""}</td>
          <td class="c" ${tip ? raw('title="' + TS.esc(tip) + '"') : ""}>${r.gen ? "" : UI.pairStatus(state)}${x && x.approved ? h`<span class="adp-si adp-si-green" title="Approved by ${E.name(x.approved.by)} ${UI.stamp(x.approved.at)}" role="img" aria-label="Approved">${UI.icon("check", 13)}</span>` : ""}</td>
          <td class="${red ? "redcell" : ""}">${x ? cellIn(dr, id, "inT", v("inT"), ro, "8:30 AM", "Time In " + d.date) : r.gen ? raw('<span class="adp-ghost">' + (r.gen === "holiday" ? "Holiday" : "Scheduled") + "</span>") : ""}</td>
          <td>${x ? cellSel(dr, id, "outType", L.out, v("outType"), ro || !(x.inAt || ed.inT), "Out Type " + d.date) : ""}</td>
          <td class="${red ? "redcell" : ""}">${x ? cellIn(dr, id, "outT", v("outT"), ro, red ? "missing" : "5:00 PM", "Time Out " + d.date) : ""}</td>
          <td>${x ? cellSel(dr, id, "payCode", L.codes, v("payCode"), ro, "Pay Code " + d.date) : r.code}</td>
          <td class="r">${x && !hoursRo ? cellIn(dr, id, "minutes", v("minutes"), false, "8:00", "Hours " + d.date) : r.units && r.kind === "supplemental" ? TS.num(r.units, 2) + " units" : fmtH(mins, pf)}</td>
          <td class="r adp-num">${pf.totCol === "daily" ? (last ? fmtH(d.paid, pf) || "0:00" : "") : totCell}</td>
          ${extraCols(x, pf, { dr: dr, id: id, v: v, ro: ro, L: L, d: d })}
          <td class="r">${x && can && !signed ? h`${!x.approved && ADP.role() !== "Employee" && !x.adj ? h`<button type="button" class="adp-ic-btn" data-act="g-appr-pair" data-id="${id}" aria-label="Approve this time pair" title="Approve time pair">${UI.icon("check", 13)}</button> ` : ""}<button type="button" class="adp-ic-btn" data-act="g-del" data-id="${id}" aria-label="${del ? "Undo delete" : "Delete time pair"}" title="${del ? "Undo delete" : "Delete"}">${UI.icon(del ? "swap" : "trash", 13)}</button>` : ""}</td></tr>`);
      });
      if (dayEx.length) out.push(h`<tr><td></td><td colspan="30" class="adp-small adp-muted">${dayEx.map(function (e) { return UI.badge(e.type, e.severity === "Error" ? "red" : "amber"); })} ${dayEx[0].desc}</td></tr>`);
    });
    return out;
  }
  function dateCell(d, can) {
    return h`<b>${D.fmt(d.date, "ddd M/D")}</b>${d.holiday ? h`<div class="adp-small adp-ok">${d.holiday}</div>` : ""}${can ? h` <button type="button" class="adp-ic-btn" data-act="g-addday" data-date="${d.date}" aria-label="Add a time pair on ${D.fmt(d.date, "MMM D")}" title="Add row for this day">${UI.icon("plus", 12)}</button>` : ""}`;
  }
  function extraCols(x, pf, c) {
    var cols = [];
    if (pf.dept) cols.push(x ? cellSel(c.dr, c.id, "dept", c.L.depts, c.v("dept"), c.ro, "Department " + c.d.date) : "");
    if (pf.job) cols.push(x ? cellSel(c.dr, c.id, "job", c.L.jobs, c.v("job"), c.ro, "Job " + c.d.date) : "");
    if (pf.loc) cols.push(x ? cellSel(c.dr, c.id, "loc", c.L.locs, c.v("loc"), c.ro, "Location " + c.d.date) : "");
    if (pf.reason) cols.push(x ? cellSel(c.dr, c.id, "reason", c.L.reasons, c.dr && c.dr.reasons[c.id] !== undefined ? c.dr.reasons[c.id] : "", c.ro, "Edit reason " + c.d.date) : "");
    if (pf.comment) cols.push(x ? cellIn(c.dr, c.id, "note", c.v("note"), c.ro, "", "Comment " + c.d.date) : "");
    if (!c) { var n = (pf.dept ? 1 : 0) + (pf.job ? 1 : 0) + (pf.loc ? 1 : 0) + (pf.reason ? 1 : 0) + (pf.comment ? 1 : 0); return raw("<td></td>".repeat(n)); }
    return h`${cols.map(function (cc) { return h`<td>${cc}</td>`; })}`;
  }
  function newRows(dr, per, pf, L, can) {
    if (!dr || !dr.adds.length) return "";
    return dr.adds.map(function (a) {
      var id = a.id;
      var v = function (f) { return a[f] !== undefined ? a[f] : ""; };
      var dates = D.range(per.start, per.end).map(function (d) { return { value: d, label: D.fmt(d, "ddd M/D") }; });
      return h`<tr class="adp-newrow" data-row-id="${id}"><td>${cellSel(dr, id, "date", dates, a.date, false, "Date for new row")}</td><td class="c">${UI.icon("plus", 13)}</td><td>${cellIn(dr, id, "inT", v("inT"), false, "8:30 AM", "New Time In")}</td><td>${cellSel(dr, id, "outType", L.out, v("outType"), false, "New Out Type")}</td><td>${cellIn(dr, id, "outT", v("outT"), false, "5:00 PM", "New Time Out")}</td><td>${cellSel(dr, id, "payCode", L.codes, v("payCode"), false, "New Pay Code")}</td><td class="r">${cellIn(dr, id, "minutes", v("minutes"), false, "hours", "New Hours")}</td><td></td>${raw(extraNew(dr, id, v, L, pf))}<td class="r"><button type="button" class="adp-ic-btn" data-act="g-rmnew" data-id="${id}" aria-label="Remove new row">${UI.icon("x", 13)}</button></td></tr>`;
    });
  }
  function extraNew(dr, id, v, L, pf) {
    var cols = [];
    if (pf.dept) cols.push(cellSel(dr, id, "dept", L.depts, v("dept"), false, "New Department"));
    if (pf.job) cols.push(cellSel(dr, id, "job", L.jobs, v("job"), false, "New Job"));
    if (pf.loc) cols.push(cellSel(dr, id, "loc", L.locs, v("loc"), false, "New Location"));
    if (pf.reason) cols.push(cellSel(dr, id, "reason", L.reasons, dr.reasons[id] !== undefined ? dr.reasons[id] : "", false, "New edit reason"));
    if (pf.comment) cols.push(cellIn(dr, id, "note", v("note"), false, "", "New Comment"));
    return cols.map(function (c) { return "<td>" + c.toString() + "</td>"; }).join("");
  }

  /* ---------------- main route ---------------- */
  function tabsDef(role) {
    var t = [{ id: "timecard", label: "Timecard" }, { id: "totals", label: "Totals" }, { id: "schedule", label: "Schedule" }, { id: "supp", label: "Supplemental Pay Codes" }, { id: "balances", label: "Time Off Balances" }, { id: "accruals", label: "Accruals" }, { id: "audits", label: "Audits" }, { id: "approvals", label: "Approvals & Sign Offs" }, { id: "hist", label: "Historical Corrections" }, { id: "target", label: "Target Hours" }];
    return t;
  }
  R("/time/individual", {
    title: "Individual Timecard", roles: ["Manager", "Practitioner"], cap: "team.view", crumb: ["My Team", "Time & Attendance", "Individual Timecard"],
    help: "Edit time pairs in the grid, then Save or Calculate Totals. Approve Timecard needs the employee's approval first unless you approve on their behalf. Sign Off blocks further changes.",
    render: function (q) {
      var s = S();
      var sl = sel(q);
      if (!sl.emp) return h`<div class="adp-page"><h1 class="adp-h1">Individual Timecard</h1>${UI.empty("No employees", "You are not a supervisor of any employee group.")}</div>`;
      var p = E.person(sl.emp);
      var per = E.period(sl.pid);
      var tc = E.timecard(sl.emp, sl.pid);
      var st = E.status(sl.emp, sl.pid);
      var ts = E.tcState(sl.emp, sl.pid);
      var dr = draftFor(sl.emp, sl.pid);
      var pf = prefs();
      var L = lists();
      var gate = A.tcGate(sl.emp, sl.pid);
      var can = gate.ok && A.can("team.edit") && A.canSeeEmp(sl.emp);
      var tab = V.mTab || "timecard";
      var idx = sl.list.indexOf(sl.emp);
      var cls = tc.cls;
      var role = ADP.role();
      var dirty = !!(dr && dr.dirty);
      var gateMsg = !gate.ok ? gate.error : !A.can("team.edit") ? "Your access profile does not allow editing hours." : "";
      var body;
      if (tab === "timecard") body = pf.view === "list" ? listView(tc, p, pf) : gridView(tc, p, dr, can, pf, L, per);
      else if (tab === "totals") body = totalsTab(tc, p, per);
      else if (tab === "schedule") body = scheduleTab(tc, p);
      else if (tab === "supp") body = suppTab(tc, p, per);
      else if (tab === "balances") body = h`${UI.card("Time off balances", ADP.balanceTable(p.id))}${UI.card("Time off requests", requestsTable(p.id))}`;
      else if (tab === "accruals") body = accrualsTab(p);
      else if (tab === "audits") body = auditsTab(p, per);
      else if (tab === "approvals") body = approvalsTab(p, per, tc, st, ts);
      else if (tab === "hist") body = histTab(p, per);
      else body = targetTab(tc, p);
      return h`<div class="adp-page">
        <div class="adp-ph"><h1 class="adp-h1">Individual Timecard</h1>
          <div class="adp-pp"><button type="button" class="adp-ic-btn" data-act="g-emp" data-dir="-1" aria-label="Previous employee" ${idx <= 0 ? "disabled" : ""}>${UI.icon("chevron", 14, "flip")}</button><select class="adp-sel" name="emp" aria-label="Employee" data-chg="g-emp-sel" data-fk="gemp">${UI.opts(sl.list.map(function (id) { return { value: id, label: E.name(id) + " (" + E.person(id).empNo + ")" }; }), sl.emp)}</select><button type="button" class="adp-ic-btn" data-act="g-emp" data-dir="1" aria-label="Next employee" ${idx >= sl.list.length - 1 ? "disabled" : ""}>${UI.icon("chevron", 14)}</button>
          <button type="button" class="adp-ic-btn" data-act="g-pp" data-dir="-1" aria-label="Previous pay period" ${s.periods.indexOf(per) <= 0 ? "disabled" : ""}>${UI.icon("chevron", 14, "flip")}</button>${UI.periodSelect("gper", sl.pid, "g-per-sel")}<button type="button" class="adp-ic-btn" data-act="g-pp" data-dir="1" aria-label="Next pay period" ${s.periods.indexOf(per) >= s.periods.length - 1 ? "disabled" : ""}>${UI.icon("chevron", 14)}</button></div></div>
        <div class="adp-empbar"><div>${UI.person(p, 30)} <span class="adp-muted">${p.title} | ${E.cls(p).name} | ${(ADP.ENTRY_TYPES.filter(function (x) { return x.v === p.entryType; })[0] || {}).l}</span></div><div>${UI.status(per.status)} ${views.statusChips(sl.emp, sl.pid)} ${ts.signedOff || ts.locked ? h`<span class="adp-lockic" title="${ts.signedOff ? "Signed off" : "Locked"}">${UI.icon("lock", 16)}</span>` : ""}</div></div>
        ${gateMsg ? UI.callout(per.status === "Closed" ? "info" : "warn", gateMsg) : ""}
        ${dr && dr.errors.length ? UI.callout("err", h`<b>Fix these before saving:</b><ul class="adp-errlist">${dr.errors.slice(0, 12).map(function (e) { return h`<li>${rowLabel(tc, dr, e.id)}: ${e.msg}</li>`; })}</ul>`) : ""}
        ${UI.tabs(tabsDef(role), tab, "g-tab")}
        ${tab === "timecard" ? actionBar(p, per, tc, st, ts, dr, can, pf, gate) : ""}
        ${body}
        ${tab === "timecard" ? h`${UI.card("Exceptions", views.exceptionTable(tc.exceptions.filter(function (e) { return e.severity !== "Message" || !e.resolved; }), {}), h`<span class="adp-muted">${E.unresolved(tc).length} unresolved</span>`)}${p.entryType === "clocking" ? UI.card("Punch log", punchLog(p, per), null) : ""}` : ""}
      </div>`;
    },
  });
  function rowLabel(tc, dr, id) {
    var add = dr.adds.filter(function (a) { return a.id === id; })[0];
    if (add) return "New row (" + D.fmt(add.date, "ddd M/D") + ")";
    var r = tc.rows.filter(function (x) { return x.id === id; })[0];
    return r ? D.fmt(r.date, "ddd M/D") : id;
  }
  function punchLog(p, per) {
    var s = S();
    var list = s.punchLog.filter(function (x) { return x.empId === p.id && x.at.slice(0, 10) >= per.start && x.at.slice(0, 10) <= per.end; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 14);
    return list.length ? UI.table([{ label: "Time", render: function (x) { return UI.stamp(x.at); } }, { label: "Punch", key: "code" }, { label: "Source", key: "source" }, { label: "Clock / device", render: function (x) { return x.clock || ""; } }, { label: "IP", render: function (x) { return x.ip || ""; } }, { label: "Location", render: function (x) { return x.geo || ""; } }], list, { cls: "adp-tbl-sm" }) : UI.empty("No punches logged in this period");
  }
  function actionBar(p, per, tc, st, ts, dr, can, pf, gate) {
    var role = ADP.role();
    var closed = per.status === "Closed";
    var canAppr = A.can("team.approve") && A.canSeeEmp(p.id) && p.id !== uid();
    var dirty = !!(dr && dr.dirty);
    return h`<div class="adp-actbar" role="toolbar" aria-label="Timecard actions">
      ${UI.btn("Approve Timecard", "g-appr-menu", { cls: "primary", icon: "check", disabled: closed || !canAppr || !!ts.signedOff, title: !canAppr ? "You cannot approve this timecard" : "" })}
      ${UI.btn("Remove Approval", "g-unappr-menu", { disabled: closed || !A.can("team.approve") || !!ts.signedOff })}
      ${UI.btn("Sign Off", "g-signoff", { disabled: closed || !!ts.signedOff || !A.can("signoff") })}
      ${ts.signedOff ? UI.btn("Remove Sign-Off", "g-unsignoff", { disabled: closed || !A.can("signoff") }) : ""}
      <span class="adp-sepv"></span>
      ${UI.btn("Calculate Totals", "g-calc", { disabled: !can && !dirty })}
      ${UI.btn("Save", "g-save", { cls: dirty ? "adp-orange-btn" : "", icon: "check", id: "btn-save", disabled: !can, title: dirty ? "You have unsaved changes" : "" })}
      ${UI.btn("Refresh", "g-refresh")}
      ${UI.btn("Add Row", "g-addrow", { icon: "plus", disabled: !can })}
      <span class="adp-sepv"></span>
      ${UI.btn("GoTo", "g-goto")}
      ${UI.btn("Rule Analysis", "g-rules")}
      ${UI.btn("Show Pay Class", "g-payclass")}
      ${UI.btn(pf.view === "list" ? "Table view" : "List view", "g-view")}
      ${UI.btn("Preferences", "g-prefs", { icon: "gear" })}
      ${UI.btn("Legend", "legend")}
      ${A.can("lock") ? UI.btn(ts.locked ? "Unlock Timecard" : "Lock Timecard", "g-lock", { icon: ts.locked ? "unlock" : "lock", disabled: closed }) : ""}
      ${dirty ? h`<span class="adp-orange"><b>Unsaved changes</b></span>` : ""}
    </div>`;
  }
  function gridView(tc, p, dr, can, pf, L, per) {
    var pfc = (pf.dept ? 1 : 0) + (pf.job ? 1 : 0) + (pf.loc ? 1 : 0) + (pf.reason ? 1 : 0) + (pf.comment ? 1 : 0);
    var rows = gridRows(tc, p, dr, can, pf, L);
    var wkTot = tc.weeks.map(function (w, i) { return h`<tr class="wk"><td colspan="6">Week ${i + 1} total (${D.fmt(w.start, "M/D")} - ${D.fmt(w.end, "M/D")})</td><td class="r">${fmtH(w.worked, pf) || "0:00"}</td><td class="r">${fmtH(w.paid, pf) || "0:00"}</td><td colspan="${pfc + 1}">${Object.keys(w.codes).map(function (c) { return c + " " + fmtH(w.codes[c], pf); }).join("   ")}</td></tr>`; });
    var totHdr = TOT_COLS[pf.totCol] || TOT_COLS.daily;
    return h`<div class="adp-card flush"><div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm adp-grid" aria-label="Timecard for ${p.name}"><thead><tr><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Time In</th><th scope="col">Out Type</th><th scope="col">Time Out</th><th scope="col">Pay Code</th><th scope="col" class="r">Hours</th><th scope="col" class="r">${totHdr}</th>${pf.dept ? h`<th scope="col">Department</th>` : ""}${pf.job ? h`<th scope="col">Job</th>` : ""}${pf.loc ? h`<th scope="col">Location</th>` : ""}${pf.reason ? h`<th scope="col">Edit Reason</th>` : ""}${pf.comment ? h`<th scope="col">Comment</th>` : ""}<th scope="col"></th></tr></thead>
      <tbody>${rows}${newRows(dr, per, pf, L, can)}</tbody><tfoot>${wkTot}<tr class="tot"><td colspan="6">Pay period total</td><td class="r">${fmtH(tc.total.worked, pf) || "0:00"}</td><td class="r">${fmtH(tc.total.paid, pf) || "0:00"}</td><td colspan="${pfc + 1}">${Object.keys(tc.total.codes).map(function (c) { return c + " " + fmtH(tc.total.codes[c], pf); }).join("   ")}</td></tr></tfoot></table></div></div>`;
  }
  function listView(tc, p, pf) {
    return h`<div class="adp-grid-list">${tc.days.filter(function (d) { return d.rows.length || d.sched; }).map(function (d) {
      return h`<section class="adp-card"><div class="adp-card-h"><h2>${D.fmt(d.date, "dddd, MMM D")}${d.holiday ? h` <span class="adp-ok">(${d.holiday})</span>` : ""}</h2><b>${fmtH(d.paid, pf) || "0:00"}</b></div><div class="adp-card-b">${d.rows.length ? d.rows.map(function (r) { return h`<div class="adp-mob-row"><span>${r.pair && r.pair.inAt ? UI.time(r.pair.inAt) + " - " + (r.pair.outAt ? UI.time(r.pair.outAt) : "missing") : r.gen === "holiday" ? "Holiday" : "Hours"} ${r.pair && r.pair.outType === "lunch" ? "(Lunch)" : ""}</span><span>${r.code} ${r.kind === "supplemental" ? TS.num(r.units, 2) + " units" : fmtH(r.minutes, pf)}</span></div>`; }) : h`<span class="adp-ghost">Scheduled ${D.fmtTime(d.sched[0].start)} - ${D.fmtTime(d.sched[d.sched.length - 1].end)}</span>`}</div></section>`;
    })}<p class="adp-hint">List view is read-only. Switch to Table view to edit.</p></div>`;
  }

  /* ---------------- tabs ---------------- */
  function totalsTab(tc, p, per) {
    var codes = Object.keys(tc.total.codes);
    var lines = E.payLines(p.id, per.id);
    return h`${UI.card("Totals by pay code", UI.table([{ label: "Pay code", render: function (c) { return c + " " + E.code(c).name; } }].concat(tc.weeks.map(function (w, i) { return { label: "Week " + (i + 1), cls: "r", render: function (c) { return UI.hmBlank(w.codes[c]); } }; })).concat([{ label: "Total", cls: "r", render: function (c) { return h`<b>${UI.hm(tc.total.codes[c])}</b>`; } }, { label: "Decimal", cls: "r", render: function (c) { return UI.dec(tc.total.codes[c]); } }]), codes, { emptyTitle: "No hours in this pay period" }))}
      ${Object.keys(tc.total.units).length ? UI.card("Supplemental units", UI.table([{ label: "Pay code", render: function (c) { return E.code(c).name; } }, { label: "Units", cls: "r", render: function (c) { return TS.num(tc.total.units[c], 2); } }], Object.keys(tc.total.units))) : ""}
      ${UI.card("Estimated earnings (before payroll)", UI.table([{ label: "Earning", render: function (l) { return l.name; } }, { label: "Payroll code", key: "payroll" }, { label: "Hours", cls: "r", render: function (l) { return l.hours.toFixed(2); } }, { label: "Rate", cls: "r", render: function (l) { return l.rate ? TS.money(l.rate) : ""; } }, { label: "Amount", cls: "r", render: function (l) { return TS.money(l.amount); } }], lines, { emptyTitle: "No earnings yet" }), h`<b>Gross ${TS.money(E.gross(p.id, per.id))}</b>`)}`;
  }
  function scheduleTab(tc, p) {
    return UI.card("Scheduled versus worked", UI.table([{ label: "Date", render: function (d) { return UI.dayLabel(d.date); } }, { label: "Scheduled", render: function (d) { return d.sched ? d.sched.map(function (x) { return ADP.shiftLine(x); }).join(", ") : raw('<span class="adp-ghost">Not scheduled</span>'); } }, { label: "Scheduled hrs", cls: "r", render: function (d) { return UI.hmBlank(d.schedMin); } }, { label: "Worked", cls: "r", render: function (d) { return UI.hmBlank(d.worked); } }, { label: "Variance", cls: "r", render: function (d) { var v = d.worked - (d.schedMin || 0); return d.worked || d.schedMin ? (v > 0 ? "+" : v < 0 ? "-" : "") + UI.hm(Math.abs(v)) : ""; } }, { label: "", render: function (d) { return d.flag ? h`<span class="adp-flag">${UI.icon("flag", 14)} ${d.flag === "under" ? "Under schedule" : "Over schedule"}</span>` : ""; } }], tc.days.filter(function (d) { return d.sched || d.worked; })));
  }
  function suppTab(tc, p, per) {
    var rows = tc.rows.filter(function (r) { return r.kind === "supplemental"; });
    return UI.card("Supplemental pay codes", h`${UI.table([{ label: "Date", render: function (r) { return UI.dayLabel(r.date); } }, { label: "Pay code", render: function (r) { return E.code(r.code).name; } }, { label: "Units", cls: "r", render: function (r) { return TS.num(r.units, 2); } }, { label: "Rate per unit", cls: "r", render: function (r) { return TS.money(E.code(r.code).rateAdd); } }, { label: "Amount", cls: "r", render: function (r) { return TS.money(r.units * E.code(r.code).rateAdd); } }, { label: "Comment", render: function (r) { return r.pair ? r.pair.note : ""; } }], rows, { emptyTitle: "No supplemental pay codes", emptyText: "Mileage and similar units appear here. Add them from the Timecard tab with the MILE pay code." })}<p class="adp-hint">Supplemental pay codes pay units (for example miles) instead of hours.</p>`);
  }
  function requestsTable(empId) {
    var list = S().timeOffReq.filter(function (r) { return r.empId === empId; });
    return UI.table([{ label: "Dates", render: function (r) { return D.fmt(r.from, "M/D") + (r.to !== r.from ? " - " + D.fmt(r.to, "M/D/YYYY") : "/" + D.fmt(r.from, "YYYY")); } }, { label: "Type", render: function (r) { return E.code(r.payCode).name; } }, { label: "Hours", cls: "r", render: function (r) { return (E.reqDates(r).length * r.hoursPerDay).toFixed(2); } }, { label: "Status", render: function (r) { return UI.status(r.status); } }], list, { emptyTitle: "No time off requests" });
  }
  function accrualsTab(p) {
    var s = S();
    var canAdj = A.can("accrual.adjust");
    var adjs = s.accrualAdj.filter(function (a) { return a.empId === p.id; });
    return h`${UI.card("Accrual balances", ADP.balanceTable(p.id), canAdj ? UI.btn("Adjust balance", "g-accadj", { cls: "sm primary" }) : "")}
      ${UI.card("Accrual detail by pay period", p.policies.map(E.policy).map(function (pol) {
      var from = p.hired > today().slice(0, 4) + "-01-01" ? p.hired : today().slice(0, 4) + "-01-01";
      var ends = E.periodEnds(from, today());
      var annual = pol.tiers[0].annual;
      var cum = 0;
      return h`<h3>${pol.name} (${pol.engine})</h3>${pol.engine === "Per pay period" ? UI.table([{ label: "Pay period ending", render: function (e) { return UI.date(e); } }, { label: "Earned", cls: "r", render: function () { return (E.balance(p.id, pol.id).policy.tiers.length ? annual / 26 : 0).toFixed(2); } }], ends.slice(-6), { cls: "adp-tbl-sm" }) : h`<p class="adp-muted">${pol.engine === "Hours worked" ? "1 hour accrues for every " + pol.perHours + " hours worked, up to " + pol.cap + " hours." : annual + " hours are granted at the start of each year."} Current balance ${E.balance(p.id, pol.id).balance.toFixed(2)} hours.</p>`}`;
    }), null)}
      ${UI.card("Adjustments", UI.table([{ label: "Date", render: function (a) { return UI.date(a.date); } }, { label: "Plan", render: function (a) { return (E.policy(a.policyId) || {}).name; } }, { label: "Hours", cls: "r", render: function (a) { return (a.hours > 0 ? "+" : "") + a.hours; } }, { label: "Reason", key: "reason" }, { label: "By", render: function (a) { return E.name(a.by); } }], adjs, { emptyTitle: "No manual adjustments" }))}`;
  }
  ADP.on("g-accadj", function () {
    var s = S();
    var empId = V.mEmp;
    var p = E.person(empId);
    UI.formModal({
      title: "Adjust accrual balance: " + p.name, saveLabel: "Apply adjustment",
      body: h`<div class="adp-form">${UI.field("Plan", UI.select("policyId", p.policies.map(function (id) { return { value: id, label: E.policy(id).name }; }), p.policies[0]))}${UI.field("Hours to add (use a minus sign to remove)", UI.input("hours", "", { ph: "+8 or -4" }))}${UI.field("Reason (required)", UI.textarea("reason", "", { rows: 2 }))}</div>`,
      save: function (v) { return A.adjustAccrual(empId, v.policyId, parseFloat(v.hours), v.reason); },
    });
  });
  function auditsTab(p, per) {
    var list = S().audit.filter(function (a) { return a.empId === p.id && (!a.date || (a.date >= per.start && a.date <= per.end)); });
    return UI.card("Audit trail", UI.table([{ label: "When", render: function (a) { return UI.stamp(a.at); } }, { label: "By", render: function (a) { return E.name(a.by); } }, { label: "Type", render: function (a) { return a.kind; } }, { label: "Date", render: function (a) { return a.date ? UI.date(a.date) : ""; } }, { label: "Field", key: "field" }, { label: "Old value", key: "old" }, { label: "New value", key: "nw" }, { label: "Edit reason", key: "reason" }, { label: "Detail", key: "text" }], list.slice(0, 120), { emptyTitle: "No audit entries", emptyText: "Edits, approvals and exception solutions are recorded here." }));
  }
  function approvalsTab(p, per, tc, st, ts) {
    var wk = tc.weeks.map(function (w, i) {
      var rows = tc.rows.filter(function (r) { return r.pair && !r.pair.adj && r.date >= w.start && r.date <= w.end; });
      var ap = rows.filter(function (r) { return r.pair.approved; });
      var who = TS.uniq(ap.map(function (r) { return E.name(r.pair.approved.by); })).join(", ");
      var latest = ap.map(function (r) { return r.pair.approved.at; }).sort().pop();
      return { week: "Week " + (i + 1), range: D.fmt(w.start, "M/D") + " - " + D.fmt(w.end, "M/D"), n: ap.length + " of " + rows.length + " time pairs approved", who: who, at: latest };
    });
    var chains = [];
    tc.rows.forEach(function (r) {
      if (!r.pair || !r.pair.approvalChain || !r.pair.approvalChain.length) return;
      var chain = r.pair.approvalChain.map(function (a) { return E.name(a.by) + " " + UI.stamp(a.at); }).join(" → ");
      chains.push({ date: UI.date(r.date), pair: r.pair.inAt ? D.fmtTime(r.pair.inAt) + " - " + (r.pair.outAt ? D.fmtTime(r.pair.outAt) : "open") : r.pair.payCode + " " + UI.hm(r.pair.minutes || 0), chain: chain });
    });
    return h`${UI.card("Approvals", UI.kv([["Employee approval", ts.empApproval ? "Approved " + UI.stamp(ts.empApproval.at) + " by " + E.name(ts.empApproval.by) + (ts.empApproval.onBehalf ? " (on behalf of the employee)" : "") : st.empRequired ? "Not approved" : "Not required"], ["Manager approval", st.mgrRequired ? st.mgr + (st.partial ? " (partial)" : "") : "Not required"], ["WFM approval status", st.wfm], ["Sign-off", ts.signedOff ? "Signed off " + UI.stamp(ts.signedOff.at) + " by " + E.name(ts.signedOff.by) : "Not signed off"], ["Locked by practitioner", ts.locked ? "Yes" : "No"], ["Pay period status", per.status]]))}
      ${UI.card("Manager approvals by week", UI.table([{ label: "Week", key: "week" }, { label: "Dates", key: "range" }, { label: "Approved", key: "n" }, { label: "Approved by", key: "who" }, { label: "Last approved", render: function (r) { return r.at ? UI.stamp(r.at) : ""; } }], wk))}
      ${chains.length ? UI.card("Multi-approver chains (time pairs)", UI.table([{ label: "Date", key: "date" }, { label: "Time pair", key: "pair" }, { label: "Approval chain", key: "chain" }], chains)) : ""}`;
  }
  function histTab(p, per) {
    var s = S();
    var list = s.pairs.filter(function (x) { return x.empId === p.id && x.adj; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var can = A.can("adjust.payroll") && A.acp("historical") === "Edit";
    return UI.card("Historical corrections", h`${UI.table([{ label: "Original date", render: function (x) { return UI.date(x.date); } }, { label: "Pay code", render: function (x) { return x.payCode; } }, { label: "Hours", cls: "r", render: function (x) { return (x.adj.negative ? "-" : "") + UI.hm(x.minutes); } }, { label: "Reason", render: function (x) { return x.adj.reason; } }, { label: "Paid in", render: function (x) { var pp = E.period(x.adj.postPeriodId); return pp ? UI.periodLabel(pp) : ""; } }, { label: "Entered by", render: function (x) { return E.name(x.createdBy); } }], list, { emptyTitle: "No historical corrections", emptyText: "Corrections to closed pay periods are entered as payroll adjustments and paid in the current period." })}${can ? h`<div class="adp-tile-f">${UI.btn("Add payroll adjustment", "g-adj", { cls: "primary" })}</div>` : h`<p class="adp-hint">Only practitioners with the Historical Corrections access can add adjustments.</p>`}`);
  }
  ADP.on("g-adj", function () { if (views.adjustmentDialog) views.adjustmentDialog(V.mEmp); });
  function targetTab(tc, p) {
    var cls = tc.cls;
    var target = cls.timeGen === "autopay" ? cls.autoPayHours / 2 : 40;
    return UI.card("Target hours", h`<p class="adp-muted">Target is ${target} hours per week for the ${cls.name} pay class. Overtime applies after 40:00 in a workweek.</p>${UI.table([{ label: "Week", render: function (w) { return D.fmt(w.start, "MMM D") + " - " + D.fmt(w.end, "MMM D"); } }, { label: "Target", cls: "r", render: function () { return target + ":00"; } }, { label: "Worked / paid", cls: "r", render: function (w) { return UI.hm(w.paid); } }, { label: "Remaining", cls: "r", render: function (w) { return w.paid >= target * 60 ? "0:00" : UI.hm(target * 60 - w.paid); } }, { label: "Over target", cls: "r", render: function (w) { return UI.hmBlank(Math.max(0, w.paid - target * 60)); } }, { label: "Progress", render: function (w) { var pc = Math.min(100, Math.round(w.paid / (target * 60) * 100)); return h`<div class="adp-prog" role="progressbar" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div>`; } }], tc.weeks)}`);
  }

  /* ---------------- handlers ---------------- */
  function go(emp, per, tab) { UI.go("/time/individual", { emp: emp || V.mEmp, period: per || V.mPeriod }); if (tab) V.mTab = tab; }
  ADP.on("g-tab", function (el) { V.mTab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.onChange("g-emp-sel", function (el) { var v = el.value; ADP.guard(function () { V.draft = null; go(v); }); el.value = V.mEmp; });
  ADP.on("g-emp", function (el) { var sl = sel({}); var i = sl.list.indexOf(sl.emp) + parseInt(el.getAttribute("data-dir"), 10); if (sl.list[i]) ADP.guard(function () { V.draft = null; go(sl.list[i]); }); });
  ADP.onChange("g-per-sel", function (el) { var v = el.value; ADP.guard(function () { V.draft = null; go(null, v); }); el.value = V.mPeriod; });
  ADP.on("g-pp", function (el) { var s = S(); var i = s.periods.indexOf(E.period(V.mPeriod)) + parseInt(el.getAttribute("data-dir"), 10); if (s.periods[i]) ADP.guard(function () { V.draft = null; go(null, s.periods[i].id); }); });

  ADP.onChange("g-cell", function (el) {
    var id = el.getAttribute("data-row");
    var f = el.getAttribute("data-f");
    var dr = ensureDraft(V.mEmp, V.mPeriod);
    var add = dr.adds.filter(function (a) { return a.id === id; })[0];
    if (f === "reason") dr.reasons[id] = el.value;
    else if (add) add[f] = el.value;
    else {
      dr.edits[id] = dr.edits[id] || {};
      dr.edits[id][f] = el.value;
      if (dr.reasons[id] === undefined) {
        var dflt = defReason() || "";
        dr.reasons[id] = dflt;
        var rs = el.closest("tr").querySelector('[data-f="reason"]');
        if (rs) rs.value = dflt;
      }
    }
    if (add && dr.reasons[id] === undefined) {
      dr.reasons[id] = defReason() || "";
      var rs2 = el.closest("tr").querySelector('[data-f="reason"]');
      if (rs2) rs2.value = dr.reasons[id];
    }
    el.classList.add("chg");
    el.classList.remove("bad");
    dr.dirty = true;
    var sb = document.getElementById("btn-save");
    if (sb) { sb.classList.add("adp-orange-btn"); sb.title = "You have unsaved changes"; }
  });
  ADP.on("g-addday", function (el) { addRow(el.getAttribute("data-date")); });
  ADP.on("g-addrow", function () { var per = E.period(V.mPeriod); var d = today() >= per.start && today() <= per.end ? today() : per.start; addRow(d); });
  function addRow(date) {
    var p = E.person(V.mEmp);
    var dr = ensureDraft(V.mEmp, V.mPeriod);
    dr.seq += 1;
    var hoursBased = p.entryType === "hours";
    dr.adds.push({ id: "new" + dr.seq, date: date, inT: "", outT: "", outType: "", payCode: "REG", minutes: "", dept: p.deptCode, job: p.jobId, loc: p.locId, note: "" });
    dr.reasons["new" + dr.seq] = defReason() || "";
    dr.dirty = true;
    ADP.render();
  }
  ADP.on("g-rmnew", function (el) { var dr = draftFor(V.mEmp, V.mPeriod); if (!dr) return; var id = el.getAttribute("data-id"); dr.adds = dr.adds.filter(function (a) { return a.id !== id; }); dr.errors = dr.errors.filter(function (e) { return e.id !== id; }); recompute(dr); ADP.render(); });
  ADP.on("g-del", function (el) {
    var dr = ensureDraft(V.mEmp, V.mPeriod);
    var id = el.getAttribute("data-id");
    if (dr.dels[id]) delete dr.dels[id]; else { dr.dels[id] = true; if (dr.reasons[id] === undefined) dr.reasons[id] = defReason() || ""; }
    recompute(dr);
    dr.dirty = true;
    ADP.render();
  });
  function recompute(dr) { dr.dirty = Object.keys(dr.edits).length > 0 || dr.adds.length > 0 || Object.keys(dr.dels).length > 0; }
  function payload(dr) {
    var s = S();
    var tc = E.timecard(dr.empId, dr.pid);
    var rows = [];
    var dels = [];
    Object.keys(dr.edits).forEach(function (id) {
      if (dr.dels[id]) return;
      var r = tc.rows.filter(function (x) { return x.id === id && x.pair; })[0];
      if (!r) return;
      var x = r.pair;
      var base = srcOf(x);
      var e = dr.edits[id];
      var m = Object.assign({}, base, e);
      var hoursRow = !x.inAt && !m.inT;
      rows.push({ id: id, date: m.date, inT: m.inT, outT: m.outT, outType: m.outType, payCode: m.payCode, minutes: hoursRow ? m.minutes : 0, units: E.code(m.payCode).type === "units" ? parseFloat(m.minutes) || 0 : 0, dept: m.dept, job: m.job, loc: m.loc, rateMod: x.rateMod || "", shiftOvr: x.shiftOvr || "", note: m.note, reason: dr.reasons[id] });
    });
    dr.adds.forEach(function (a) { rows.push({ id: a.id, date: a.date, inT: a.inT, outT: a.outT, outType: a.outType, payCode: a.payCode, minutes: a.inT || a.outT ? 0 : a.minutes, units: E.code(a.payCode).type === "units" ? parseFloat(a.minutes) || 0 : 0, dept: a.dept, job: a.job, loc: a.loc, rateMod: "", shiftOvr: "", note: a.note, reason: dr.reasons[a.id] }); });
    Object.keys(dr.dels).forEach(function (id) { dels.push({ id: id, reason: dr.reasons[id] }); });
    return { rows: rows, deletes: dels };
  }
  function doSave(calculate) {
    var dr = draftFor(V.mEmp, V.mPeriod);
    if (!dr || !dr.dirty) {
      if (calculate) { var rc = A.calculate(V.mEmp, V.mPeriod); UI.flash(rc, "Totals calculated."); ADP.render(); return; }
      UI.flash({ ok: true, message: "There are no changes to save." }); return;
    }
    var pl = payload(dr);
    var r = A.saveTimecard(dr.empId, dr.pid, pl, { calculate: calculate });
    if (!r.ok) {
      dr.errors = r.errors || [];
      if (!dr.errors.length) UI.flash(r);
      else TS.ui.toast(r.error + " (" + dr.errors.length + ")", { type: "error", ms: 6000 });
      ADP.render();
      return;
    }
    V.draft = null;
    UI.flash({ ok: true, message: calculate ? "Saved and calculated. " + r.changed + " change" + (r.changed === 1 ? "" : "s") + " applied; approvals were cleared if the timecard had any." : "Saved. Choose Calculate Totals to process the changes." });
    ADP.render();
  }
  ADP.on("g-save", function () { doSave(false); });
  ADP.on("g-calc", function () { doSave(true); });
  ADP.on("g-refresh", function () { ADP.guard(function () { V.draft = null; TS.ui.toast("Timecard refreshed.", { type: "success" }); ADP.render(); }); });
  ADP.on("g-view", function () { setPref({ view: prefs().view === "list" ? "table" : "list" }); });
  function setPref(patch) { A.mut(function (st) { st.prefs[uid()] = st.prefs[uid()] || {}; st.prefs[uid()].grid = Object.assign({}, DEF_PREFS, st.prefs[uid()].grid || {}, patch); }); ADP.render(); }
  ADP.on("g-prefs", function () {
    var pf = prefs();
    UI.formModal({
      title: "Timecard Preferences", saveLabel: "Save preferences",
      body: h`<p class="adp-muted">Timecard Manager Preferences: choose columns and how totals display on the Individual Timecard grid.</p><div>${UI.checkbox("dept", pf.dept, "Department")}${UI.checkbox("job", pf.job, "Job")}${UI.checkbox("loc", pf.loc, "Location")}${UI.checkbox("reason", pf.reason, "Edit Reason")}${UI.checkbox("comment", pf.comment, "Comment (notes on time pairs)")}</div><div class="adp-form">${UI.field("Hours format", UI.select("fmt", [{ value: "hm", label: "Hours and minutes (8:30)" }, { value: "dec", label: "Decimal hours (8.50)" }], pf.fmt))}${UI.field("Default view", UI.select("view", [{ value: "table", label: "Table (editable)" }, { value: "list", label: "List (read-only)" }], pf.view))}${UI.field("Totals column", UI.select("totCol", [{ value: "daily", label: "Daily Total (one total per day)" }, { value: "shift", label: "Shift Total (per time pair)" }, { value: "cumulative", label: "Cumulative (running within the day)" }, { value: "all", label: "Shift + Cumulative" }], pf.totCol || "daily"))}</div>`,
      save: function (v) { setPref({ dept: !!v.dept, job: !!v.job, loc: !!v.loc, reason: !!v.reason, comment: !!v.comment, fmt: v.fmt, view: v.view, totCol: v.totCol || "daily" }); return { ok: true, message: "Preferences saved." }; },
    });
  });
  ADP.on("g-goto", function () {
    var per = E.period(V.mPeriod);
    UI.formModal({
      title: "GoTo date", saveLabel: "Go",
      body: h`<div class="adp-form">${UI.field("Date", UI.input("date", today() >= per.start && today() <= per.end ? today() : per.start, { type: "date" }))}</div>`,
      save: function (v) {
        if (!v.date || v.date < per.start || v.date > per.end) return { ok: false, error: "Choose a date between " + UI.date(per.start) + " and " + UI.date(per.end) + ".", errors: { date: "Date is outside this pay period." } };
        setTimeout(function () { var row = document.getElementById("day-" + v.date); if (row) { row.scrollIntoView({ block: "center" }); row.classList.add("adp-flash"); setTimeout(function () { row.classList.remove("adp-flash"); }, 2200); } }, 30);
        return { ok: true, message: "Showing " + D.fmt(v.date, "dddd MMM D") + "." };
      },
    });
  });
  ADP.on("g-payclass", function () {
    var tc = E.timecard(V.mEmp, V.mPeriod);
    var s = S();
    var ots = (tc.wr.overtimeIds || []).map(function (i) { return TS.byId(s.overtimes, i); }).filter(Boolean);
    UI.modal({ title: "Pay Class: " + tc.cls.name, size: "md", body: h`${UI.kv([["Description", tc.cls.desc], ["Work rule", tc.wr.name], ["Punch rounding", tc.rule ? tc.rule.name : "None"], ["Meal rule", tc.meal.name || "None"], ["Employee approval", tc.cls.empApproval ? "Required" : "Not required"], ["Manager approval", tc.cls.mgrApproval ? "Required" : "Not required"], ["Time generation", { none: "None (clocking)", schedule: "Generate from schedule", autopay: "Automatic Pay " + tc.cls.autoPayHours + " hours" }[tc.cls.timeGen]], ["Regular rate", tc.cls.regularRate === "weighted" ? "Weighted average (differentials included)" : "Base rate"]])}<h3>Overtime rules</h3>${ots.length ? h`<ul>${ots.map(function (o) { return h`<li>${o.name}: ${o.mult}x after ${TS.dur.hm(o.thresholdMin)} (${o.reset})</li>`; })}</ul>` : h`<p class="adp-muted">No overtime rules apply.</p>`}`, actions: [{ label: "Close", primary: true }] });
  });
  ADP.on("g-rules", function () {
    var tc = E.timecard(V.mEmp, V.mPeriod);
    var rows = tc.rows.filter(function (r) { return r.pair && r.pair.inAt; });
    UI.modal({
      title: "Rule Analysis", size: "xl",
      body: h`<p class="adp-muted">How each punch was processed: rounding (${tc.rule ? tc.rule.name : "none"}), meal deduction (${tc.meal.name || "none"}) and overtime allocation.</p>${UI.table([{ label: "Date", render: function (r) { return UI.dayLabel(r.date); } }, { label: "Shift", render: function (r) { return r.shift ? D.fmtTime(r.shift.start) + " - " + D.fmtTime(r.shift.end) : raw('<span class="adp-ghost">None</span>'); } }, { label: "Raw in", render: function (r) { return UI.time(r.pair.inAt); } }, { label: "Raw out", render: function (r) { return r.pair.outAt ? UI.time(r.pair.outAt) : "open"; } }, { label: "Rounded in", render: function (r) { return r.inR != null ? UI.time(E.fromAbs(r.inR)) : ""; } }, { label: "Rounded out", render: function (r) { return r.outR != null && !r.open ? UI.time(E.fromAbs(r.outR)) : ""; } }, { label: "Raw hrs", cls: "r", render: function (r) { return UI.hm(r.raw); } }, { label: "Meal ded.", cls: "r", render: function (r) { return UI.hmBlank(r.deduct); } }, { label: "Net hrs", cls: "r", render: function (r) { return UI.hm(r.minutes); } }, { label: "Allocated to", render: function (r) { return Object.keys(r.alloc).filter(function (c) { return r.alloc[c] > 0; }).map(function (c) { return c + " " + UI.hm(r.alloc[c]); }).join(", "); } }, { label: "Premiums", render: function (r) { return Object.keys(r.prem).map(function (c) { return c + " " + UI.hm(r.prem[c]); }).join(", "); } }], rows, { cls: "adp-tbl-sm", emptyTitle: "No clock punches in this pay period" })}`,
      actions: [{ label: "Close", primary: true }],
    });
  });

  /* approvals and sign-off */
  function pickDay(title, cb) {
    var per = E.period(V.mPeriod);
    UI.formModal({
      title: title, saveLabel: "Approve day",
      body: h`<div class="adp-form">${UI.field("Date", UI.input("date", today() >= per.start && today() <= per.end ? today() : per.start, { type: "date" }))}</div>`,
      save: function (v) { if (!v.date || v.date < per.start || v.date > per.end) return { ok: false, error: "Choose a date inside the pay period.", errors: { date: "Date is outside this pay period." } }; return cb(v.date); },
    });
  }
  function mgrApprove(scope, onBehalf) {
    var r = A.mgrApprove(V.mEmp, V.mPeriod, scope, { onBehalf: onBehalf });
    if (!r.ok && r.code === "needEmp") {
      UI.confirm({ title: "Employee has not approved", message: r.error + " Approve on behalf of " + E.name(V.mEmp) + " and then approve as manager?", confirmLabel: "Approve on behalf" }).then(function (yes) { if (yes) { UI.flash(A.mgrApprove(V.mEmp, V.mPeriod, scope, { onBehalf: true })); ADP.render(); } });
      return;
    }
    UI.flash(r);
    ADP.render();
  }
  ADP.on("g-appr-menu", function (el) {
    var tc = E.timecard(V.mEmp, V.mPeriod);
    var items = [{ label: "Approve entire timecard", onClick: function () { guardSaved(function () { mgrApprove({ type: "timecard" }); }); } }].concat(tc.weeks.map(function (w, i) { return { label: "Approve Week " + (i + 1) + " (" + D.fmt(w.start, "M/D") + " - " + D.fmt(w.end, "M/D") + ")", onClick: function () { guardSaved(function () { mgrApprove({ type: "week", weekStart: w.start }); }); } }; })).concat([{ label: "Approve a day...", onClick: function () { pickDay("Approve a day", function (d) { var r = A.mgrApprove(V.mEmp, V.mPeriod, { type: "day", date: d }, {}); return r; }); } }, { divider: true }, { label: "Approve on behalf of employee (entire timecard)", onClick: function () { guardSaved(function () { mgrApprove({ type: "timecard" }, true); }); } }]);
    TS.ui.menu(el, items, {});
  });
  function guardSaved(fn) {
    if (ADP.isDirty()) { UI.flash({ ok: false, error: "Save or discard your timecard changes before approving." }); return; }
    fn();
  }
  ADP.on("g-appr-pair", function (el) { guardSaved(function () { UI.flash(A.mgrApprove(V.mEmp, V.mPeriod, { type: "pair", pairId: el.getAttribute("data-id") }, {})); ADP.render(); }); });
  ADP.on("g-unappr-menu", function (el) {
    var tc = E.timecard(V.mEmp, V.mPeriod);
    var items = [{ label: "Remove approval: entire timecard", onClick: function () { UI.flash(A.mgrRemoveApproval(V.mEmp, V.mPeriod, { type: "timecard" })); ADP.render(); } }].concat(tc.weeks.map(function (w, i) { return { label: "Remove approval: Week " + (i + 1), onClick: function () { UI.flash(A.mgrRemoveApproval(V.mEmp, V.mPeriod, { type: "week", weekStart: w.start })); ADP.render(); } }; }));
    TS.ui.menu(el, items, {});
  });
  ADP.on("g-signoff", function () {
    guardSaved(function () {
      UI.confirm({ title: "Sign Off", message: "Sign off " + E.name(V.mEmp) + "'s timecard? Nobody can change it or remove approvals until the sign-off is removed.", confirmLabel: "Sign Off" }).then(function (yes) { if (yes) { UI.flash(A.signOff([V.mEmp], V.mPeriod)); ADP.render(); } });
    });
  });
  ADP.on("g-unsignoff", function () { UI.flash(A.removeSignOff([V.mEmp], V.mPeriod)); ADP.render(); });
  ADP.on("g-lock", function () { var ts = E.tcState(V.mEmp, V.mPeriod); UI.flash(A.lockTimecard(V.mEmp, V.mPeriod, !ts.locked)); ADP.render(); });
})(typeof window !== "undefined" ? window : globalThis);
