/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: Reports > Standard Reports > Time & Attendance. A catalog of 47 reports with parameters, HTML output,
 * CSV / Excel / PDF export, print, favorites, recent runs and Report Group gating. */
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
  function S() { return ADP.st(); }
  function today() { return TS.clock.today(); }
  function uid() { return S().session.userId; }
  function hm(m) { return TS.dur.hm(m || 0); }
  function dec(m) { return TS.dur.dec(m || 0); }
  function name(id) { return E.name(id); }

  /* ---------------- scope helpers ---------------- */
  var LEVEL = { "RG-OWN": 1, "RG-TEAM": 2, "RG-ALL": 3 };
  var GROUPS = { "RG-OWN": "Own reports", "RG-TEAM": "Team reports", "RG-ALL": "All company reports" };
  function myLevel() { var u = S().users[uid()]; return LEVEL[u && u.reportGroup] || 1; }
  function scopeEmps(p) {
    var s = S();
    var role = s.session.role;
    var ids = E.visibleEmps(uid(), role).slice();
    if (ids.indexOf(uid()) === -1) ids.unshift(uid());
    if (myLevel() === 1) ids = [uid()];
    return ids.filter(function (id) {
      var x = E.person(id);
      if (p.dept && x.deptCode !== p.dept) return false;
      if (p.sup && x.supervisorId !== p.sup) return false;
      if (p.emp && id !== p.emp) return false;
      return true;
    });
  }
  function pidOf(p) { return p.period && E.period(p.period) ? p.period : E.curPeriod().id; }
  function periodsFor(p) {
    var s = S();
    if (p.from || p.to) { var f = p.from || p.to; var t = p.to || p.from; return s.periods.filter(function (x) { return x.end >= f && x.start <= t; }); }
    return [E.period(pidOf(p))];
  }
  function inRange(p, date) { if (p.from && date < p.from) return false; if (p.to && date > p.to) return false; return true; }
  function eachTc(p, fn) { scopeEmps(p).forEach(function (id) { periodsFor(p).forEach(function (per) { fn(E.person(id), E.timecard(id, per.id), per); }); }); }
  function perLabel(p) { var ps = periodsFor(p); return ps.length === 1 ? UI.periodLabel(ps[0]) : UI.date(p.from || ps[0].start) + " - " + UI.date(p.to || ps[ps.length - 1].end); }
  function sortBy(arr, f) { return arr.sort(function (a, b) { var x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; }); }
  function money(n) { return TS.money(n); }
  function stamp(at) { return UI.stamp(at); }
  function ddd(d) { return D.fmt(d, "ddd M/D"); }

  /* ---------------- report implementations ---------------- */
  var CAT = {};
  function def(id, nm, cat, level, desc, params, run, o) { CAT[id] = Object.assign({ id: id, name: nm, cat: cat, level: level, desc: desc, params: params, run: run }, o || {}); }
  var P_PER = ["period", "dept", "sup", "emp"];
  var P_RNG = ["range", "dept", "sup", "emp"];

  function timecardRows(p, withNotes) {
    var rows = [];
    var tot = 0;
    eachTc(p, function (emp, tc) {
      tc.rows.filter(function (r) { return r.pair && inRange(p, r.date); }).forEach(function (r) {
        var x = r.pair;
        rows.push([emp.name, ddd(r.date), x.inAt ? D.fmtTime(x.inAt) : "", x.outAt ? D.fmtTime(x.outAt) : (x.inAt ? "(no Time Out)" : ""), x.outType === "lunch" ? "Lunch" : x.outType === "nolunch" ? "No Lunch" : "", x.payCode, hm(r.minutes), E.dept(x.dept), withNotes ? (x.note || "") : x.source]);
        tot += r.minutes || 0;
      });
    });
    return { cols: ["Employee", "Date", "Time In", "Time Out", "Out type", "Pay code", ["Hours", "r"], "Department", withNotes ? "Note" : "Source"], rows: rows, foot: ["Total", "", "", "", "", "", hm(tot), "", ""] };
  }
  def("rpt-timecard", "Timecard", "Timecards", 1, "Time pairs by day for each employee in the pay period.", P_PER, function (p) { return timecardRows(p, false); });
  def("rpt-timecard-notes", "Timecard with Notes", "Timecards", 2, "Timecard with the comment entered on each time pair.", P_PER, function (p) { return timecardRows(p, true); });
  def("rpt-timecard-approval", "Timecard with Supervisor Approval", "Timecards", 2, "Hours by day plus who approved each employee's timecard and when.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc, per) {
      var st = E.status(emp.id, per.id);
      var ts = E.tcState(emp.id, per.id);
      rows.push([emp.name, UI.periodLabel(per), hm(tc.total.paid), ts.empApproval ? stamp(ts.empApproval.at) : "Not approved", st.mgr, st.approvers.map(name).join(", ") || "", ts.signedOff ? stamp(ts.signedOff.at) + " by " + name(ts.signedOff.by) : ""]);
    });
    return { cols: ["Employee", "Pay period", ["Paid hours", "r"], "Employee approval", "Manager approval", "Approved by", "Signed off"], rows: rows };
  });
  def("rpt-timecard-payroll", "Timecard with Payroll", "Timecards", 3, "Pay lines for each employee: earnings code, hours, rate and amount.", P_PER, function (p) {
    var rows = [];
    var tot = 0;
    eachTc(p, function (emp, tc, per) { E.payLines(emp.id, per.id).forEach(function (l) { rows.push([emp.name, l.payroll + " " + l.name, "Week " + l.flsaWeek, l.units ? "" : hm(Math.round(l.hours * 60)), l.units ? l.units.toFixed(2) + " units" : money(l.rate), money(l.amount)]); tot += l.amount; }); });
    return { cols: ["Employee", "Earnings", "FLSA week", ["Hours", "r"], ["Rate", "r"], ["Amount", "r"]], rows: rows, foot: ["Total", "", "", "", "", money(tot)] };
  });
  def("rpt-timecard-signature", "Timecard Detail with Signature", "Timecards", 2, "Printable timecard for each employee with employee and supervisor signature lines.", P_PER, function (p) {
    var sections = [];
    eachTc(p, function (emp, tc, per) {
      var rows = tc.days.filter(function (d) { return d.rows.length; }).map(function (d) { return [ddd(d.date), d.rows.filter(function (r) { return r.pair; }).map(function (r) { return (r.pair.inAt ? D.fmtTime(r.pair.inAt) : "") + (r.pair.outAt ? " - " + D.fmtTime(r.pair.outAt) : ""); }).join("; "), hm(d.worked), hm(d.paid)]; });
      sections.push({ title: emp.name + " (" + emp.empNo + ")  " + UI.periodLabel(per), cols: ["Day", "Punches", ["Worked", "r"], ["Paid", "r"]], rows: rows, foot: ["Total", "", hm(tc.total.worked), hm(tc.total.paid)], signature: true });
    });
    return { sections: sections };
  });
  def("rpt-timecard-time-pairs", "Time Pair Detail", "Timecards", 2, "Every time pair with labor charges, edit reason and approval.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.rows.filter(function (r) { return r.pair && inRange(p, r.date); }).forEach(function (r) { var x = r.pair; rows.push([emp.name, ddd(r.date), x.inAt ? D.fmtTime(x.inAt) : "", x.outAt ? D.fmtTime(x.outAt) : "", x.payCode, hm(r.minutes), E.deptName(x.dept), E.job(x.job), E.loc(x.loc), x.reason ? E.reason(x.reason) : "", x.approved ? name(x.approved.by) : "Unapproved"]); }); });
    return { cols: ["Employee", "Date", "In", "Out", "Pay code", ["Hours", "r"], "Department", "Job", "Location", "Edit reason", "Approved by"], rows: rows };
  });

  def("rpt-timecard-exception", "Timecard Exception Report", "Exceptions", 2, "Exceptions on timecards, including noted exceptions and how each was resolved.", P_PER.concat(["excStatus"]), function (p) {
    var rows = [];
    var errs = 0;
    eachTc(p, function (emp, tc) {
      tc.exceptions.filter(function (e) { return inRange(p, e.date); }).forEach(function (e) {
        var res = e.resolved;
        if (p.excStatus === "Unresolved" && res) return;
        if (p.excStatus === "Resolved" && !res) return;
        if (e.severity === "Error" && !res) errs += 1;
        rows.push([emp.name, ddd(e.date), e.type, e.severity, e.desc, res ? res.solution + (res.solution === "Note" ? " (noted)" : "") : "Unresolved", res ? name(res.by) + ", " + stamp(res.at) : ""]);
      });
    });
    return { cols: ["Employee", "Date", "Exception", "Severity", "Description", "Solution", "Resolved by"], rows: rows, foot: ["Total", rows.length + " exceptions", "", errs + " unresolved errors", "", "", ""], summary: errs ? errs + " unresolved error(s) block payroll." : "No unresolved errors." };
  });
  def("rpt-missed-punch", "Missed Punches", "Exceptions", 2, "Time pairs with a Time In and no Time Out.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.exceptions.filter(function (e) { return e.type === "Missed Punch"; }).forEach(function (e) { rows.push([emp.name, ddd(e.date), e.desc, e.resolved ? "Resolved" : "Open"]); }); });
    return { cols: ["Employee", "Date", "Detail", "Status"], rows: rows };
  });
  def("rpt-late", "Late Arrivals and Early Outs", "Exceptions", 2, "Late In and Clocked Out Early exceptions against the schedule.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.exceptions.filter(function (e) { return e.type === "Late In" || e.type === "Clocked Out Early"; }).forEach(function (e) { rows.push([emp.name, ddd(e.date), e.type, e.desc, e.resolved ? e.resolved.solution : "Unresolved"]); }); });
    return { cols: ["Employee", "Date", "Type", "Detail", "Solution"], rows: rows };
  });
  def("rpt-rule-analysis", "Rule Analysis Report", "Payroll", 3, "Pay class, punch rounding, meal rule and overtime thresholds applied to each employee in the pay period.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) {
      var ots = (tc.wr.overtimeIds || []).map(function (id) { return TS.byId(S().overtimes, id); }).filter(Boolean);
      rows.push([emp.name, tc.cls.name, tc.rule ? tc.rule.name : "None", tc.meal.name || "None", ots.map(function (o) { return o.name + " " + o.mult + "x@" + TS.dur.hm(o.thresholdMin); }).join("; "), hm(tc.total.reg), hm(tc.total.ot), hm(tc.total.dt)]);
    });
    return { cols: ["Employee", "Pay class", "Punch rounding", "Meal rule", "Overtime rules", ["Regular", "r"], ["OT", "r"], ["DT", "r"]], rows: rows };
  });
  def("rpt-meal", "Meal Break Compliance and Penalties", "Exceptions", 3, "Missed meal breaks, attestations answered No, and the penalty hours paid.", P_PER, function (p) {
    var rows = [];
    var pen = 0;
    eachTc(p, function (emp, tc) { tc.days.filter(function (d) { return d.penalty; }).forEach(function (d) { var m = d.codes.PREM || 0; pen += m; var ex = d.exceptions.filter(function (e) { return e.type.indexOf("Meal") === 0; })[0]; rows.push([emp.name, ddd(d.date), ex ? ex.type : "Meal penalty", hm(d.worked), hm(m)]); }); });
    return { cols: ["Employee", "Date", "Reason", ["Worked", "r"], ["Penalty paid", "r"]], rows: rows, foot: ["Total", "", "", "", hm(pen)] };
  });

  def("rpt-approval-status", "Supervisor Approval Status", "Approvals", 2, "Which timecards each supervisor has and has not approved.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc, per) { var st = E.status(emp.id, per.id); rows.push([emp.supervisorId ? name(emp.supervisorId) : "(none)", emp.name, st.empApproved ? "Approved" : st.empRequired ? "Not approved" : "Not required", st.mgr, st.wfm, st.errors, st.signedOff ? "Yes" : ""]); });
    sortBy(rows, function (r) { return r[0] + r[1]; });
    var open = rows.filter(function (r) { return r[3] === "Unapproved"; }).length;
    return { cols: ["Supervisor", "Employee", "Employee approval", "Manager approval", "WFM status", ["Errors", "r"], "Signed off"], rows: rows, foot: ["Unapproved timecards", open, "", "", "", "", ""] };
  });
  def("rpt-unapproved", "Unapproved Timecards", "Approvals", 2, "Timecards that still need an approval before payroll.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc, per) { var st = E.status(emp.id, per.id); if (st.mgr === "Unapproved" || (st.empRequired && !st.empApproved)) rows.push([emp.name, UI.periodLabel(per), st.empApproved ? "Approved" : "Missing", st.mgr, hm(tc.total.paid)]); });
    return { cols: ["Employee", "Pay period", "Employee approval", "Manager approval", ["Paid hours", "r"]], rows: rows };
  });
  def("rpt-signoff-status", "Sign-Off Status", "Approvals", 3, "Timecards signed off, by whom and when.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc, per) { var ts = E.tcState(emp.id, per.id); rows.push([emp.name, UI.periodLabel(per), ts.signedOff ? "Signed off" : "Not signed off", ts.signedOff ? name(ts.signedOff.by) : "", ts.signedOff ? stamp(ts.signedOff.at) : "", ts.locked ? "Locked" : ""]); });
    return { cols: ["Employee", "Pay period", "Sign-off", "By", "At", "Lock"], rows: rows };
  });
  def("rpt-approval-audit", "Approval Audit", "Approvals", 3, "Approvals, approval removals and sign-offs recorded in the audit trail.", ["range", "emp"], function (p) {
    var rows = S().audit.filter(function (a) { return a.kind === "approval" && inRange(p, a.at.slice(0, 10)) && (!p.emp || a.empId === p.emp); }).map(function (a) { return [stamp(a.at), name(a.by), a.empId ? name(a.empId) : "", a.text]; });
    return { cols: ["When", "By", "Employee", "Action"], rows: rows };
  });

  def("rpt-payroll-summary", "Payroll Summary", "Payroll", 3, "Hours and gross pay by employee for a pay period.", P_PER, function (p) {
    var rows = [];
    var gross = 0;
    var hrs = 0;
    eachTc(p, function (emp, tc, per) { var g = E.gross(emp.id, per.id); if (!g && !tc.total.paid) return; gross += g; hrs += tc.total.paid; rows.push([emp.name, emp.empNo, hm(tc.total.reg), hm(tc.total.ot + tc.total.dt), hm(tc.total.paid), money(g)]); });
    return { cols: ["Employee", "File #", ["Regular", "r"], ["OT / DT", "r"], ["Paid hours", "r"], ["Gross pay", "r"]], rows: rows, foot: ["Total (" + rows.length + " employees)", "", "", "", hm(hrs), money(gross)] };
  });
  def("rpt-payroll-detail", "Payroll Detail with Department", "Payroll", 3, "Every earnings line by department, with FLSA work week.", P_PER, function (p) {
    var rows = [];
    var gross = 0;
    eachTc(p, function (emp, tc, per) { E.payLines(emp.id, per.id).forEach(function (l) { gross += l.amount; rows.push([E.dept(emp.deptCode), emp.name, l.payroll, l.name, "Week " + l.flsaWeek, l.units ? l.units.toFixed(2) + " u" : hm(Math.round(l.hours * 60)), money(l.amount)]); }); });
    sortBy(rows, function (r) { return r[0] + r[1]; });
    return { cols: ["Department", "Employee", "Earnings code", "Description", "FLSA week", ["Hours", "r"], ["Amount", "r"]], rows: rows, foot: ["Total", "", "", "", "", "", money(gross)] };
  });
  def("rpt-payroll-export", "Payroll Export Batches", "Payroll", 3, "Export files created by Prepare for Payroll and their status.", [], function () {
    return { cols: ["Batch", "Pay period", "Created", "By", "File", ["Rows", "r"], ["Hours", "r"], "Type", "Status"], rows: S().payroll.batches.map(function (b) { return [b.id, UI.periodLabel(E.period(b.periodId)), stamp(b.createdAt), name(b.by), b.fileName, b.rows, b.hours.toFixed(2), b.kind, b.status]; }) };
  });
  def("rpt-paycode-summary", "Pay Code Summary", "Payroll", 2, "Hours by pay code for each employee.", P_PER, function (p) {
    var codes = {};
    var rows = [];
    eachTc(p, function (emp, tc) { Object.keys(tc.total.codes).forEach(function (c) { codes[c] = true; }); });
    var cl = Object.keys(codes).sort();
    var tot = {};
    eachTc(p, function (emp, tc) { rows.push([emp.name].concat(cl.map(function (c) { tot[c] = (tot[c] || 0) + (tc.total.codes[c] || 0); return tc.total.codes[c] ? hm(tc.total.codes[c]) : ""; }))); });
    return { cols: ["Employee"].concat(cl.map(function (c) { return [c, "r"]; })), rows: rows, foot: ["Total"].concat(cl.map(function (c) { return hm(tot[c]); })) };
  });
  def("rpt-ot", "Overtime Summary", "Payroll", 2, "Overtime and double-time hours by employee.", P_PER, function (p) {
    var rows = [];
    var t = 0;
    eachTc(p, function (emp, tc) { if (tc.total.ot || tc.total.dt) { rows.push([emp.name, hm(tc.total.reg), hm(tc.total.ot), hm(tc.total.dt)]); t += tc.total.ot + tc.total.dt; } });
    return { cols: ["Employee", ["Regular", "r"], ["Overtime", "r"], ["Double time", "r"]], rows: rows, foot: ["Total", "", "", hm(t)] };
  });
  def("rpt-approaching-ot", "Approaching Weekly Overtime", "Payroll", 2, "Employees whose hours in a week are at or above the threshold but not yet over 40:00.", ["period", "dept", "sup", "threshold"], function (p) {
    var th = parseFloat(p.threshold || 36) * 60;
    var rows = [];
    eachTc(p, function (emp, tc) { tc.weeks.forEach(function (w) { if (w.worked >= th && w.start <= today()) rows.push([emp.name, D.fmt(w.start, "MMM D") + " - " + D.fmt(w.end, "MMM D"), hm(w.worked), hm(Math.max(0, 2400 - w.worked)), w.worked > 2400 ? "Over" : "Approaching"]); }); });
    return { cols: ["Employee", "Week", ["Worked", "r"], ["Until 40:00", "r"], "Status"], rows: rows };
  });
  def("rpt-labor-dept", "Labor by Department", "Payroll", 3, "Hours and gross pay by department.", P_PER.slice(0, 1), function (p) {
    var by = {};
    eachTc(p, function (emp, tc, per) { var k = E.dept(emp.deptCode); by[k] = by[k] || { min: 0, g: 0, n: 0 }; by[k].min += tc.total.paid; by[k].g += E.gross(emp.id, per.id); by[k].n += 1; });
    var rows = Object.keys(by).sort().map(function (k) { return [k, by[k].n, hm(by[k].min), money(by[k].g)]; });
    return { cols: ["Department", ["Employees", "r"], ["Paid hours", "r"], ["Gross pay", "r"]], rows: rows };
  });
  def("rpt-labor-job", "Hours by Job and Location", "Payroll", 3, "Worked hours by job and location charged on time pairs.", P_PER.slice(0, 1), function (p) {
    var by = {};
    eachTc(p, function (emp, tc) { tc.rows.filter(function (r) { return r.pair && E.code(r.code).worked; }).forEach(function (r) { var k = E.job(r.pair.job) + "|" + E.loc(r.pair.loc); by[k] = (by[k] || 0) + r.minutes; }); });
    return { cols: ["Job", "Location", ["Worked", "r"]], rows: Object.keys(by).sort().map(function (k) { var a = k.split("|"); return [a[0], a[1], hm(by[k])]; }) };
  });
  def("rpt-adjustments", "Payroll Adjustments Report", "Payroll", 3, "Adjustments made to closed pay periods and where they were paid.", [], function () {
    return { cols: ["Employee", "Original date", "Pay code", ["Hours", "r"], "Reason", "Paid in", "Entered by"], rows: S().pairs.filter(function (x) { return x.adj; }).map(function (x) { return [name(x.empId), UI.date(x.date), x.payCode, (x.adj.negative ? "-" : "") + hm(x.minutes), x.adj.reason, UI.periodLabel(E.period(x.adj.postPeriodId)), name(x.createdBy)]; }) };
  });
  def("rpt-supplemental", "Supplemental Pay", "Payroll", 2, "Mileage and other supplemental units entered on timecards.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.rows.filter(function (r) { return r.kind === "supplemental" && inRange(p, r.date); }).forEach(function (r) { var cd = E.code(r.code); rows.push([emp.name, ddd(r.date), cd.name, (r.units || 0).toFixed(2) + " " + (cd.unit || "units"), money((r.units || 0) * cd.rateAdd), r.pair && r.pair.note || ""]); }); });
    return { cols: ["Employee", "Date", "Code", ["Quantity", "r"], ["Amount", "r"], "Note"], rows: rows };
  });
  def("rpt-hours-by-week", "Hours by FLSA Week", "Payroll", 3, "Worked hours for each FLSA work week and the overtime threshold.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.weeks.forEach(function (w, i) { rows.push([emp.name, "Week " + (i + 1), D.fmt(w.start, "MMM D") + " - " + D.fmt(w.end, "MMM D"), hm(w.worked), hm(w.ot), hm(w.dt)]); }); });
    return { cols: ["Employee", "FLSA week", "Dates", ["Worked", "r"], ["OT", "r"], ["DT", "r"]], rows: rows };
  });
  def("rpt-holiday", "Holiday Pay", "Payroll", 2, "Holiday hours posted and holiday time worked.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.days.filter(function (d) { return d.holiday && (d.codes.HOL || d.codes.HOLW); }).forEach(function (d) { rows.push([emp.name, ddd(d.date), d.holiday.name || "Holiday", hm(d.codes.HOL || 0), hm(d.codes.HOLW || 0)]); }); });
    return { cols: ["Employee", "Date", "Holiday", ["Holiday paid", "r"], ["Holiday worked", "r"]], rows: rows };
  });

  def("rpt-edit-audit", "Edit Audit", "Audit", 3, "Every change to time pairs, exceptions and setup with before and after values.", ["range", "emp"], function (p) {
    var rows = S().audit.filter(function (a) { return a.kind === "edit" && inRange(p, a.at.slice(0, 10)) && (!p.emp || a.empId === p.emp); }).map(function (a) { return [stamp(a.at), name(a.by), a.empId ? name(a.empId) : "", a.date ? ddd(a.date) : "", a.field, a.old, a.nw, a.reason]; });
    return { cols: ["Changed", "By", "Employee", "Date", "Field", "Old value", "New value", "Reason"], rows: rows };
  });
  def("rpt-punch-source", "Punch Source", "Audit", 3, "Where each punch came from: time clock, web, mobile, phone, kiosk or manual edit.", P_PER.slice(0, 1).concat(["emp"]), function (p) {
    var by = {};
    eachTc(p, function (emp, tc) { tc.rows.filter(function (r) { return r.pair && r.pair.inAt; }).forEach(function (r) { var k = r.pair.source || "Unknown"; by[k] = by[k] || { n: 0, min: 0 }; by[k].n += 1; by[k].min += r.minutes || 0; }); });
    var rows = Object.keys(by).sort().map(function (k) { return [k, by[k].n, hm(by[k].min)]; });
    return { cols: ["Source", ["Time pairs", "r"], ["Hours", "r"]], rows: rows };
  });
  def("rpt-punch-log", "Punch Detail", "Audit", 3, "Raw punches with clock, IP address and location result.", ["range", "emp"], function (p) {
    var rows = S().punchLog.filter(function (x) { return inRange(p, x.at.slice(0, 10)) && (!p.emp || x.empId === p.emp); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 400).map(function (x) { return [stamp(x.at), name(x.empId), x.code, x.source, x.clock, x.ip, x.geo]; });
    return { cols: ["When", "Employee", "Punch", "Source", "Clock", "IP address", "Location"], rows: rows };
  });
  def("rpt-posting-audit", "Posting Transaction Audit", "Audit", 3, "Time off hours posted to timecards, with the request and who approved it.", ["range", "emp"], function (p) {
    var rows = [];
    S().timeOffReq.forEach(function (r) { (r.postedDates || []).forEach(function (d) { if (inRange(p, d) && (!p.emp || r.empId === p.emp)) rows.push([name(r.empId), r.id, ddd(d), r.payCode, hm(r.hoursPerDay * 60), r.decidedBy ? name(r.decidedBy) : "", "Posted"]); }); });
    return { cols: ["Employee", "Request", "Date posted", "Pay code", ["Hours", "r"], "Approved by", "Status"], rows: rows };
  });
  def("rpt-security-audit", "Security and Setup Changes", "Audit", 3, "Changes made in Setup and People maintenance.", ["range"], function (p) {
    return { cols: ["When", "By", "Item", "Change", "Reason"], rows: S().audit.filter(function (a) { return (a.reason === "Setup" || a.reason === "Maintenance" || a.reason === "Consent recorded") && inRange(p, a.at.slice(0, 10)); }).map(function (a) { return [stamp(a.at), name(a.by), a.field, a.nw, a.reason]; }) };
  });

  function varianceRows(p, byDay) {
    var rows = [];
    eachTc(p, function (emp, tc) {
      if (byDay) tc.days.filter(function (d) { return d.sched && inRange(p, d.date) && d.date <= today(); }).forEach(function (d) { rows.push([emp.name, ddd(d.date), hm(d.schedMin), hm(d.worked), (d.worked - d.schedMin >= 0 ? "+" : "-") + hm(Math.abs(d.worked - d.schedMin))]); });
      else { var sm = 0; tc.days.forEach(function (d) { if (d.sched && d.date <= today()) sm += d.schedMin || 0; }); var wk = TS.sum(tc.days.filter(function (d) { return d.sched && d.date <= today(); }), function (d) { return d.worked; }); rows.push([emp.name, hm(sm), hm(wk), (wk - sm >= 0 ? "+" : "-") + hm(Math.abs(wk - sm))]); }
    });
    return rows;
  }
  def("rpt-sched-vs-actual", "Actual vs Scheduled Hours", "Scheduling", 2, "Scheduled and worked hours for the pay period to date.", P_PER, function (p) { return { cols: ["Employee", ["Scheduled", "r"], ["Worked", "r"], ["Variance", "r"]], rows: varianceRows(p, false) }; });
  def("rpt-sched-vs-actual-day", "Actual vs Scheduled by Day", "Scheduling", 2, "Daily scheduled and worked hours.", P_PER, function (p) { return { cols: ["Employee", "Date", ["Scheduled", "r"], ["Worked", "r"], ["Variance", "r"]], rows: varianceRows(p, true) }; });
  def("rpt-sched-variance", "Schedule Variance Exceptions", "Scheduling", 2, "Days worked more than 30 minutes over or under the schedule.", P_PER, function (p) {
    var rows = [];
    eachTc(p, function (emp, tc) { tc.days.filter(function (d) { return d.flag; }).forEach(function (d) { rows.push([emp.name, ddd(d.date), hm(d.schedMin), hm(d.worked), d.flag === "under" ? "Under schedule" : "Over schedule"]); }); });
    return { cols: ["Employee", "Date", ["Scheduled", "r"], ["Worked", "r"], "Variance"], rows: rows };
  });
  def("rpt-schedule", "Published Schedule", "Scheduling", 2, "Published shifts for the pay period.", P_PER, function (p) {
    var per = E.period(pidOf(p));
    var ids = scopeEmps(p);
    var rows = S().shifts.filter(function (x) { return x.empId && ids.indexOf(x.empId) !== -1 && x.date >= per.start && x.date <= per.end && x.published; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (x) { return [name(x.empId), ddd(x.date), D.fmtTime(x.start) + " - " + D.fmtTime(x.end), E.deptName(x.dept), E.loc(x.loc), hm(E.shiftMin(x))]; });
    return { cols: ["Employee", "Date", "Shift", "Department", "Location", ["Hours", "r"]], rows: rows };
  });
  def("rpt-open-shifts", "Open Shifts", "Scheduling", 2, "Unassigned shifts and pending requests to claim them.", [], function () {
    var s = S();
    return { cols: ["Date", "Shift", "Location", "Note", ["Requests", "r"]], rows: s.shifts.filter(function (x) { return !x.empId && x.date >= today(); }).map(function (x) { return [ddd(x.date), D.fmtTime(x.start) + " - " + D.fmtTime(x.end), E.loc(x.loc), x.note, s.shiftRequests.filter(function (q) { return q.shiftId === x.id && q.status === "Pending"; }).length]; }) };
  });
  def("rpt-swaps", "Shift Swap Requests", "Scheduling", 2, "Shift swaps, who asked, and the approval status.", [], function () { return { cols: ["Requested", "From", "To", "Status", "Comment"], rows: S().swaps.map(function (w) { return [stamp(w.at), name(w.fromEmp), name(w.toEmp), w.status, w.comment]; }) }; });
  def("rpt-predictive", "Predictive Scheduling Premiums", "Scheduling", 3, "Schedule changes inside the notice window and the premium hours owed.", [], function () {
    var t = 0;
    var rows = S().predictiveTags.map(function (x) { if (x.status === "Active") t += x.hours; return [name(x.empId), ddd(x.date), x.change, x.hours.toFixed(2), x.status, stamp(x.createdAt)]; });
    return { cols: ["Employee", "Shift date", "Change", ["Premium hours", "r"], "Status", "Changed"], rows: rows, foot: ["Active premium hours", "", "", t.toFixed(2), "", ""] };
  });

  def("rpt-timeoff-requests", "Time Off Request", "Time Off", 2, "Time off requests with status, dates and who decided.", ["range", "dept", "sup", "emp", "toStatus"], function (p) {
    var ids = scopeEmps(p);
    var rows = S().timeOffReq.filter(function (r) { return ids.indexOf(r.empId) !== -1 && (p.toStatus ? r.status === p.toStatus : true) && (!p.from || r.to >= p.from) && (!p.to || r.from <= p.to); }).map(function (r) { return [name(r.empId), r.payCode, UI.date(r.from) + (r.to !== r.from ? " - " + UI.date(r.to) : ""), r.status, r.note, r.decidedBy ? name(r.decidedBy) : ""]; });
    return { cols: ["Employee", "Type", "Dates", "Status", "Note", "Decided by"], rows: rows };
  });
  def("rpt-timeoff-balance", "Time Off Balance", "Time Off", 1, "Balance by policy: carry-over, earned, taken, scheduled and available.", ["dept", "sup", "emp", "asOf"], function (p) {
    var rows = [];
    var asOf = p.asOf || today();
    scopeEmps(p).forEach(function (id) { E.person(id).policies.forEach(function (pid) { var pol = E.policy(pid); if (!pol) return; var b = E.balance(id, pid, asOf); rows.push([name(id), pol.name, b.carry.toFixed(2), b.earned.toFixed(2), b.taken.toFixed(2), b.scheduled.toFixed(2), b.available.toFixed(2)]); }); });
    return { cols: ["Employee", "Policy", ["Carry over", "r"], ["Earned", "r"], ["Taken", "r"], ["Scheduled", "r"], ["Available", "r"]], rows: rows };
  });
  def("rpt-timeoff-accrual", "Accrual Activity", "Time Off", 3, "Manual accrual adjustments with reason and who made them.", ["emp"], function (p) { return { cols: ["Date", "Employee", "Policy", ["Hours", "r"], "Reason", "By"], rows: S().accrualAdj.filter(function (a) { return !p.emp || a.empId === p.emp; }).map(function (a) { return [UI.date(a.date), name(a.empId), (E.policy(a.policyId) || {}).name, a.hours, a.reason, name(a.by)]; }) }; });
  def("rpt-timeoff-calendar", "Time Off by Employee", "Time Off", 2, "Approved and pending time off for the team.", ["range", "dept", "sup", "emp"], function (p) {
    var ids = scopeEmps(p);
    return { cols: ["Employee", "From", "To", "Type", "Status", ["Days", "r"]], rows: S().timeOffReq.filter(function (r) { return ids.indexOf(r.empId) !== -1 && r.status !== "Denied" && r.status !== "Cancelled"; }).map(function (r) { return [name(r.empId), UI.date(r.from), UI.date(r.to), r.payCode, r.status, E.reqDates(r).length]; }) };
  });

  def("rpt-attendance", "Attendance Points Summary", "Attendance", 2, "Points and attendance level for each employee on an attendance program.", ["dept", "sup", "emp"], function (p) {
    var rows = [];
    scopeEmps(p).forEach(function (id) { var a = ADP.att(id); if (a.prog) rows.push([name(id), a.prog.name, a.points, a.level && a.level.name ? a.level.name : a.level || "None"]); });
    return { cols: ["Employee", "Program", ["Points", "r"], "Level"], rows: rows };
  });
  def("rpt-attendance-notes", "Attendance Notifications", "Attendance", 2, "Late arrival and absence reports filed by employees.", ["range", "emp"], function (p) {
    var ids = scopeEmps(p);
    return { cols: ["Reported", "Employee", "Type", "Date", "Reason", "Confirmation", "Read"], rows: S().attendance.notes.filter(function (n) { return ids.indexOf(n.empId) !== -1 && inRange(p, n.date); }).map(function (n) { return [stamp(n.at), name(n.empId), n.type, UI.date(n.date), n.reason, n.conf, n.read ? "Read" : "Unread"]; }) };
  });

  def("rpt-headcount", "Employee Roster", "Company", 3, "Employees with pay class, department, entry type and supervisor.", ["dept", "sup"], function (p) {
    return { cols: ["Employee", "ID", "Pay class", "Department", "Entry type", "Supervisor", "Hired"], rows: scopeEmps(p).map(function (id) { var x = E.person(id); return [x.name, x.empNo, x.payClassId, E.deptName(x.deptCode), x.entryType, x.supervisorId ? name(x.supervisorId) : "", UI.date(x.hired)]; }) };
  });
  def("rpt-clock-devices", "Time Clock Status", "Company", 3, "Registered clocks, connection, firmware and last synchronization.", [], function () { return { cols: ["Clock", "Model", "Location", "Serial", "Status", "Last sync", "Firmware"], rows: S().devices.map(function (d) { return [d.name, d.model, E.loc(d.location), d.serial, d.status, stamp(d.lastSync), d.firmware]; }) }; });
  def("rpt-biometric", "Biometric Consent", "Company", 3, "Who has biometric data on file and when consent was recorded.", [], function () { return { cols: ["Employee", "Face", "Fingerprint", "Consent recorded"], rows: S().people.filter(function (x) { return x.status === "Active"; }).map(function (x) { return [x.name, x.bio.face ? "Enrolled" : "", x.bio.finger ? "Enrolled" : "", x.bio.consentAt ? stamp(x.bio.consentAt) : "No consent"]; }) }; });

  ADP.reports = { catalog: CAT, level: myLevel };

  /* ---------------- parameter controls ---------------- */
  var CATS = ["Timecards", "Exceptions", "Approvals", "Payroll", "Audit", "Scheduling", "Time Off", "Attendance", "Company"];
  function paramControls(d, par) {
    var s = S();
    var out = [];
    d.params.forEach(function (k) {
      if (k === "period") out.push(UI.field("Pay period", h`<select class="adp-sel" name="period">${UI.opts(s.periods.slice().reverse().map(function (x) { return { value: x.id, label: UI.periodLabel(x) }; }), par.period || E.curPeriod().id)}</select>`));
      if (k === "range") { var cp = E.curPeriod(); out.push(UI.field("From", UI.input("from", par.from || cp.start, { type: "date" }))); out.push(UI.field("To", UI.input("to", par.to || cp.end, { type: "date" }))); }
      if (k === "dept") out.push(UI.field("Department", UI.select("dept", [{ value: "", label: "All departments" }].concat(s.laborCats.depts.map(function (x) { return { value: x.code, label: x.code + " " + x.name }; })), par.dept || "")));
      if (k === "sup") out.push(UI.field("Supervisor", UI.select("sup", [{ value: "", label: "All supervisors" }].concat(s.people.filter(function (x) { return s.users[x.id].isSupervisor; }).map(function (x) { return { value: x.id, label: x.name }; })), par.sup || "")));
      if (k === "emp") out.push(UI.field("Employee", UI.select("emp", [{ value: "", label: "All employees" }].concat(scopeEmps({}).map(function (id) { return { value: id, label: name(id) }; })), par.emp || "")));
      if (k === "excStatus") out.push(UI.field("Show", UI.select("excStatus", ["All", "Unresolved", "Resolved"], par.excStatus || "All")));
      if (k === "toStatus") out.push(UI.field("Status", UI.select("toStatus", [{ value: "", label: "All" }, "Approved", "Pending", "Denied", "Cancelled"], par.toStatus || "")));
      if (k === "threshold") out.push(UI.field("Weekly hours at or above", UI.input("threshold", par.threshold || "36", { type: "number" })));
      if (k === "asOf") out.push(UI.field("As of", UI.input("asOf", par.asOf || today(), { type: "date" })));
    });
    return out;
  }
  function validateParams(d, par) {
    if (d.params.indexOf("range") !== -1) {
      if (!par.from || !par.to) return "Enter both a From and a To date.";
      if (par.to < par.from) return "The To date must be on or after the From date.";
      if (D.diffDays(par.from, par.to) > 366) return "Choose a range of 366 days or less.";
    }
    if (d.params.indexOf("threshold") !== -1) { var t = parseFloat(par.threshold); if (isNaN(t) || t < 0 || t > 80) return "Enter weekly hours between 0 and 80."; }
    return "";
  }
  function readParams(d) {
    var box = TS.$("#rep-params");
    var v = box ? UI.readForm(box) : {};
    var par = {};
    d.params.forEach(function (k) { if (k === "range") { par.from = v.from; par.to = v.to; } else par[k] = v[k]; });
    return par;
  }
  function execute(d, par) {
    if (d.level > myLevel()) return { ok: false, error: "Your report group (" + GROUPS[S().users[uid()].reportGroup] + ") does not include " + d.name + "." };
    var err = validateParams(d, par);
    if (err) return { ok: false, error: err };
    var out = d.run(par);
    A.mut(function (st) { st.reportRuns.unshift({ id: A.nid("rr"), rid: d.id, at: TS.clock.isoMin(), by: st.session.userId, params: par }); st.reportRuns = st.reportRuns.slice(0, 25); });
    return { ok: true, out: out, at: TS.clock.isoMin(), par: par };
  }

  /* ---------------- output ---------------- */
  function colLabel(c) { return Array.isArray(c) ? c[0] : c; }
  function colCls(c) { return Array.isArray(c) ? c[1] : ""; }
  function tableOf(t) {
    if (!t.rows.length) return UI.empty("No data for these parameters", "Try a different pay period or clear a filter.");
    return h`<div class="adp-tbl-wrap"><table class="adp-tbl adp-tbl-sm adp-rtbl"><thead><tr>${t.cols.map(function (c) { return h`<th class="${colCls(c)}" scope="col">${colLabel(c)}</th>`; })}</tr></thead><tbody>${t.rows.map(function (r) { return h`<tr>${r.map(function (v, i) { return h`<td class="${colCls(t.cols[i])}">${v == null ? "" : String(v)}</td>`; })}</tr>`; })}</tbody>${t.foot ? h`<tfoot><tr class="tot">${t.foot.map(function (v, i) { return h`<td class="${colCls(t.cols[i])}">${v == null ? "" : String(v)}</td>`; })}</tr></tfoot>` : ""}</table></div>`;
  }
  function allTables(out) { return out.sections ? out.sections : [out]; }
  function flatRows(out) {
    var lines = [];
    allTables(out).forEach(function (t) {
      if (t.title) lines.push([t.title]);
      lines.push(t.cols.map(colLabel));
      t.rows.forEach(function (r) { lines.push(r.map(function (x) { return x == null ? "" : String(x); })); });
      if (t.foot) lines.push(t.foot.map(String));
      lines.push([]);
    });
    return lines;
  }
  function makePdf(title, lines) {
    var esc = function (t) { return String(t).replace(/[^\x20-\x7e]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"); };
    var per = 56;
    var pages = [];
    for (var i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per));
    if (!pages.length) pages.push([""]);
    var objs = [];
    function add(x) { objs.push(x); return objs.length; }
    add("<< /Type /Catalog /Pages 2 0 R >>");
    add("");
    var font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>");
    var kids = [];
    pages.forEach(function (pg) {
      var stream = "BT /F1 8 Tf 28 764 Td 11 TL\n" + pg.map(function (l) { return "(" + esc(l.slice(0, 150)) + ") '"; }).join("\n") + "\nET";
      var c = add("<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream");
      var pgId = add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents " + c + " 0 R /Resources << /Font << /F1 " + font + " 0 R >> >> >>");
      kids.push(pgId + " 0 R");
    });
    objs[1] = "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + pages.length + " >>";
    var pdf = "%PDF-1.4\n";
    var offs = [];
    objs.forEach(function (o, i) { offs.push(pdf.length); pdf += (i + 1) + " 0 obj\n" + o + "\nendobj\n"; });
    var xref = pdf.length;
    pdf += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + offs.map(function (o) { return String(o).padStart(10, "0") + " 00000 n \n"; }).join("") + "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R /Info << /Title (" + esc(title) + ") >> >>\nstartxref\n" + xref + "\n%%EOF";
    return pdf;
  }
  function fileBase(d) { return d.id.replace("rpt-", "") + "_" + today().replace(/-/g, ""); }
  function exportReport(d, kind) {
    var run = V.rep && V.rep.run;
    if (!run || run.rid !== d.id) { UI.flash({ ok: false, error: "Run the report first." }); return; }
    var head = [[d.name], ["Northwind Labs"], ["Run " + stamp(run.at) + " by " + name(uid())], ["Parameters: " + paramText(d, run.par)], []];
    var body = flatRows(run.out);
    if (kind === "csv") TS.download(fileBase(d) + ".csv", TS.csv(head.concat(body)));
    else if (kind === "xls") {
      var html = "<html><head><meta charset=\"utf-8\"></head><body><h3>" + TS.esc(d.name) + "</h3><p>Northwind Labs. Run " + TS.esc(stamp(run.at)) + "</p>" + allTables(run.out).map(function (t) { return (t.title ? "<h4>" + TS.esc(t.title) + "</h4>" : "") + "<table border=\"1\"><tr>" + t.cols.map(function (c) { return "<th>" + TS.esc(colLabel(c)) + "</th>"; }).join("") + "</tr>" + t.rows.map(function (r) { return "<tr>" + r.map(function (v) { return "<td>" + TS.esc(v == null ? "" : v) + "</td>"; }).join("") + "</tr>"; }).join("") + (t.foot ? "<tr>" + t.foot.map(function (v) { return "<th>" + TS.esc(v == null ? "" : v) + "</th>"; }).join("") + "</tr>" : "") + "</table>"; }).join("") + "</body></html>";
      TS.download(fileBase(d) + ".xls", html, "application/vnd.ms-excel");
    } else {
      var lines = [d.name, "Northwind Labs  |  Run " + stamp(run.at) + " by " + name(uid()), "Parameters: " + paramText(d, run.par), ""].concat(body.map(function (r) { return r.join("   "); }));
      TS.download(fileBase(d) + ".pdf", makePdf(d.name, lines), "application/pdf");
    }
    TS.ui.toast("Exported " + fileBase(d) + "." + kind + ".", { type: "success" });
  }
  function paramText(d, par) {
    var parts = [];
    if (par.period) parts.push("Pay period " + UI.periodLabel(E.period(par.period)));
    else if (d.params.indexOf("period") !== -1) parts.push("Pay period " + UI.periodLabel(E.curPeriod()));
    if (par.from) parts.push(UI.date(par.from) + " - " + UI.date(par.to));
    if (par.dept) parts.push("Department " + par.dept);
    if (par.sup) parts.push("Supervisor " + name(par.sup));
    if (par.emp) parts.push("Employee " + name(par.emp));
    if (par.excStatus && par.excStatus !== "All") parts.push(par.excStatus);
    if (par.toStatus) parts.push(par.toStatus);
    if (par.threshold) parts.push(">= " + par.threshold + " h/week");
    return parts.join("; ") || "None";
  }

  /* ---------------- route ---------------- */
  R("/reports", {
    title: "Standard Reports", roles: ["Manager", "Practitioner"], cap: "reports.run", crumb: ["Reports & Analytics", "Standard Reports", "Time & Attendance"],
    help: "Choose a report, set its parameters, then Run Report. Export to CSV, Excel or PDF, or print. Reports you cannot run are locked by your Report Group.",
    render: function (q) {
      var s = S();
      V.rep = V.rep || {};
      if (q.r && CAT[q.r]) {
        var d = CAT[q.r];
        var key = q.r + "|" + (q.period || "") + "|" + (q.run || "");
        if (q.run && V.rep.autoKey !== key) {
          V.rep.autoKey = key;
          var par0 = { period: q.period || "" };
          var r0 = execute(d, par0);
          V.rep.run = r0.ok ? { rid: d.id, out: r0.out, at: r0.at, par: par0 } : null;
          V.rep.err = r0.ok ? "" : r0.error;
          V.rep.pars = par0;
        }
        return reportView(d, q);
      }
      var fav = !!q.fav;
      var qv = (V.rep.q || "").toLowerCase();
      var list = Object.keys(CAT).map(function (k) { return CAT[k]; }).filter(function (r) { return (!fav || s.savedReports.indexOf(r.id) !== -1) && (!qv || (r.name + " " + r.desc + " " + r.cat).toLowerCase().indexOf(qv) !== -1); });
      var lvl = myLevel();
      var runs = s.reportRuns.filter(function (x) { return x.by === uid(); }).slice(0, 5);
      return h`<div class="adp-page"><h1 class="adp-h1">${fav ? "Saved Reports (Favorites)" : "Standard Reports: Time & Attendance"}</h1><p class="adp-sub">Your report group is <b>${GROUPS[s.users[uid()].reportGroup]}</b>. ${lvl < 3 ? "Locked reports need a wider group." : "You can run every report."}</p>
        <div class="adp-filters"><label class="adp-field"><span class="adp-lbl">Find a report</span><input class="adp-in" type="search" name="rq" value="${V.rep.q || ""}" data-fk="rq" data-enter="rep-find" placeholder="Name or description" /></label>${UI.btn("Find", "rep-find")}${fav ? UI.nav("All reports", "/reports", {}, "adp-btn") : UI.nav("Favorites", "/reports", { fav: "1" }, "adp-btn")}<span class="adp-muted">${list.length} reports</span></div>
        ${runs.length ? UI.card("Recent runs", h`<ul class="adp-recent">${runs.map(function (x) { return h`<li>${UI.nav(CAT[x.rid].name, "/reports", { r: x.rid }, "")} <span class="adp-muted">${stamp(x.at)}</span></li>`; })}</ul>`) : ""}
        ${list.length ? CATS.map(function (c) {
          var items = list.filter(function (r) { return r.cat === c; });
          if (!items.length) return "";
          return UI.card(c, UI.table([{ label: "", render: function (r) { var on = s.savedReports.indexOf(r.id) !== -1; return h`<button type="button" class="adp-star${on ? " on" : ""}" data-act="rep-fav" data-id="${r.id}" aria-pressed="${on}" aria-label="${on ? "Remove " : "Add "}${r.name} ${on ? "from" : "to"} favorites" title="Favorite">${UI.icon("star", 16)}</button>`; } }, { label: "Report", render: function (r) { return r.level > lvl ? h`<span class="adp-muted">${UI.icon("lock", 13)} ${r.name}</span>` : UI.nav(r.name, "/reports", { r: r.id }, ""); } }, { label: "Description", key: "desc" }, { label: "Group", render: function (r) { return r.level > lvl ? UI.badge("Locked: " + ["", "own", "team", "all company"][r.level] + " reports", "gray") : UI.badge(["", "Own", "Team", "All company"][r.level], "blue"); } }, { label: "", render: function (r) { return UI.btn("Run", "rep-open", { cls: "sm", data: { id: r.id }, disabled: r.level > lvl, title: r.level > lvl ? "Not in your report group" : "" }); } }], items, { cls: "adp-tbl-sm" }));
        }) : UI.empty(fav ? "No favorite reports yet" : "No reports match", fav ? "Choose the star beside a report to save it here." : "Try different words.")}</div>`;
    },
  });
  function reportView(d, q) {
    var par = V.rep.pars && V.rep.run && V.rep.run.rid === d.id ? V.rep.pars : (V.rep.pars && V.rep.pars._rid === d.id ? V.rep.pars : {});
    var run = V.rep.run && V.rep.run.rid === d.id ? V.rep.run : null;
    var locked = d.level > myLevel();
    var ctrls = paramControls(d, par);
    return h`<div class="adp-page adp-report"><div class="adp-ph"><h1 class="adp-h1">${d.name}</h1>${UI.nav("All reports", "/reports", {}, "adp-btn")}${q.back === "prepare" ? UI.nav("Back to Prepare for Payroll", "/prepare", {}, "adp-btn primary") : ""}</div><p class="adp-sub">${d.desc}</p>
      ${locked ? UI.callout("err", "Your report group does not include this report.") : ""}
      ${UI.card("Parameters", h`<div class="adp-form row" id="rep-params">${ctrls.length ? ctrls : h`<span class="adp-muted">This report has no parameters.</span>`}</div>${V.rep.err ? UI.callout("err", V.rep.err) : ""}<div class="adp-tile-f">${UI.btn("Run Report", "rep-run", { cls: "primary", id: "btn-run-report", data: { id: d.id }, disabled: locked })}${UI.btn("Export CSV", "rep-exp", { data: { k: "csv", id: d.id }, disabled: !run, id: "btn-exp-csv" })}${UI.btn("Export Excel", "rep-exp", { data: { k: "xls", id: d.id }, disabled: !run })}${UI.btn("Export PDF", "rep-exp", { data: { k: "pdf", id: d.id }, disabled: !run })}${UI.btn("Print", "rep-print", { disabled: !run })}${UI.btn(S().savedReports.indexOf(d.id) !== -1 ? "Remove from favorites" : "Add to favorites", "rep-fav", { data: { id: d.id } })}</div>`)}
      ${run ? h`<section class="adp-card adp-rout"><div class="adp-card-b"><div class="adp-rhead"><b>Northwind Labs</b><h2>${d.name}</h2><div class="adp-muted">Run ${stamp(run.at)} by ${name(uid())}. Parameters: ${paramText(d, run.par)}</div>${run.out.summary ? h`<div class="${run.out.summary.indexOf("block") !== -1 ? "adp-bad-t" : "adp-ok"}">${run.out.summary}</div>` : ""}</div>${allTables(run.out).map(function (t) { return h`${t.title ? h`<h3 class="adp-h3">${t.title}</h3>` : ""}${tableOf(t)}${t.signature ? h`<div class="adp-sig"><span>Employee signature ____________________________ Date __________</span><span>Supervisor signature ___________________________ Date __________</span></div>` : ""}`; })}<div class="adp-muted adp-small">End of report. ${allTables(run.out).reduce(function (n, t) { return n + t.rows.length; }, 0)} rows.</div></div></section>` : ""}</div>`;
  }
  ADP.on("rep-find", function () { var i = TS.$('input[name="rq"]'); V.rep = V.rep || {}; V.rep.q = i ? i.value.trim() : ""; ADP.render(); });
  ADP.on("rep-open", function (el) { UI.go("/reports", { r: el.getAttribute("data-id") }); });
  ADP.on("rep-run", function (el) {
    var d = CAT[el.getAttribute("data-id")];
    var par = readParams(d);
    var r = execute(d, par);
    V.rep = V.rep || {};
    V.rep.pars = par;
    V.rep.pars._rid = d.id;
    V.rep.err = r.ok ? "" : r.error;
    V.rep.run = r.ok ? { rid: d.id, out: r.out, at: r.at, par: par } : null;
    ADP.render();
  });
  ADP.on("rep-exp", function (el) { exportReport(CAT[el.getAttribute("data-id")], el.getAttribute("data-k")); });
  ADP.on("rep-print", function () { TS.print(); });
  ADP.on("rep-fav", function (el) {
    var id = el.getAttribute("data-id");
    A.mut(function (st) { var i = st.savedReports.indexOf(id); if (i === -1) st.savedReports.push(id); else st.savedReports.splice(i, 1); });
    TS.ui.toast(S().savedReports.indexOf(id) !== -1 ? "Added to favorites." : "Removed from favorites.", { type: "success" });
    ADP.render();
  });
})(typeof window !== "undefined" ? window : globalThis);
