/*
 * Clockify mock-up: Attendance, Assignments, Time off and Expense reports.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var E = CK.eng;
  var h = CK.h;
  var R = CK.rep;
  R.ds2 = {};
  R.exportGet = function (kind) {
    return R.ds2[kind] ? R.ds2[kind]() : R.dataset(kind);
  };

  /* ---------------- shared helpers ---------------- */
  function listTest(ids, mode, val) {
    if (!(ids || []).length) return true;
    var hit = ids.indexOf(val || E.NONE) !== -1;
    return mode === "exclude" ? !hit : hit;
  }
  /** Users the viewer sees, narrowed by the applied Team filter. */
  R.teamUsers = function () {
    var r = R.state();
    var f = r.applied;
    var v = R.viewer();
    var ids = CK.perm.visibleUserIds(v);
    var gUsers = null;
    if ((f.groupIds || []).length) {
      gUsers = [];
      f.groupIds.forEach(function (gid) {
        if (gid === E.NONE) CK.S().users.forEach(function (u) { if (!CK.S().groups.some(function (g) { return g.memberIds.indexOf(u.id) !== -1; })) gUsers.push(u.id); });
        else { var g = CK.group(gid); if (g) gUsers = gUsers.concat(g.memberIds); }
      });
    }
    return ids.map(CK.user).filter(function (u) {
      if (!u || u.status === "INVITED") return false;
      var st = f.userStatus || "ACTIVE";
      if (st === "ACTIVE" && u.status !== "ACTIVE") return false;
      if (st === "INACTIVE" && u.status !== "INACTIVE") return false;
      if (!listTest(f.userIds, f.userMode, u.id)) return false;
      return !gUsers || gUsers.indexOf(u.id) !== -1;
    });
  };
  R.matchRef = function (userId, projectId, taskId) {
    var f = R.state().applied;
    var p = projectId ? CK.proj(projectId) : null;
    if (!listTest(f.clientIds, f.clientMode, p ? p.clientId : "")) return false;
    if (!listTest(f.projectIds, f.projectMode, projectId)) return false;
    if (!listTest(f.taskIds, f.taskMode, taskId)) return false;
    return R.teamUsers().some(function (u) { return u.id === userId; });
  };
  function tableOrEmpty(rows, cols, body, foot) {
    return h`<div class="ck-card"><div class="ck-tablescroll"><table class="ck-table"><thead><tr>${cols}</tr></thead><tbody>${rows.length ? body : h`<tr><td colspan="14">${U.empty("list", "No results", "Try adjusting the filters to get some results.")}</td></tr>`}</tbody>${rows.length && foot ? foot : ""}</table></div></div>`;
  }
  function strip(items) {
    return h`<div class="ck-totals">${items.map(function (i) { return h`<div><span>${i[0]}:</span> <strong>${i[1]}</strong></div>`; })}</div>`;
  }
  function fileName(base) {
    var r = R.state();
    return "Clockify_" + base + "_" + r.applied.from + "_" + r.applied.to;
  }

  /* ---------------- attendance ---------------- */
  function attRows() {
    var r = R.state();
    var out = [];
    R.teamUsers().forEach(function (u) {
      C.attendance(u.id, r.applied.from, r.applied.to, r.attOt).forEach(function (x) {
        if (!(x.hasData || x.timeOffSec > 0 || x.holiday)) return;
        if (r.attBreak && x.breakSec <= 1800) return;
        out.push(Object.assign({ user: u }, x));
      });
    });
    return out;
  }
  function attSum(rows) {
    var t = { work: 0, brk: 0, cap: 0, off: 0, ot: 0, ut: 0 };
    rows.forEach(function (x) { t.work += x.workSec; t.brk += x.breakSec; t.cap += x.capacitySec; t.off += x.timeOffSec; t.ot += x.overtime; t.ut += x.undertime; });
    return t;
  }
  function devStr(sec) { return (sec < 0 ? "-" : sec > 0 ? "+" : "") + F.dur(Math.abs(sec)); }
  R.pages.attendance = function () {
    var r = R.state();
    var rows = attRows();
    var t = attSum(rows);
    var byUser = r.attGroup === "user";
    rows.sort(byUser ? function (a, b) { return a.user.name < b.user.name ? -1 : a.user.name > b.user.name ? 1 : a.date < b.date ? -1 : 1; } : function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.user.name < b.user.name ? -1 : 1; });
    var actions = h`<label class="ck-label-inline">Overtime period <select class="ck-input ck-sm" data-chg="at-ot" aria-label="Overtime period">${TS.ui.options([{ value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }], r.attOt)}</select></label>
      <label class="ck-label-inline">Group by <select class="ck-input ck-sm" data-chg="at-group" aria-label="Group by">${TS.ui.options([{ value: "user", label: "User" }, { value: "date", label: "Date" }], r.attGroup)}</select></label>
      <label class="ck-check"><input type="checkbox" data-chg="at-break" ${r.attBreak ? "checked" : ""}><span>Breaks over 30 min</span></label>`;
    function line(x, showUser) {
      return h`<tr><td>${showUser ? x.user.name : ""}</td><td>${F.date(x.date)}${x.holiday ? h` <span class="ck-tagchip" title="${x.holiday}">Holiday</span>` : ""}</td><td>${x.start ? F.time(x.start) : "-"}</td><td>${x.start ? F.time(x.end) : "-"}</td><td class="ck-num">${F.dur(x.breakSec)}</td><td class="ck-num">${F.dur(x.workSec)}</td><td class="ck-num">${F.dur(x.capacitySec)}</td><td class="ck-num">${x.timeOffSec ? F.dur(x.timeOffSec) : "-"}</td><td class="ck-num ${x.overtime ? "ck-pos" : ""}">${x.overtime ? F.dur(x.overtime) : "-"}</td><td class="ck-num ${x.undertime ? "ck-neg" : ""}">${x.undertime ? F.dur(x.undertime) : "-"}</td><td class="ck-num">${x.deviation ? devStr(x.deviation) : "-"}</td></tr>`;
    }
    var body = [];
    if (byUser) {
      var cur = null;
      var group = [];
      var flush = function () { if (!group.length) return; var s = attSum(group); body.push(h`<tr class="ck-sumrow depth-0"><td colspan="2"><strong>${cur}</strong></td><td></td><td></td><td class="ck-num">${F.dur(s.brk)}</td><td class="ck-num">${F.dur(s.work)}</td><td class="ck-num">${F.dur(s.cap)}</td><td class="ck-num">${F.dur(s.off)}</td><td class="ck-num">${F.dur(s.ot)}</td><td class="ck-num">${F.dur(s.ut)}</td><td class="ck-num">${devStr(s.ot - s.ut)}</td></tr>`); group.forEach(function (x) { body.push(line(x, false)); }); group = []; };
      rows.forEach(function (x) { if (cur !== x.user.name) { flush(); cur = x.user.name; } group.push(x); });
      flush();
    } else rows.forEach(function (x) { body.push(line(x, true)); });
    var head = ["USER", "DATE", "START", "END", "BREAK", "WORK", "CAPACITY", "TIME OFF", "OVERTIME", "UNDERTIME", "OT DEVIATION"].map(function (c, i) { return h`<th class="${i > 3 ? "ck-num" : ""}">${c}</th>`; });
    return h`${R.header("attendance")}${R.bar("attendance", { only: ["team"], noRounding: true, noAmount: true, actions: actions })}
      ${strip([["Total work", F.dur(t.work)], ["Break", F.dur(t.brk)], ["Capacity", F.dur(t.cap)], ["Time off", F.dur(t.off)], ["Overtime", F.dur(t.ot)], ["Undertime", F.dur(t.ut)], ["Balance", devStr(t.ot - t.ut)]])}
      ${tableOrEmpty(rows, head, body, h`<tfoot><tr><td colspan="4"><strong>Total</strong></td><td class="ck-num"><strong>${F.dur(t.brk)}</strong></td><td class="ck-num"><strong>${F.dur(t.work)}</strong></td><td class="ck-num"><strong>${F.dur(t.cap)}</strong></td><td class="ck-num"><strong>${F.dur(t.off)}</strong></td><td class="ck-num"><strong>${F.dur(t.ot)}</strong></td><td class="ck-num"><strong>${F.dur(t.ut)}</strong></td><td class="ck-num"><strong>${devStr(t.ot - t.ut)}</strong></td></tr></tfoot>`)}`;
  };
  CK.chg["at-ot"] = function (el) { R.state().attOt = el.value; CK.refresh(); };
  CK.chg["at-group"] = function (el) { R.state().attGroup = el.value; CK.refresh(); };
  CK.chg["at-break"] = function (el) { R.state().attBreak = el.checked; CK.refresh(); };
  R.ds2.attendance = function () {
    var r = R.state();
    var rows = attRows();
    return {
      name: fileName("Attendance_Report"), title: "Attendance report " + F.date(r.applied.from) + " - " + F.date(r.applied.to),
      headers: ["User", "Date", "Start", "End", "Break", "Work", "Capacity", "Time off", "Overtime", "Undertime", "OT deviation"],
      rows: rows.map(function (x) { return [x.user.name, F.date(x.date), x.start ? F.time(x.start) : "", x.start ? F.time(x.end) : "", F.durHM(x.breakSec), F.durHM(x.workSec), F.durHM(x.capacitySec), F.durHM(x.timeOffSec), F.durHM(x.overtime), F.durHM(x.undertime), devStr(x.deviation)]; }),
    };
  };

  /* ---------------- assignments ---------------- */
  var AS_KEYS = {
    project: { label: "Project", fn: function (x) { var p = CK.proj(x.projectId); return { id: x.projectId || E.NONE, label: p ? p.name : "(No project)", color: p ? p.color : "" }; } },
    user: { label: "User", fn: function (x) { return { id: x.userId, label: CK.userName(x.userId) }; } },
    client: { label: "Client", fn: function (x) { var p = CK.proj(x.projectId); var c = p ? CK.client(p.clientId) : null; return { id: c ? c.id : E.NONE, label: c ? c.name : "(No client)" }; } },
    group: { label: "Group", fn: function (x) { var g = CK.S().groups.filter(function (q) { return q.memberIds.indexOf(x.userId) !== -1; })[0]; return { id: g ? g.id : E.NONE, label: g ? g.name : "(No group)" }; } },
    week: { label: "Week", fn: function (x) { var w = D.weekStart(x.date, F.weekStart()); return { id: w, label: F.weekRange(w), sort: w }; } },
    month: { label: "Month", fn: function (x) { var m = x.date.slice(0, 7); return { id: m, label: D.fmt(m + "-01", "MMMM YYYY"), sort: m }; } },
  };
  function asData() {
    var r = R.state();
    var f = r.applied;
    var viewer = R.viewer();
    var map = {};
    function slot(uid, pid, date) {
      var k = uid + "|" + pid + "|" + date;
      if (!map[k]) map[k] = { userId: uid, projectId: pid, date: date, sched: 0, amtS: 0, costS: 0, trk: 0, amtT: 0, costT: 0, cur: CK.S().ws.currency };
      return map[k];
    }
    var users = R.teamUsers();
    users.forEach(function (u) {
      D.range(f.from, f.to).forEach(function (d) {
        C.assignmentsOn(u.id, d, viewer).forEach(function (a) {
          if (!R.matchRef(u.id, a.projectId, a.taskId)) return;
          var x = slot(u.id, a.projectId, d);
          var ent = { start: d + "T" + (a.startTime || "09:00"), projectId: a.projectId, taskId: a.taskId, userId: u.id };
          var hrs = C.holidayOn(u.id, d) ? 0 : a.hoursPerDay;
          x.sched += hrs * 3600;
          x.amtS += a.billable ? hrs * C.rateFor(ent).amount : 0;
          x.costS += hrs * C.costRateFor(ent);
          x.cur = C.currencyFor(ent);
        });
      });
    });
    var rows = R.rows();
    rows.forEach(function (rw) {
      if (rw.e.type === "BREAK" || rw.e.type === "TIMEOFF") return;
      var date = D.date(rw.e.start);
      var k = rw.e.userId + "|" + (rw.e.projectId || "") + "|" + date;
      if (!map[k] && !R.matchRef(rw.e.userId, rw.e.projectId, rw.e.taskId)) return;
      var x = slot(rw.e.userId, rw.e.projectId || "", date);
      x.trk += rw.c.sec;
      x.amtT += rw.c.amount || 0;
      x.costT += rw.c.cost || 0;
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  function asGroup(rows, keys, depth) {
    var key = keys[depth];
    if (!key) return [];
    var m = {};
    var order = [];
    rows.forEach(function (x) {
      var g = AS_KEYS[key].fn(x);
      if (!m[g.id]) { m[g.id] = Object.assign({ key: key, rows: [], sched: 0, amtS: 0, costS: 0, trk: 0, amtT: 0, costT: 0 }, g); order.push(m[g.id]); }
      var n = m[g.id];
      n.rows.push(x);
      ["sched", "amtS", "costS", "trk", "amtT", "costT"].forEach(function (q) { n[q] += x[q]; });
    });
    order.forEach(function (n) { if (keys[depth + 1]) n.children = asGroup(n.rows, keys, depth + 1); });
    var timeKey = key === "week" || key === "month";
    order.sort(function (a, b) { return timeKey ? (a.sort < b.sort ? -1 : 1) : b.sched + b.trk - a.sched - a.trk; });
    return order;
  }
  function asFlat(nodes, depth, out, closed) {
    nodes.forEach(function (n) {
      var key = depth + ":" + n.key + ":" + n.id;
      var open = !closed[key];
      out.push({ n: n, depth: depth, key: key, open: open, leaf: !n.children });
      if (n.children && open) asFlat(n.children, depth + 1, out, closed);
    });
    return out;
  }
  function cur2(n, cur) { return TS.num(n, 2) + " " + cur; }
  R.pages.assignments = function () {
    var r = R.state();
    if (!r.asGroup) r.asGroup = ["project", "user", ""];
    var keys = r.asGroup.filter(Boolean);
    var rows = asData();
    var tree = asGroup(rows, keys, 0);
    var flat = asFlat(tree, 0, [], r.closed);
    var cur = CK.S().ws.currency;
    var amt = R.seeAmount();
    var tot = { sched: 0, amtS: 0, costS: 0, trk: 0, amtT: 0, costT: 0 };
    rows.forEach(function (x) { Object.keys(tot).forEach(function (q) { tot[q] += x[q]; }); });
    var opts = Object.keys(AS_KEYS).map(function (k) { return { value: k, label: AS_KEYS[k].label }; });
    var actions = h`<label class="ck-label-inline">Group by ${[0, 1, 2].map(function (i) { return h`<select class="ck-input ck-sm" data-chg="as-group" data-i="${i}" aria-label="Group by level ${i + 1}" ${i > 0 && !r.asGroup[i - 1] ? "disabled" : ""}>${TS.ui.options((i ? [{ value: "", label: "None" }] : []).concat(opts), r.asGroup[i])}</select>`; })}</label>`;
    function perf(n) {
      if (!n.sched) return n.trk ? h`<span class="ck-badge ck-badge-warn">Unscheduled</span>` : "";
      var pct = Math.round((n.trk / n.sched) * 100);
      return h`<div class="ck-prog ${pct > 110 ? "is-over" : pct < 60 ? "is-warn" : ""}" title="${pct}% of scheduled time was tracked"><div class="ck-prog-bar"><div style="width:${Math.min(100, pct)}%"></div></div><span class="ck-prog-t">${pct}%</span></div>`;
    }
    var head = ["SCHEDULED"].concat(amt ? ["AMOUNT SCHEDULED", "COST SCHEDULED", "EXPECTED PROFIT"] : []).concat(["TRACKED"]).concat(amt ? ["AMOUNT TRACKED", "COST TRACKED"] : []).concat(["DIFFERENCE"]).concat(amt ? ["AMOUNT DIFFERENCE", "COST DIFFERENCE", "REALIZED PROFIT"] : []).concat(["STATUS"]);
    function cells(n) {
      return h`<td class="ck-num">${F.dur(n.sched)}</td>${amt ? h`<td class="ck-num">${cur2(n.amtS, cur)}</td><td class="ck-num">${cur2(n.costS, cur)}</td><td class="ck-num">${cur2(n.amtS - n.costS, cur)}</td>` : ""}<td class="ck-num">${F.dur(n.trk)}</td>${amt ? h`<td class="ck-num">${cur2(n.amtT, cur)}</td><td class="ck-num">${cur2(n.costT, cur)}</td>` : ""}<td class="ck-num ${n.trk - n.sched < 0 ? "ck-neg" : "ck-pos"}">${devStr(n.trk - n.sched)}</td>${amt ? h`<td class="ck-num">${cur2(n.amtT - n.amtS, cur)}</td><td class="ck-num">${cur2(n.costT - n.costS, cur)}</td><td class="ck-num">${cur2(n.amtT - n.costT, cur)}</td>` : ""}<td>${perf(n)}</td>`;
    }
    var body = flat.map(function (x) {
      return h`<tr class="ck-sumrow depth-${x.depth}"><td style="padding-left:${14 + x.depth * 22}px">${x.leaf ? h`<span class="ck-sumleaf"></span>` : h`<button class="ck-iconbtn ck-tog" data-act="rep-tog" data-k="${x.key}" aria-expanded="${x.open}" aria-label="${x.open ? "Collapse" : "Expand"} ${x.n.label}">${CK.icon(x.open ? "chevD" : "chevR", 13)}</button>`}${x.n.color ? h`${U.dot(x.n.color, 9)} ` : ""}${x.n.label}</td>${cells(x.n)}</tr>`;
    });
    return h`${R.header("assignments")}${R.bar("assignments", { only: ["team", "client", "project", "task"], noRounding: true, actions: actions })}
      ${strip([["Scheduled", F.dur(tot.sched)], ["Tracked", F.dur(tot.trk)], ["Difference", devStr(tot.trk - tot.sched)]].concat(amt ? [["Expected profit", cur2(tot.amtS - tot.costS, cur)], ["Realized profit", cur2(tot.amtT - tot.costT, cur)]] : []))}
      ${tableOrEmpty(rows, h`<th>${keys.map(function (k) { return AS_KEYS[k].label; }).join(" / ").toUpperCase()}</th>${head.map(function (c) { return h`<th class="${c === "STATUS" ? "" : "ck-num"}">${c}</th>`; })}`, body, h`<tfoot><tr><td><strong>Total</strong></td>${cells(Object.assign({ key: "t" }, tot))}</tr></tfoot>`)}`;
  };
  CK.chg["as-group"] = function (el) {
    var r = R.state();
    var i = +el.getAttribute("data-i");
    r.asGroup[i] = el.value;
    if (!r.asGroup[0]) r.asGroup[0] = "project";
    if (!r.asGroup[1]) r.asGroup[2] = "";
    r.closed = {};
    CK.refresh();
  };
  R.ds2.assignments = function () {
    var r = R.state();
    var keys = (r.asGroup || ["project", "user"]).filter(Boolean);
    var amt = R.seeAmount();
    var cur = CK.S().ws.currency;
    var out = [];
    (function walk(nodes, path) {
      nodes.forEach(function (n) {
        var p = path.concat([n.label]);
        if (n.children) return walk(n.children, p);
        out.push(p.concat([F.durHM(n.sched)]).concat(amt ? [n.amtS.toFixed(2), n.costS.toFixed(2), (n.amtS - n.costS).toFixed(2)] : []).concat([F.durHM(n.trk)]).concat(amt ? [n.amtT.toFixed(2), n.costT.toFixed(2)] : []).concat([devStr(n.trk - n.sched)]).concat(amt ? [(n.amtT - n.amtS).toFixed(2), (n.costT - n.costS).toFixed(2), (n.amtT - n.costT).toFixed(2)] : []));
      });
    })(asGroup(asData(), keys, 0), []);
    return {
      name: fileName("Assignments_Report"), title: "Assignments report " + F.date(r.applied.from) + " - " + F.date(r.applied.to),
      headers: keys.map(function (k) { return AS_KEYS[k].label; }).concat(["Scheduled"]).concat(amt ? ["Amount scheduled (" + cur + ")", "Cost scheduled (" + cur + ")", "Expected profit (" + cur + ")"] : []).concat(["Tracked"]).concat(amt ? ["Amount tracked (" + cur + ")", "Cost tracked (" + cur + ")"] : []).concat(["Difference"]).concat(amt ? ["Amount difference (" + cur + ")", "Cost difference (" + cur + ")", "Realized profit (" + cur + ")"] : []),
      rows: out,
    };
  };

  /* ---------------- time off ---------------- */
  var TO_STATUS = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected", WITHDRAWN: "Withdrawn" };
  function toBalanceRows() {
    var r = R.state();
    var out = [];
    CK.S().policies.filter(function (p) { return !p.archived && (!r.toPolicy || r.toPolicy === p.id); }).forEach(function (p) {
      R.teamUsers().forEach(function (u) {
        if (!C.policyApplies(p, u.id)) return;
        var b = C.balance(u.id, p.id);
        out.push({ policy: p, user: u, b: b, bal: CK.round2(b.available - b.negative) });
      });
    });
    return out;
  }
  function toRequestRows() {
    var r = R.state();
    var ids = R.teamUsers().map(function (u) { return u.id; });
    return CK.S().timeOff.filter(function (q) { return ids.indexOf(q.userId) !== -1 && q.from <= r.applied.to && q.to >= r.applied.from && (!r.toPolicy || q.policyId === r.toPolicy); }).sort(function (a, b) { return a.from < b.from ? -1 : 1; });
  }
  function unitOf(p) { return p.unit === "hours" ? "h" : "d"; }
  R.pages.timeoff = function () {
    var r = R.state();
    var tab = r.toTab || "balance";
    var pols = CK.S().policies.filter(function (p) { return !p.archived; });
    var actions = h`<div class="ck-seg" role="tablist" aria-label="Time off report"><button class="ck-seg-b ${tab === "balance" ? "is-on" : ""}" data-act="to-tab" data-v="balance" role="tab">BALANCE</button><button class="ck-seg-b ${tab === "requests" ? "is-on" : ""}" data-act="to-tab" data-v="requests" role="tab">REQUESTS</button></div>
      <label class="ck-label-inline">Policy <select class="ck-input ck-sm" data-chg="to-policy" aria-label="Policy">${TS.ui.options([{ value: "", label: "All policies" }].concat(pols.map(function (p) { return { value: p.id, label: p.name }; })), r.toPolicy || "")}</select></label>
      ${tab === "balance" ? h`<label class="ck-check"><input type="checkbox" data-chg="to-neg" ${r.toNeg ? "checked" : ""}><span>Separate negative balance</span></label>` : ""}`;
    var body;
    var head;
    var rows;
    if (tab === "balance") {
      rows = toBalanceRows();
      head = ["POLICY", "USER", "ACCRUED", "USED", "BALANCE"].concat(r.toNeg ? ["NEGATIVE BALANCE"] : []).map(function (c, i) { return h`<th class="${i > 1 ? "ck-num" : ""}">${c}</th>`; });
      body = rows.map(function (x) {
        var u = unitOf(x.policy);
        return h`<tr><td>${U.dot(x.policy.color, 9)} ${x.policy.name}</td><td>${x.user.name}</td><td class="ck-num">${TS.num(x.b.accrued + x.b.adjust, 2)}${u}</td><td class="ck-num">${TS.num(x.b.used + x.b.upcomingUsed, 2)}${u}</td><td class="ck-num ${x.bal < 0 ? "ck-neg" : ""}">${TS.num(r.toNeg ? x.b.available : x.bal, 2)}${u}</td>${r.toNeg ? h`<td class="ck-num ${x.b.negative ? "ck-neg" : ""}">${x.b.negative ? "-" + TS.num(x.b.negative, 2) + u : "0" + u}</td>` : ""}</tr>`;
      });
    } else {
      rows = toRequestRows();
      head = ["USER", "POLICY", "FROM", "TO", "AMOUNT", "STATUS", "NOTE"].map(function (c) { return h`<th>${c}</th>`; });
      body = rows.map(function (q) {
        var p = CK.policy(q.policyId);
        return h`<tr><td>${CK.userName(q.userId)}</td><td>${p ? h`${U.dot(p.color, 9)} ${p.name}` : q.type}</td><td>${F.date(q.from)}</td><td>${F.date(q.to)}</td><td>${TS.num(C.requestAmount(q), 2)}${p ? unitOf(p) : "d"}${q.halfDay ? " (half day)" : ""}</td><td>${TO_STATUS[q.status] || q.status}</td><td>${q.note || ""}</td></tr>`;
      });
    }
    return h`${R.header("timeoff")}${R.bar("timeoff", { only: ["team"], noRounding: true, noAmount: true, actions: actions })}${tableOrEmpty(rows, head, body)}`;
  };
  CK.act["to-tab"] = function (el) { R.state().toTab = el.getAttribute("data-v"); CK.refresh(); };
  CK.chg["to-policy"] = function (el) { R.state().toPolicy = el.value; CK.refresh(); };
  CK.chg["to-neg"] = function (el) { R.state().toNeg = el.checked; CK.refresh(); };
  R.ds2.timeoff = function () {
    var r = R.state();
    if ((r.toTab || "balance") === "balance") {
      return {
        name: fileName("Time_Off_Balance"), title: "Time off balance report",
        headers: ["Policy", "User", "Accrued", "Used", "Balance"].concat(r.toNeg ? ["Negative balance"] : []),
        rows: toBalanceRows().map(function (x) { return [x.policy.name, x.user.name, CK.round2(x.b.accrued + x.b.adjust), CK.round2(x.b.used + x.b.upcomingUsed), r.toNeg ? x.b.available : x.bal].concat(r.toNeg ? [x.b.negative ? -x.b.negative : 0] : []); }),
      };
    }
    return {
      name: fileName("Time_Off_Requests"), title: "Time off requests " + F.date(r.applied.from) + " - " + F.date(r.applied.to),
      headers: ["User", "Policy", "From", "To", "Amount", "Unit", "Status", "Note"],
      rows: toRequestRows().map(function (q) { var p = CK.policy(q.policyId); return [CK.userName(q.userId), p ? p.name : q.type, F.date(q.from), F.date(q.to), CK.round2(C.requestAmount(q)), p ? p.unit : "days", TO_STATUS[q.status] || q.status, q.note || ""]; }),
    };
  };

  /* ---------------- expense report ---------------- */
  function expFilter() {
    var f = R.state().draft;
    f.exp = f.exp || { cat: [], status: "", billing: "", currency: "", note: "" };
    return f.exp;
  }
  function expStatus(x) {
    var q = C.requestFor(x.userId, x.date, "EXPENSE");
    if (!q) return "Not submitted";
    return { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" }[q.state] || "Not submitted";
  }
  R.expStatus = expStatus;
  function expCurrency(x) {
    var p = x.projectId ? CK.proj(x.projectId) : null;
    return C.currencyFor({ projectId: p ? p.id : "" });
  }
  function expRows() {
    var r = R.state();
    var a = r.applied.exp || { cat: [], status: "", billing: "", currency: "", note: "" };
    var note = String(a.note || "").toLowerCase();
    var v = R.viewer();
    var vis = CK.perm.visibleUserIds(v);
    return CK.S().expenses.filter(function (x) {
      if (x.date < r.applied.from || x.date > r.applied.to) return false;
      if (vis.indexOf(x.userId) === -1) return false;
      if (!R.matchRef(x.userId, x.projectId, x.taskId)) return false;
      if (a.cat.length && a.cat.indexOf(x.categoryId) === -1) return false;
      if (a.status && expStatus(x) !== a.status) return false;
      if (a.billing === "billable" && !x.billable) return false;
      if (a.billing === "nonbillable" && x.billable) return false;
      if (a.currency && expCurrency(x) !== a.currency) return false;
      if (note && String(x.note || "").toLowerCase().indexOf(note) === -1) return false;
      return true;
    }).sort(function (a2, b) { return a2.date < b.date ? 1 : -1; });
  }
  R.pages.expense = function () {
    var r = R.state();
    var d = expFilter();
    var rows = expRows();
    var cats = CK.S().expenseCategories;
    var curs = TS.uniq([CK.S().ws.currency].concat(CK.S().clients.map(function (c) { return c.currency; }).filter(Boolean)));
    var byCur = {};
    var billCur = {};
    rows.forEach(function (x) { var c = expCurrency(x); byCur[c] = CK.round2((byCur[c] || 0) + x.amount); if (x.billable) billCur[c] = CK.round2((billCur[c] || 0) + x.amount); });
    var money = function (m) { var k = Object.keys(m); return k.length ? k.map(function (c) { return TS.num(m[c], 2) + " " + c; }).join(" + ") : "0.00 " + CK.S().ws.currency; };
    var extra = h`<div class="ck-repbar-extra"><label class="ck-label-inline">Category <button class="ck-fbtn ${d.cat.length ? "has" : ""}" data-act="ex-cat" aria-haspopup="true">${d.cat.length ? CK.pluralize(d.cat.length, "category", "categories") : "ALL"} ${CK.icon("chevD", 11)}</button></label>
      <label class="ck-label-inline">Status <select class="ck-input ck-sm" data-chg="ex-f" data-f="status" aria-label="Status">${TS.ui.options(["", "Not submitted", "Pending", "Approved", "Rejected"].map(function (s) { return { value: s, label: s || "All" }; }), d.status)}</select></label>
      <label class="ck-label-inline">Billing <select class="ck-input ck-sm" data-chg="ex-f" data-f="billing" aria-label="Billing">${TS.ui.options([{ value: "", label: "All" }, { value: "billable", label: "Billable" }, { value: "nonbillable", label: "Non-billable" }], d.billing)}</select></label>
      <label class="ck-label-inline">Currency <select class="ck-input ck-sm" data-chg="ex-f" data-f="currency" aria-label="Currency">${TS.ui.options([{ value: "", label: "All" }].concat(curs.map(function (c) { return { value: c, label: c }; })), d.currency)}</select></label>
      <label class="ck-label-inline">Note <input class="ck-input ck-sm" data-inp="ex-note" value="${d.note}" placeholder="Contains text" aria-label="Note contains"></label></div>`;
    void cats;
    return h`${R.header("expense")}${R.bar("expense", { only: ["team", "client", "project", "task"], noRounding: true, noAmount: true })}${extra}
      ${strip([["Total", money(byCur)], ["Billable", money(billCur)], ["Expenses", String(rows.length)]])}
      ${tableOrEmpty(rows, ["DATE", "USER", CK.words("project").toUpperCase(), "CATEGORY", "NOTE", "QUANTITY", "AMOUNT", "BILLABLE", "STATUS", "RECEIPT"].map(function (c) { return h`<th class="${c === "AMOUNT" || c === "QUANTITY" ? "ck-num" : ""}">${c}</th>`; }), rows.map(function (x) {
      var p = x.projectId ? CK.proj(x.projectId) : null;
      var cat = TS.byId(CK.S().expenseCategories, x.categoryId);
      var st = expStatus(x);
      return h`<tr><td>${F.date(x.date)}</td><td>${CK.userName(x.userId)}</td><td>${p ? h`<span class="ck-projchip" style="color:${p.color}">${p.name}</span>` : h`<span class="ck-muted">No project</span>`}</td><td>${cat ? cat.name : ""}</td><td>${x.note || ""}</td><td class="ck-num">${cat && cat.hasUnit ? x.quantity + " " + cat.unit : ""}</td><td class="ck-num">${TS.num(x.amount, 2)} ${expCurrency(x)}</td><td>${x.billable ? "Yes" : "No"}</td><td><span class="ck-badge ck-badge-${st === "Approved" ? "ok" : st === "Pending" ? "warn" : st === "Rejected" ? "bad" : "muted"}">${st}</span></td><td>${x.receipt ? h`<button class="ck-link" data-act="ex-receipt" data-id="${x.id}">${x.receipt.name}</button>` : ""}</td></tr>`;
    }))}`;
    void r;
  };
  CK.chg["ex-f"] = function (el) { expFilter()[el.getAttribute("data-f")] = el.value; };
  CK.inp["ex-note"] = function (el) { expFilter().note = el.value; };
  CK.act["ex-cat"] = function (el) {
    var d = expFilter();
    TS.ui.picker(el, { items: CK.S().expenseCategories.map(function (c) { return { id: c.id, label: c.name + (c.archived ? " (archived)" : "") }; }), selected: d.cat, multi: true, search: true, placeholder: "Search category", width: 260, onChange: function (ids) { d.cat = ids.slice(); CK.refresh(); } });
  };
  CK.act["ex-receipt"] = function (el) {
    var x = TS.byId(CK.S().expenses, el.getAttribute("data-id"));
    if (CK.flow.receipt) CK.flow.receipt(x.receipt, x);
  };
  R.ds2.expense = function () {
    var r = R.state();
    var cur = CK.S().ws.currency;
    return {
      name: fileName("Expense_Report"), title: "Expense report " + F.date(r.applied.from) + " - " + F.date(r.applied.to),
      headers: ["Date", "User", "Project", "Client", "Category", "Note", "Quantity", "Unit", "Amount (" + cur + ")", "Billable", "Status", "Receipt"],
      rows: expRows().map(function (x) {
        var p = x.projectId ? CK.proj(x.projectId) : null;
        var cl = p ? CK.client(p.clientId) : null;
        var cat = TS.byId(CK.S().expenseCategories, x.categoryId);
        return [F.date(x.date), CK.userName(x.userId), p ? p.name : "", cl ? cl.name : "", cat ? cat.name : "", x.note || "", cat && cat.hasUnit ? x.quantity : "", cat && cat.hasUnit ? cat.unit : "", x.amount.toFixed(2), x.billable ? "Yes" : "No", expStatus(x), x.receipt || ""];
      }),
    };
  };
})();
