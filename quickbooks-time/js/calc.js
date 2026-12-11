/* QuickBooks Time mock-up: calculation engine (hours, overtime, Pay Rate Engine, rounding, accruals, costing, locks). */
(function () {
  "use strict";
  var D = TS.d, C = QB.calc;

  /* ---------------- index ---------------- */
  var idxRev = -1, idxClock = "", idxData = null;
  function idx() {
    var me = QB.sess ? QB.sess.persona + "|" + QB.sess.surface : "";
    var ck = TS.clock.isoMin() + me;
    if (idxRev === QB.rev && idxClock === ck && idxData) return idxData;
    var by = {}, byId = {}, all = [];
    var ownerMobile = QB.sess && QB.sess.surface === "mobile" ? QB.meId() : null;
    QB.st().timesheets.forEach(function (t) {
      if (t.pendingSync && t.userId !== ownerMobile) return;
      all.push(t);
      (by[t.userId] = by[t.userId] || []).push(t);
      byId[t.id] = t;
    });
    Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.start < b.start ? -1 : a.start > b.start ? 1 : 0; }); });
    idxData = { by: by, byId: byId, all: all };
    idxRev = QB.rev; idxClock = ck; hoursCache = {};
    return idxData;
  }
  var hoursCache = {};
  C.idx = idx;
  QB.ts.byId = function (id) { return idx().byId[id] || null; };
  QB.ts.all = function () { return idx().all; };
  QB.ts.forUser = function (uid) { return idx().by[uid] || []; };
  QB.ts.inRange = function (uid, from, to) {
    var out = [];
    var list = uid ? QB.ts.forUser(uid) : idx().all;
    for (var i = 0; i < list.length; i++) if (list[i].date >= from && list[i].date <= to) out.push(list[i]);
    return out;
  };
  QB.ts.jcType = function (t) { var j = QB.jc(t.jobcodeId); return j ? j.type : "regular"; };
  QB.ts.isBreak = function (t) { var ty = QB.ts.jcType(t); return ty === "paid_break" || ty === "unpaid_break"; };
  QB.ts.isPto = function (t) { return QB.ts.jcType(t) === "pto"; };
  QB.ts.running = function (t) { return t.type === "regular" && !t.end; };
  C.tsMinutes = function (t) {
    if (!t) return 0;
    if (t.type === "manual") return t.durationMin || 0;
    var end = t.end || TS.clock.isoMin();
    return Math.max(0, D.diffMin(t.start, end));
  };
  QB.ts.minutes = C.tsMinutes;
  QB.ts.endDt = function (t) { return t.type === "manual" ? null : t.end || TS.clock.isoMin(); };

  /* ---------------- locks and status ---------------- */
  QB.ts.lockReason = function (t) {
    if (t.invoiceId) return "Invoiced";
    if (t.exported) return "Exported";
    var lt = QB.st().lockedThrough[t.userId];
    if (lt && t.date <= lt) return "Approved";
    return null;
  };
  QB.ts.locked = function (t) { return !!QB.ts.lockReason(t); };
  QB.ts.status = function (t) {
    var lt = QB.st().lockedThrough[t.userId];
    if (lt && t.date <= lt) return "Approved";
    var subs = QB.st().submissions;
    for (var i = subs.length - 1; i >= 0; i--) {
      var s = subs[i];
      if (s.userId === t.userId && t.date >= s.from && t.date <= s.to) {
        if (s.status === "submitted") return "Submitted";
        if (s.status === "rejected") return "Rejected";
      }
    }
    return "Unapproved";
  };
  QB.ts.dateLocked = function (uid, date) { var lt = QB.st().lockedThrough[uid]; return !!lt && date <= lt; };
  QB.ts.overlap = function (uid, start, end, ignoreId) {
    var e2 = end || TS.clock.isoMin();
    var list = QB.ts.forUser(uid);
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (t.id === ignoreId || t.type !== "regular") continue;
      var te = t.end || TS.clock.isoMin();
      if (t.start < e2 && start < te) return t;
    }
    return null;
  };
  QB.ts.active = function (uid) {
    var list = QB.ts.forUser(uid);
    for (var i = list.length - 1; i >= 0; i--) if (list[i].type === "regular" && !list[i].end) return list[i];
    return null;
  };

  /* ---------------- overtime configuration ---------------- */
  C.otConfig = function (u) {
    var s = QB.st();
    var ot = s.settings.payroll.overtime;
    var src = u.overtime && u.overtime.mode === "custom" ? u.overtime.custom : ot;
    var cfg = { calculate: ot.calculate, weekly: src.weekly, daily: src.daily, dtOn: src.dtOn, dt: src.dt, california: src.california };
    return cfg;
  };
  C.preSet = function (u) {
    var s = QB.st();
    if (!s.addons.payRateEngine || !s.settings.payroll.usePRE) return null;
    var pre = s.settings.pre;
    var id = pre.assignedSets[u.id];
    var set = TS.byId(pre.sets, id) || pre.sets.filter(function (x) { return x.isDefault; })[0];
    return set || null;
  };
  QB.ts.holidayDates = function () { var m = {}; QB.st().holidays.forEach(function (h) { m[h.date] = h.name; }); return m; };

  /* ---------------- hours engine ---------------- */
  function dayBuckets(userId, wkStart) {
    var days = [];
    var list = QB.ts.inRange(userId, wkStart, D.addDays(wkStart, 6));
    var hol = QB.ts.holidayDates();
    for (var i = 0; i < 7; i++) {
      var date = D.addDays(wkStart, i);
      days.push({ date: date, work: 0, pto: 0, unpaidBreak: 0, holiday: !!hol[date], list: [] });
    }
    list.forEach(function (t) {
      var d = days[D.diffDays(wkStart, t.date)];
      if (!d) return;
      var m = C.tsMinutes(t);
      var ty = QB.ts.jcType(t);
      if (ty === "pto") d.pto += m;
      else if (ty === "unpaid_break") d.unpaidBreak += m;
      else { d.work += m; d.list.push(t); }
    });
    return days;
  }
  function emptyDay(d) { return { date: d.date, work: d.work, regular: d.work, ot: 0, dt: 0, pto: d.pto, unpaidBreak: d.unpaidBreak, buckets: {}, holiday: d.holiday }; }

  function basicWeek(u, days) {
    var cfg = C.otConfig(u);
    var s = QB.st();
    var out;
    if (u.exempt || !cfg.calculate) {
      out = days.map(emptyDay);
    } else {
      var rules = cfg.california
        ? { dailyOT: { after: 480, mult: 1.5 }, dailyDT: { after: 720, mult: 2 }, weeklyOT: { after: 2400, mult: 1.5 }, seventhDay: true }
        : { dailyOT: cfg.daily ? { after: cfg.daily * 60, mult: 1.5 } : null, dailyDT: cfg.dtOn ? { after: cfg.dt * 60, mult: 2 } : null, weeklyOT: cfg.weekly ? { after: cfg.weekly * 60, mult: 1.5 } : null, seventhDay: false };
      var incl = s.settings.timeOff.includeInOT;
      var r = TS.pay.week(days.map(function (d) { return { date: d.date, minutes: d.work + (incl ? d.pto : 0) }; }), rules);
      out = r.days.map(function (x, i) {
        var d = days[i];
        var reg = x.regular;
        if (incl) reg = Math.max(0, reg - d.pto);
        var o = { date: d.date, work: d.work, regular: reg, ot: x.ot, dt: x.dt, pto: d.pto, unpaidBreak: d.unpaidBreak, buckets: {}, holiday: d.holiday };
        if (o.ot) o.buckets["x1.5"] = o.ot;
        if (o.dt) o.buckets["x2"] = o.dt;
        return o;
      });
      out.forEach(function (o) { o.regular = o.work - o.ot - o.dt; });
    }
    return out;
  }

  function ruleMatch(rule, ctx) {
    switch (rule.type) {
      case "day": return rule.days.indexOf(ctx.dow) !== -1 && ctx.dayCum >= rule.threshold * 60;
      case "week": return ctx.weekCum >= rule.threshold * 60;
      case "payPeriod": return ctx.ppCum >= rule.threshold * 60;
      case "holiday": return ctx.holiday || (rule.dates || []).indexOf(ctx.date) !== -1;
      case "timeOfDay": {
        if (ctx.tod == null || !rule.from || !rule.to) return false;
        var a = D.hm(rule.from), b = D.hm(rule.to);
        return a <= b ? ctx.tod >= a && ctx.tod < b : ctx.tod >= a || ctx.tod < b;
      }
      case "consecutive": return ctx.consec >= rule.threshold;
      default: return false;
    }
  }
  C.ruleKey = function (r) { return r.mult > 0 ? "x" + (+r.mult) : "f" + (+r.fixed).toFixed(2); };
  C.bucketLabel = function (key) { return key.charAt(0) === "x" ? "Overtime (" + key.slice(1) + "x)" : "Fixed rate (+" + QB.fmt.money(+key.slice(1)) + "/hr)"; };

  function preWeek(u, days, set, wkStart) {
    var s = QB.st();
    var rules = set.ruleIds.map(function (id) { return TS.byId(s.settings.pre.rules, id); }).filter(Boolean);
    var rate = u.payRate || 20;
    var ppStart = QB.period.of(wkStart).from;
    var ppCum0 = 0;
    if (ppStart < wkStart) QB.ts.inRange(u.id, ppStart, D.addDays(wkStart, -1)).forEach(function (t) { var ty = QB.ts.jcType(t); if (ty !== "pto" && ty !== "unpaid_break") ppCum0 += C.tsMinutes(t); });
    var weekCum = 0, ppCum = ppCum0, consec = 0;
    var weights = rules.map(function (r) { return r.mult > 0 ? r.mult : 1 + (r.fixed || 0) / rate; });
    var out = days.map(function (d) {
      var o = emptyDay(d);
      consec = d.work > 0 ? consec + 1 : 0;
      var dayCum = 0;
      var sorted = d.list.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var ow = 0;
      sorted.forEach(function (t) {
        var m = C.tsMinutes(t);
        var base = t.type === "regular" ? D.hm(D.time(t.start)) : null;
        for (var i = 0; i < m; i++) {
          var tod = base == null ? null : (base + i) % 1440;
          var ctx = { dow: D.dow(d.date), date: d.date, holiday: d.holiday, dayCum: dayCum, weekCum: weekCum, ppCum: ppCum, consec: consec, tod: tod };
          var best = -1, bw = 1;
          for (var k = 0; k < rules.length; k++) if (weights[k] > bw && ruleMatch(rules[k], ctx)) { best = k; bw = weights[k]; }
          if (best >= 0) { var key = C.ruleKey(rules[best]); o.buckets[key] = (o.buckets[key] || 0) + 1; ow += 1; }
          dayCum += 1; weekCum += 1; ppCum += 1;
        }
      });
      Object.keys(o.buckets).forEach(function (k) { if (k.charAt(0) === "x" && +k.slice(1) >= 2) o.dt += o.buckets[k]; else o.ot += o.buckets[k]; });
      o.regular = o.work - ow;
      return o;
    });
    return out;
  }

  /** Per-day results for the workweek starting at wkStart. */
  C.week = function (userId, wkStart) {
    var u = QB.user(userId);
    var days = dayBuckets(userId, wkStart);
    var set = C.preSet(u);
    if (u.exempt) return days.map(emptyDay);
    return set ? preWeek(u, days, set, wkStart) : basicWeek(u, days);
  };

  /** Hours for a user across [from,to]: {days:{date:{...}}, totals:{work,regular,ot,dt,pto,total,buckets,unpaidBreak}}. */
  C.hours = function (userId, from, to) {
    idx();
    var key = userId + "|" + from + "|" + to;
    if (hoursCache[key]) return hoursCache[key];
    var ws = QB.st().company.weekStart;
    var cur = D.weekStart(from, ws);
    var res = { days: {}, totals: { work: 0, regular: 0, ot: 0, dt: 0, pto: 0, total: 0, unpaidBreak: 0, buckets: {} } };
    while (cur <= to) {
      C.week(userId, cur).forEach(function (d) {
        if (d.date < from || d.date > to) return;
        res.days[d.date] = d;
        var t = res.totals;
        t.work += d.work; t.regular += d.regular; t.ot += d.ot; t.dt += d.dt; t.pto += d.pto; t.unpaidBreak += d.unpaidBreak;
        Object.keys(d.buckets).forEach(function (k) { t.buckets[k] = (t.buckets[k] || 0) + d.buckets[k]; });
      });
      cur = D.addDays(cur, 7);
    }
    res.totals.total = res.totals.work + res.totals.pto;
    hoursCache[key] = res;
    return res;
  };
  C.billableMinutes = function (userId, from, to) {
    var m = 0;
    QB.ts.inRange(userId, from, to).forEach(function (t) { if (t.billable && !QB.ts.isBreak(t) && !QB.ts.isPto(t)) m += C.tsMinutes(t); });
    return m;
  };
  /** Gross wages for a user's hours (admin-only data). */
  C.wage = function (u, totals) {
    var r = u.payRate || 0;
    var w = (totals.regular / 60) * r + (totals.pto / 60) * r;
    Object.keys(totals.buckets).forEach(function (k) {
      var hrs = totals.buckets[k] / 60;
      w += k.charAt(0) === "x" ? hrs * r * +k.slice(1) : hrs * (r + +k.slice(1));
    });
    return w;
  };
  /** Hours worked this workweek including running time, and time until weekly overtime. */
  C.weekToDate = function (uid, date) {
    var ws = D.weekStart(date || TS.clock.today(), QB.st().company.weekStart);
    var h = C.hours(uid, ws, D.addDays(ws, 6));
    return { start: ws, work: h.totals.work, ot: h.totals.ot + h.totals.dt, hours: h };
  };

  /* ---------------- rounding ---------------- */
  C.roundPunch = function (dt, kind) {
    var s = QB.st();
    var r = s.settings.rounding;
    if (!s.addons.rounding || !r || r.increment <= 1) return dt;
    if (kind === "in" ? !r.roundIn : !r.roundOut) return dt;
    var date = D.date(dt);
    var m = D.hm(D.time(dt));
    var mode = r.direction === "up" ? "up" : r.direction === "down" ? "down" : undefined;
    var rm = TS.dur.round(m, r.increment, mode);
    if (rm >= 1440) return D.addDays(date, 1) + "T" + D.fromMin(rm - 1440);
    return date + "T" + D.fromMin(rm);
  };

  /* ---------------- break rules ---------------- */
  C.breakRulesFor = function (u, date, kind) {
    return QB.st().settings.breakRules.filter(function (r) {
      if (kind && r.kind !== kind) return false;
      if (r.days.indexOf(D.dow(date)) === -1) return false;
      var scoped = (r.groups && r.groups.length) || (r.users && r.users.length);
      if (!scoped) return true;
      return r.groups.indexOf(u.group) !== -1 || r.users.indexOf(u.id) !== -1;
    });
  };

  /* ---------------- time off accruals ---------------- */
  C.policy = function (u, code) { return Object.assign({}, code.accrual, (u.timeOffOverrides && u.timeOffOverrides[code.id]) || {}); };
  C.balance = function (uid, codeId) {
    var b = 0;
    QB.st().timeOffLedger.forEach(function (l) { if (l.userId === uid && l.codeId === codeId) b += l.hours; });
    return Math.round(b * 100) / 100;
  };
  C.ledgerFor = function (uid, codeId) {
    return QB.st().timeOffLedger.filter(function (l) { return l.userId === uid && (!codeId || l.codeId === codeId); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1; });
  };
  /** Computes accrual ledger entries up to `through`. When apply is true they are written to the ledger. */
  C.accrue = function (through, apply) {
    var s = QB.st();
    var added = [];
    var start = s.timeOffAccruedThrough ? D.addDays(s.timeOffAccruedThrough, 1) : D.parts(through).y - 1 + "-01-01";
    if (start > through) return added;
    var have = {};
    s.timeOffLedger.forEach(function (l) { have[l.id] = 1; });
    var temp = [];
    function add(uid, code, date, type, hours, note) {
      if (!hours) return;
      var id = "acc|" + uid + "|" + code.id + "|" + date + "|" + type;
      if (have[id]) return;
      have[id] = 1;
      var e = { id: id, userId: uid, codeId: code.id, date: date, type: type, hours: Math.round(hours * 100) / 100, note: note };
      temp.push(e);
    }
    function bal(uid, code, date) {
      var b = 0;
      s.timeOffLedger.concat(temp).forEach(function (l) { if (l.userId === uid && l.codeId === code.id && l.date <= date) b += l.hours; });
      return b;
    }
    // pay period ends within the window
    var pEnds = [];
    var p = QB.period.of(start);
    var guard = 0;
    while (guard++ < 200 && p.to <= D.addDays(through, 0)) { pEnds.push(p); p = QB.period.next(p); }
    s.users.forEach(function (u) {
      if (!u.active) return;
      s.timeOffCodes.forEach(function (code) {
        var pol = C.policy(u, code);
        if (pol.method === "none" || pol.method === "manual") return;
        var firstOk = u.hired ? D.addDays(u.hired, pol.waitDays || 0) : "1900-01-01";
        var cap = pol.maxBalance || 0;
        function room(date, amt) { if (!cap) return amt; var b = bal(u.id, code, date); return Math.max(0, Math.min(amt, cap - b)); }
        if (pol.method === "yearly") {
          var y0 = D.parts(start).y, y1 = D.parts(through).y;
          for (var y = y0; y <= y1; y++) {
            var gdate = pol.startFrom === "hire" ? y + u.hired.slice(4) : y + "-01-01";
            if (gdate < start || gdate > through || gdate < firstOk) continue;
            if (pol.loseIt) {
              var rd = y + "-" + (pol.resetDate || "01-01");
              if (rd >= start && rd <= through) { var b0 = bal(u.id, code, D.addDays(rd, -1)); var keep = pol.carryover || 0; if (b0 > keep) add(u.id, code, rd, "Reset", -(b0 - keep), "Use it or lose it (carryover " + keep + " h)"); }
            }
            add(u.id, code, gdate, "Accrual", room(gdate, pol.hours), "Yearly grant");
          }
        } else {
          pEnds.forEach(function (pp) {
            var adate = D.addDays(pp.to, pol.delayDays || 0);
            if (adate < start || adate > through || adate < firstOk || pp.to < firstOk) return;
            var amt = 0;
            if (pol.method === "perPayPeriod") amt = pol.hours;
            else if (pol.method === "hoursWorked") { var wk = C.hours(u.id, pp.from, pp.to).totals.work / 60; amt = Math.floor((wk / (pol.perHours || 30)) * (pol.accrueHours || 1) * 100) / 100; }
            add(u.id, code, adate, "Accrual", room(adate, amt), pol.method === "hoursWorked" ? "Hours worked " + pp.from + " to " + pp.to : "Pay period ending " + pp.to);
          });
        }
      });
    });
    temp.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (apply) { temp.forEach(function (e) { s.timeOffLedger.push(e); }); s.timeOffAccruedThrough = through; }
    return temp;
  };

  /* ---------------- costing ---------------- */
  /** Job costing rows grouped by jobcode: hours, labor cost, billable hours and amount. */
  C.jobRows = function (from, to, opts) {
    var o = opts || {};
    var rows = {};
    var ts = QB.ts.inRange(null, from, to);
    ts.forEach(function (t) {
      if (QB.ts.isBreak(t) || QB.ts.isPto(t)) return;
      if (o.userIds && o.userIds.indexOf(t.userId) === -1) return;
      var u = QB.user(t.userId);
      var m = C.tsMinutes(t);
      var r = rows[t.jobcodeId] = rows[t.jobcodeId] || { jobcodeId: t.jobcodeId, minutes: 0, billableMin: 0, cost: 0, revenue: 0, people: {} };
      r.minutes += m;
      r.cost += (m / 60) * (u ? u.payRate : 0);
      if (t.billable) { r.billableMin += m; r.revenue += (m / 60) * (t.billableRate || 0); }
      r.people[t.userId] = (r.people[t.userId] || 0) + m;
    });
    return Object.keys(rows).map(function (k) { return rows[k]; });
  };
  C.projectActual = function (pj) {
    var ts = QB.ts.all().filter(function (t) { return t.jobcodeId === pj.jobcodeId && !QB.ts.isBreak(t); });
    var total = 0, bySi = {};
    ts.forEach(function (t) { var m = C.tsMinutes(t); total += m; bySi[t.serviceItemId || "none"] = (bySi[t.serviceItemId || "none"] || 0) + m; });
    return { minutes: total, bySi: bySi, count: ts.length };
  };
  C.projectEstimateMin = function (pj) {
    var e = pj.estimate;
    if (pj.estimateType === "hours") return (e.hours || 0) * 60;
    if (pj.estimateType === "tasks") return TS.sum(e.tasks, function (t) { return t.hours; }) * 60;
    return TS.sum(e.serviceItems, function (t) { return t.hours; }) * 60;
  };
  /** Minutes of unsynced, approved time (not exported to QuickBooks Online). */
  C.unsynced = function () { return QB.ts.all().filter(function (t) { return !t.exported && (t.type === "manual" || t.end) && QB.ts.status(t) === "Approved"; }); };
  C.flags = function (t) {
    var f = [];
    if (t.flags && t.flags.indexOf("geofence") !== -1) f.push("Geofence exception");
    if (t.editedByManager) f.push("Edited by Manager");
    if (t.flags && t.flags.indexOf("adjusted") !== -1) f.push("Clock-out adjusted");
    if (t.flags && t.flags.indexOf("rounded") !== -1) f.push("Rounded");
    if (t.flags && t.flags.indexOf("offline") !== -1) f.push("Synced offline");
    if (t.flags && t.flags.indexOf("remote") !== -1) f.push("Remote clock-in");
    if (QB.ts.running(t) && D.diffMin(t.start, TS.clock.isoMin()) > QB.st().settings.timeEntry.clockOutOverrideHrs * 60) f.push("Missed clock-out");
    return f;
  };
})();
