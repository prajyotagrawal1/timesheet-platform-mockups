/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: time off. Accrual and balances, requests, approvals, adjustments, policies.
 * Approved time off flows into timesheets through C.timeOffOn.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var C = CT.calc;
  var A = CT.act;

  function fail(msg, extra) { return Object.assign({ ok: false, error: msg }, extra || {}); }
  function ok(extra) { return Object.assign({ ok: true }, extra || {}); }

  CT.policy = function (id) { return CT.S().toPolicies.filter(function (p) { return p.id === id; })[0] || null; };
  C.policyAssigned = function (pol, uid) {
    if (!pol || !pol.assigned) return false;
    if (pol.assigned.all) return true;
    if (pol.assigned.users.indexOf(uid) !== -1) return true;
    return pol.assigned.groups.some(function (g) { return CT.inGroup(uid, g); });
  };
  C.policiesFor = function (uid) { return CT.S().toPolicies.filter(function (p) { return !p.archived && C.policyAssigned(p, uid); }); };

  /** Cycle that contains the date, "calendar" = Jan 1, "anniversary" = hire date, "custom" = cycleDate MM-DD. */
  C.toCycle = function (pol, uid, date) {
    var y = +date.slice(0, 4);
    var md = pol.cycle === "anniversary" ? (CT.user(uid).hired || "2020-01-01").slice(5) : pol.cycleDate || "01-01";
    var start = y + "-" + md;
    if (start > date) start = (y - 1) + "-" + md;
    var end = D.addDays((+start.slice(0, 4) + 1) + "-" + start.slice(5), -1);
    return { start: start, end: end };
  };
  function monthsBetween(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
  /** Number of days (or hours) a request uses in the policy unit. Skips non working days and holidays. */
  C.toAmount = function (r, uid) {
    var pol = CT.policy(r.policyId);
    var hours = 0;
    D.range(r.from, r.to).forEach(function (d) {
      var wh = C.workHours(r.userId || uid, d);
      if (!wh || CT.holidayOn(d)) return;
      hours += r.allDay ? wh : Math.min(wh, r.hoursPerDay || wh);
    });
    if (!pol) return hours;
    return pol.unit === "days" ? Math.round((hours / (pol.hoursPerDay || 8)) * 100) / 100 : hours;
  };
  /** Balance snapshot as of a date. Unlimited policies return balance null. */
  C.toBalance = function (uid, polId, asOf) {
    return CT.cache.get("bal|" + uid + "|" + polId + "|" + asOf, function () {
      var S = CT.S();
      var pol = CT.policy(polId);
      var u = CT.user(uid);
      var cyc = C.toCycle(pol, uid, asOf);
      var rec = S.toBalances[uid + "|" + polId] || { carryover: 0, adj: [] };
      var out = { policy: pol, unit: pol.unit, cycle: cyc, accrued: 0, carry: 0, adj: 0, used: 0, scheduled: 0, pending: 0, balance: null, available: null, unlimited: !pol.limited };
      var reqs = S.toRequests.filter(function (r) { return r.userId === uid && r.policyId === polId && r.from >= cyc.start && r.from <= cyc.end; });
      reqs.forEach(function (r) {
        var amt = C.toAmount(r, uid);
        if (r.status === "approved") { if (r.from <= asOf) out.used += amt; else out.scheduled += amt; }
        else if (r.status === "pending") out.pending += amt;
      });
      if (!pol.limited) return out;
      var lim = pol.limits;
      var started = u.hired > cyc.start ? u.hired : cyc.start;
      var accrued = 0;
      if (pol.accrualType === "fixed") {
        var f = pol.fixed;
        var months = Math.max(0, monthsBetween(started, asOf) + 1);
        var years = Math.max(0, +asOf.slice(0, 4) - +(u.hired || asOf).slice(0, 4));
        var tenure = pol.tenure.reduce(function (t, x) { return years >= x.afterYears ? t + x.extra : t; }, 0);
        var per = f.amount + tenure;
        var periods = f.every === "monthly" ? months : f.every === "yearly" ? 1 : f.every === "weekly" ? Math.floor((D.diffDays(started, asOf) + 1) / 7) : f.every === "biweekly" ? Math.floor((D.diffDays(started, asOf) + 1) / 14) : months;
        accrued = (f.startAmount || 0) + per * periods;
      } else if (pol.accrualType === "perHour") {
        var wm = 0;
        var clock = CT.clockOf(uid);
        if (clock) {
          var net = 0;
          C.entriesIn(uid, started, asOf).forEach(function (e) { if (e.type === "shift" && e.end) net += C.entryMin(e); });
          wm = net;
        }
        accrued = Math.floor(wm / 60 / pol.perHour.perHours) * pol.perHour.amount;
        if (pol.unit === "days") accrued = Math.round((accrued / (pol.hoursPerDay || 8)) * 100) / 100;
      }
      if (lim.yearlyAccrual != null) accrued = Math.min(accrued, lim.yearlyAccrual);
      out.accrued = Math.round(accrued * 100) / 100;
      out.carry = lim.carryover != null ? Math.min(rec.carryover || 0, lim.carryover) : rec.carryover || 0;
      out.adj = rec.adj.filter(function (a) { return a.date >= cyc.start && a.date <= cyc.end && a.date <= asOf; }).reduce(function (t, a) { return t + a.amount; }, 0);
      var gross = out.carry + out.accrued + out.adj;
      if (lim.maxBalance != null) gross = Math.min(gross, lim.maxBalance);
      out.balance = Math.round((gross - out.used - out.scheduled) * 100) / 100;
      out.available = Math.round((out.balance - out.pending) * 100) / 100;
      return out;
    });
  };
  CT.fmtAmount = function (n, unit) {
    if (n == null) return "Unlimited";
    var v = Math.round(n * 100) / 100;
    return v + (unit === "days" ? (v === 1 ? " day" : " days") : v === 1 ? " hour" : " hours");
  };

  /** Validation shared by employee requests and admin entries. Returns an error string or "". */
  A.timeOffCheck = function (o, actor) {
    var S = CT.S();
    var pol = CT.policy(o.policyId);
    var uid = o.userId;
    if (!pol) return "Choose a time off type.";
    if (!C.policyAssigned(pol, uid)) return CT.userName(uid) + " is not assigned to this policy.";
    if (!o.from || !o.to) return "Choose the dates.";
    if (o.to < o.from) return "The end date can't be before the start date.";
    var isAdmin = actor !== uid && CT.can("timeOffEdit", { actor: actor, target: uid });
    var rs = pol.requestSettings;
    var today = CT.today();
    var days = D.diffDays(o.from, o.to) + 1;
    if (!o.allDay) {
      if (o.from !== o.to) return "Partial-day requests have to be on a single day.";
      if (!(+o.hoursPerDay > 0) || +o.hoursPerDay > 24) return "Enter the number of hours (between 0.5 and 24).";
    }
    var amount = C.toAmount(Object.assign({ userId: uid }, o), uid);
    if (amount <= 0) return "These dates have no working days. Choose days you are scheduled to work.";
    if (!isAdmin) {
      if (o.from < today) return "You can't request time off in the past. Ask an admin to add it.";
      if (rs.noticeDays && D.diffDays(today, o.from) < rs.noticeDays) return (pol.name) + " needs " + CT.plural(rs.noticeDays, "day") + " notice. Choose a start date on or after " + D.fmt(D.addDays(today, rs.noticeDays), "MMM D") + ".";
      if (rs.minDays && pol.unit === "days" && amount < rs.minDays) return "The minimum request is " + rs.minDays + " days.";
      if (rs.maxDays && days > rs.maxDays) return "The maximum request is " + rs.maxDays + " days.";
      if (rs.attachment && !o.attachment) return "Attach a document for this type of request.";
    }
    var overlap = S.toRequests.filter(function (r) { return r.userId === uid && r.id !== o.id && (r.status === "approved" || r.status === "pending") && r.from <= o.to && r.to >= o.from; })[0];
    if (overlap) return "You already have time off requested from " + D.fmt(overlap.from, "MMM D") + " to " + D.fmt(overlap.to, "MMM D") + ".";
    var blocked = D.range(o.from, o.to).filter(function (d) { return C.lockState(uid, d).closed; })[0];
    if (blocked) return "The pay period for " + D.fmt(blocked, "MMM D") + " is closed. Ask a Payroll Manager to reopen it.";
    if (rs.teamLimit && !isAdmin) {
      var group = CT.S().users.filter(function (x) { return x.dept === CT.user(uid).dept && x.id !== uid && !x.archived; }).map(function (x) { return x.id; });
      var hit = D.range(o.from, o.to).filter(function (d) {
        return S.toRequests.filter(function (r) { return group.indexOf(r.userId) !== -1 && (r.status === "approved" || r.status === "pending") && r.from <= d && r.to >= d; }).length >= rs.teamLimit;
      })[0];
      if (hit) return "Too many teammates are already off on " + D.fmt(hit, "ddd MMM D") + " (limit " + rs.teamLimit + "). Choose different dates.";
    }
    if (pol.limited && !isAdmin) {
      var b = C.toBalance(uid, pol.id, o.from);
      var neg = pol.limits.negative || 0;
      if (b.available - amount < -neg) return "Not enough " + pol.name.toLowerCase() + " balance. You have " + CT.fmtAmount(b.available, pol.unit) + " available and this request needs " + CT.fmtAmount(amount, pol.unit) + ".";
    }
    return "";
  };
  A.requestTimeOff = function (o, actorId) {
    var actor = actorId || CT.meId();
    var uid = o.userId || actor;
    var rec = Object.assign({ allDay: true, hoursPerDay: 8, note: "" }, o, { userId: uid });
    if (actor !== uid && !CT.need("timeOffEdit", { actor: actor, target: uid })) return fail("");
    var err = A.timeOffCheck(rec, actor);
    if (err) return fail(err);
    var pol = CT.policy(rec.policyId);
    var admin = actor !== uid;
    var auto = admin || !pol.requestSettings.approval;
    var r = { id: CT.nid("to"), userId: uid, policyId: pol.id, from: rec.from, to: rec.to, allDay: !!rec.allDay, hoursPerDay: +rec.hoursPerDay || 8, note: rec.note || "", status: auto ? "approved" : "pending", createdAt: CT.now(), decidedBy: auto ? actor : null, decidedAt: auto ? CT.now() : null, declineReason: "", attachment: rec.attachment || null };
    CT.mut(function (S) {
      S.toRequests.push(r);
      S.toLog.unshift({ id: CT.nid("tl"), at: CT.now(), by: actor, userId: uid, text: (auto ? "Added " : "Requested ") + pol.name + " " + r.from + (r.to !== r.from ? " to " + r.to : "") });
      if (!auto) CT.notify("timeOffRequest", CT.userName(uid) + " requested " + pol.name.toLowerCase() + " (" + CT.fmtAmount(C.toAmount(r, uid), pol.unit) + ").", { userId: uid, link: "#/timeoff", actor: uid });
      else if (admin) { CT.pushTo(uid, "Time off added", pol.name + " " + D.fmt(r.from, "MMM D") + " was added by " + CT.userName(actor) + ".", "timeOff"); CT.audit("Added time off", CT.userName(uid), pol.name + " " + r.from + " to " + r.to, actor); }
    });
    return ok({ request: r, auto: auto });
  };
  A.decideTimeOff = function (id, approve, o) {
    var opts = o || {};
    var actor = opts.actor || CT.meId();
    var S = CT.S();
    var r = S.toRequests.filter(function (x) { return x.id === id; })[0];
    if (!r) return fail("This request no longer exists.");
    if (!CT.need("timeOffApprove", { actor: actor, target: r.userId })) return fail("");
    if (r.status !== "pending") return fail("This request was already " + r.status + ".");
    var pol = CT.policy(r.policyId);
    if (approve) {
      var blocked = D.range(r.from, r.to).filter(function (d) { return C.lockState(r.userId, d).closed; })[0];
      if (blocked) return fail("The pay period for " + D.fmt(blocked, "MMM D") + " is closed. Reopen it before approving.");
      if (pol.limited && !opts.override) {
        var b = C.toBalance(r.userId, pol.id, r.from);
        var amt = C.toAmount(r, r.userId);
        if (b.balance != null && b.balance + b.pending - amt < -(pol.limits.negative || 0)) return fail("Balance is too low to approve this request (" + CT.fmtAmount(b.balance + b.pending, pol.unit) + " left). Add a balance adjustment first.", { code: "balance" });
      }
    } else if (!String(opts.reason || "").trim()) return fail("Add a reason so the user knows why.", { field: "reason" });
    CT.mut(function (st) {
      var x = st.toRequests.filter(function (q) { return q.id === id; })[0];
      x.status = approve ? "approved" : "declined";
      x.decidedBy = actor;
      x.decidedAt = CT.now();
      x.declineReason = approve ? "" : opts.reason.trim();
      st.toLog.unshift({ id: CT.nid("tl"), at: CT.now(), by: actor, userId: x.userId, text: (approve ? "Approved " : "Declined ") + pol.name + " " + x.from });
      CT.pushTo(x.userId, "Time off " + (approve ? "approved" : "declined"), pol.name + " " + D.fmt(x.from, "MMM D") + (x.to !== x.from ? " to " + D.fmt(x.to, "MMM D") : "") + (approve ? " was approved." : " was declined: " + x.declineReason), "timeOff");
      CT.audit((approve ? "Approved" : "Declined") + " time off", CT.userName(x.userId), pol.name + " " + x.from + " to " + x.to, actor);
    });
    return ok();
  };
  A.cancelTimeOff = function (id, actorId) {
    var actor = actorId || CT.meId();
    var r = CT.S().toRequests.filter(function (x) { return x.id === id; })[0];
    if (!r) return fail("This request no longer exists.");
    var own = r.userId === actor;
    if (own && r.status !== "pending") return fail("Only pending requests can be cancelled. Ask an admin to remove approved time off.");
    if (!own && !CT.need("timeOffEdit", { actor: actor, target: r.userId })) return fail("");
    if (!own && D.range(r.from, r.to).some(function (d) { return C.lockState(r.userId, d).closed; })) return fail("This time off is in a closed pay period.");
    CT.mut(function (S) {
      var x = S.toRequests.filter(function (q) { return q.id === id; })[0];
      x.status = own ? "cancelled" : "removed";
      S.toLog.unshift({ id: CT.nid("tl"), at: CT.now(), by: actor, userId: x.userId, text: (own ? "Cancelled " : "Removed ") + CT.policy(x.policyId).name + " " + x.from });
      if (!own) { CT.pushTo(x.userId, "Time off removed", "Your time off on " + D.fmt(x.from, "MMM D") + " was removed by " + CT.userName(actor) + ".", "timeOff"); CT.audit("Removed time off", CT.userName(x.userId), x.from + " to " + x.to, actor); }
    });
    return ok();
  };
  A.adjustBalance = function (uid, polId, amount, note, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("timeOffEdit", { actor: actor, target: uid })) return fail("");
    var n = +amount;
    if (!isFinite(n) || n === 0) return fail("Enter an amount other than zero (use a minus sign to remove).", { field: "amount" });
    if (!String(note || "").trim()) return fail("Add a note for the history.", { field: "note" });
    CT.mut(function (S) {
      var k = uid + "|" + polId;
      S.toBalances[k] = S.toBalances[k] || { carryover: 0, adj: [] };
      S.toBalances[k].adj.push({ date: CT.today(), amount: n, by: actor, note: note.trim() });
      S.toLog.unshift({ id: CT.nid("tl"), at: CT.now(), by: actor, userId: uid, text: "Balance adjusted by " + n + " (" + note.trim() + ")" });
      CT.audit("Adjusted time off balance", CT.userName(uid), CT.policy(polId).name + " " + (n > 0 ? "+" : "") + n + ". " + note.trim(), actor);
    });
    return ok();
  };
  A.savePolicy = function (id, v, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("policies", { actor: actor })) return fail("");
    if (!String(v.name || "").trim()) return fail("Give the policy a name.", { field: "name" });
    var S = CT.S();
    if (S.toPolicies.some(function (p) { return p.id !== id && p.name.toLowerCase() === v.name.trim().toLowerCase(); })) return fail("A policy with this name already exists.", { field: "name" });
    if (v.limited && !(+v.yearly >= 0)) return fail("Enter the yearly accrual (0 or more).", { field: "yearly" });
    CT.mut(function (st) {
      var p = id ? st.toPolicies.filter(function (x) { return x.id === id; })[0] : null;
      var isNew = !p;
      if (isNew) {
        p = { id: CT.nid("pol"), name: "", paid: true, unit: "days", limited: true, cycle: "calendar", cycleDate: "01-01", accrualType: "fixed", fixed: { amount: 1, every: "monthly", startAmount: 0 }, perHour: { perHours: 30, amount: 1 }, tenure: [], limits: { yearlyAccrual: null, carryover: 0, negative: 0, maxBalance: null, maxYearlyUse: null }, requestSettings: { approval: true, noticeDays: 0, minDays: 0, maxDays: 0, waitingDays: 0, attachment: false, teamLimit: 0 }, hoursPerDay: 8, assigned: { all: true, groups: [], users: [] }, color: "#2D6CF6" };
        st.toPolicies.push(p);
      }
      p.name = v.name.trim();
      p.paid = !!v.paid;
      p.unit = v.unit || p.unit;
      p.limited = !!v.limited;
      if (v.accrualType) p.accrualType = v.accrualType;
      if (v.amount != null && v.amount !== "") p.fixed.amount = +v.amount;
      if (v.every) p.fixed.every = v.every;
      if (v.perHours != null && v.perHours !== "") p.perHour.perHours = +v.perHours;
      if (v.yearly != null && v.yearly !== "") p.limits.yearlyAccrual = +v.yearly; else if (v.limited) p.limits.yearlyAccrual = null;
      if (v.carryover != null && v.carryover !== "") p.limits.carryover = +v.carryover;
      if (v.negative != null && v.negative !== "") p.limits.negative = +v.negative;
      if (v.approval != null) p.requestSettings.approval = !!v.approval;
      if (v.noticeDays != null && v.noticeDays !== "") p.requestSettings.noticeDays = +v.noticeDays;
      if (v.teamLimit != null && v.teamLimit !== "") p.requestSettings.teamLimit = +v.teamLimit;
      if (v.cycle) p.cycle = v.cycle;
      if (isNew) st.users.forEach(function (u) { st.toBalances[u.id + "|" + p.id] = { carryover: 0, adj: [] }; });
      CT.audit((isNew ? "Created" : "Edited") + " time off policy", p.name, "", actor);
    });
    return ok();
  };
  A.archivePolicy = function (id, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("policies", { actor: actor })) return fail("");
    var pend = CT.S().toRequests.filter(function (r) { return r.policyId === id && r.status === "pending"; }).length;
    if (pend) return fail("Resolve the " + CT.plural(pend, "pending request") + " for this policy before archiving it.");
    CT.mut(function (S) { var p = S.toPolicies.filter(function (x) { return x.id === id; })[0]; p.archived = !p.archived; CT.audit((p.archived ? "Archived" : "Restored") + " time off policy", p.name, "", actor); });
    return ok();
  };
  A.assignPolicy = function (id, assigned, actorId) {
    var actor = actorId || CT.meId();
    if (!CT.need("policies", { actor: actor })) return fail("");
    CT.mut(function (S) { var p = S.toPolicies.filter(function (x) { return x.id === id; })[0]; p.assigned = assigned; CT.audit("Changed policy assignment", p.name, assigned.all ? "All users" : assigned.groups.length + " groups, " + assigned.users.length + " users", actor); });
    return ok();
  };
})();
