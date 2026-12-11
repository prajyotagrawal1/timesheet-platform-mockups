/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: pay periods, day computation (breaks, rounding, overnight), overtime and pay-rule engine,
 * time off in timesheets, scheduled vs worked. No DOM.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = (CT.calc = {});

  /* ---------------- pay periods ---------------- */
  function monthLast(date) { return D.monthEnd(date); }
  C.period = function (clockId, date) {
    var cfg = CT.cfg(clockId) || CT.S().clocks[0].settings;
    var p = cfg.payroll;
    var start, end;
    var lens = { "1w": 7, "2w": 14, "4w": 28 };
    if (lens[p.cycle]) {
      var len = lens[p.cycle];
      var diff = D.diffDays(p.closingDate, date);
      var n = Math.ceil(diff / len);
      end = D.addDays(p.closingDate, n * len);
      start = D.addDays(end, -len + 1);
    } else if (p.cycle === "twice") {
      var first = +p.twiceFirst || 15;
      var d = D.parts(date).d;
      var ms = D.monthStart(date);
      if (d <= first) { start = ms; end = D.addDays(ms, first - 1); }
      else { start = D.addDays(ms, first); end = monthLast(date); }
    } else if (p.cycle === "1m") {
      var endDay = p.monthEnd === "last" ? 0 : +p.monthEnd;
      if (!endDay) { start = D.monthStart(date); end = monthLast(date); }
      else {
        var dd = D.parts(date).d;
        var base = D.monthStart(date);
        var thisEnd = D.addDays(base, Math.min(endDay, D.parts(monthLast(date)).d) - 1);
        if (dd <= endDay) { end = thisEnd; var pm = D.addMonths(base, -1); start = D.addDays(D.addDays(pm, Math.min(endDay, D.parts(monthLast(pm)).d) - 1), 1); }
        else { start = D.addDays(thisEnd, 1); var nm = D.addMonths(base, 1); end = D.addDays(nm, Math.min(endDay, D.parts(monthLast(nm)).d) - 1); }
      }
    } else {
      start = D.weekStart(date, p.weekStart);
      end = D.addDays(start, 6);
    }
    return { id: start, start: start, end: end, clockId: clockId, label: C.periodLabel({ start: start, end: end }) };
  };
  C.periodLabel = function (p) {
    var a = D.parts(p.start);
    var b = D.parts(p.end);
    return D.fmt(p.start, "MMM D") + (a.y !== b.y ? ", " + a.y : "") + " \u2013 " + D.fmt(p.end, a.mo === b.mo && a.y === b.y ? "D, YYYY" : "MMM D, YYYY");
  };
  C.periodsAround = function (clockId, date, back, fwd) {
    var cur = C.period(clockId, date);
    var out = [cur];
    var s = cur;
    for (var i = 0; i < (back == null ? 8 : back); i++) { s = C.period(clockId, D.addDays(s.start, -1)); out.unshift(s); }
    s = cur;
    for (var j = 0; j < (fwd == null ? 1 : fwd); j++) { s = C.period(clockId, D.addDays(s.end, 1)); out.push(s); }
    return out;
  };
  C.payDate = function (clockId, period) {
    var p = CT.cfg(clockId).payroll;
    if (p.cycle === "1w") {
      var wd = +p.payDateWeekday;
      var d = D.addDays(period.end, 1);
      while (D.dow(d) !== wd) d = D.addDays(d, 1);
      return d;
    }
    if (p.cycle === "1m") return D.addDays(D.addMonths(D.monthStart(period.end), 1), Math.min(27, (+p.payDateDay || 5) - 1));
    return D.addDays(period.end, +p.payDateOffset || 7);
  };
  C.dateIn = function (clockId, date) { var p = C.period(clockId, date); return p; };

  /* ---------------- low-level time helpers ---------------- */
  C.roundDT = function (dt, step) {
    if (!dt || !step) return dt;
    var date = D.date(dt);
    var m = D.hm(dt.slice(11, 16));
    var r = Math.round(m / step) * step;
    return D.addMin(date + "T00:00", r);
  };
  C.rounding = function (uid) {
    var cfg = CT.cfgOf(uid);
    return CT.plan.has("rounding") ? +cfg.general.rounding || 0 : 0;
  };
  /** Effective (rounded) start/end of an entry; running entries end at the simulated now. */
  C.eff = function (e) {
    var step = C.rounding(e.userId);
    var now = CT.now();
    var s = step ? C.roundDT(e.start, step) : e.start;
    var en = e.end ? (step ? C.roundDT(e.end, step) : e.end) : now;
    if (en < s) en = s;
    return { start: s, end: en };
  };
  C.entryMin = function (e) { var x = C.eff(e); return D.diffMin(x.start, x.end); };
  function merge(list) {
    var a = list.filter(function (x) { return x[1] > x[0]; }).sort(function (p, q) { return p[0] - q[0]; });
    var out = [];
    a.forEach(function (x) {
      var last = out[out.length - 1];
      if (last && x[0] <= last[1]) last[1] = Math.max(last[1], x[1]);
      else out.push([x[0], x[1]]);
    });
    return out;
  }
  function subtract(a, b) {
    var out = [];
    a.forEach(function (x) {
      var cur = [[x[0], x[1]]];
      b.forEach(function (y) {
        var next = [];
        cur.forEach(function (c) {
          if (y[1] <= c[0] || y[0] >= c[1]) next.push(c);
          else {
            if (y[0] > c[0]) next.push([c[0], y[0]]);
            if (y[1] < c[1]) next.push([y[1], c[1]]);
          }
        });
        cur = next;
      });
      out = out.concat(cur);
    });
    return out;
  }
  function total(list) { return list.reduce(function (t, x) { return t + (x[1] - x[0]); }, 0); }
  function overlap(a, b) {
    var t = 0;
    a.forEach(function (x) { b.forEach(function (y) { t += Math.max(0, Math.min(x[1], y[1]) - Math.max(x[0], y[0])); }); });
    return t;
  }
  C.iv = { merge: merge, subtract: subtract, total: total, overlap: overlap };

  /* ---------------- entry index ---------------- */
  function index() {
    return CT.cache.get("idx", function () {
      var m = {};
      CT.S().entries.forEach(function (e) {
        var d = D.date(e.start);
        var u = (m[e.userId] = m[e.userId] || {});
        (u[d] = u[d] || []).push(e);
      });
      Object.keys(m).forEach(function (u) { Object.keys(m[u]).forEach(function (d) { m[u][d].sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; }); }); });
      return m;
    });
  }
  /** Entries that START on the date (display rows). */
  C.entriesOn = function (uid, date) {
    var u = index()[uid];
    return (u && u[date]) || [];
  };
  C.entriesIn = function (uid, from, to) {
    var out = [];
    D.range(from, to).forEach(function (d) { out = out.concat(C.entriesOn(uid, d)); });
    return out;
  };
  C.entryById = function (id) {
    var es = CT.S().entries;
    for (var i = 0; i < es.length; i++) if (es[i].id === id) return es[i];
    return null;
  };
  C.running = function (uid) {
    var es = CT.S().entries;
    for (var i = es.length - 1; i >= 0; i--) if (es[i].userId === uid && es[i].type === "shift" && !es[i].end) return es[i];
    return null;
  };
  C.openBreak = function (uid) {
    var es = CT.S().entries;
    for (var i = es.length - 1; i >= 0; i--) if (es[i].userId === uid && es[i].type === "break" && !es[i].end) return es[i];
    return null;
  };
  C.lastEntry = function (uid) {
    var best = null;
    CT.S().entries.forEach(function (e) { if (e.userId === uid && (!best || e.start > best.start)) best = e; });
    return best;
  };

  /* ---------------- policies and rates ---------------- */
  var POLS = { ot: "otPolicies", breaks: "breakPolicies", working: "workPolicies", scheduling: "schedPolicies" };
  C.policyAt = function (uid, kind, date) {
    return CT.cache.get("pol|" + uid + "|" + kind + "|" + date, function () {
      var S = CT.S();
      var best = null;
      S.assignments.forEach(function (a) {
        if (a.kind !== kind || a.effective > date) return;
        var applies = a.target === "user" ? a.targetId === uid : CT.inGroup(uid, a.targetId);
        if (!applies) return;
        var rank = (a.target === "user" ? 1 : 0) + "|" + a.effective;
        if (!best || rank > best.rank) best = { a: a, rank: rank };
      });
      var list = S[POLS[kind]];
      if (best) {
        var found = list.filter(function (p) { return p.id === best.a.policyId; })[0];
        if (found) return found;
      }
      return list.filter(function (p) { return p.isDefault; })[0] || list[0];
    });
  };
  C.rule = function (id) { return CT.S().payRules.filter(function (r) { return r.id === id; })[0] || null; };
  C.breakRule = function (id) { return CT.S().breakRules.filter(function (r) { return r.id === id; })[0] || null; };
  C.breakRulesFor = function (uid, date) {
    var pol = C.policyAt(uid, "breaks", date);
    return pol ? pol.ruleIds.map(C.breakRule).filter(Boolean) : [];
  };
  C.rateRec = function (uid, date) {
    var list = CT.S().rates[uid] || [];
    var best = null;
    list.forEach(function (r) { if (r.effective <= date && (!best || r.effective >= best.effective)) best = r; });
    return best;
  };
  C.lifeHours = function (uid, date) {
    return CT.cache.get("life|" + uid + "|" + date, function () {
      var t = 0;
      CT.S().entries.forEach(function (e) { if (e.userId === uid && e.type === "shift" && e.end && D.date(e.start) < date) t += D.diffMin(e.start, e.end); });
      return t / 60;
    });
  };
  C.jobBranch = function (jobId) {
    if (!jobId) return null;
    var S = CT.S();
    var g = S.geofences.filter(function (f) { return f.jobId === jobId || (f.jobs && f.jobs.indexOf(jobId) !== -1); })[0];
    return g ? g.branchId : null;
  };
  /** Paid shift hours at a branch before the given date (inclusive). */
  C.hoursAtBranch = function (uid, date, branchId) {
    if (!branchId) return 0;
    var min = 0;
    CT.S().entries.forEach(function (e) {
      if (e.userId !== uid || e.type !== "shift" || !e.end) return;
      if (D.date(e.start) > date) return;
      if (C.jobBranch(e.jobId) !== branchId) return;
      min += D.diffMin(e.start, e.end);
    });
    return min / 60;
  };
  /** Hourly equivalent for a job on a date; null when no rate is set. */
  C.hourly = function (uid, date, jobId) {
    var rec = C.rateRec(uid, date);
    if (!rec) return null;
    var base;
    if (rec.type === "hourly") {
      base = rec.rate;
      if (jobId && rec.jobRates && rec.jobRates[jobId] != null) base = rec.jobRates[jobId];
      else {
        CT.S().rateSteps.forEach(function (st) {
          if (CT.inGroup(uid, st.groupId) && C.lifeHours(uid, date) >= st.afterHours && st.rate > base) base = st.rate;
        });
      }
    } else if (rec.type === "monthly") base = (rec.rate * 12) / 2080;
    else base = rec.rate / 2080;
    var u = CT.user(uid);
    (CT.S().locationPayRules || []).forEach(function (lr) {
      if (lr.jobId && lr.jobId !== jobId) return;
      if (lr.branchId && (!u || u.branch !== lr.branchId)) return;
      if (C.hoursAtBranch(uid, date, lr.branchId || (u && u.branch)) < (lr.afterHours || 0)) return;
      if (lr.rate != null) base = lr.rate;
      else if (lr.add != null) base += lr.add;
    });
    return base;
  };

  /* ---------------- time off on a date ---------------- */
  C.workHours = function (uid, date) {
    var cfg = CT.cfgOf(uid);
    var dow = D.dow(date);
    if (cfg.general.workDays.indexOf(dow) === -1) return 0;
    return cfg.general.workHours[dow] != null ? cfg.general.workHours[dow] : 8;
  };
  C.timeOffOn = function (uid, date) {
    return CT.cache.get("to|" + uid + "|" + date, function () {
      var S = CT.S();
      var out = { paidMin: 0, unpaidMin: 0, approved: [], pending: [] };
      S.toRequests.forEach(function (r) {
        if (r.userId !== uid || r.from > date || r.to < date) return;
        if (r.status !== "approved" && r.status !== "pending") return;
        var pol = S.toPolicies.filter(function (p) { return p.id === r.policyId; })[0];
        var wh = C.workHours(uid, date);
        var holiday = CT.holidayOn(date);
        var h = holiday || wh === 0 ? 0 : r.allDay ? wh : Math.min(wh || r.hoursPerDay, r.hoursPerDay);
        var item = { req: r, policy: pol, minutes: h * 60 };
        if (r.status === "pending") { out.pending.push(item); return; }
        out.approved.push(item);
        if (pol && pol.paid) out.paidMin += h * 60;
        else out.unpaidMin += h * 60;
      });
      return out;
    });
  };

  /* ---------------- one day of work ---------------- */
  function segFor(e, date) {
    var x = C.eff(e);
    var cfg = CT.cfgOf(e.userId);
    var base = date + "T00:00";
    var a = D.diffMin(base, x.start);
    var b = D.diffMin(base, x.end);
    if (cfg.payroll.overnightStartDay) {
      if (D.date(e.start) !== date) return null;
      return [a, b];
    }
    var lo = Math.max(0, a);
    var hi = Math.min(1440, b);
    return hi > lo ? [lo, hi] : null;
  }
  function candidates(uid, date) {
    var out = C.entriesOn(uid, date).slice();
    var cfg = CT.cfgOf(uid);
    if (!cfg.payroll.overnightStartDay) {
      for (var i = 1; i <= 3; i++) {
        C.entriesOn(uid, D.addDays(date, -i)).forEach(function (e) {
          var end = e.end || CT.now();
          if (D.date(end) >= date && end > date + "T00:00") out.push(e);
        });
      }
    }
    return out;
  }
  /** Computes worked minutes for a user/date (after unpaid breaks and automatic breaks). */
  C.day = function (uid, date) {
    return CT.cache.get("day|" + uid + "|" + date, function () {
      var cands = candidates(uid, date);
      var shiftSegs = [], paidSegs = [], unpaidSegs = [];
      var shifts = [], breaks = [];
      cands.forEach(function (e) {
        var sg = segFor(e, date);
        var onDate = D.date(e.start) === date;
        if (e.type === "break") {
          if (onDate) breaks.push(e);
          if (!sg) return;
          var rule = C.breakRule(e.breakId);
          if (rule && rule.paid) paidSegs.push(sg);
          else unpaidSegs.push(sg);
        } else {
          if (onDate) shifts.push(e);
          if (sg) shiftSegs.push(sg);
        }
      });
      var unpaid = merge(unpaidSegs);
      var workIv = subtract(merge(shiftSegs.concat(paidSegs)), unpaid);
      var worked = total(workIv);
      var unpaidMin = total(unpaid);
      var paidBreakMin = total(merge(paidSegs));
      var autoMin = 0;
      var rules = C.breakRulesFor(uid, date).filter(function (r) { return r.kind === "automatic"; });
      if (worked > 0 && unpaidMin === 0 && CT.plan.has("autoBreaks")) {
        rules.forEach(function (r) {
          var best = 0;
          (r.tiers && r.tiers.length ? r.tiers : [{ after: 360, minutes: r.minutes }]).forEach(function (t) { if (worked >= t.after && t.minutes > best) best = t.minutes; });
          autoMin += Math.min(best, worked);
        });
      }
      var running = cands.some(function (e) { return !e.end; });
      return {
        uid: uid, date: date, shifts: shifts, breaks: breaks, workIv: workIv, gross: worked, unpaidBreakMin: unpaidMin, paidBreakMin: paidBreakMin, autoBreakMin: autoMin,
        net: Math.max(0, worked - autoMin), running: running, overnight: cands.some(function (e) { return D.date(e.start) !== date || (e.end && D.date(e.end) !== D.date(e.start)); }),
        spill: cands.some(function (e) { return D.date(e.start) < date; }),
      };
    });
  };

  /* ---------------- pay engine ---------------- */
  function condOf(rule, kind) {
    for (var i = 0; i < rule.conds.length; i++) if (rule.conds[i].kind === kind) return rule.conds[i];
    return null;
  }
  function windowIv(cond, overnightStartDay) {
    var f = D.hm(cond.from);
    var t = D.hm(cond.to);
    if (f < t) return [[f, t]];
    return overnightStartDay ? [[0, t], [f, 1440 + t]] : [[0, t], [f, 1440]];
  }
  C.dayRate = function (uid, date) {
    var d = C.day(uid, date);
    var wsum = 0;
    var msum = 0;
    var missing = false;
    d.shifts.concat(d.breaks.filter(function (b) { var r = C.breakRule(b.breakId); return r && r.paid; })).forEach(function (e) {
      var m = C.entryMin(e);
      var r = C.hourly(uid, date, e.jobId);
      if (r == null) { missing = true; return; }
      wsum += r * m;
      msum += m;
    });
    if (!msum) return C.hourly(uid, date, null);
    return missing ? null : wsum / msum;
  };
  /**
   * C.pay(uid, from, to) -> {days:{date:{...}}, totals:{...}}
   * Day fields: net regular buckets{ruleId:min} additional{ruleId:min} reasons{ruleId:text} flat pay ptoPaidMin ptoUnpaidMin rate
   */
  C.pay = function (uid, from, to) {
    return CT.cache.get("pay|" + uid + "|" + from + "|" + to, function () {
      var cfg = CT.cfgOf(uid);
      var ws = cfg.payroll.weekStart;
      var wf = D.weekStart(from, ws);
      var wt = D.weekEnd(to, ws);
      var overnightStart = cfg.payroll.overnightStartDay;
      var days = {};
      var periodReg = 0;
      var weekDates = D.range(wf, wt);
      var weekReg = 0;
      var weekWsum = 0;
      var weekMsum = 0;
      var consec = 0;
      var dayRates = {};
      weekDates.forEach(function (date) {
        if (D.dow(date) === ws) { weekReg = 0; consec = 0; }
        var dd = C.day(uid, date);
        var pol = C.policyAt(uid, "ot", date);
        var rules = (pol ? pol.ruleIds : []).map(C.rule).filter(Boolean);
        var regRule = rules.filter(function (r) { return r.type === "regular"; })[0];
        var regId = regRule ? regRule.id : "r_reg";
        var M = dd.net;
        var res = { date: date, net: M, regular: 0, buckets: {}, additional: {}, reasons: {}, flat: 0, pay: 0, rate: null, ptoPaidMin: 0, ptoUnpaidMin: 0, ptoPay: 0, regId: regId, premiumDismissed: false };
        var to = C.timeOffOn(uid, date);
        res.ptoPaidMin = to.paidMin;
        res.ptoUnpaidMin = to.unpaidMin;
        var rate = C.dayRate(uid, date);
        res.rate = rate != null ? rate : C.hourly(uid, date, null);
        if (M > 0) consec += 1; else consec = 0;
        var rem = M;
        function put(rule, mins, reason) {
          if (mins <= 0) return;
          res.buckets[rule.id] = (res.buckets[rule.id] || 0) + mins;
          if (reason) res.reasons[rule.id] = reason;
        }
        var holidayRule = rules.filter(function (r) { return condOf(r, "holiday"); })[0];
        var consecRule = rules.filter(function (r) { var c = condOf(r, "consecutive"); return c && consec >= c.day; })[0];
        var exclusive = false;
        if (M > 0 && holidayRule && CT.holidayOn(date)) { put(holidayRule, M, "Holiday: " + CT.holidayOn(date)); rem = 0; exclusive = holidayRule.excl; }
        else if (M > 0 && consecRule) { put(consecRule, M, "Consecutive day " + consec + " in the work week"); rem = 0; exclusive = consecRule.excl; }
        if (rem > 0) {
          var tiers = [];
          rules.forEach(function (r) { var c = condOf(r, "daily"); if (c && r.type !== "regular") tiers.push({ r: r, after: c.after }); });
          tiers.sort(function (a, b) { return b.after - a.after; });
          tiers.forEach(function (t) {
            var over = Math.max(0, rem - t.after);
            if (over > 0) { put(t.r, over, "Daily hours over " + CT.hrs(t.after, "hm")); rem -= over; }
          });
        }
        if (rem > 0) {
          rules.forEach(function (r) {
            var c = condOf(r, "partial");
            if (!c || r.type !== "special") return;
            if (c.days.indexOf(D.dow(date)) === -1 && c.days.indexOf((D.dow(date) + 6) % 7) === -1) return;
            var inWin = overlap(dd.workIv, windowIv(c, overnightStart));
            var m = Math.min(rem, inWin);
            if (m > 0) { put(r, m, "Hours between " + c.from + " and " + c.to); rem -= m; }
          });
        }
        // weekly overtime counts only the remaining regular minutes (no double counting with daily rules)
        if (pol && pol.countTimeOff) weekReg += to.paidMin;
        var remWeek = rem;
        var weekBefore = weekReg;
        if (rem > 0 && !exclusive) {
          rules.forEach(function (r) {
            var c = condOf(r, "weekly");
            if (!c || r.type === "regular") return;
            var over = Math.max(0, Math.min(remWeek, weekBefore + remWeek - Math.max(weekBefore, c.after)));
            over = Math.min(over, rem);
            if (over > 0) { put(r, over, "Weekly hours over " + CT.hrs(c.after, "hm")); rem -= over; }
          });
        }
        weekReg += Math.max(0, remWeek);
        if (date >= from && date <= to) {
          var remPeriod = rem;
          rules.forEach(function (r) {
            var c = condOf(r, "period");
            if (!c || r.type === "regular" || rem <= 0) return;
            var over = Math.max(0, Math.min(remPeriod, periodReg + remPeriod - Math.max(periodReg, c.after)));
            over = Math.min(over, rem);
            if (over > 0) { put(r, over, "Pay period hours over " + CT.hrs(c.after, "hm")); rem -= over; }
          });
          periodReg += Math.max(0, remPeriod);
        }
        res.regular = Math.max(0, rem);
        if (res.regular > 0) res.buckets[regId] = (res.buckets[regId] || 0) + res.regular;
        // additional rate and flat pay
        rules.forEach(function (r) {
          if (r.type === "additional") {
            var c = condOf(r, "partial");
            if (!c || (c.days.indexOf(D.dow(date)) === -1 && c.days.indexOf((D.dow(date) + 6) % 7) === -1)) return;
            var m = overlap(dd.workIv, windowIv(c, overnightStart));
            if (m > 0) { res.additional[r.id] = m; res.reasons[r.id] = "Hours between " + c.from + " and " + c.to; }
          } else if (r.type === "flat" && M > 0) res.flat += r.amount || 0;
        });
        // pay
        if (res.rate != null) {
          weekWsum += res.rate * M;
          weekMsum += M;
        }
        res.weightedWeek = null;
        days[date] = res;
      });
      // weighted overtime: use the week's average rate for overtime buckets when the policy asks for it
      var out = {};
      var totals = { net: 0, regular: 0, buckets: {}, additional: {}, ptoPaidMin: 0, ptoUnpaidMin: 0, pay: 0, ptoPay: 0, flat: 0, daysWorked: 0, breakPaid: 0, breakUnpaid: 0, breakAuto: 0, missingRate: false };
      var weekRate = {};
      D.range(wf, wt).forEach(function (date) {
        var wk = D.weekStart(date, ws);
        var r = days[date];
        weekRate[wk] = weekRate[wk] || { w: 0, m: 0 };
        if (r.rate != null && r.net > 0) { weekRate[wk].w += r.rate * r.net; weekRate[wk].m += r.net; }
      });
      D.range(from, to).forEach(function (date) {
        var r = days[date];
        var pol = C.policyAt(uid, "ot", date);
        var rules = (pol ? pol.ruleIds : []).map(C.rule).filter(Boolean);
        var wk = weekRate[D.weekStart(date, ws)];
        var wRate = wk && wk.m ? wk.w / wk.m : r.rate;
        var pay = 0;
        Object.keys(r.buckets).forEach(function (rid) {
          var rule = C.rule(rid);
          var m = r.buckets[rid];
          var useWeighted = pol && pol.weighted && rule && rule.type !== "regular";
          var rate = useWeighted ? wRate : r.rate;
          if (useWeighted && wRate != null) r.weightedOtRate = wRate;
          if (rate == null) return;
          pay += (m / 60) * rate * (rule ? rule.mult : 1);
        });
        Object.keys(r.additional).forEach(function (rid) {
          var rule = C.rule(rid);
          var m = r.additional[rid];
          if (!rule) return;
          pay += rule.amount ? (m / 60) * rule.amount : r.rate != null ? (m / 60) * r.rate * (rule.mult - 1) : 0;
        });
        pay += r.flat;
        var ptoRate = r.rate != null ? r.rate : C.hourly(uid, date, null);
        r.ptoPay = ptoRate != null ? (r.ptoPaidMin / 60) * ptoRate : 0;
        r.pay = pay;
        if (r.net > 0 && r.rate == null) totals.missingRate = true;
        out[date] = r;
        totals.net += r.net;
        totals.regular += r.regular;
        totals.ptoPaidMin += r.ptoPaidMin;
        totals.ptoUnpaidMin += r.ptoUnpaidMin;
        totals.pay += pay + r.ptoPay;
        totals.ptoPay += r.ptoPay;
        totals.flat += r.flat;
        if (r.net > 0) totals.daysWorked += 1;
        Object.keys(r.buckets).forEach(function (k) { totals.buckets[k] = (totals.buckets[k] || 0) + r.buckets[k]; });
        Object.keys(r.additional).forEach(function (k) { totals.additional[k] = (totals.additional[k] || 0) + r.additional[k]; });
        var dd = C.day(uid, date);
        totals.breakPaid += dd.paidBreakMin;
        totals.breakUnpaid += dd.unpaidBreakMin;
        totals.breakAuto += dd.autoBreakMin;
      });
      // overtime minutes = everything that is not the regular bucket
      var regIds = {};
      Object.keys(totals.buckets).forEach(function (k) { var r = C.rule(k); if (r && r.type === "regular") regIds[k] = true; });
      var otMin = 0;
      Object.keys(totals.buckets).forEach(function (k) { if (!regIds[k]) otMin += totals.buckets[k]; });
      totals.otMin = otMin;
      totals.regMin = totals.net - otMin;
      totals.paidMin = totals.net + totals.ptoPaidMin;
      return { days: out, totals: totals };
    });
  };

  /* ---------------- scheduled vs worked ---------------- */
  C.schedFor = function (uid, date, publishedOnly) {
    return CT.S().shifts.filter(function (s) { return s.date === date && s.userIds.indexOf(uid) !== -1 && (!publishedOnly || s.status === "published"); });
  };
  C.schedMin = function (uid, date) {
    return C.schedFor(uid, date, true).reduce(function (t, s) { return t + D.diffMin(date + "T" + s.start, date + "T" + s.end); }, 0);
  };
  C.shiftMin = function (s) { return D.diffMin(s.date + "T" + s.start, s.date + "T" + s.end); };

  /* ---------------- clock status ---------------- */
  /** Status for the Today table: clockedIn, onBreak, clockedOut, notIn, onTimeOff, late(+scheduled) */
  C.status = function (uid, date) {
    var today = CT.today();
    var es = C.entriesOn(uid, date);
    var spill = date === today ? C.running(uid) : null;
    var all = es.slice();
    if (spill && all.indexOf(spill) === -1) all.push(spill);
    var run = all.filter(function (e) { return e.type === "shift" && !e.end; })[0];
    var br = all.filter(function (e) { return e.type === "break" && !e.end; })[0];
    var shiftsAll = all.filter(function (e) { return e.type === "shift"; });
    var to = C.timeOffOn(uid, date);
    var sched = C.schedFor(uid, date, true);
    var first = shiftsAll[0];
    var out = { key: "notIn", label: "Not clocked in", tone: "gray", entries: all, running: run || null, onBreak: br || null, timeOff: to.approved.length > 0, sched: sched, first: first || null, late: false, lateMin: 0 };
    if (run) { out.key = br ? "onBreak" : "clockedIn"; out.label = br ? "On break" : "Currently clocked in"; out.tone = br ? "purple" : "green"; }
    else if (shiftsAll.length) { out.key = "clockedOut"; out.label = "Clocked out"; out.tone = "gray"; }
    else if (to.approved.length) { out.key = "timeOff"; out.label = "On time off"; out.tone = "green"; }
    if (sched.length) {
      var s0 = sched.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
      var grace = CT.S().schedulers.filter(function (x) { return x.id === s0.schedulerId; })[0];
      var g = grace ? grace.settings.lateGrace : 5;
      var startDT = date + "T" + s0.start;
      if (first) {
        var d = D.diffMin(startDT, first.start);
        if (d > g) { out.late = true; out.lateMin = d; }
      } else if (date === today && CT.now() > D.addMin(startDT, g) && !to.approved.length) {
        out.late = true;
        out.lateMin = D.diffMin(startDT, CT.now());
        out.running_late = true;
      }
    }
    return out;
  };

  /* ---------------- shift attendance ---------------- */
  C.attendance = function (sh, uid) {
    var manual = sh.attend && sh.attend[uid];
    var sc = CT.S().schedulers.filter(function (x) { return x.id === sh.schedulerId; })[0];
    var st = sc ? sc.settings : { lateGrace: 5, noShowH: 4 };
    var out = { status: null, lateBy: 0, excused: manual ? manual.excused : null, note: manual ? manual.note || "" : "", manual: !!(manual && manual.status), auto: true };
    if (manual && manual.status) { out.status = manual.status; out.auto = false; return out; }
    var startDT = sh.date + "T" + sh.start;
    var es = C.entriesOn(uid, sh.date).filter(function (e) { return e.type === "shift"; });
    if (es.length) {
      var d = D.diffMin(startDT, es[0].start);
      if (d > st.lateGrace) { out.status = "Late In"; out.lateBy = d; }
      else out.status = "On Time";
    } else if (CT.now() > D.addMin(startDT, st.noShowH * 60) && !C.timeOffOn(uid, sh.date).approved.length) out.status = "No Show";
    return out;
  };

  /* ---------------- summary rows for lists ---------------- */
  C.weekStart = function (uid, date) { return D.weekStart(date, CT.cfgOf(uid).payroll.weekStart); };
  C.approval = function (uid, periodStart) {
    return CT.S().approvals[uid + "|" + periodStart] || { submittedAt: null, approvedBy: null, approvedAt: null, exportedAt: null, exportTarget: null, reopenedBy: null };
  };
  C.isClosed = function (clockId, date) {
    var p = C.period(clockId, date);
    return !!CT.S().closedPeriods[clockId + "|" + p.start];
  };
  C.lockState = function (uid, date) {
    var S = CT.S();
    var lock = S.locks[uid + "|" + date];
    var clock = CT.clockOf(uid);
    var closed = clock ? C.isClosed(clock.id, date) : false;
    return { locked: !!lock || closed, lock: lock || null, closed: closed, via: closed ? "closed" : lock ? lock.via : null };
  };
  C.userStatusRow = function (uid, period) {
    var a = C.approval(uid, period.start);
    return {
      submitted: !!a.submittedAt && !a.reopenedAfterSubmit,
      approved: !!a.approvedAt,
      exported: !!a.exportedAt,
      rec: a,
    };
  };
  C.ptoNames = function (uid, date) {
    return C.timeOffOn(uid, date).approved.map(function (x) { return x.policy ? x.policy.name : "Time off"; });
  };
})();
