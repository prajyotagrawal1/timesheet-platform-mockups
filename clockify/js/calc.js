/*
 * Clockify mock-up: formatting, rates, billable amounts, cost, rounding, estimates and budgets,
 * approval state, locking, capacity and overtime, time-off balances, invoice totals.
 */
(function () {
  "use strict";
  var D = TS.d;
  var C = CK.calc;
  var F = CK.fmt;

  /* ================= formatting (user preferences) ================= */
  F.prefs = function () {
    var m = CK.me();
    return (m && m.prefs) || {};
  };
  F.durMode = function () {
    var m = F.prefs().durationFormat || "full";
    if (m === "decimal" && !CK.plan.has("decimalFormat")) return "full";
    return m;
  };
  /** Seconds -> text in the user's duration format (Full hh:mm:ss, Compact h:mm, Decimal h.hh). */
  F.dur = function (sec, mode) {
    var m = mode || F.durMode();
    sec = Math.max(0, Math.round(sec || 0));
    if (m === "decimal") return (sec / 3600).toFixed(2);
    if (m === "compact") return Math.floor(sec / 60 / 60) + ":" + CK.pad(Math.floor(sec / 60) % 60);
    return CK.pad(Math.floor(sec / 3600)) + ":" + CK.pad(Math.floor((sec % 3600) / 60)) + ":" + CK.pad(sec % 60);
  };
  F.durHM = function (sec) {
    sec = Math.max(0, Math.round(sec || 0));
    return Math.floor(sec / 3600) + ":" + CK.pad(Math.floor((sec % 3600) / 60));
  };
  F.durFull = function (sec) {
    return F.dur(sec, "full");
  };
  F.date = function (d) {
    if (!d) return "";
    var f = F.prefs().dateFormat || "MM/DD/YYYY";
    return D.fmt(d, f);
  };
  F.dayShort = function (d) {
    return D.fmt(d, "ddd, MMM D");
  };
  F.dayHeader = function (d) {
    var t = CK.today();
    if (d === t) return "Today";
    if (d === D.addDays(t, -1)) return "Yesterday";
    return F.dayShort(d);
  };
  F.time = function (v) {
    if (!v) return "";
    return D.fmtTime(v, (F.prefs().timeFormat || "12") === "24");
  };
  F.timeRange = function (e) {
    var s = F.time(e.start);
    if (!e.end) return s + " - now";
    var plus = D.date(e.end) > D.date(e.start);
    return s + " - " + F.time(e.end) + (plus ? "\u207a\u00b9" : "");
  };
  F.amount = function (n, cur) {
    return TS.num(n || 0, 2) + " " + (cur || CK.S().ws.currency);
  };
  F.money = function (n, cur) {
    return TS.money(n || 0, cur || CK.S().ws.currency);
  };
  F.weekRange = function (start, days) {
    var end = D.addDays(start, (days || 7) - 1);
    var sy = start.slice(0, 4);
    var ey = end.slice(0, 4);
    return D.fmt(start, sy === ey ? "MMM D" : "MMM D, YYYY") + " - " + D.fmt(end, "MMM D, YYYY");
  };
  F.pct = function (n) {
    return Math.round(n) + "%";
  };
  F.weekStart = function (userId) {
    var u = userId ? CK.user(userId) : CK.me();
    var ws = u && u.weekStart != null ? u.weekStart : CK.S().ws.settings.general.weekStart;
    return ws == null ? 1 : +ws;
  };
  F.dow = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  /* ================= time basics ================= */
  C.sec = function (e) {
    var end = e.end || CK.now();
    return Math.max(0, D.diffSec(e.start, end));
  };
  C.date = function (e) {
    return D.date(e.start);
  };
  C.rateAt = function (hist, date) {
    if (!hist || !hist.length) return null;
    var useHist = CK.S().ws.settings.finances.historicRates !== false;
    var best = null;
    var sorted = hist.slice().sort(function (a, b) {
      return a.from < b.from ? -1 : 1;
    });
    if (!useHist) return sorted[sorted.length - 1].amount;
    sorted.forEach(function (h) {
      if (h.from <= date) best = h;
    });
    return best ? best.amount : null;
  };
  C.currentRate = function (hist) {
    return C.rateAt(hist, "9999-12-31");
  };
  /** Apply a rate change with Clockify's three effective-date modes. */
  C.applyRate = function (hist, amount, mode, customDate) {
    var h = (hist || []).slice();
    if (amount == null || amount === "") return [];
    if (mode === "all") return [{ from: "0000-01-01", amount: amount }];
    var from = mode === "custom" ? customDate : CK.today();
    h = h.filter(function (x) {
      return x.from < from;
    });
    h.push({ from: from, amount: amount });
    return h;
  };

  /* ================= rates and amounts ================= */
  /** Billable rate hierarchy (low to high): Workspace < Member < Project < Task < Project member. */
  C.rateFor = function (e) {
    if (!CK.plan.has("billable")) return { amount: 0, source: "No rates on this plan" };
    var date = D.date(e.start);
    var p = CK.proj(e.projectId);
    var u = CK.user(e.userId);
    var s = CK.S().ws.settings.finances;
    var v;
    if (p) {
      var m = p.members.filter(function (x) {
        return x.userId === e.userId;
      })[0];
      if (m && m.rate && (v = C.rateAt(m.rate, date)) != null) return { amount: v, source: "Project member rate" };
      var t = e.taskId ? CK.task(e.taskId) : null;
      if (t && t.rate && CK.plan.has("taskRates") && (v = C.rateAt(t.rate, date)) != null) return { amount: v, source: "Task rate" };
      if (p.rate && (v = C.rateAt(p.rate, date)) != null) return { amount: v, source: "Project rate" };
    }
    if (u && u.billRate && (v = C.rateAt(u.billRate, date)) != null) return { amount: v, source: "Member rate" };
    if ((v = C.rateAt(s.workspaceRate, date)) != null) return { amount: v, source: "Workspace rate" };
    return { amount: 0, source: "No rate" };
  };
  C.costRateFor = function (e) {
    if (!CK.plan.has("costRates")) return 0;
    var date = D.date(e.start);
    var p = CK.proj(e.projectId);
    var u = CK.user(e.userId);
    var v;
    if (p) {
      var m = p.members.filter(function (x) {
        return x.userId === e.userId;
      })[0];
      if (m && m.costRate && (v = C.rateAt(m.costRate, date)) != null) return v;
    }
    if (u && u.costRate && (v = C.rateAt(u.costRate, date)) != null) return v;
    if ((v = C.rateAt(CK.S().ws.settings.finances.workspaceCostRate, date)) != null) return v;
    return 0;
  };
  C.currencyFor = function (e) {
    var ws = CK.S().ws.currency;
    if (!CK.plan.has("clientCurrency")) return ws;
    var p = CK.proj(e.projectId);
    var c = p ? CK.client(p.clientId) : null;
    return (c && c.currency) || ws;
  };

  /* ================= rounding (reports) ================= */
  C.roundSec = function (sec, r) {
    var rr = r || CK.S().ws.settings.rounding;
    if (!rr || rr.mode === "off" || !rr.interval || !CK.plan.has("rounding")) return sec;
    var step = rr.interval * 60;
    if (sec <= 0) return 0;
    if (rr.mode === "up") return Math.ceil(sec / step) * step;
    if (rr.mode === "down") return Math.floor(sec / step) * step;
    return Math.round(sec / step) * step;
  };

  /* ================= approvals and locks ================= */
  C.weekStartFor = function (userId, date) {
    return D.weekStart(date, F.weekStart(userId));
  };
  /** Approval period containing a date: weekly, semi-monthly (1-15, 16-end) or monthly. */
  C.periodOf = function (date, userId, type) {
    var t = type || CK.S().ws.settings.approval.period;
    if (t === "monthly") return { start: D.monthStart(date), end: D.monthEnd(date), type: "MONTHLY" };
    if (t === "semi") {
      var day = D.parts(date).d;
      return day <= 15
        ? { start: date.slice(0, 8) + "01", end: date.slice(0, 8) + "15", type: "SEMI_MONTHLY" }
        : { start: date.slice(0, 8) + "16", end: D.monthEnd(date), type: "SEMI_MONTHLY" };
    }
    var ws = C.weekStartFor(userId, date);
    return { start: ws, end: D.addDays(ws, 6), type: "WEEKLY" };
  };
  C.activeRequests = function (userId, kind) {
    return CK.S().approvals.filter(function (r) {
      return r.userId === userId && (r.kind || "TIMESHEET") === (kind || "TIMESHEET") && (r.state === "PENDING" || r.state === "APPROVED" || r.state === "REJECTED");
    });
  };
  C.requestFor = function (userId, date, kind) {
    var list = C.activeRequests(userId, kind).filter(function (r) {
      return r.start <= date && date <= r.end;
    });
    list.sort(function (a, b) {
      return a.updatedAt < b.updatedAt ? 1 : -1;
    });
    return list[0] || null;
  };
  C.entryApproval = function (e) {
    if (!CK.plan.has("approval") || !CK.S().ws.settings.approval.enabled) return "none";
    var r = C.requestFor(e.userId, D.date(e.start));
    if (!r) return "none";
    return r.state === "APPROVED" ? "approved" : r.state === "PENDING" ? "pending" : "none";
  };
  C.lockDate = function () {
    if (!CK.plan.has("lock")) return null;
    var l = CK.S().ws.settings.lock;
    if (!l || l.mode === "none") return null;
    var t = CK.today();
    var d = null;
    if (l.mode === "fixed") d = l.date;
    else if (l.mode === "auto") {
      d = l.auto === "monthly" ? D.monthStart(t) : D.weekStart(t, F.weekStart());
    }
    if (d && d >= t) d = D.addDays(t, -1);
    return d;
  };
  /** Is this date locked for the given actor? Locks apply before (exclusive of) the lock date; admins are exempt. */
  C.dateLocked = function (date, actor) {
    var ld = C.lockDate();
    if (!ld) return false;
    if (actor && CK.perm.isAdmin(actor)) return false;
    return date < ld;
  };
  /** Can this actor change this entry? Returns {ok, reason, kind}. */
  C.editState = function (e, actor) {
    actor = actor || CK.me();
    if (e.type === "TIMEOFF") return { ok: false, reason: "Time off entries are managed through the time off request.", kind: "timeoff" };
    var ap = C.entryApproval(e);
    if (ap === "approved") return { ok: false, reason: "This entry belongs to an approved timesheet. Withdraw the approval to change it.", kind: "approved" };
    if (C.dateLocked(D.date(e.start), actor)) return { ok: false, reason: "Time entries before " + F.date(C.lockDate()) + " are locked.", kind: "lock" };
    if (e.userId !== actor.id && !CK.perm.canEditOthers(actor, e.userId)) return { ok: false, reason: "You do not have permission to edit time for others.", kind: "perm" };
    return { ok: true };
  };
  C.dateEditState = function (userId, date, actor) {
    actor = actor || CK.me();
    var req = C.requestFor(userId, date);
    if (req && req.state === "APPROVED" && CK.plan.has("approval") && CK.S().ws.settings.approval.enabled) return { ok: false, reason: "That week is approved. Withdraw the approval to add or change time.", kind: "approved" };
    if (C.dateLocked(date, actor)) return { ok: false, reason: "Time entries before " + F.date(C.lockDate()) + " are locked.", kind: "lock" };
    if (userId !== actor.id && !CK.perm.canEditOthers(actor, userId)) return { ok: false, reason: "You do not have permission to add time for others.", kind: "perm" };
    return { ok: true };
  };
  /** Required fields (workspace setting) that this entry is missing. */
  C.missingRequired = function (e) {
    if (!CK.plan.has("requiredFields")) {
      return CK.S().ws.settings.timesheet.enabled && !e.projectId ? ["Project"] : [];
    }
    var r = CK.S().ws.settings.required;
    var miss = [];
    if ((r.project || CK.S().ws.settings.timesheet.enabled) && !e.projectId && e.type !== "BREAK") miss.push("Project");
    if (r.task && e.type !== "BREAK" && !e.taskId) miss.push("Task");
    if (r.tag && !(e.tags || []).length) miss.push("Tag");
    if (r.description && !String(e.note || "").trim()) miss.push("Description");
    return miss;
  };

  /* ================= projects: access, estimates, budgets ================= */
  C.canTrackOn = function (user, p) {
    if (!p || p.archived) return false;
    if (p.public || !CK.plan.has("privateProjects")) return true;
    if (p.members.some(function (m) {
      return m.userId === user.id;
    })) return true;
    return (p.groupIds || []).some(function (gid) {
      var g = CK.group(gid);
      return g && g.memberIds.indexOf(user.id) !== -1;
    });
  };
  C.estimateWindow = function (p) {
    var r = (p.estimate && p.estimate.reset) || "never";
    var t = CK.today();
    if (r === "weekly") return { from: D.weekStart(t, F.weekStart()), to: "9999-12-31", label: "this week" };
    if (r === "monthly") return { from: D.monthStart(t), to: "9999-12-31", label: "this month" };
    if (r === "yearly") return { from: t.slice(0, 4) + "-01-01", to: "9999-12-31", label: "this year" };
    return { from: "0000-01-01", to: "9999-12-31", label: "" };
  };
  C.projectEntries = function (pid) {
    return CK.S().entries.filter(function (e) {
      return e.projectId === pid && e.type !== "BREAK";
    });
  };
  /** Tracked, billable, amount, cost, expenses and estimate progress for a project. */
  C.projectStats = function (p, opts) {
    var win = C.estimateWindow(p);
    var all = C.projectEntries(p.id);
    var tracked = 0;
    var billable = 0;
    var amount = 0;
    var cost = 0;
    var windowed = { sec: 0, billSec: 0, amount: 0 };
    all.forEach(function (e) {
      var sec = C.sec(e);
      var d = D.date(e.start);
      tracked += sec;
      var r = C.rateFor(e);
      var am = e.billable ? (sec / 3600) * r.amount : 0;
      if (e.billable) billable += sec;
      amount += am;
      cost += (sec / 3600) * C.costRateFor(e);
      if (d >= win.from) {
        windowed.sec += sec;
        if (e.billable) windowed.billSec += sec;
        windowed.amount += am;
      }
    });
    var expenses = 0;
    CK.S().expenses.forEach(function (x) {
      if (x.projectId === p.id && (!x.date || x.date >= win.from)) expenses += x.billable ? x.amount : 0;
    });
    var est = p.estimate || { type: "none" };
    var out = { tracked: tracked, billableSec: billable, amount: amount, cost: cost, expenses: expenses, profit: amount - cost, estimate: { type: est.type, total: 0, used: 0, pct: 0, state: "none", label: "" } };
    if (est.type === "time" && est.active !== false) {
      var total = est.basis === "task" ? TS.sum(CK.S().tasks.filter(function (t) { return t.projectId === p.id; }), function (t) { return (t.estimate || 0) * 60; }) : (est.amount || 0) * 60;
      var used = est.includeNonBillable === false ? windowed.billSec : windowed.sec;
      out.estimate = { type: "time", total: total, used: used, pct: total ? (used / total) * 100 : 0, label: "h" };
    } else if (est.type === "budget" && est.active !== false && CK.plan.has("budget")) {
      var used2 = windowed.amount + (est.includeExpenses ? expenses : 0);
      out.estimate = { type: "budget", total: est.amount || 0, used: used2, pct: est.amount ? (used2 / est.amount) * 100 : 0, label: "$" };
    }
    var e2 = out.estimate;
    e2.state = e2.type === "none" ? "none" : e2.pct >= 100 ? "over" : e2.pct >= (est.alertPct || 80) ? "warn" : "ok";
    return out;
  };

  /* ================= capacity, working days, time off ================= */
  C.workingDay = function (u, date) {
    var wd = u.workingDays || CK.S().ws.settings.planning.workingDays;
    return wd.indexOf(D.dow(date)) !== -1;
  };
  C.capacityHours = function (u) {
    var c = u.capacity;
    if (c == null) c = CK.S().ws.settings.planning.defaultCapacity;
    return c;
  };
  C.holidayOn = function (userId, date) {
    return CK.S().holidays.filter(function (h) {
      if (h.date !== date) return false;
      if (!h.assignees || h.assignees.all) return true;
      var g = (h.assignees.groupIds || []).some(function (gid) {
        var gg = CK.group(gid);
        return gg && gg.memberIds.indexOf(userId) !== -1;
      });
      return g || (h.assignees.userIds || []).indexOf(userId) !== -1;
    })[0] || null;
  };
  /** Approved (or pending) time-off requests covering a date for a user. */
  C.timeOffOn = function (userId, date, statuses) {
    var st = statuses || ["APPROVED"];
    return CK.S().timeOff.filter(function (r) {
      return r.userId === userId && st.indexOf(r.status) !== -1 && r.from <= date && date <= r.to && (!D.isWeekend(date) || (CK.user(userId).workingDays || [1, 2, 3, 4, 5]).indexOf(D.dow(date)) !== -1);
    });
  };
  /** Time-off hours on a specific date (0 on holidays and non-working days). */
  C.timeOffHours = function (userId, date, statuses) {
    var u = CK.user(userId);
    if (!u || !C.workingDay(u, date) || C.holidayOn(userId, date)) return 0;
    var h = 0;
    C.timeOffOn(userId, date, statuses).forEach(function (r) {
      var pol = CK.policy(r.policyId);
      if (r.halfDay) h += C.capacityHours(u) / 2;
      else h += r.hoursPerDay || C.capacityHours(u);
      if (pol && pol.unit === "hours" && r.hoursPerDay) h = Math.min(h, r.hoursPerDay);
    });
    return Math.min(h, C.capacityHours(u));
  };
  /** Working days a request spans for a user (holidays and non-working days skipped; half day counts 0.5). */
  C.requestDays = function (r) {
    var u = CK.user(r.userId);
    if (!u) return 0;
    var n = 0;
    D.range(r.from, r.to).forEach(function (d) {
      if (C.workingDay(u, d) && !C.holidayOn(u.id, d)) n += 1;
    });
    if (r.halfDay && n) return 0.5;
    return n;
  };
  C.requestAmount = function (r) {
    var pol = CK.policy(r.policyId);
    var days = C.requestDays(r);
    if (pol && pol.unit === "hours") return days * (r.hoursPerDay || C.capacityHours(CK.user(r.userId)));
    return days;
  };
  C.policyApplies = function (pol, userId) {
    if (pol.archived) return false;
    var a = pol.assignees || { all: true };
    if (a.all) return true;
    if ((a.userIds || []).indexOf(userId) !== -1) return true;
    return (a.groupIds || []).some(function (gid) {
      var g = CK.group(gid);
      return g && g.memberIds.indexOf(userId) !== -1;
    });
  };
  /** Balance for one user and policy for the current calendar year. */
  C.balance = function (userId, policyId) {
    var pol = CK.policy(policyId);
    var u = CK.user(userId);
    var s = CK.S();
    var t = CK.today();
    var year = t.slice(0, 4);
    var out = { accrued: 0, used: 0, adjust: 0, available: 0, negative: 0, upcoming: 0, upcomingUsed: 0 };
    if (!pol || !u) return out;
    var monthNow = D.parts(t).mo;
    if (pol.accrual && pol.accrual.enabled) {
      var amt = +pol.accrual.amount || 0;
      if (pol.accrual.period === "yearly") {
        out.accrued = amt;
      } else {
        var startMonth = 1;
        if (u.hired && u.hired.slice(0, 4) === year) startMonth = D.parts(u.hired).mo;
        var months = Math.max(0, monthNow - startMonth + 1);
        out.accrued = CK.round2(amt * months);
        out.upcoming = CK.round2(amt * Math.max(0, 12 - monthNow));
      }
    }
    s.balanceAdj.forEach(function (a) {
      if (a.userId === userId && a.policyId === policyId && a.date.slice(0, 4) === year) out.adjust += a.amount;
    });
    out.adjust = CK.round2(out.adjust);
    s.timeOff.forEach(function (r) {
      if (r.userId !== userId || r.policyId !== policyId || r.status !== "APPROVED" || r.from.slice(0, 4) !== year) return;
      var a = C.requestAmount(r);
      if (r.from <= t) out.used += a;
      else out.upcomingUsed += a;
    });
    out.used = CK.round2(out.used);
    out.upcomingUsed = CK.round2(out.upcomingUsed);
    var avail = out.accrued + out.adjust - out.used - out.upcomingUsed;
    out.available = CK.round2(Math.max(0, avail));
    out.negative = avail < 0 ? CK.round2(-avail) : 0;
    return out;
  };

  /* ================= attendance, capacity and overtime ================= */
  C.userDays = function (userId, from, to) {
    var s = CK.S();
    var m = {};
    s.entries.forEach(function (e) {
      if (e.userId !== userId) return;
      var d = D.date(e.start);
      if (d < from || d > to) return;
      (m[d] = m[d] || []).push(e);
    });
    return m;
  };
  /** One attendance row for a day: first in, last out, break, work, capacity, time off, overtime, undertime. */
  C.attendanceDay = function (userId, date) {
    var u = CK.user(userId);
    var list = (C.userDays(userId, date, date)[date] || []).filter(function (e) {
      return e.type !== "TIMEOFF";
    });
    list.sort(function (a, b) {
      return a.start < b.start ? -1 : 1;
    });
    var work = 0;
    var brk = 0;
    var first = null;
    var last = null;
    list.forEach(function (e, i) {
      var sec = C.sec(e);
      if (e.type === "BREAK") brk += sec;
      else work += sec;
      if (!first || e.start < first) first = e.start;
      var en = e.end || CK.now();
      if (!last || en > last) last = en;
      if (i > 0 && e.type !== "BREAK") {
        var prev = list[i - 1];
        var gap = D.diffSec(prev.end || CK.now(), e.start);
        if (gap > 0 && gap <= 3 * 3600 && prev.type !== "BREAK") brk += gap;
      }
    });
    var toH = C.timeOffHours(userId, date);
    var holiday = C.holidayOn(userId, date);
    var capH = C.workingDay(u, date) && !holiday ? Math.max(0, C.capacityHours(u) - toH) : 0;
    return { date: date, start: first, end: last, breakSec: brk, workSec: work, capacitySec: capH * 3600, timeOffSec: toH * 3600, holiday: holiday ? holiday.name : "", hasData: list.length > 0 };
  };
  /** Attendance rows with overtime/undertime computed per Daily / Weekly / Monthly. */
  C.attendance = function (userId, from, to, period) {
    var rows = D.range(from, to).map(function (d) {
      return C.attendanceDay(userId, d);
    });
    var today = CK.today();
    function ot(work, cap) {
      return Math.max(0, work - cap);
    }
    if (period === "daily" || !period) {
      rows.forEach(function (r) {
        var counts = r.date <= today && (r.capacitySec > 0 || r.workSec > 0);
        r.overtime = counts ? ot(r.workSec, r.capacitySec) : 0;
        r.undertime = counts && r.date < today ? Math.max(0, r.capacitySec - r.workSec) : counts && r.date === today && r.capacitySec > r.workSec ? 0 : 0;
        r.deviation = r.overtime - r.undertime;
      });
    } else {
      var groups = {};
      rows.forEach(function (r) {
        var key = period === "weekly" ? C.weekStartFor(userId, r.date) : D.monthStart(r.date);
        (groups[key] = groups[key] || []).push(r);
      });
      Object.keys(groups).forEach(function (k) {
        var g = groups[k];
        var work = TS.sum(g, function (r) { return r.workSec; });
        var cap = TS.sum(g, function (r) { return r.date <= today ? r.capacitySec : 0; });
        var over = ot(work, cap);
        var under = Math.max(0, cap - work);
        var lastIdx = g.length - 1;
        g.forEach(function (r, i) {
          r.overtime = i === lastIdx ? over : 0;
          r.undertime = i === lastIdx ? under : 0;
          r.deviation = r.overtime - r.undertime;
        });
      });
    }
    return rows;
  };

  /** Monitoring utilization: "/" when capacity is 0; cap display at 999%+. */
  C.formatUtilization = function (activeSec, capacityH) {
    if (!capacityH || capacityH <= 0) return "/";
    var pct = (activeSec / 3600) / capacityH * 100;
    if (pct > 999) return "999%+";
    return Math.round(pct) + "%";
  };

  /* ================= invoices ================= */
  C.invoiceTotals = function (inv) {
    var items = inv.items || [];
    var subtotal = 0;
    var base1 = 0;
    var base2 = 0;
    items.forEach(function (it) {
      var amt = (+it.unitPrice || 0) * (+it.qty || 0);
      subtotal += amt;
      if (it.tax) base1 += amt;
      if (it.tax2) base2 += amt;
    });
    var disc = subtotal * ((+inv.discountPct || 0) / 100);
    var factor = subtotal ? (subtotal - disc) / subtotal : 1;
    var t1 = base1 * factor * ((+inv.taxPct || 0) / 100);
    var t2base = base2 * factor + (inv.taxMode === "compound" ? t1 : 0);
    var t2 = t2base * ((+inv.tax2Pct || 0) / 100);
    var total = subtotal - disc + t1 + t2;
    var paid = TS.sum(inv.payments || [], function (p) { return +p.amount || 0; });
    return { subtotal: CK.round2(subtotal), discount: CK.round2(disc), tax: CK.round2(t1), tax2: CK.round2(t2), total: CK.round2(total), paid: CK.round2(paid), due: CK.round2(total - paid) };
  };
  /** Display status: Sent / Partially paid invoices past due turn Overdue automatically. */
  C.invoiceStatus = function (inv) {
    if ((inv.status === "SENT" || inv.status === "PARTIALLY_PAID") && inv.due && inv.due < CK.today() && C.invoiceTotals(inv).due > 0) return "OVERDUE";
    return inv.status;
  };
  C.INVOICE_STATUS = { UNSENT: ["Unsent", "gray"], SENT: ["Sent", "blue"], PAID: ["Paid", "green"], PARTIALLY_PAID: ["Partially paid", "amber"], VOID: ["Void", "gray"], OVERDUE: ["Overdue", "red"] };

  /* ================= date range presets ================= */
  C.PRESETS = [
    ["today", "Today"], ["yesterday", "Yesterday"], ["this_week", "This week"], ["last_week", "Last week"], ["past_two", "Past two weeks"],
    ["this_month", "This month"], ["last_month", "Last month"], ["this_year", "This year"], ["last_year", "Last year"], ["custom", "Custom"],
  ];
  C.preset = function (name, wsStart) {
    var t = CK.today();
    var ws = wsStart == null ? F.weekStart() : wsStart;
    var w = D.weekStart(t, ws);
    switch (name) {
      case "today": return { from: t, to: t };
      case "yesterday": return { from: D.addDays(t, -1), to: D.addDays(t, -1) };
      case "last_week": return { from: D.addDays(w, -7), to: D.addDays(w, -1) };
      case "past_two": return { from: D.addDays(w, -7), to: D.addDays(w, 6) };
      case "this_month": return { from: D.monthStart(t), to: D.monthEnd(t) };
      case "last_month": var lm = D.addMonths(D.monthStart(t), -1); return { from: lm, to: D.monthEnd(lm) };
      case "this_year": return { from: t.slice(0, 4) + "-01-01", to: t.slice(0, 4) + "-12-31" };
      case "last_year": var y = +t.slice(0, 4) - 1; return { from: y + "-01-01", to: y + "-12-31" };
      default: return { from: w, to: D.addDays(w, 6) };
    }
  };
  /** Step a range by its own length (the report date arrows). */
  C.stepRange = function (range, dir) {
    var len = D.diffDays(range.from, range.to) + 1;
    var fromP = D.parts(range.from);
    var toP = D.parts(range.to);
    if (fromP.d === 1 && range.to === D.monthEnd(range.from)) {
      var nf = D.addMonths(range.from, dir);
      return { from: nf, to: D.monthEnd(nf) };
    }
    if (fromP.mo === 1 && fromP.d === 1 && toP.mo === 12 && toP.d === 31) {
      var y = fromP.y + dir;
      return { from: y + "-01-01", to: y + "-12-31" };
    }
    return { from: D.addDays(range.from, dir * len), to: D.addDays(range.to, dir * len) };
  };
  C.rangeLabel = function (range, preset) {
    var cur = C.PRESETS.filter(function (p) { return p[0] === preset; })[0];
    if (preset && preset !== "custom" && cur) {
      var p = C.preset(preset);
      if (p.from === range.from && p.to === range.to) return cur[1];
    }
    if (range.from === range.to) return F.date(range.from);
    return F.date(range.from) + " - " + F.date(range.to);
  };

  /** Published schedule assignments for a user on a date (respects assignment visibility). */
  C.assignmentsOn = function (userId, date, viewer) {
    viewer = viewer || CK.me();
    var set = CK.S().ws.settings.permissions;
    var reg = CK.perm.isRegular(viewer);
    if (reg && !set.regularSeesAllAssignments && userId !== viewer.id && !CK.perm.manages(viewer, userId)) return [];
    return CK.S().assignments.filter(function (a) {
      if (a.userId !== userId || !a.published || date < a.start || date > a.end) return false;
      var rep = a.repeat || { type: "none" };
      if (rep.type === "weekly") {
        var w0 = D.weekStart(a.start, F.weekStart());
        return D.diffDays(w0, D.weekStart(date, F.weekStart())) % 7 === 0;
      }
      if (rep.type === "biweekly") {
        var w1 = D.weekStart(a.start, F.weekStart());
        var diff = D.diffDays(w1, D.weekStart(date, F.weekStart()));
        return diff % 14 === 0;
      }
      return true;
    });
  };
  /** Scheduled hours on a date for a user (optionally limited to one project), skipping holidays. */
  C.assignedHours = function (userId, date, viewer, projectId) {
    if (C.holidayOn(userId, date)) return 0;
    return C.assignmentsOn(userId, date, viewer).reduce(function (sum, a) {
      return !projectId || a.projectId === projectId ? sum + (a.hoursPerDay || 0) : sum;
    }, 0);
  };
})();
