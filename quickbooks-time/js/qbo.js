/* QuickBooks Time mock-up: QuickBooks Online sync — export approved time, unlock, import, sync log. */
(function () {
  "use strict";
  var D = TS.d, C = QB.calc, Q = (QB.qbo = QB.qbo || {});

  function actorId(a) { return a && a.id ? a.id : QB.meId(); }

  Q.payrollMap = function (u) {
    var s = QB.st(), m = s.qbo.mapping.employees[u.id];
    if (!m) return null;
    return m;
  };

  Q.eligible = function (from, to, uid) {
    var list = [], s = QB.st();
    QB.ts.all().forEach(function (t) {
      if (uid && t.userId !== uid) return;
      if ((s.qbo.excluded || []).indexOf(t.userId) !== -1) return;
      if (t.date < from || t.date > to) return;
      if (t.exported || t.invoiceId) return;
      if (QB.ts.isBreak(t)) return;
      if (t.type === "regular" && !t.end) return;
      if (QB.ts.status(t) !== "Approved") return;
      list.push(t);
    });
    return list;
  };

  Q.exportApproved = function (actor, opts) {
    var o = opts || {};
    var s = QB.st();
    if (!s.qbo.connected) return { ok: false, error: "Connect to QuickBooks Online before you export time." };
    var u = QB.user(actorId(actor));
    if (!QB.isAdmin(u) && !QB.isPayroll(u)) return { ok: false, error: "Only administrators and payroll managers can export time." };
    var today = TS.clock.today();
    var from = o.from || s.qbo.prefs.exportFrom || D.addDays(today, -14);
    var to = o.to || today;
    if (to > today) return { ok: false, error: "You can't export time through a future date." };
    if (s.qbo.closingDate && to <= s.qbo.closingDate) return { ok: false, error: "QuickBooks Online's closing date is " + QB.fmt.date(s.qbo.closingDate) + ". Choose a later end date or change the closing date in QuickBooks." };
    var list = Q.eligible(from, to);
    if (!list.length) return { ok: false, error: "There is no approved, unexported time for " + QB.fmt.range(from, to) + "." };
    var errors = [], exported = 0, batchId = "xb" + (s.exportBatches.length + 1);
    var at = QB.nowMin();
    QB.mut(function (st) {
      list.forEach(function (t) {
        var emp = Q.payrollMap(QB.user(t.userId));
        if (!emp || !emp.qboId) {
          errors.push({ tsId: t.id, user: t.userId, msg: "No QuickBooks employee mapping for " + QB.userName(t.userId) });
          return;
        }
        if (t.date <= st.qbo.closingDate) {
          errors.push({ tsId: t.id, user: t.userId, msg: "Date " + QB.fmt.date(t.date) + " is on or before the closing date" });
          return;
        }
        t.exported = { batch: batchId, at: at, to: "QuickBooks Online" };
        var mins = C.tsMinutes(t);
        var hrs = mins / 60;
        var kind = "regular";
        if (QB.ts.isPto(t)) kind = "pto";
        else {
          var day = C.hours(t.userId, t.date, t.date).days[t.date];
          var dlist = day && day.list ? day.list : [];
          if (day && day.dt && dlist.length && t === dlist[dlist.length - 1]) kind = "dt";
          else if (day && day.ot) kind = "ot";
        }
        st.qbo.timeActivities.push({ id: "ta" + t.id + "_" + batchId, tsId: t.id, date: t.date, user: t.userId, jobcodeId: t.jobcodeId, hours: hrs, kind: kind });
        exported += 1;
      });
      st.exportBatches.push({ id: batchId, at: at, by: u.id, target: "QuickBooks Online", kind: st.qbo.prefs.exportAs === "payroll" ? "Payroll Totals" : "Time Activities", from: from, to: to, count: exported, status: errors.length ? "Completed with errors" : "Completed", errors: errors.length });
      st.qbo.lastSync = at;
      st.qbo.syncLog.unshift({ id: "sl" + st.qbo.syncLog.length + "_e", at: at, dir: "Export", level: errors.length ? "warn" : "success", msg: "Exported " + exported + " timesheet" + (exported === 1 ? "" : "s") + " to QuickBooks Online." + (errors.length ? " " + errors.length + " could not be exported." : ""), fix: errors.length ? "mapping" : null, resolved: false });
      QB.sysLog("Exported approved time", exported + " timesheets to QuickBooks Online, " + QB.fmt.range(from, to), u.id);
    });
    if (!exported) return { ok: false, error: "Nothing was exported. Fix employee mapping or closing-date errors first.", errors: errors };
    QB.notify({ to: QB.admins().concat(QB.st().users.filter(function (x) { return QB.isPayroll(x); }).map(function (x) { return x.id; })), kind: "export", title: "Time exported to QuickBooks Online", body: exported + " timesheet" + (exported === 1 ? "" : "s") + " for " + QB.fmt.range(from, to) + ".", route: "/integrations/qbo" });
    return { ok: true, count: exported, batch: batchId, errors: errors };
  };

  Q.unlockExported = function (actor, opts) {
    var o = opts || {};
    var u = QB.user(actorId(actor));
    if (!QB.isAdmin(u) && !QB.isPayroll(u)) return { ok: false, error: "Only administrators and payroll managers can unlock exported time." };
    var s = QB.st(), cutoff = D.addDays(TS.clock.today(), -90);
    var list = QB.ts.all().filter(function (t) {
      if (!t.exported) return false;
      if (o.userId && t.userId !== o.userId) return false;
      if (o.from && t.date < o.from) return false;
      if (o.to && t.date > o.to) return false;
      return t.exported.at >= cutoff + "T00:00" || t.date >= cutoff;
    });
    if (!list.length) return { ok: false, error: "No exported timesheets match. Unlock is available for exports from the last 90 days." };
    QB.mut(function () {
      list.forEach(function (t) {
        var b = t.exported.batch;
        delete t.exported;
        s.qbo.timeActivities = s.qbo.timeActivities.filter(function (a) { return a.tsId !== t.id; });
        QB.ts.log(t.id, "Export unlocked", "Unlocked from batch " + b, "Website", u.id);
      });
      s.qbo.syncLog.unshift({ id: "sl" + s.qbo.syncLog.length + "_u", at: QB.nowMin(), dir: "Export", level: "success", msg: "Unlocked " + list.length + " exported timesheet" + (list.length === 1 ? "" : "s") + ".", fix: null, resolved: true });
      QB.sysLog("Unlock exported time", list.length + " timesheets unlocked", u.id);
    });
    return { ok: true, count: list.length };
  };

  Q.importNow = function (actor) {
    var u = QB.user(actorId(actor));
    if (!QB.isAdmin(u) && !QB.isPayroll(u)) return { ok: false, error: "You don't have permission to import from QuickBooks Online." };
    if (!QB.st().qbo.connected) return { ok: false, error: "Connect to QuickBooks Online first." };
    QB.mut(function (st) {
      st.qbo.lastSync = QB.nowMin();
      st.qbo.syncLog.unshift({ id: "sl" + st.qbo.syncLog.length + "_i", at: QB.nowMin(), dir: "Import", level: "success", msg: "Imported 0 new customers, 0 service items and 0 classes (no changes).", fix: null, resolved: true });
    });
    return { ok: true };
  };

  Q.resolveLog = function (id) {
    QB.mut(function (s) { var l = TS.byId(s.qbo.syncLog, id); if (l) l.resolved = true; });
    return { ok: true };
  };

  Q.excludeUser = function (uid) {
    QB.mut(function (s) {
      s.qbo.excluded = s.qbo.excluded || [];
      if (s.qbo.excluded.indexOf(uid) === -1) s.qbo.excluded.push(uid);
      if (s.qbo.mapping.employees[uid]) s.qbo.mapping.employees[uid].excluded = true;
    });
    return { ok: true };
  };

  Q.autoRun = function () {
    var s = QB.st();
    if (!s.qbo.connected || !s.qbo.autoExport) return false;
    var pp = QB.period.prev(QB.period.of(TS.clock.today()));
    if (Q.eligible(pp.from, pp.to).length < 1) return false;
    var key = "auto|" + pp.from + "|" + pp.to;
    if (s.qbo.autoKey === key) return false;
    var r = Q.exportApproved({ id: "u1" }, { from: pp.from, to: pp.to });
    if (r.ok) { QB.mut(function (st) { st.qbo.autoKey = key; }); return true; }
    return false;
  };

  Q.connect = function (actor) {
    var u = QB.user(actorId(actor));
    if (!QB.isAdmin(u)) return { ok: false, error: "Only administrators can connect QuickBooks Online." };
    QB.mut(function (st) {
      st.qbo.connected = true;
      st.qbo.connectedAt = QB.nowMin();
      st.qbo.connectedBy = u.id;
      st.addons.qbo = true;
      st.qbo.syncLog.unshift({ id: "sl" + st.qbo.syncLog.length + "_c", at: QB.nowMin(), dir: "Connect", level: "success", msg: "Connected to " + st.qbo.company + " (realm " + st.qbo.realm + ").", fix: null, resolved: true });
      QB.sysLog("QuickBooks Online connected", st.qbo.company, u.id);
    });
    return { ok: true };
  };

  Q.disconnect = function (actor) {
    var u = QB.user(actorId(actor));
    if (!QB.isAdmin(u)) return { ok: false, error: "Only administrators can disconnect." };
    QB.mut(function (st) {
      st.qbo.connected = false;
      st.qbo.autoExport = false;
      QB.sysLog("QuickBooks Online disconnected", "", u.id);
    });
    return { ok: true };
  };
})();