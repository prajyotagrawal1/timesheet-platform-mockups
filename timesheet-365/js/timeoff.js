/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: Time Off Manager 365 logic (balances, accrual, requests, approvals, comp off, company leaves).
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const TO = (T.TO = {});

  TO.PARTIAL = ["Full", "First half", "Second half", "Quarter", "Hours"];
  TO.type = (id) => T.byId(T.s().timeoff.types, id);
  TO.fraction = (req, date) => {
    const tgt = T.C.dailyTarget(date) || 480;
    if (req.partial === "First half" || req.partial === "Second half") return 0.5;
    if (req.partial === "Quarter") return 0.25;
    if (req.partial === "Hours") return Math.min(1, ((req.hours || 0) * 60) / tgt);
    return 1;
  };
  /** Working days a request covers: [{date, fraction}]. Weekends and holidays are excluded unless the type includes them. */
  TO.dayList = (req) => {
    const ty = TO.type(req.typeId) || {};
    const out = [];
    D.range(req.from, req.to).forEach((d) => {
      if (!ty.includeWeekends && (!T.C.isTrackDay(d) || T.C.holiday(req.userId, d))) return;
      out.push({ date: d, fraction: TO.fraction(req, d) });
    });
    return out;
  };
  TO.days = (req) => TO.dayList(req).reduce((a, x) => a + x.fraction, 0);
  TO.fmtDays = (n) => (Math.round(n * 100) / 100).toString();

  TO.balance = (uid, typeId, asOf) => {
    const S = T.s();
    const ty = TO.type(typeId);
    const date = asOf || T.today();
    const yr = date.slice(0, 4);
    const month = D.parts(date).mo;
    const accrued = !ty ? 0 : ty.accrual === "monthly" ? Math.round(((ty.entitlement * month) / 12) * 100) / 100 : ty.entitlement;
    const earned = ty && ty.earned ? S.timeoff.compOff.filter((c) => c.userId === uid && c.status === "Approved").reduce((a, c) => a + c.days, 0) : 0;
    const reqs = S.timeoff.requests.filter((r) => r.userId === uid && r.typeId === typeId && r.from.slice(0, 4) === yr);
    const taken = reqs.filter((r) => r.status === "Approved").reduce((a, r) => a + TO.days(r), 0);
    const pending = reqs.filter((r) => r.status === "Pending").reduce((a, r) => a + TO.days(r), 0);
    const carry = (S.timeoff.carry[uid] && S.timeoff.carry[uid][typeId]) || 0;
    const entitlement = ty ? (ty.earned ? earned : ty.entitlement) : 0;
    const available = (ty && ty.earned ? earned : accrued) + carry - taken - pending;
    return { entitlement, accrued: ty && ty.earned ? earned : accrued, carry, taken, pending, available: Math.round(available * 100) / 100 };
  };

  TO.approvers = (uid, ty, days) => {
    const m = T.managerOf(uid);
    const levels = [];
    const admins = T.activeUsers().filter((u) => u.role === "Admin" && u.id !== uid).map((u) => u.id);
    levels.push({ approvers: m ? [m.id] : admins.slice(0, 1), decisions: [], status: "Pending" });
    if (ty.secondary === "hr" && days > (ty.secondaryAfter || 0)) levels.push({ approvers: admins.slice(0, 1), decisions: [], status: "Waiting" });
    else if (ty.secondary === "manager2" && m && m.managerId && days > (ty.secondaryAfter || 0)) levels.push({ approvers: [m.managerId], decisions: [], status: "Waiting" });
    return levels;
  };
  TO.validate = (o) => {
    const S = T.s();
    const ty = TO.type(o.typeId);
    const errs = {};
    if (!ty) errs.typeId = "Select a leave type.";
    if (!o.from) errs.from = "Select the first day.";
    if (!o.to) errs.to = "Select the last day.";
    if (o.from && o.to && o.to < o.from) errs.to = "The last day cannot be before the first day.";
    if (!String(o.reason || "").trim()) errs.reason = "Enter a reason.";
    if (Object.keys(errs).length) return errs;
    const probe = { userId: o.userId, typeId: o.typeId, from: o.from, to: o.to, partial: o.from === o.to ? o.partial : "Full", hours: o.hours };
    if (probe.partial === "Hours" && !(o.hours > 0 && o.hours <= 24)) return { hours: "Enter the hours of leave (for example 2.5)." };
    const days = TO.days(probe);
    if (!days) return { from: "The selected dates are all weekends or holidays, so no leave is needed." };
    if (!ty.allowBackdate && o.from < T.today() && !o.onBehalf) return { from: "Back-dated leave is not allowed for " + ty.name + "." };
    if (ty.noticeDays && D.diffDays(T.today(), o.from) < ty.noticeDays && !o.onBehalf) return { from: ty.name + " needs " + ty.noticeDays + " days notice." };
    const clash = S.timeoff.requests.find((r) => r.userId === o.userId && r.id !== o.id && (r.status === "Approved" || r.status === "Pending") && r.from <= o.to && o.from <= r.to && TO.dayList(r).some((x) => TO.dayList(probe).some((y) => y.date === x.date)));
    if (clash) return { from: "You already have " + clash.status.toLowerCase() + " leave on " + T.fd(clash.from) + (clash.to !== clash.from ? " to " + T.fd(clash.to) : "") + "." };
    if (ty.deductable && !ty.allowNegative) {
      const b = TO.balance(o.userId, o.typeId, o.from);
      if (days > b.available + 1e-9) return { typeId: "Not enough " + ty.name + " balance: " + TO.fmtDays(b.available) + " day(s) available, " + TO.fmtDays(days) + " requested." };
    }
    return null;
  };
  /** Create a request. o: {userId,typeId,from,to,partial,hours,reason,attachments,draft,by,onBehalf} */
  TO.apply = (o) => {
    const S = T.s();
    if (!o.draft) {
      const errs = TO.validate(o);
      if (errs) return { ok: false, errors: errs };
    }
    const ty = TO.type(o.typeId);
    const at = o.at || T.now();
    const req = { id: o.id || T.id("lv"), userId: o.userId, typeId: o.typeId, from: o.from, to: o.to, partial: o.from === o.to ? o.partial || "Full" : "Full", hours: o.hours || null, reason: o.reason || "", attachments: o.attachments || [], status: o.draft ? "Draft" : "Pending", createdAt: at, createdBy: o.by || o.userId, levels: [], current: 0, history: [] };
    req.history.push({ at, by: req.createdBy, action: o.draft ? "Saved as draft" : "Applied" + (o.onBehalf ? " on behalf of " + T.uname(o.userId) : "") });
    if (!o.draft) {
      req.levels = TO.approvers(o.userId, ty, TO.days(req));
      TO.notifyApprover(req, at);
    }
    S.timeoff.requests.unshift(req);
    T.save();
    return { ok: true, req };
  };
  TO.notifyApprover = (req, at) => {
    const l = req.levels[req.current];
    if (!l) return;
    T.notify({ key: null, to: l.approvers, subject: "Leave request from " + T.uname(req.userId) + ": " + (TO.type(req.typeId) || {}).name, body: T.uname(req.userId) + " requested " + TO.fmtDays(TO.days(req)) + " day(s) of " + (TO.type(req.typeId) || {}).name + " from " + T.fd(req.from) + " to " + T.fd(req.to) + ". Reason: " + req.reason, templateName: "Leave Request", channel: "Email", at, action: "leave" });
  };
  TO.submitDraft = (id, by) => {
    const req = T.byId(T.s().timeoff.requests, id);
    if (!req || req.status !== "Draft") return { ok: false, errors: { typeId: "Only drafts can be submitted." } };
    const errs = TO.validate(Object.assign({}, req, { id: req.id }));
    if (errs) return { ok: false, errors: errs };
    req.status = "Pending";
    req.levels = TO.approvers(req.userId, TO.type(req.typeId), TO.days(req));
    req.current = 0;
    req.history.push({ at: T.now(), by, action: "Submitted" });
    TO.notifyApprover(req);
    T.save();
    return { ok: true, req };
  };
  TO.eligible = (req, actor) => {
    if (req.status !== "Pending") return false;
    const l = req.levels[req.current];
    if (!l || actor === req.userId) return false;
    if (T.P.role(actor) === "Admin") return true;
    if (l.approvers.includes(actor)) return true;
    return l.approvers.some((a) => T.A.delegateesOf(a).some((d) => d.delegateeId === actor));
  };
  TO.decide = (id, actor, action, comment, at) => {
    const req = T.byId(T.s().timeoff.requests, id);
    if (!req || !TO.eligible(req, actor)) return { ok: false, error: "You cannot act on this request." };
    if (action === "Rejected" && !String(comment || "").trim()) return { ok: false, error: "A comment is required when rejecting leave." };
    const a = at || T.now();
    const l = req.levels[req.current];
    l.decisions.push({ by: actor, action, comment: comment || "", at: a });
    req.history.push({ at: a, by: actor, action, detail: comment || "" });
    if (action === "Rejected") {
      req.status = "Rejected";
      l.status = "Rejected";
    } else {
      l.status = "Approved";
      if (req.current + 1 < req.levels.length) {
        req.current += 1;
        req.levels[req.current].status = "Pending";
        TO.notifyApprover(req, a);
      } else req.status = "Approved";
    }
    if (req.status !== "Pending")
      T.notify({ key: null, to: [req.userId], subject: "Leave " + req.status.toLowerCase() + ": " + (TO.type(req.typeId) || {}).name + " " + T.fd(req.from), body: "Your leave request was " + req.status.toLowerCase() + " by " + T.uname(actor) + (comment ? ". Comment: " + comment : "."), templateName: "Leave Request " + req.status, channel: "Both", at: a });
    T.save();
    return { ok: true, req };
  };
  TO.cancel = (id, by) => {
    const req = T.byId(T.s().timeoff.requests, id);
    if (!req) return { ok: false, error: "Request not found." };
    if (req.userId !== by && T.P.role(by) !== "Admin") return { ok: false, error: "Only the requester or an administrator can cancel leave." };
    if (req.status === "Approved" && req.from <= T.today()) return { ok: false, error: "Leave that has already started cannot be cancelled." };
    if (!["Draft", "Pending", "Approved"].includes(req.status)) return { ok: false, error: "This request cannot be cancelled." };
    req.status = "Cancelled";
    req.history.push({ at: T.now(), by, action: "Cancelled" });
    T.save();
    return { ok: true };
  };
  TO.pendingFor = (actor) => T.s().timeoff.requests.filter((r) => TO.eligible(r, actor));
  TO.myApprovals = (actor, asMgr) => {
    const as = asMgr || actor;
    return T.s().timeoff.requests.filter((r) => r.levels.some((l) => l.approvers.includes(as) || l.decisions.some((d) => d.by === actor)) || (T.P.role(actor) === "Admin" && r.status !== "Draft"));
  };

  /* ---------- comp off ---------- */
  TO.compOffRequest = (o) => {
    const S = T.s();
    if (!(o.date && o.hours > 0)) return { ok: false, error: "Enter the date you worked and the hours." };
    if (o.date > T.today()) return { ok: false, error: "The worked date cannot be in the future." };
    const m = T.managerOf(o.userId);
    const rec = { id: T.id("co"), userId: o.userId, workedDate: o.date, hours: o.hours, days: Math.round((o.hours / 8) * 100) / 100, reason: o.reason || "", status: "Pending", approverId: m ? m.id : "u10", createdAt: T.now(), decisions: [] };
    S.timeoff.compOff.unshift(rec);
    T.notify({ key: null, to: [rec.approverId], subject: "Comp off request from " + T.uname(o.userId), body: T.uname(o.userId) + " worked " + o.hours + "h on " + T.fd(o.date) + " and asks for " + rec.days + " day(s) comp off.", templateName: "Comp Off", channel: "Email", action: "leave" });
    T.save();
    return { ok: true, rec };
  };
  TO.compOffDecide = (id, actor, action, comment) => {
    const rec = T.byId(T.s().timeoff.compOff, id);
    if (!rec || rec.status !== "Pending") return { ok: false, error: "Request not found." };
    if (actor === rec.userId || !(rec.approverId === actor || T.P.role(actor) === "Admin")) return { ok: false, error: "You cannot act on this comp off request." };
    if (action === "Rejected" && !String(comment || "").trim()) return { ok: false, error: "A comment is required when rejecting." };
    rec.status = action;
    rec.decisions.push({ by: actor, action, comment: comment || "", at: T.now() });
    T.save();
    return { ok: true };
  };

  /* ---------- company leaves and holidays (HR Actions) ---------- */
  TO.addCompanyLeave = (o) => {
    const S = T.s();
    if (!o.name || !o.from || !o.to || o.to < o.from) return { ok: false, error: "Enter a name and a valid date range." };
    S.timeoff.companyLeaves.push({ id: T.id("cl"), name: o.name, from: o.from, to: o.to, createdBy: T.session.uid });
    T.audit("Company leave added", "Time Off", o.name + " " + o.from + " to " + o.to);
    T.save();
    return { ok: true };
  };
  TO.addHoliday = (o) => {
    if (!o.name || !o.date) return { ok: false, error: "Enter a name and a date." };
    T.s().timeoff.publicHolidays.push({ id: T.id("ph"), locId: o.locId || "all", date: o.date, name: o.name });
    T.save();
    return { ok: true };
  };
})();
