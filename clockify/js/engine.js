/*
 * Clockify mock-up: report engine. Filters entries (as the viewer is allowed to see them), applies
 * rounding, rates, cost and currency, and groups rows up to three levels. Used by the Dashboard, all
 * reports, shared and scheduled reports, exports and invoices.
 */
(function () {
  "use strict";
  var D = TS.d;
  var C = CK.calc;
  var F = CK.fmt;
  var E = (CK.eng = {});
  E.NONE = "__none__";

  E.defaultFilter = function () {
    var p = C.preset("this_week");
    return {
      from: p.from, to: p.to, preset: "this_week",
      userIds: [], userMode: "include", groupIds: [], userStatus: "ACTIVE",
      clientIds: [], clientMode: "include", projectIds: [], projectMode: "include", projectStatus: "ACTIVE", taskIds: [], taskMode: "include",
      tagIds: [], tagMode: "contains", tagStatus: "ACTIVE",
      billing: "", approval: "", invoiced: "", description: "", kioskIds: [], includeBreaks: false, breakOver: "",
    };
  };

  /** Entries matching a filter that the viewer may see. */
  E.entries = function (f, viewer, opts) {
    var o = opts || {};
    var v = viewer || CK.me();
    var s = CK.S();
    var visible = CK.perm.visibleUserIds(v);
    var groupUsers = null;
    if (f.groupIds && f.groupIds.length) {
      groupUsers = [];
      f.groupIds.forEach(function (gid) { var g = CK.group(gid); if (g) groupUsers = groupUsers.concat(g.memberIds); });
    }
    var desc = String(f.description || "").trim().toLowerCase();
    return s.entries.filter(function (e) {
      if (!e.end) return false;
      var d = D.date(e.start);
      if (d < f.from || d > f.to) return false;
      if (e.type === "BREAK" && !f.includeBreaks && !o.includeBreaks) return false;
      if (e.type === "TIMEOFF" && !o.includeTimeOff) return false;
      if (visible.indexOf(e.userId) === -1 || !CK.perm.canSeeEntry(v, e)) return false;
      var u = CK.user(e.userId);
      var st = f.userStatus || "ACTIVE";
      if (st === "ACTIVE" && u && u.status === "INACTIVE" && !(f.userIds || []).length) return false;
      if (st === "INACTIVE" && !(u && u.status === "INACTIVE")) return false;
      if ((f.userIds || []).length) {
        var inU = f.userIds.indexOf(e.userId) !== -1;
        if (f.userMode === "exclude" ? inU : !inU) return false;
      }
      if (groupUsers && groupUsers.indexOf(e.userId) === -1) return false;
      var p = e.projectId ? CK.proj(e.projectId) : null;
      if (f.projectStatus === "ACTIVE" && p && p.archived && !(f.projectIds || []).length) return false;
      if (f.projectStatus === "ARCHIVED" && !(p && p.archived)) return false;
      function listTest(ids, mode, val) {
        if (!(ids || []).length) return true;
        var hit = ids.indexOf(val || E.NONE) !== -1;
        return mode === "exclude" ? !hit : hit;
      }
      if (!listTest(f.clientIds, f.clientMode, p ? p.clientId : "")) return false;
      if (!listTest(f.projectIds, f.projectMode, e.projectId)) return false;
      if (!listTest(f.taskIds, f.taskMode, e.taskId)) return false;
      if ((f.tagIds || []).length) {
        var tags = e.tags || [];
        var wantNone = f.tagIds.indexOf(E.NONE) !== -1;
        var ids = f.tagIds.filter(function (x) { return x !== E.NONE; });
        var any = ids.some(function (t) { return tags.indexOf(t) !== -1; }) || (wantNone && !tags.length);
        var mode = f.tagMode || "contains";
        if (mode === "contains" && !any) return false;
        if (mode === "not" && any) return false;
        if (mode === "only" && !(tags.length && tags.every(function (t) { return ids.indexOf(t) !== -1; }))) return false;
      }
      if (f.billing === "billable" && !e.billable) return false;
      if (f.billing === "nonbillable" && e.billable) return false;
      if (f.approval === "approved" && C.entryApproval(e) !== "approved") return false;
      if (f.approval === "pending" && C.entryApproval(e) !== "pending") return false;
      if (f.invoiced === "invoiced" && !e.invoiceId) return false;
      if (f.invoiced === "uninvoiced" && e.invoiceId) return false;
      if (desc && String(e.note || "").toLowerCase().indexOf(desc) === -1) return false;
      if ((f.kioskIds || []).length && f.kioskIds.indexOf(e.kioskId) === -1) return false;
      if (f.breakOver && !(e.type === "BREAK" && C.sec(e) > 1800)) return false;
      return true;
    });
  };

  /** Per-entry calculation (rounded seconds, amount, cost, currency). */
  E.calc = function (e, rounding, viewer) {
    var sec = C.sec(e);
    if (e.type !== "BREAK") sec = C.roundSec(sec, rounding);
    var seeRates = CK.perm.canSeeRates(viewer || CK.me());
    var rate = C.rateFor(e);
    var hours = sec / 3600;
    var amount = e.billable && e.type !== "BREAK" ? CK.round2(hours * rate.amount) : 0;
    var cost = e.type === "BREAK" ? 0 : CK.round2(hours * C.costRateFor(e));
    return { sec: sec, billSec: e.billable ? sec : 0, amount: seeRates ? amount : null, cost: seeRates ? cost : null, profit: seeRates ? CK.round2(amount - cost) : null, currency: C.currencyFor(e), rate: seeRates ? rate.amount : null };
  };

  E.decorate = function (entries, rounding, viewer) {
    return entries.map(function (e) { return { e: e, c: E.calc(e, rounding, viewer) }; });
  };

  /* ---------------- grouping ---------------- */
  E.KEYS = {
    project: { label: "Project", fn: function (r) { var p = CK.proj(r.e.projectId); return [{ id: p ? p.id : E.NONE, label: p ? p.name : "(No project)", color: p ? p.color : "#99a9b3" }]; } },
    client: { label: "Client", fn: function (r) { var p = CK.proj(r.e.projectId); var c = p ? CK.client(p.clientId) : null; return [{ id: c ? c.id : E.NONE, label: c ? c.name : "(No client)" }]; } },
    task: { label: "Task", fn: function (r) { var t = r.e.taskId ? CK.task(r.e.taskId) : null; return [{ id: t ? t.id : E.NONE, label: t ? t.name : "(No task)" }]; } },
    tag: { label: "Tag", fn: function (r) { var ts = (r.e.tags || []).map(CK.tag).filter(Boolean); return ts.length ? ts.map(function (t) { return { id: t.id, label: t.name }; }) : [{ id: E.NONE, label: "(No tag)" }]; } },
    user: { label: "User", fn: function (r) { var u = CK.user(r.e.userId); return [{ id: r.e.userId, label: u ? u.name : "Deleted user", user: u }]; } },
    group: { label: "Group", fn: function (r) { var gs = CK.S().groups.filter(function (g) { return g.memberIds.indexOf(r.e.userId) !== -1; }); return gs.length ? gs.map(function (g) { return { id: g.id, label: g.name }; }) : [{ id: E.NONE, label: "(No group)" }]; } },
    date: { label: "Date", fn: function (r) { var d = D.date(r.e.start); return [{ id: d, label: F.date(d), sort: d }]; } },
    week: { label: "Week", fn: function (r) { var w = D.weekStart(D.date(r.e.start), F.weekStart()); return [{ id: w, label: F.weekRange(w), sort: w }]; } },
    month: { label: "Month", fn: function (r) { var m = D.date(r.e.start).slice(0, 7); return [{ id: m, label: D.fmt(m + "-01", "MMMM YYYY"), sort: m }]; } },
    year: { label: "Year", fn: function (r) { var y = D.date(r.e.start).slice(0, 4); return [{ id: y, label: y, sort: y }]; } },
    description: { label: "Description", fn: function (r) { return [{ id: r.e.note || E.NONE, label: r.e.note || "(No description)" }]; } },
    billability: { label: "Billability", fn: function (r) { return [{ id: r.e.billable ? "b" : "n", label: r.e.billable ? "Billable" : "Non-billable", color: r.e.billable ? "#03A9F4" : "#99a9b3" }]; } },
    approval: { label: "Approval status", fn: function (r) { var a = C.entryApproval(r.e); return [{ id: a, label: a === "approved" ? "Approved" : a === "pending" ? "Pending approval" : "Not submitted" }]; } },
  };
  function blank() {
    return { sec: 0, billSec: 0, amounts: {}, costs: {}, profits: {}, count: 0 };
  }
  function addTo(node, r) {
    node.sec += r.c.sec;
    node.billSec += r.c.billSec;
    node.count += 1;
    if (r.c.amount != null) {
      node.amounts[r.c.currency] = CK.round2((node.amounts[r.c.currency] || 0) + r.c.amount);
      node.costs[r.c.currency] = CK.round2((node.costs[r.c.currency] || 0) + r.c.cost);
      node.profits[r.c.currency] = CK.round2((node.profits[r.c.currency] || 0) + r.c.profit);
    }
  }
  /** Group decorated rows by up to three keys. Returns tree nodes {id,label,sec,...,children}. */
  E.group = function (rows, keys, depth) {
    depth = depth || 0;
    var key = keys[depth];
    if (!key) return [];
    var def = E.KEYS[key];
    var map = {};
    var order = [];
    rows.forEach(function (r) {
      def.fn(r).forEach(function (k) {
        if (!map[k.id]) {
          map[k.id] = Object.assign(blank(), { id: k.id, label: k.label, color: k.color, sort: k.sort, user: k.user, key: key, rows: [] });
          order.push(map[k.id]);
        }
        addTo(map[k.id], r);
        map[k.id].rows.push(r);
      });
    });
    order.forEach(function (n) {
      if (keys[depth + 1]) n.children = E.group(n.rows, keys, depth + 1);
    });
    var timeKey = ["date", "week", "month", "year"].indexOf(key) !== -1;
    order.sort(function (a, b) {
      if (timeKey) return a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0;
      return b.sec - a.sec || (a.label < b.label ? -1 : 1);
    });
    return order;
  };
  E.totals = function (rows) {
    var t = blank();
    rows.forEach(function (r) { addTo(t, r); });
    return t;
  };
  /** Format a currency map ({USD: 12.5, EUR: 3}) for display. */
  E.money = function (map, empty) {
    var ks = Object.keys(map || {}).filter(function (k) { return map[k] !== 0; });
    if (!ks.length) return empty != null ? empty : "0.00 " + CK.S().ws.currency;
    return ks.map(function (k) { return F.amount(map[k], k); }).join(" + ");
  };
  E.sumMap = function (nodes, field) {
    var out = {};
    nodes.forEach(function (n) { Object.keys(n[field]).forEach(function (k) { out[k] = CK.round2((out[k] || 0) + n[field][k]); }); });
    return out;
  };
})();
