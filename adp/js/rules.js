/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: the pay-class time calculation engine. Punch rounding with grace, automatic meal deduction, overtime /
 * double time / seventh-day with reset scopes, zones (differentials, weekend, holiday), meal penalties, exceptions,
 * approval status, accruals and earnings. Everything is derived from state; nothing here mutates it. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = (ADP.eng = {});
  var cache = { stamp: "", map: {} };
  function S() { return ADP.st(); }
  function memo(k, fn) {
    var stamp = S().rev + "|" + TS.clock.isoMin();
    if (cache.stamp !== stamp) cache = { stamp: stamp, map: {} };
    if (!(k in cache.map)) cache.map[k] = fn();
    return cache.map[k];
  }
  E.memo = memo;
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  var abs = (E.abs = function (dt) { var p = D.parts(dt); return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) / 60000; });
  var fromAbs = (E.fromAbs = function (n) { var d = new Date(n * 60000); return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate()) + "T" + p2(d.getUTCHours()) + ":" + p2(d.getUTCMinutes()); });
  function by(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  E.by = by;
  E.person = function (id) { return by(S().people, id); };
  E.cls = function (p) { return by(S().payClasses, p.payClassId); };
  E.wr = function (c) { return by(S().workRules, c.workRuleId); };
  E.code = function (c) { return S().payCodes.filter(function (x) { return x.code === c; })[0] || { code: c, name: c, type: "hours", paid: true, worked: false, rateMult: 1, rateAdd: 0, payroll: c }; };
  E.period = function (id) { return by(S().periods, id); };
  E.openPeriods = function () { return S().periods.filter(function (p) { return p.status !== "Closed"; }); };
  E.curPeriod = function () { return E.openPeriods()[0] || S().periods[S().periods.length - 1]; };
  E.nextPeriod = function () { return E.openPeriods()[1] || null; };
  E.periodOf = function (date) { return S().periods.filter(function (p) { return date >= p.start && date <= p.end; })[0] || null; };
  E.name = function (id) { var p = E.person(id); return p ? p.name : id || ""; };
  E.reason = function (id) { var r = by(S().editReasons, id); return r ? r.name : id || ""; };
  E.dept = function (code) { var d = S().laborCats.depts.filter(function (x) { return x.code === code; })[0]; return d ? d.code + " - " + d.name : code || ""; };
  E.deptName = function (code) { var d = S().laborCats.depts.filter(function (x) { return x.code === code; })[0]; return d ? d.name : code || ""; };
  E.job = function (id) { var j = by(S().laborCats.jobs, id); return j ? j.name : id || ""; };
  E.jobRecord = function (id) { return by(S().laborCats.jobs, id); };
  /** Regular rate for a time pair row (pay-class weighted / rate-in-effect). */
  E.rowRegularRate = function (person, pair, cls) {
    if (!cls) cls = E.cls(person);
    var j = pair && pair.job ? E.jobRecord(pair.job) : null;
    var jobRate = j && j.baseRate > 0 ? j.baseRate : null;
    if (cls.regularRate === "inEffect" && jobRate) return jobRate;
    if (cls.regularRate === "weighted" && jobRate) return jobRate;
    return person.payRate;
  };
  E.loc = function (id) { var l = by(S().laborCats.locs, id); return l ? l.code + " " + l.name : id || ""; };
  E.sg = function (id) { return by(S().securityGroups, id); };

  /* ---------------- rounding ---------------- */
  E.roundPunch = function (rule, kind, a, schedAbs) {
    var cfg = rule && rule[kind];
    if (!cfg) return a;
    var delta = schedAbs == null ? 0 : a - schedAbs;
    var c = delta < 0 ? cfg.early : cfg.late;
    var inside = schedAbs != null && Math.abs(delta) <= c.change;
    var round = inside ? c.inRound : c.outRound;
    var grace = inside ? c.inGrace : c.outGrace;
    if (schedAbs != null && grace > 0 && Math.abs(delta) <= grace) return schedAbs;
    if (round > 1) return Math.round(a / round) * round;
    return a;
  };

  /* ---------------- schedule lookups ---------------- */
  function shiftIdx() {
    return memo("shiftIdx", function () {
      var m = {};
      S().shifts.forEach(function (s) { if (s.empId) (m[s.empId + "|" + s.date] = m[s.empId + "|" + s.date] || []).push(s); });
      Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return a.start < b.start ? -1 : 1; }); });
      return m;
    });
  }
  /** Shifts for an employee on a date. Employees and exceptions use published shifts; managers pass draft:true. */
  E.shifts = function (empId, date, draft) {
    var l = shiftIdx()[empId + "|" + date] || [];
    return draft ? l : l.filter(function (s) { return s.published; });
  };
  E.shiftBounds = function (s) {
    var st = abs(s.date + "T" + s.start);
    var en = abs(s.date + "T" + s.end);
    if (en <= st) en += 1440;
    return { start: st, end: en };
  };
  E.shiftMin = function (s) {
    var b = E.shiftBounds(s);
    var br = s.breakMin || 0;
    if (s.breakPaid || S().systemOptions.breakPolicy === "paid") br = 0;
    return b.end - b.start - br;
  };
  E.templateShift = function (tplId, date) {
    var t = by(S().shiftTemplates, tplId);
    if (!t) return null;
    var st = t.segments[0];
    var en = t.segments[t.segments.length - 1];
    return { date: date, start: st.start, end: en.end, breakMin: 0, templateId: t.id };
  };
  E.holidayOn = function (calId, date) {
    var cal = by(S().holidayCals, calId);
    if (!cal) return null;
    return cal.items.filter(function (h) { return h.date === date; })[0] || null;
  };
  function weekSun(date) { return D.weekStart(date, 0); }

  /* ---------------- pairs per employee ---------------- */
  function pairIdx() {
    return memo("pairIdx", function () {
      var m = {};
      S().pairs.forEach(function (x) { (m[x.empId] = m[x.empId] || []).push(x); });
      return m;
    });
  }
  E.empPairs = function (empId) { return pairIdx()[empId] || []; };
  E.pairsIn = function (empId, from, to) { return E.empPairs(empId).filter(function (x) { return x.date >= from && x.date <= to; }); };
  E.openPair = function (empId) {
    var l = E.empPairs(empId).filter(function (x) { return x.inAt && !x.outAt && !x.adj; });
    l.sort(function (a, b) { return a.inAt < b.inAt ? 1 : -1; });
    return l[0] || null;
  };

  /* ---------------- the calculation ---------------- */
  var ZONE_ORDER = { Holiday: 1, "Day of Week": 2, "Consecutive Days Worked": 3, Weekend: 4, "Shift Differential": 5 };
  function zoneAt(zones, calId, date, mod) {
    var best = null;
    zones.forEach(function (z) {
      var hit = false;
      if (z.type === "Holiday") hit = !!E.holidayOn(z.calId || calId, date);
      else if (z.type === "Day of Week" || z.type === "Weekend") hit = z.dows.indexOf(D.dow(date)) !== -1;
      else if (z.type === "Shift Differential") {
        var s = D.hm(z.start);
        var e = D.hm(z.end);
        hit = s < e ? mod >= s && mod < e : mod >= s || mod < e;
      }
      if (!hit) return;
      if (!best || ZONE_ORDER[z.type] < ZONE_ORDER[best.type] || (ZONE_ORDER[z.type] === ZONE_ORDER[best.type] && E.code(z.payCode).rateAdd + E.code(z.payCode).rateMult > E.code(best.payCode).rateAdd + E.code(best.payCode).rateMult)) best = z;
    });
    return best;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function build(empId, pid) {
    var s = S();
    var p = E.person(empId);
    var per = E.period(pid);
    var cls = E.cls(p);
    var wr = E.wr(cls);
    var rule = by(s.punchRounds, wr.punchRoundId);
    var meal = by(s.mealRules, wr.mealRuleId) || {};
    var today = TS.clock.today();
    var nowAbs = abs(TS.clock.isoMin());
    var dates = D.range(per.start, per.end);
    var days = dates.map(function (d) { return { date: d, dow: D.dow(d), rows: [], worked: 0, paid: 0, codes: {}, prem: {}, units: {}, reg: 0, ot: 0, dt: 0, sched: null, holiday: null, flag: null, exceptions: [], hasData: false }; });
    var dayMap = {};
    days.forEach(function (d) { dayMap[d.date] = d; });
    var rows = [];
    var stored = E.pairsIn(empId, per.start, per.end).filter(function (x) { return !x.adj; });
    stored.sort(function (a, b) { return (a.date + (a.inAt || "")) < (b.date + (b.inAt || "")) ? -1 : 1; });
    var enter = p.entryType;
    stored.forEach(function (x) {
      var d = dayMap[x.date];
      if (!d) return;
      var row = { pair: x, id: x.id, date: x.date, code: x.payCode, kind: x.kind, minutes: 0, raw: 0, deduct: 0, inAbs: null, outAbs: null, inR: null, outR: null, open: false, running: false, alloc: {}, prem: {}, units: x.units || 0, gen: "", shift: null, rate: E.rowRegularRate(p, x, cls) };
      var sh = x.shiftOvr ? E.templateShift(x.shiftOvr, x.date) : E.shifts(empId, x.date)[0];
      row.shift = sh || null;
      if (x.inAt) {
        row.inAbs = abs(x.inAt);
        row.outAbs = x.outAt ? abs(x.outAt) : null;
        if (row.outAbs == null) {
          if (x.date < today || (nowAbs - row.inAbs) / 60 > 16) row.open = true;
          else { row.running = true; row.outAbs = nowAbs; }
        }
        var sb = sh ? E.shiftBounds(sh) : null;
        row.inR = E.roundPunch(rule, "in", row.inAbs, sb ? sb.start : null);
        if (row.outAbs != null) row.outR = row.running ? row.outAbs : E.roundPunch(rule, "out", row.outAbs, sb ? sb.end : null);
        row.raw = row.outAbs != null ? Math.max(0, row.outAbs - row.inAbs) : 0;
        row.minutes = row.outR != null ? Math.max(0, row.outR - row.inR) : 0;
        row.hoursKind = false;
      } else {
        row.minutes = x.minutes || 0;
        row.hoursKind = true;
      }
      var ov = parseFloat(x.rateMod);
      if (ov > 0) row.rate = ov;
      d.rows.push(row);
      rows.push(row);
    });
    // Automatic holiday pay (HOL) and time generated from the schedule
    var cal = by(s.holidayCals, cls.holidayCalId);
    dates.forEach(function (date) {
      var d = dayMap[date];
      var hol = cal ? cal.items.filter(function (h) { return h.date === date; })[0] : null;
      d.holiday = hol ? hol.name : null;
      if (hol && enter !== "view" && p.status === "Active" && date >= p.hired) {
        var hr = { pair: null, id: "hol-" + date, date: date, code: hol.payCode || "HOL", kind: "nonworked", minutes: hol.hours * 60, gen: "holiday", alloc: {}, prem: {}, units: 0, rate: p.payRate, raw: 0, deduct: 0 };
        d.rows.push(hr); rows.push(hr);
      }
      var shs = E.shifts(empId, date);
      d.sched = shs.length ? shs : null;
      if (cls.timeGen === "schedule" && shs.length && !hol && enter !== "view") {
        var hasEntry = d.rows.some(function (r) { return !r.gen; });
        if (!hasEntry && date <= D.addDays(today, 0) + "") {
          // generated hours exist only for days that have started; future days show scheduled (light gray) times instead
        }
        if (!hasEntry) {
          var gm = TS.sum(shs, function (sx) { return E.shiftMin(sx); });
          var gr = { pair: null, id: "gen-" + date, date: date, code: "REG", kind: "hours", hoursKind: true, minutes: gm, gen: "schedule", alloc: {}, prem: {}, units: 0, rate: p.payRate, raw: 0, deduct: 0, future: date > today };
          d.rows.push(gr); rows.push(gr);
        }
      }
      d.schedMin = shs.length ? TS.sum(shs, function (sx) { return E.shiftMin(sx); }) : 0;
    });
    // Automatic meal deduction (once per day, suppressed by a recorded meal or a No Lunch out type)
    days.forEach(function (d) {
      var wp = d.rows.filter(function (r) { return r.inAbs != null && r.outR != null; }).sort(function (a, b) { return a.inAbs - b.inAbs; });
      d.mealRecorded = false;
      for (var i = 1; i < wp.length; i++) if (wp[i].inR - wp[i - 1].outR >= (meal.minMeal || 30)) d.mealRecorded = true;
      if (wp.some(function (r) { return r.pair.outType === "lunch" && wp.length > 1; }) && wp.length > 1) d.mealRecorded = d.mealRecorded || wp.some(function (r, i2) { return i2 > 0 && r.inR - wp[i2 - 1].outR >= 15; });
      var total = TS.sum(wp, function (r) { return r.minutes; });
      var paidBreakPolicy = S().systemOptions.breakPolicy === "paid";
      if (paidBreakPolicy && d.sched && d.sched.some(function (sh) { return sh.breakMin > 0 && (sh.breakPaid || paidBreakPolicy); })) d.mealRecorded = d.mealRecorded || true;
      if (meal.autoDeduct && !paidBreakPolicy && !d.mealRecorded && !wp.some(function (r) { return r.pair.outType === "nolunch"; }) && total > (meal.afterHrs || 6) * 60) {
        var longest = wp.slice().sort(function (a, b) { return b.minutes - a.minutes; })[0];
        longest.deduct = Math.min(meal.autoMin || 30, longest.minutes);
        longest.minutes -= longest.deduct;
      }
    });
    // Overtime allocation, chronological, by reset scope
    var otIds = wr.overtimeIds || [];
    if (s.systemOptions.autoStateOT && otIds.length && cls.stateOT !== "California") {
      var stName = { CA: "California", CO: "Colorado", NV: "Nevada" }[p.workState] || "Federal";
      var byState = s.overtimes.filter(function (o) { return o.state === stName; }).map(function (o) { return o.id; });
      if (byState.length) otIds = byState;
    }
    var ots = otIds.map(function (i) { return by(s.overtimes, i); }).filter(Boolean);
    var seventh = ots.filter(function (o) { return o.seventh; })[0];
    var aRules = ots.filter(function (o) { return !o.seventh && (o.reset === "New Day" || o.reset === "New Shift"); }).sort(function (a, b) { return b.mult - a.mult; });
    var bRules = ots.filter(function (o) { return !o.seventh && !(o.reset === "New Day" || o.reset === "New Shift"); });
    var workedDays = {};
    rows.forEach(function (r) { if (r.minutes > 0 && E.code(r.code).worked) workedDays[r.date] = true; });
    function scopeKey(o, r) {
      if (o.reset === "New Day") return r.date;
      if (o.reset === "New Shift") return r.id;
      if (o.reset === "New Pay Period") return pid;
      if (o.reset === "New Week at Specified Time") return weekSun(D.date(fromAbs((r.inAbs != null ? r.inAbs : abs(r.date + "T00:00")) - (o.weekStartHour || 0) * 60)));
      if (o.reset === "Date Pattern") return Math.floor(D.diffDays(per.start, r.date) / (o.patternDays || 7));
      return weekSun(r.date);
    }
    var cnt = {};
    var chrono = rows.slice().sort(function (a, b) { return (a.date + (a.inAt || (a.pair && a.pair.inAt) || "00:00") + a.id) < (b.date + (b.inAt || (b.pair && b.pair.inAt) || "00:00") + b.id) ? -1 : 1; });
    chrono.forEach(function (r) {
      var cd = E.code(r.code);
      var m = r.minutes;
      if (!(m > 0)) return;
      if (!cd.worked) {
        if (cd.countsOT) bRules.forEach(function (o) { var k = o.id + "|" + scopeKey(o, r); cnt[k] = (cnt[k] || 0) + m; });
        r.alloc[r.code] = m;
        return;
      }
      if (r.code !== "REG") { r.alloc[r.code] = m; return; }
      var claims = {};
      var claimed = 0;
      var week = weekSun(r.date);
      var sevenDay = seventh && D.range(week, D.addDays(week, 6)).every(function (dd) { return workedDays[dd]; }) && r.date === D.addDays(week, 6);
      if (sevenDay) {
        var c7 = cnt["7|" + r.date] || 0;
        var ot7 = clamp(480 - c7, 0, m);
        claims.OT = ot7;
        claims.DT = m - ot7;
        cnt["7|" + r.date] = c7 + m;
        claimed = m;
      } else {
        aRules.forEach(function (o) {
          var k = o.id + "|" + scopeKey(o, r);
          var c = cnt[k] || 0;
          var over = clamp(c + m - Math.max(c, o.thresholdMin), 0, m);
          var claim = Math.max(0, over - claimed);
          if (claim) claims[o.payCode] = (claims[o.payCode] || 0) + claim;
          claimed += claim;
          cnt[k] = c + m;
        });
        var regBase = m - claimed;
        var regLeft = regBase;
        bRules.forEach(function (o) {
          var k = o.id + "|" + scopeKey(o, r);
          var c = cnt[k] || 0;
          var over = clamp(c + regBase - Math.max(c, o.thresholdMin), 0, regLeft);
          if (over) claims[o.payCode] = (claims[o.payCode] || 0) + over;
          regLeft -= over;
          cnt[k] = c + regBase;
        });
        claimed = m - regLeft;
      }
      Object.keys(claims).forEach(function (k2) { r.alloc[k2] = claims[k2]; });
      r.alloc.REG = m - claimed;
    });
    // Zones (differentials, weekend, holiday)
    var zs = (wr.zoneIds || []).map(function (i) { return by(s.zones, i); }).filter(Boolean);
    var diffs = zs.filter(function (z) { return z.type === "Shift Differential"; });
    rows.forEach(function (r) {
      if (!zs.length || r.gen === "holiday" || !E.code(r.code).worked || !(r.minutes > 0)) return;
      var zoneMin = {};
      if (r.inAbs != null && r.outR != null && r.outR > r.inR) {
        var bp = [r.inR, r.outR];
        var d0 = abs(D.date(fromAbs(r.inR)) + "T00:00");
        for (var dd = d0 - 1440; dd <= r.outR; dd += 1440) diffs.forEach(function (z) { [D.hm(z.start), D.hm(z.end)].forEach(function (hm) { var t = dd + hm; if (t > r.inR && t < r.outR) bp.push(t); }); });
        for (var mid = d0 + 1440; mid < r.outR; mid += 1440) if (mid > r.inR) bp.push(mid);
        bp.sort(function (a, b) { return a - b; });
        for (var i = 0; i < bp.length - 1; i++) {
          if (bp[i + 1] <= bp[i]) continue;
          var m2 = Math.floor((bp[i] + bp[i + 1]) / 2);
          var dt2 = fromAbs(m2);
          var z = zoneAt(zs, cls.holidayCalId, D.date(dt2), D.hm(D.time(dt2)));
          if (z) zoneMin[z.id] = (zoneMin[z.id] || 0) + (bp[i + 1] - bp[i]);
        }
        var f = r.raw ? r.minutes / Math.max(1, r.outR - r.inR) : 1;
        Object.keys(zoneMin).forEach(function (k) { zoneMin[k] = Math.round(zoneMin[k] * Math.min(1, f)); });
      } else {
        var zd = zoneAt(zs.filter(function (z2) { return z2.type !== "Shift Differential"; }), cls.holidayCalId, r.date, 720);
        if (zd) zoneMin[zd.id] = r.minutes;
      }
      Object.keys(zoneMin).forEach(function (zid) {
        var z3 = by(zs, zid);
        var zm = zoneMin[zid];
        if (!zm) return;
        if (z3.payAs === "Add to Default Pay Code") r.prem[z3.payCode] = (r.prem[z3.payCode] || 0) + zm;
        else {
          var order = z3.payAs === "Pay Only this Pay Code" ? ["REG", "OT", "DT"] : ["REG"];
          order.forEach(function (c) { var take = Math.min(zm, r.alloc[c] || 0); if (take > 0) { r.alloc[c] -= take; r.alloc[z3.payCode] = (r.alloc[z3.payCode] || 0) + take; zm -= take; } });
        }
      });
    });
    // Aggregate days
    var exceptions = [];
    function exc(type, sev, date, pairId, desc, extra) {
      var key = empId + "|" + date + "|" + type + "|" + (pairId || "");
      var res = s.exceptionRes[key] || null;
      var e = Object.assign({ key: key, empId: empId, type: type, severity: sev, date: date, pairId: pairId || "", desc: desc, resolved: res, canSchedule: !!(dayMap[date] && dayMap[date].sched) }, extra || {});
      exceptions.push(e);
      if (dayMap[date]) dayMap[date].exceptions.push(e);
      return e;
    }
    days.forEach(function (d) {
      d.rows.forEach(function (r) {
        Object.keys(r.alloc).forEach(function (c) { if (r.alloc[c] > 0) d.codes[c] = (d.codes[c] || 0) + r.alloc[c]; });
        Object.keys(r.prem).forEach(function (c) { d.prem[c] = (d.prem[c] || 0) + r.prem[c]; });
        if (r.kind === "supplemental") d.units[r.code] = (d.units[r.code] || 0) + (r.units || 0);
        if (E.code(r.code).worked) d.worked += r.minutes;
        if (!r.open) d.hasData = d.hasData || !r.gen || r.gen === "schedule";
      });
      // Meal break penalty (CA style)
      var wp = d.rows.filter(function (r) { return r.inAbs != null && r.outR != null; });
      var attNo = wp.some(function (r) { return r.pair.attest && r.pair.attest.some(function (a) { return a.answer === "No"; }); });
      var attYes = wp.some(function (r) { return r.pair.attest && r.pair.attest.some(function (a) { return a.answer === "Yes" && a.event === "Clock out"; }); });
      if (meal.penalty && wp.length && !wp.some(function (r) { return r.running; })) {
        var gross = TS.sum(wp, function (r) { return r.minutes; });
        if ((gross > (meal.penaltyAfterHrs || 5) * 60 && !d.mealRecorded && !attYes) || attNo) {
          d.codes[meal.penaltyCode || "PREM"] = (d.codes[meal.penaltyCode || "PREM"] || 0) + (meal.penaltyHrs || 1) * 60;
          d.penalty = true;
          exc(attNo ? "Meal Attestation: Not Taken" : "Missed Meal Break", "Warning", d.date, wp[0].id, attNo ? "Employee attested that the meal break was not taken. One hour premium (MEAL BK PNLTY) added." : "More than " + (meal.penaltyAfterHrs || 5) + " hours worked without a meal break of " + (meal.minMeal || 30) + " minutes. One hour premium (MEAL BK PNLTY) added.");
        }
      }
      s.predictiveTags.forEach(function (t) {
        if (t.empId === empId && t.date === d.date && t.status === "Active" && t.hours > 0) { d.codes[s.predictive.payCode || "PRED"] = (d.codes[s.predictive.payCode || "PRED"] || 0) + t.hours * 60; d.predictive = true; }
      });
      s.predictiveTags.forEach(function (t) {
        if (t.empId === empId && t.date === d.date && t.status === "Active" && t.hours > 0) { d.codes[s.predictive.payCode || "PRED"] = (d.codes[s.predictive.payCode || "PRED"] || 0) + t.hours * 60; d.predictive = true; }
      });
      var cdPaid = 0;
      Object.keys(d.codes).forEach(function (c) { if (E.code(c).type !== "units") cdPaid += d.codes[c]; });
      d.paid = cdPaid;
      d.reg = d.codes.REG || 0; d.ot = d.codes.OT || 0; d.dt = d.codes.DT || 0;
      d.nonworked = d.paid - Object.keys(d.codes).reduce(function (t, c) { return t + (E.code(c).worked ? d.codes[c] : 0); }, 0);
      if (d.sched && d.schedMin && enter === "clocking" && !d.holiday && d.date <= today && d.worked > 0) {
        if (d.worked < d.schedMin - 30) d.flag = "under"; else if (d.worked > d.schedMin + 30) d.flag = "over";
      }
    });
    // Exceptions
    var lateGrace = (by(s.deviations, "DV-LATE") || { graceMin: 5 }).graceMin;
    var earlyGrace = (by(s.deviations, "DV-EARLY") || { graceMin: 5 }).graceMin;
    if (enter === "clocking") {
      days.forEach(function (d) {
        var wp = d.rows.filter(function (r) { return r.inAbs != null; }).sort(function (a, b) { return a.inAbs - b.inAbs; });
        wp.forEach(function (r) {
          if (r.open) exc("Missed Punch", "Error", d.date, r.id, "Time In " + D.fmtTime(r.pair.inAt) + " has no Time Out.", { canSchedule: !!(r.shift) });
        });
        var first = wp[0];
        var last = wp[wp.length - 1];
        var sh = first && first.shift;
        if (first && sh) {
          var sb = E.shiftBounds(sh);
          if (first.inAbs - sb.start > lateGrace) exc("Late In", "Warning", d.date, first.id, "Clocked in " + (first.inAbs - sb.start) + " minutes after the scheduled start (" + D.fmtTime(sh.start) + ").");
          if (last.outAbs != null && !last.running && !last.open) {
            var se = E.shiftBounds(last.shift || sh).end;
            if (se - last.outAbs > earlyGrace) exc("Clocked Out Early", "Warning", d.date, last.id, "Clocked out " + (se - last.outAbs) + " minutes before the scheduled end (" + D.fmtTime(last.shift ? last.shift.end : sh.end) + ").");
          }
        } else if (first && !d.holiday && !D.isWeekend(d.date)) exc("Unscheduled Shift", "Warning", d.date, first.id, "Worked without a published schedule.");
        if (!wp.length && d.sched && d.date < today && !d.holiday && !d.rows.length) exc("Missed Shift", "Warning", d.date, "", "Scheduled " + D.fmtTime(d.sched[0].start) + " - " + D.fmtTime(d.sched[0].end) + " with no punches.");
        if (d.worked > (wr.maxDailyHrs || 12) * 60) exc("Excess Hours", "Warning", d.date, wp[0] ? wp[0].id : "", "Worked " + TS.dur.hm(d.worked) + ", more than " + (wr.maxDailyHrs || 12) + " hours in a day.");
        if (d.ot + d.dt > 0) exc("Overtime Worked", "Message", d.date, "", "Overtime " + TS.dur.hm(d.ot) + (d.dt ? ", double time " + TS.dur.hm(d.dt) : "") + " on this day.");
      });
    }
    // Weeks and totals
    var weeks = [];
    for (var w = 0; w < days.length; w += 7) {
      var wd = days.slice(w, w + 7);
      var wk = { start: wd[0].date, end: wd[wd.length - 1].date, days: wd, worked: 0, paid: 0, reg: 0, ot: 0, dt: 0, codes: {} };
      wd.forEach(function (d) {
        wk.worked += d.worked; wk.paid += d.paid; wk.reg += d.reg; wk.ot += d.ot; wk.dt += d.dt;
        Object.keys(d.codes).forEach(function (c) { wk.codes[c] = (wk.codes[c] || 0) + d.codes[c]; });
      });
      weeks.push(wk);
    }
    var tot = { worked: 0, paid: 0, reg: 0, ot: 0, dt: 0, codes: {}, prem: {}, units: {} };
    days.forEach(function (d) {
      tot.worked += d.worked; tot.paid += d.paid; tot.reg += d.reg; tot.ot += d.ot; tot.dt += d.dt;
      Object.keys(d.codes).forEach(function (c) { tot.codes[c] = (tot.codes[c] || 0) + d.codes[c]; });
      Object.keys(d.prem).forEach(function (c) { tot.prem[c] = (tot.prem[c] || 0) + d.prem[c]; });
      Object.keys(d.units).forEach(function (c) { tot.units[c] = (tot.units[c] || 0) + d.units[c]; });
    });
    var tc = { empId: empId, periodId: pid, period: per, days: days, dayMap: dayMap, rows: rows, weeks: weeks, total: tot, exceptions: exceptions, cls: cls, wr: wr, rule: rule, meal: meal };
    tc.adjustments = s.pairs.filter(function (x) { return x.empId === empId && x.adj && x.adj.postPeriodId === pid; });
    tc.adjustmentsFor = s.pairs.filter(function (x) { return x.empId === empId && x.adj && x.date >= per.start && x.date <= per.end; });
    return tc;
  }
  E.timecard = function (empId, pid) { return memo("tc|" + empId + "|" + pid, function () { return build(empId, pid); }); };
  E.unresolved = function (tc) { return tc.exceptions.filter(function (e) { return !e.resolved; }); };

  /* ---------------- approvals & status ---------------- */
  E.tcState = function (empId, pid) { var s = S(); return s.tcState[empId + "|" + pid] || { empApproval: null, signedOff: null, locked: false }; };
  E.status = function (empId, pid) {
    return memo("st|" + empId + "|" + pid, function () {
      var s = S();
      var tc = E.timecard(empId, pid);
      var ts = E.tcState(empId, pid);
      var p = E.person(empId);
      var storedRows = tc.rows.filter(function (r) { return r.pair && !r.pair.adj; });
      var genDays = tc.days.filter(function (d) { return d.rows.some(function (r) { return r.gen === "schedule"; }) && !d.rows.some(function (r) { return r.pair; }) && d.date <= TS.clock.today(); });
      var items = storedRows.length + genDays.length;
      var apprItems = storedRows.filter(function (r) { return !!r.pair.approved; }).length + genDays.filter(function (d) { return !!s.dayAppr[empId + "|" + d.date]; }).length;
      var empRequired = tc.cls.empApproval && p.entryType !== "view" && items > 0;
      var mgrRequired = tc.cls.mgrApproval && p.entryType !== "view" && items > 0;
      var errs = tc.exceptions.filter(function (e) { return e.severity === "Error" && !(e.resolved && e.resolved.solution === "Approve"); });
      var unres = tc.exceptions.filter(function (e) { return !e.resolved; });
      var mgr = !mgrRequired ? "Not required" : apprItems === items ? "Approved" : "Unapproved";
      var partial = mgrRequired && apprItems > 0 && apprItems < items;
      var approvers = [];
      storedRows.forEach(function (r) { if (r.pair.approved && approvers.indexOf(r.pair.approved.by) === -1) approvers.push(r.pair.approved.by); });
      return {
        empRequired: empRequired, empApproved: ts.empApproval, mgrRequired: mgrRequired, mgr: mgr, partial: partial, wfm: !mgrRequired ? "None" : apprItems === items ? "Full" : apprItems > 0 ? "Partial" : "None",
        signedOff: ts.signedOff, locked: !!ts.locked, errors: errs.length, warnings: unres.filter(function (e) { return e.severity === "Warning"; }).length, unresolved: unres.length, dirty: storedRows.filter(function (r) { return r.pair.dirty; }).length,
        items: items, approvedItems: apprItems, approvers: approvers, missing: storedRows.filter(function (r) { return r.open; }).length,
      };
    });
  };

  /* ---------------- accruals ---------------- */
  function hash(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }
  E.periodEnds = function (from, to) {
    var out = [];
    var n = Math.floor(D.diffDays(ADP.PERIOD_ANCHOR, from) / 14) - 1;
    for (var i = n; i < n + 200; i++) { var e = D.addDays(ADP.PERIOD_ANCHOR, i * 14 + 13); if (e > to) break; if (e >= from) out.push(e); }
    return out;
  };
  E.policy = function (id) { return by(S().timeOffPolicies, id); };
  function annualFor(pol, p, asOf) {
    var yrs = D.diffDays(p.hired, asOf) / 365.25;
    var t = pol.tiers.filter(function (x) { return yrs >= x.fromYrs && yrs < x.toYrs; })[0] || pol.tiers[pol.tiers.length - 1];
    return t ? t.annual : 0;
  }
  E.balance = function (empId, policyId, asOf) {
    var s = S();
    var p = E.person(empId);
    var pol = E.policy(policyId);
    var today = TS.clock.today();
    asOf = asOf || today;
    var year = D.parts(asOf).y;
    var jan1 = year + "-01-01";
    var h = hash(empId + policyId);
    var carry = pol.carryOver === "None" ? 0 : Math.min(pol.carryOver === "Maximum" ? pol.carryMax : 999, 16 + (h % 30));
    var earned = 0;
    var from = p.hired > jan1 ? p.hired : jan1;
    var ends = E.periodEnds(from, asOf < today ? asOf : today);
    if (pol.engine === "Per pay period") earned = ends.length * (annualFor(pol, p, asOf) / 26);
    else if (pol.engine === "Hours worked") {
      var hrs = TS.sum(E.empPairs(empId).filter(function (x) { return !x.adj && x.date >= from && x.date <= today && (x.kind === "worked" || x.kind === "hours"); }), function (x) { return x.inAt && x.outAt ? Math.max(0, abs(x.outAt) - abs(x.inAt) - 30) : x.minutes || 0; }) / 60;
      var before = Math.max(0, D.diffDays(from, "" + year + "-11-01")) / 7 * 36;
      earned = p.entryType === "clocking" || p.entryType === "hours" ? (hrs + before) / (pol.perHours || 30) : 0;
    } else earned = annualFor(pol, p, asOf);
    var adj = TS.sum(s.accrualAdj.filter(function (a) { return a.empId === empId && a.policyId === policyId && a.date >= jan1 && a.date <= asOf; }), function (a) { return a.hours; });
    var taken = TS.sum(E.empPairs(empId).filter(function (x) { return x.payCode === pol.payCode && x.date >= jan1 && x.date <= (asOf < today ? asOf : today) && !x.adj; }), function (x) { return (x.minutes || 0) / 60; });
    var scheduled = TS.sum(s.timeOffReq.filter(function (r) { return r.empId === empId && r.policyId === policyId && r.status === "Approved"; }), function (r) { return E.reqDates(r).filter(function (d) { return d > today; }).length * r.hoursPerDay; });
    var projEnds = asOf > today ? E.periodEnds(D.addDays(today, 1), asOf) : [];
    var projected = pol.engine === "Per pay period" ? projEnds.length * (annualFor(pol, p, asOf) / 26) : pol.engine === "Hours worked" ? (projEnds.length * 80) / (pol.perHours || 30) : 0;
    var bal = carry + earned + adj - taken;
    if (pol.cap && bal > pol.cap) bal = pol.cap;
    var usableFrom = D.addDays(p.hired, pol.waitingDays || 0);
    return { carry: carry, earned: earned, adj: adj, taken: taken, scheduled: scheduled, projected: projected, balance: bal, available: bal + (S().systemOptions.includeFuture ? projected : 0) - scheduled, usableFrom: usableFrom, policy: pol };
  };
  E.reqDates = function (r) {
    var ds = D.range(r.from, r.to).filter(function (d) { return !D.isWeekend(d) && !(S().holidays || []).some(function (h) { return h.date === d; }); });
    if (r.approvedDates) ds = ds.filter(function (d) { return r.approvedDates.indexOf(d) !== -1; });
    return ds;
  };

  /* ---------------- earnings ---------------- */
  /** Pay lines for a timecard: [{code, payroll, name, hours, units, rate, amount, flsaWeek}] */
  E.payLines = function (empId, pid) {
    return memo("pl|" + empId + "|" + pid, function () {
      var tc = E.timecard(empId, pid);
      var p = E.person(empId);
      var lines = {};
      function add(code, rate, minutes, units, amount, wk) {
        var k = code + "|" + rate.toFixed(2) + "|" + wk;
        var cd = E.code(code);
        if (!lines[k]) lines[k] = { code: code, payroll: cd.payroll, name: cd.name, hours: 0, units: 0, rate: rate, amount: 0, flsaWeek: wk };
        lines[k].hours += minutes / 60; lines[k].units += units; lines[k].amount += amount;
      }
      var weekOf = function (date) { return date < D.addDays(tc.period.start, 7) ? 1 : 2; };
      var wkDiff = {};
      var wkHours = {};
      var wkBlend = {};
      tc.rows.forEach(function (r) {
        var wk = weekOf(r.date);
        Object.keys(r.prem || {}).forEach(function (c) { wkDiff[wk] = (wkDiff[wk] || 0) + (r.prem[c] / 60) * E.code(c).rateAdd; });
        Object.keys(r.alloc).forEach(function (c) {
          if (!E.code(c).worked) return;
          var hrs = r.alloc[c] / 60;
          wkHours[wk] = (wkHours[wk] || 0) + hrs;
          wkBlend[wk] = wkBlend[wk] || { pay: 0, hrs: 0 };
          wkBlend[wk].pay += hrs * r.rate;
          wkBlend[wk].hrs += hrs;
        });
      });
      tc.rows.forEach(function (r) {
        var wk = weekOf(r.date);
        Object.keys(r.alloc).forEach(function (c) {
          var cd = E.code(c);
          var rate = r.rate;
          var extra = 0;
          if (tc.cls.regularRate === "weighted" && wkBlend[wk] && wkBlend[wk].hrs > 0 && (c === "OT" || c === "DT")) rate = wkBlend[wk].pay / wkBlend[wk].hrs;
          else if (tc.cls.regularRate === "weighted" && wkHours[wk] && (c === "OT" || c === "DT")) extra = (wkDiff[wk] / wkHours[wk]) * (c === "OT" ? 0.5 : 1);
          var mult = cd.rateMult || 1;
          add(c, rate, r.alloc[c], 0, (r.alloc[c] / 60) * (rate * mult + extra), wk);
        });
        Object.keys(r.prem || {}).forEach(function (c) { add(c, r.rate, r.prem[c], 0, (r.prem[c] / 60) * E.code(c).rateAdd, wk); });
        if (r.kind === "supplemental") add(r.code, 0, 0, r.units || 0, (r.units || 0) * E.code(r.code).rateAdd, wk);
      });
      tc.days.forEach(function (d) {
        Object.keys(d.codes).forEach(function (c) {
          if (c === "PREM" || c === "PRED") { var rate = p.payRate; add(c, rate, d.codes[c], 0, (d.codes[c] / 60) * rate * (E.code(c).rateMult || 1), weekOf(d.date)); }
        });
      });
      var out = Object.keys(lines).map(function (k) { return lines[k]; });
      if (tc.cls.timeGen === "autopay" && p.entryType !== "view") {
        var nonw = TS.sum(out.filter(function (l) { return ["PTO", "SICK", "HOL", "BRV", "JURY"].indexOf(l.code) !== -1; }), function (l) { return l.hours; });
        var regH = Math.max(0, tc.cls.autoPayHours - nonw);
        out.unshift({ code: "REG", payroll: "R", name: "Regular (Automatic Pay)", hours: regH, units: 0, rate: p.payRate, amount: regH * p.payRate, flsaWeek: 1, auto: true });
        out.forEach(function (l) { if (["PTO", "SICK", "HOL", "BRV", "JURY"].indexOf(l.code) !== -1) l.amount = l.hours * p.payRate; });
      }
      tc.adjustments.forEach(function (x) {
        var cd = E.code(x.payCode);
        out.push({ code: x.payCode, payroll: cd.payroll, name: cd.name + " (payroll adjustment, " + D.fmt(x.date, "MMM D") + ")", hours: ((x.adj.negative ? -1 : 1) * (x.minutes || 0)) / 60, units: 0, rate: p.payRate, amount: ((x.adj.negative ? -1 : 1) * ((x.minutes || 0) / 60)) * p.payRate * (cd.rateMult || 1), flsaWeek: 1, adjustment: true });
      });
      return out.sort(function (a, b) { return a.payroll < b.payroll ? -1 : a.payroll > b.payroll ? 1 : a.flsaWeek - b.flsaWeek; });
    });
  };
  E.gross = function (empId, pid) { return TS.sum(E.payLines(empId, pid), function (l) { return l.amount; }); };

  /* ---------------- visibility ---------------- */
  E.myUser = function () { return S().users[S().session.userId]; };
  E.visibleEmps = function (uid, role) {
    var s = S();
    var u = s.users[uid];
    if (!u) return [];
    var all = s.people.filter(function (p) { return p.status === "Active"; });
    if (role === "Practitioner" && u.practitioner) return all.map(function (p) { return p.id; });
    if (role === "Manager" && u.isSupervisor) return all.filter(function (p) { return p.id !== uid && u.groups.indexOf(p.sgId) !== -1; }).map(function (p) { return p.id; });
    return [uid];
  };

  /* ---------------- formatting helpers ---------------- */
  E.hm = function (min) { return TS.dur.hm(min || 0); };
  E.dec = function (min) { return TS.dur.dec(min || 0); };
})(typeof window !== "undefined" ? window : globalThis);
