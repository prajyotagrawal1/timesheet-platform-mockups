/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: scheduling, setup maintenance, and the pay period close / payroll hand-off actions. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var fail = A.fail;
  var ok = A.ok;
  var mut = A.mut;
  function S() { return ADP.st(); }
  function now() { return TS.clock.isoMin(); }
  function nid(p) { return A.nid(p); }
  function practitioners() { var s = S(); return Object.keys(s.users).filter(function (u) { return s.users[u].practitioner; }); }

  /* ======================= scheduling ======================= */
  function overlapTime(a, b) { return E.shiftBounds(a).start < E.shiftBounds(b).end && E.shiftBounds(b).start < E.shiftBounds(a).end; }
  A.availabilityWarn = function (empId, sh) {
    var p = E.person(empId);
    var w = [];
    (p.availability || []).forEach(function (av) {
      if (av.dow !== D.dow(sh.date)) return;
      if (!av.available) { w.push(p.name + " is unavailable on " + D.dayName(sh.date) + "s."); return; }
      if (D.hm(sh.start) < D.hm(av.from) || D.hm(sh.end) > D.hm(av.to)) w.push(p.name + " is only available " + D.fmtTime(av.from) + " - " + D.fmtTime(av.to) + " on " + D.dayName(sh.date) + "s.");
    });
    return w;
  };
  function predictiveTag(st, old, nw, change, employeeInitiated) {
    var pr = st.predictive;
    if (!pr.enabled || !old || !old.published || employeeInitiated) return null;
    if (pr.criteria.indexOf(change) === -1) return null;
    var date = old.date;
    var daysAhead = D.diffDays(TS.clock.today(), date);
    if (daysAhead >= pr.noticeDays || daysAhead < 0) return null;
    var per = E.periodOf(date);
    if (per && per.status === "Closed") return null;
    var tag = { id: nid("pt"), empId: old.empId, shiftId: old.id, date: date, change: change, createdAt: now(), by: st.session.userId, hours: pr.bonusKind === "Fixed" ? pr.bonusHours : Math.round((pr.bonusPct / 100) * (E.shiftMin(old) / 60) * 100) / 100, status: "Active" };
    st.predictiveTags.push(tag);
    return tag;
  }
  A.saveShift = function (sh, o) {
    o = o || {};
    var s = S();
    if (!A.can("schedule.manage") || (sh.empId && !A.canSeeEmp(sh.empId) && A.role() !== "Practitioner")) return fail("You do not have permission to change this schedule.");
    var st = TS.dur.parseTime(sh.start);
    var en = TS.dur.parseTime(sh.end);
    if (!sh.date) return fail("Choose a date.");
    if (!st || !en) return fail("Enter valid start and end times.");
    if (st === en) return fail("The shift end must be different from the start.");
    var rec = Object.assign({}, sh, { start: st, end: en });
    var cur = sh.id ? TS.byId(s.shifts, sh.id) : null;
    if (rec.empId) {
      var clash = s.shifts.filter(function (x) { return x.empId === rec.empId && x.date === rec.date && x.id !== rec.id && overlapTime(x, rec); })[0];
      if (clash) return fail(E.name(rec.empId) + " already has a shift that overlaps (" + D.fmtTime(clash.start) + " - " + D.fmtTime(clash.end) + ").");
    }
    var warns = rec.empId ? A.availabilityWarn(rec.empId, rec) : [];
    var change = null;
    if (cur && cur.published) {
      if (cur.date !== rec.date || cur.start !== rec.start) change = "Shift Moved";
      else if (E.shiftBounds(rec).end > E.shiftBounds(cur).end) change = "Shift Extended";
      else if (E.shiftBounds(rec).end < E.shiftBounds(cur).end) change = "Shift Shortened";
    }
    var tag = null;
    mut(function (stt) {
      if (cur) {
        var x = TS.byId(stt.shifts, cur.id);
        if (change) tag = predictiveTag(stt, x, rec, change, o.employeeInitiated);
        Object.assign(x, { empId: rec.empId || null, date: rec.date, start: rec.start, end: rec.end, dept: rec.dept, job: rec.job, loc: rec.loc, breakMin: parseInt(rec.breakMin, 10) || 0, breakPaid: !!rec.breakPaid, note: rec.note || "", templateId: rec.templateId || x.templateId });
        if (x.published && !change && cur.empId !== rec.empId && rec.empId) notifyShift(stt, rec.empId, "A shift was assigned to you", rec);
      } else {
        var ns = { id: nid("sh"), empId: rec.empId || null, date: rec.date, start: rec.start, end: rec.end, templateId: rec.templateId || "", dept: rec.dept || "", job: rec.job || "", loc: rec.loc || "", published: false, tags: [], breakMin: parseInt(rec.breakMin, 10) || 0, breakPaid: !!rec.breakPaid, note: rec.note || "", color: rec.color || "#2f6fb0", initiatedBy: null };
        stt.shifts.push(ns);
        if (rec.published) { ns.published = true; tag = predictiveTag(stt, Object.assign({}, ns), ns, "Shift Added", o.employeeInitiated); }
      }
      if (tag) { var affected = tag.empId; A.notify([affected], "Schedule", "Your schedule changed with short notice", D.fmt(tag.date, "ddd MMM D") + ": " + tag.change + ". Predictive scheduling premium may apply.", "/time/schedule"); }
    });
    return ok({ warnings: warns, tag: tag, message: "Shift saved." + (tag ? " Predictive scheduling tag created (" + tag.change + ")." : "") });
  };
  function notifyShift(st, empId, title, sh) { A.notify([empId], "Schedule", title, D.fmt(sh.date, "ddd MMM D") + " " + D.fmtTime(sh.start) + " - " + D.fmtTime(sh.end), "/time/schedule"); }
  A.deleteShift = function (id) {
    var s = S();
    var x = TS.byId(s.shifts, id);
    if (!x) return fail("Shift not found.");
    if (!A.can("schedule.manage") || (x.empId && !A.canSeeEmp(x.empId))) return fail("You do not have permission to change this schedule.");
    var tag = null;
    mut(function (st) {
      var cur = TS.byId(st.shifts, id);
      if (cur.published) tag = predictiveTag(st, cur, null, "Shift Deleted", false);
      st.shifts = st.shifts.filter(function (q) { return q.id !== id; });
    });
    return ok({ message: "Shift deleted." + (tag ? " Predictive scheduling tag created." : "") });
  };
  A.publishSchedule = function (from, to, empIds) {
    var s = S();
    if (!A.can("schedule.manage")) return fail("You do not have permission to publish schedules.");
    var n = 0;
    var targets = {};
    mut(function (st) {
      st.shifts.forEach(function (x) {
        if (x.published || x.date < from || x.date > to) return;
        if (x.empId && empIds && empIds.indexOf(x.empId) === -1) return;
        if (x.empId && !A.canSeeEmp(x.empId) && A.role() !== "Practitioner") return;
        x.published = true; n += 1;
        if (x.empId) targets[x.empId] = (targets[x.empId] || 0) + 1;
      });
      Object.keys(targets).forEach(function (id) { A.notify([id], "Schedule", "Your schedule was published", targets[id] + " shift" + (targets[id] > 1 ? "s" : "") + " between " + D.fmt(from, "MMM D") + " and " + D.fmt(to, "MMM D") + ".", "/time/schedule"); });
    });
    return n ? ok({ n: n, message: "Published " + n + " shift" + (n > 1 ? "s" : "") + "." }) : fail("There are no unpublished shifts in that range.");
  };
  /** Simulated import from an external WFM schedule feed (predictive tags when flagged). */
  A.importScheduleFeed = function (from, to) {
    var s = S();
    if (!A.can("schedule.manage")) return fail("You do not have permission to import schedules.");
    from = from || D.weekStart(TS.clock.today(), 0);
    to = to || D.addDays(from, 13);
    var feed = s.scheduleFeedStub || [];
    if (!feed.length) return fail("No schedule feed records are configured in the mock-up.");
    var n = 0;
    var tags = 0;
    mut(function (st) {
      feed.forEach(function (row) {
        if (!row.date || row.date < from || row.date > to) return;
        if (row.empId && !E.person(row.empId)) return;
        if (st.shifts.some(function (x) { return x.feedKey === row.key; })) return;
        var sh = { id: nid("sh"), empId: row.empId, date: row.date, start: row.start, end: row.end, templateId: row.templateId || "", dept: row.dept || "", job: row.job || "", loc: row.loc || "", published: true, tags: ["WFM feed"], breakMin: parseInt(row.breakMin, 10) || 0, breakPaid: !!row.breakPaid, note: "Imported from WFM schedule feed (simulated)", color: "#6b7280", initiatedBy: null, feedKey: row.key };
        st.shifts.push(sh);
        n += 1;
        if (row.lateChange) {
          var t = predictiveTag(st, sh, sh, "Shift Added", false);
          if (t) tags += 1;
        }
        if (sh.empId) notifyShift(st, sh.empId, "Schedule updated from WFM feed", sh);
      });
    });
    return n ? ok({ n: n, tags: tags, message: "Imported " + n + " shift" + (n > 1 ? "s" : "") + " from the WFM schedule feed (simulated)." + (tags ? " " + tags + " predictive scheduling tag" + (tags > 1 ? "s" : "") + " created." : "") }) : fail("No new shifts in the feed for " + D.fmt(from, "MMM D") + " - " + D.fmt(to, "MMM D") + ".");
  };
  A.assignTemplate = function (empIds, tplId, from, weeks) {
    var s = S();
    if (!A.can("schedule.manage")) return fail("You do not have permission to assign schedules.");
    var tpl = TS.byId(s.schedTemplates, tplId);
    if (!tpl) return fail("Choose a schedule template.");
    if (!empIds.length) return fail("Select at least one employee.");
    if (!from) return fail("Choose a start date.");
    weeks = parseInt(weeks, 10) || 0;
    if (weeks < 1 || weeks > 12) return fail("Enter between 1 and 12 weeks.");
    var made = 0;
    var skipped = 0;
    var start = D.weekStart(from, 0);
    mut(function (st) {
      empIds.forEach(function (eid) {
        if (!A.canSeeEmp(eid) && A.role() !== "Practitioner") return;
        var p = E.person(eid);
        for (var w = 0; w < weeks; w++) {
          var row = tpl.pattern[w % tpl.weeks];
          for (var d = 0; d < 7; d++) {
            var tid = row[d];
            if (!tid) continue;
            var date = D.addDays(start, w * 7 + d);
            if (date < from) continue;
            var t = TS.byId(st.shiftTemplates, tid);
            var seg0 = t.segments[0];
            var segN = t.segments[t.segments.length - 1];
            if (st.shifts.some(function (x) { return x.empId === eid && x.date === date; })) { skipped += 1; continue; }
            st.shifts.push({ id: nid("sh"), empId: eid, date: date, start: seg0.start, end: segN.end, templateId: tid, dept: t.dept || p.deptCode, job: t.job || p.jobId, loc: t.loc || p.locId, published: false, tags: [], breakMin: TS.sum(t.segments.filter(function (g) { return g.type === "Break"; }), function (g) { return D.hm(g.end) - D.hm(g.start); }), note: "", color: t.color, initiatedBy: null });
            made += 1;
          }
        }
      });
    });
    return ok({ n: made, skipped: skipped, message: "Created " + made + " draft shift" + (made === 1 ? "" : "s") + (skipped ? "; skipped " + skipped + " day(s) that already had a shift" : "") + ". Publish to notify employees." });
  };
  A.claimShift = function (shiftId) {
    var s = S();
    var sh = TS.byId(s.shifts, shiftId);
    var me = s.session.userId;
    if (!sh || sh.empId) return fail("That shift is no longer open.");
    if (s.shiftRequests.some(function (r) { return r.shiftId === shiftId && r.empId === me && r.status === "Pending"; })) return fail("You already requested this shift.");
    if (E.person(me).entryType !== "clocking") return fail("Open shifts are for employees who clock in and out.");
    var clash = s.shifts.filter(function (x) { return x.empId === me && x.date === sh.date && overlapTime(x, sh); })[0];
    if (clash) return fail("You already work " + D.fmtTime(clash.start) + " - " + D.fmtTime(clash.end) + " that day.");
    var warn = A.availabilityWarn(me, sh);
    mut(function (st) { st.shiftRequests.push({ id: nid("sr"), shiftId: shiftId, empId: me, type: "Open shift", status: "Pending", at: now(), decidedBy: null }); A.notify(A.supervisorsOf(me), "Schedule", E.name(me) + " requested an open shift", D.fmt(sh.date, "ddd MMM D") + " " + D.fmtTime(sh.start) + " - " + D.fmtTime(sh.end), "/team/schedules"); });
    return ok({ message: "Request sent to your supervisor." + (warn.length ? " Note: " + warn[0] : "") });
  };
  A.decideShiftRequest = function (id, approve) {
    var s = S();
    var r = TS.byId(s.shiftRequests, id);
    if (!r || r.status !== "Pending") return fail("This request was already decided.");
    if (!A.can("schedule.manage") || !A.canSeeEmp(r.empId)) return fail("You do not have permission.");
    var sh = TS.byId(s.shifts, r.shiftId);
    if (approve && (!sh || sh.empId)) return fail("The shift was already filled.");
    mut(function (st) {
      var x = TS.byId(st.shiftRequests, id);
      x.status = approve ? "Approved" : "Rejected"; x.decidedBy = st.session.userId;
      if (approve) { var shx = TS.byId(st.shifts, r.shiftId); shx.empId = r.empId; st.shiftRequests.forEach(function (o) { if (o.shiftId === r.shiftId && o.status === "Pending" && o.id !== id) o.status = "Rejected"; }); }
      A.notify([r.empId], "Schedule", "Your open shift request was " + x.status.toLowerCase(), sh ? D.fmt(sh.date, "ddd MMM D") : "", "/time/schedule");
    });
    return ok({ message: approve ? "Shift assigned." : "Request rejected." });
  };
  A.requestSwap = function (o) {
    var s = S();
    var me = s.session.userId;
    var sh = TS.byId(s.shifts, o.shiftId);
    if (!sh || sh.empId !== me) return fail("Choose one of your own shifts.");
    if (!o.toEmp) return fail("Choose a coworker.");
    if (sh.date < TS.clock.today()) return fail("You cannot swap a shift in the past.");
    if (s.swaps.some(function (x) { return x.shiftId === o.shiftId && ["Awaiting coworker", "Awaiting supervisor"].indexOf(x.status) !== -1; })) return fail("There is already an open swap request for this shift.");
    var other = o.toShiftId ? TS.byId(s.shifts, o.toShiftId) : null;
    var clash = s.shifts.filter(function (x) { return x.empId === o.toEmp && x.date === sh.date && x.id !== o.toShiftId && overlapTime(x, sh); })[0];
    if (clash) return fail(E.name(o.toEmp) + " already works " + D.fmtTime(clash.start) + " - " + D.fmtTime(clash.end) + " on that day.");
    var by = o.acceptBy || D.addDays(sh.date, -1);
    mut(function (st) { st.swaps.push({ id: nid("sw"), shiftId: o.shiftId, fromEmp: me, toEmp: o.toEmp, toShiftId: o.toShiftId || "", comment: o.comment || "", acceptBy: by, status: "Awaiting coworker", at: now(), history: [{ at: now(), by: me, text: "Requested" }] }); A.notify([o.toEmp], "Shift Swap", E.name(me) + " asked to swap a shift", D.fmt(sh.date, "ddd MMM D") + " " + D.fmtTime(sh.start) + " - " + D.fmtTime(sh.end) + (o.comment ? ". " + o.comment : ""), "/time/schedule"); });
    return ok({ message: "Swap request sent to " + E.name(o.toEmp) + "." });
  };
  A.respondSwap = function (id, accept) {
    var s = S();
    var sw = TS.byId(s.swaps, id);
    if (!sw || sw.status !== "Awaiting coworker") return fail("This swap is no longer waiting for your answer.");
    if (sw.toEmp !== s.session.userId) return fail("Only the coworker can answer this request.");
    if (sw.acceptBy < TS.clock.today()) { mut(function (st) { TS.byId(st.swaps, id).status = "Expired"; }); return fail("The acceptance deadline has passed."); }
    var sh = TS.byId(s.shifts, sw.shiftId);
    mut(function (st) {
      var x = TS.byId(st.swaps, id);
      x.status = accept ? "Awaiting supervisor" : "Declined";
      x.history.push({ at: now(), by: st.session.userId, text: accept ? "Accepted" : "Declined" });
      if (accept) A.notify(A.supervisorsOf(sw.fromEmp), "Shift Swap", "Shift swap needs approval", E.name(sw.fromEmp) + " and " + E.name(sw.toEmp) + " agreed to swap " + D.fmt(sh.date, "ddd MMM D") + ".", "/team/schedules");
      else A.notify([sw.fromEmp], "Shift Swap", E.name(sw.toEmp) + " declined your swap request", D.fmt(sh.date, "ddd MMM D"), "/time/schedule");
    });
    return ok({ message: accept ? "Accepted. Your supervisor must approve the swap." : "Swap declined." });
  };
  A.decideSwap = function (id, approve) {
    var s = S();
    var sw = TS.byId(s.swaps, id);
    if (!sw || sw.status !== "Awaiting supervisor") return fail("This swap is not waiting for approval.");
    if (!A.can("schedule.manage") || !A.canSeeEmp(sw.fromEmp)) return fail("You do not have permission to approve swaps.");
    mut(function (st) {
      var x = TS.byId(st.swaps, id);
      x.status = approve ? "Approved" : "Rejected";
      x.history.push({ at: now(), by: st.session.userId, text: approve ? "Approved" : "Rejected" });
      if (approve) {
        var a = TS.byId(st.shifts, sw.shiftId);
        a.empId = sw.toEmp;
        if (sw.toShiftId) TS.byId(st.shifts, sw.toShiftId).empId = sw.fromEmp;
      }
      A.notify([sw.fromEmp, sw.toEmp], "Shift Swap", "Shift swap " + x.status.toLowerCase(), approve ? "The schedule was updated. No predictive scheduling premium applies to employee-initiated swaps." : "The schedule is unchanged.", "/time/schedule");
    });
    return ok({ message: approve ? "Swap approved and the schedule updated." : "Swap rejected." });
  };
  A.saveAvailability = function (empId, list) {
    if (A.role() !== "Employee" || ADP.st().session.userId !== empId) { if (!A.can("schedule.manage")) return fail("You do not have permission."); }
    var bad = list.filter(function (a) { return a.available && (!TS.dur.parseTime(a.from) || !TS.dur.parseTime(a.to) || D.hm(TS.dur.parseTime(a.to)) <= D.hm(TS.dur.parseTime(a.from))); });
    if (bad.length) return fail("Each available day needs a valid From time that is earlier than To.");
    mut(function (st) { E.person(empId) && (TS.byId(st.people, empId).availability = list.map(function (a) { return { dow: a.dow, available: !!a.available, from: a.available ? TS.dur.parseTime(a.from) : "", to: a.available ? TS.dur.parseTime(a.to) : "" }; })); });
    return ok({ message: "Availability saved." });
  };
  A.predictiveTagStatus = function (id, status) {
    if (!A.can("setup.manage")) return fail("Only practitioners can delete or restore predictive scheduling tags.");
    var s = S();
    var t = TS.byId(s.predictiveTags, id);
    var per = E.periodOf(t.date);
    if (per && (per.status === "Closed" || E.tcState(t.empId, per.id).signedOff)) return fail("Tags in a signed-off or closed period are frozen.");
    mut(function (st) { TS.byId(st.predictiveTags, id).status = status; });
    return ok({ message: status === "Deleted" ? "Tag deleted." : "Tag restored." });
  };

  /* ======================= setup maintenance ======================= */
  var COLL = {
    payCodes: { key: "code", cap: "setup.manage", label: "Pay code" }, payClasses: { key: "id", cap: "setup.manage", label: "Pay class" }, workRules: { key: "id", cap: "setup.manage", label: "Work rule" },
    overtimes: { key: "id", cap: "setup.manage", label: "Overtime" }, zones: { key: "id", cap: "setup.manage", label: "Zone" }, punchRounds: { key: "id", cap: "setup.manage", label: "Punch round rule" },
    mealRules: { key: "id", cap: "setup.manage", label: "Meal rule" }, deviations: { key: "id", cap: "setup.manage", label: "Schedule deviation" }, attestTemplates: { key: "id", cap: "setup.manage", label: "Attestation template" },
    shiftTemplates: { key: "id", cap: "setup.manage", label: "Shift template" }, schedTemplates: { key: "id", cap: "setup.manage", label: "Schedule template" }, holidayCals: { key: "id", cap: "setup.manage", label: "Holiday calendar" },
    timeOffPolicies: { key: "id", cap: "setup.manage", label: "Time off policy" }, editReasons: { key: "id", cap: "setup.manage", label: "Edit reason" }, securityGroups: { key: "id", cap: "security.manage", label: "Security group" },
    accessProfiles: { key: "id", cap: "security.manage", label: "Access profile" }, devices: { key: "id", cap: "devices.manage", label: "Time clock" }, notifRules: { key: "id", cap: "setup.manage", label: "Notification rule" },
  };
  function usedIn(coll, rec) {
    var s = S();
    var k = COLL[coll].key;
    var v = rec[k];
    if (coll === "payCodes") return s.pairs.some(function (x) { return x.payCode === v; }) || s.zones.some(function (z) { return z.payCode === v; }) || s.overtimes.some(function (o) { return o.payCode === v; }) ? "It is used on timecards or rules." : "";
    if (coll === "payClasses") return s.people.some(function (p) { return p.payClassId === v; }) ? "Employees are assigned to it." : "";
    if (coll === "workRules") return s.payClasses.some(function (c) { return c.workRuleId === v; }) ? "A pay class uses it." : "";
    if (coll === "overtimes") return s.workRules.some(function (w) { return w.overtimeIds.indexOf(v) !== -1; }) ? "A work rule uses it." : "";
    if (coll === "zones") return s.workRules.some(function (w) { return w.zoneIds.indexOf(v) !== -1; }) ? "A work rule uses it." : "";
    if (coll === "punchRounds") return s.workRules.some(function (w) { return w.punchRoundId === v; }) ? "A work rule uses it." : "";
    if (coll === "mealRules") return s.workRules.some(function (w) { return w.mealRuleId === v; }) ? "A work rule uses it." : "";
    if (coll === "shiftTemplates") return s.schedTemplates.some(function (t) { return JSON.stringify(t.pattern).indexOf('"' + v + '"') !== -1; }) || s.shifts.some(function (x) { return x.templateId === v; }) ? "Schedules use it." : "";
    if (coll === "schedTemplates") return "";
    if (coll === "holidayCals") return s.payClasses.some(function (c) { return c.holidayCalId === v; }) ? "A pay class uses it." : "";
    if (coll === "timeOffPolicies") return s.people.some(function (p) { return p.policies.indexOf(v) !== -1; }) ? "Employees are assigned to it." : "";
    if (coll === "editReasons") return v === s.defaultEditReason ? "It is the company default." : s.audit.some(function (a) { return a.reason === rec.name; }) ? "It appears in the audit trail. Deactivate it instead." : "";
    if (coll === "securityGroups") return s.people.some(function (p) { return p.sgId === v; }) ? "Employees are members of it." : "";
    if (coll === "accessProfiles") return Object.keys(s.users).some(function (u) { return s.users[u].profileId === v; }) ? "Users have this profile." : "";
    return "";
  }
  var VAL = {
    payCodes: function (r, isNew, s) {
      var e = {};
      if (!/^[A-Z0-9]{2,8}$/.test(r.code || "")) e.code = "Use 2 to 8 capital letters or digits.";
      else if (isNew && s.payCodes.some(function (c) { return c.code === r.code; })) e.code = "That code already exists.";
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (!r.payroll || !r.payroll.trim()) e.payroll = "Map the code to a payroll earnings code.";
      if (isNaN(r.rateMult) || r.rateMult < 0 || r.rateMult > 5) e.rateMult = "Enter a multiplier from 0 to 5.";
      return e;
    },
    payClasses: function (r, isNew, s) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      else if (s.payClasses.some(function (c) { return c.name.toUpperCase() === r.name.toUpperCase() && c.id !== r.id; })) e.name = "A pay class with this name exists.";
      var wr = TS.byId(s.workRules, r.workRuleId);
      if (!wr) e.workRuleId = "Choose a work rule.";
      if (r.stateOT === "California" && wr && wr.punchRoundId !== "PR-NONE") e.workRuleId = "ADP does not set up rounding in California. Choose a work rule with 'No rounding'.";
      if (r.regularRate === "inEffect" && ["California", "New York", "Nevada"].indexOf(r.stateOT) !== -1) e.regularRate = "Rate in effect is not permitted for " + r.stateOT + ". Use weighted average.";
      if (r.timeGen === "autopay" && !(r.autoPayHours > 0)) e.autoPayHours = "Enter the Automatic Pay hours per pay period.";
      return e;
    },
    workRules: function (r, isNew, s) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if ((r.zoneIds.length + r.overtimeIds.length + r.deviationIds.length) > 8) e.zoneIds = "A work rule can hold at most 8 zones, overtimes and schedule deviations.";
      var usingCA = s.payClasses.some(function (c) { return c.workRuleId === r.id && c.stateOT === "California"; });
      if (usingCA && r.punchRoundId !== "PR-NONE") e.punchRoundId = "ADP does not set up rounding in California. A California pay class uses this work rule.";
      if (!TS.byId(s.payCodes.map(function (c) { return { id: c.code }; }), r.defaultPayCode)) e.defaultPayCode = "Choose a default pay code.";
      return e;
    },
    overtimes: function (r) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (!(r.thresholdMin > 0)) e.thresholdMin = "Enter a threshold greater than zero.";
      if (!(r.mult >= 1 && r.mult <= 5)) e.mult = "Multiplier must be between 1 and 5.";
      return e;
    },
    zones: function (r) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (r.type === "Shift Differential") { if (!TS.dur.parseTime(r.start)) e.start = "Enter a start time."; if (!TS.dur.parseTime(r.end)) e.end = "Enter an end time."; }
      if ((r.type === "Weekend" || r.type === "Day of Week") && !(r.dows && r.dows.length)) e.dows = "Choose at least one day.";
      return e;
    },
    punchRounds: function (r) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      ["in", "out"].forEach(function (k) { ["early", "late"].forEach(function (sd) { var c = r[k][sd]; if (c.change === 0) { c.inRound = 0; c.inGrace = 0; } if (c.outRound > 0 && c.outGrace >= c.outRound) e[k + "." + sd + ".outGrace"] = "Outside round must be greater than its grace."; if (c.inRound > 0 && c.inGrace >= c.inRound) e[k + "." + sd + ".inGrace"] = "Inside round must be greater than its grace."; }); });
      return e;
    },
    mealRules: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; if (r.autoDeduct && !(r.autoMin > 0)) e.autoMin = "Enter the minutes to deduct."; return e; },
    deviations: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; if (!(r.graceMin >= 0)) e.graceMin = "Enter grace minutes."; return e; },
    attestTemplates: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; if (!r.question || !r.question.trim()) e.question = "Enter the question employees will see."; return e; },
    shiftTemplates: function (r) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (!r.segments.length) e.segments = "Add at least one segment.";
      r.segments.forEach(function (g, i) { var st = TS.dur.parseTime(g.start); var en = TS.dur.parseTime(g.end); if (!st || !en) e["seg" + i] = "Enter valid times."; else if (g.endDay === g.day && D.hm(en) <= D.hm(st)) e["seg" + i] = "End must be after start, or set End Day to 2."; });
      if (r.segments.length && r.segments.every(function (g) { return g.type !== "Regular"; })) e.segments = "A shift needs at least one Regular segment.";
      return e;
    },
    schedTemplates: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; if (!(r.weeks >= 1 && r.weeks <= 8)) e.weeks = "Choose 1 to 8 weeks."; return e; },
    holidayCals: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; var seen = {}; r.items.forEach(function (h, i) { if (!/^\d{4}-\d{2}-\d{2}$/.test(h.date)) e["h" + i] = "Enter a valid date."; else if (seen[h.date]) e["h" + i] = "Duplicate date."; seen[h.date] = 1; if (!(h.hours > 0 && h.hours <= 24)) e["hh" + i] = "Hours 0.25-24."; }); return e; },
    timeOffPolicies: function (r) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (r.engine === "Hours worked" && !(r.perHours > 0)) e.perHours = "Enter hours worked per 1 hour earned.";
      if (!r.tiers.length) e.tiers = "Add at least one tenure tier.";
      r.tiers.forEach(function (t, i) { if (!(t.annual >= 0) || !(t.toYrs > t.fromYrs)) e["t" + i] = "Check years and hours."; });
      if (r.carryOver === "Maximum" && !(r.carryMax >= 0)) e.carryMax = "Enter the carry-over maximum.";
      return e;
    },
    editReasons: function (r, isNew, s) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; else if (s.editReasons.some(function (x) { return x.name.toLowerCase() === r.name.toLowerCase() && x.id !== r.id; })) e.name = "That reason exists."; return e; },
    securityGroups: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; return e; },
    accessProfiles: function (r) { var e = {}; if (!r.name || !r.name.trim()) e.name = "Enter a name."; return e; },
    devices: function (r, isNew, s) {
      var e = {};
      if (!r.name || !r.name.trim()) e.name = "Enter a name.";
      if (!r.serial || !r.serial.trim()) e.serial = "Enter the serial number.";
      else if (s.devices.some(function (d) { return d.serial === r.serial && d.id !== r.id; })) e.serial = "That serial number is already registered.";
      if (!(r.doublePunchMin >= 0 && r.doublePunchMin <= 60)) e.doublePunchMin = "0 to 60 minutes.";
      return e;
    },
    notifRules: function () { return {}; },
  };
  A.setupSave = function (coll, rec, isNew) {
    var s = S();
    var c = COLL[coll];
    if (!c) return fail("Unknown record type.");
    if (!A.can(c.cap) && !(coll === "devices" && A.can("setup.manage"))) return fail("You do not have permission to maintain " + c.label.toLowerCase() + "s.");
    var errs = VAL[coll](rec, isNew, s);
    if (Object.keys(errs).length) return fail(errs[Object.keys(errs)[0]], { errors: errs });
    mut(function (st) {
      var list = st[coll];
      var k = c.key;
      var i = list.map(function (x) { return x[k]; }).indexOf(rec[k]);
      if (i === -1) list.push(rec); else list[i] = rec;
      A.auditLog("edit", { empId: "", field: c.label + " " + rec[k], old: isNew ? "" : "(changed)", nw: isNew ? "(created)" : "(updated)", reason: "Setup", text: "Setup maintenance" });
    });
    return ok({ message: c.label + " saved." });
  };
  A.setupDelete = function (coll, id) {
    var s = S();
    var c = COLL[coll];
    if (!A.can(c.cap)) return fail("You do not have permission.");
    var rec = TS.byId(s[coll].map(function (x) { var y = Object.assign({}, x); y.id = x[c.key]; return y; }), id);
    if (!rec) return fail("Record not found.");
    var why = usedIn(coll, rec);
    if (why) return fail("Cannot delete " + c.label.toLowerCase() + " " + id + ". " + why);
    mut(function (st) { st[coll] = st[coll].filter(function (x) { return x[c.key] !== id; }); A.auditLog("edit", { field: c.label + " " + id, old: "", nw: "(deleted)", reason: "Setup", text: "Setup maintenance" }); });
    return ok({ message: c.label + " deleted." });
  };
  A.saveSystemOptions = function (o) {
    if (!A.can("setup.manage")) return fail("You do not have permission.");
    mut(function (st) { Object.assign(st.systemOptions, o); });
    return ok({ message: "System options saved." });
  };
  A.saveLocationSettings = function (o) {
    if (!A.can("devices.manage") && !A.can("setup.manage")) return fail("You do not have permission.");
    var bad = (o.ipRanges || []).filter(function (r) { return !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(r.cidr); });
    if (bad.length) return fail("Enter IP ranges in CIDR form, for example 203.0.113.0/24.");
    mut(function (st) { Object.assign(st.locationSettings, o); });
    return ok({ message: "Location and IP settings saved." });
  };
  A.savePredictive = function (o) {
    if (!A.can("setup.manage")) return fail("You do not have permission.");
    if (o.noticeDays < 0 || o.noticeDays > 60) return fail("Notice days must be between 0 and 60.");
    mut(function (st) { Object.assign(st.predictive, o); });
    return ok({ message: "Predictive scheduling settings saved." });
  };
  A.saveEmployee = function (rec) {
    var s = S();
    if (!A.can("users.manage")) return fail("You do not have permission to maintain employees.");
    var e = {};
    if (!rec.name || !rec.name.trim()) e.name = "Enter a name.";
    if (!rec.payClassId) e.payClassId = "Choose a pay class.";
    if (!(parseFloat(rec.payRate) > 0)) e.payRate = "Enter an hourly rate greater than zero.";
    if (!/^\d{4}$/.test(rec.pin || "")) e.pin = "PIN must be four digits.";
    else if (s.people.some(function (p) { return p.pin === rec.pin && p.id !== rec.id; })) e.pin = "That PIN is already in use.";
    if (rec.entryType === "clocking" && E.cls(rec).entryType === "hours" && false) e.entryType = "";
    if (Object.keys(e).length) return fail(e[Object.keys(e)[0]], { errors: e });
    mut(function (st) { var p = TS.byId(st.people, rec.id); Object.assign(p, rec, { payRate: parseFloat(rec.payRate) }); A.auditLog("edit", { empId: rec.id, field: "Employee", old: "", nw: "(updated)", reason: "Maintenance", text: "Employee maintenance" }); });
    return ok({ message: "Employee saved." });
  };
  A.saveUser = function (empId, patch) {
    var s = S();
    if (!A.can("users.manage")) return fail("You do not have permission to maintain users.");
    var u = s.users[empId];
    if (patch.accessRoles && patch.accessRoles.indexOf("Practitioner") !== -1 && !patch.practitioner) return fail("Choose a practitioner access level.");
    if (patch.administrator && !(patch.accessRoles || u.accessRoles).some(function (r) { return r === "Practitioner"; })) return fail("The Administrator checkbox requires the Practitioner access role.");
    if (patch.practitioner === "super" && !A.can("security.manage")) return fail("Only a Super User can grant the Super User level.");
    mut(function (st) { Object.assign(st.users[empId], patch); A.auditLog("edit", { empId: empId, field: "User access", old: "", nw: "(updated)", reason: "Maintenance", text: "User maintenance" }); });
    return ok({ message: "User saved." });
  };
  A.setSecurityMembership = function (groupId, empId, member) {
    if (!A.can("security.manage")) return fail("Only a Super User or time administrator can change security group membership.");
    mut(function (st) { TS.byId(st.people, empId).sgId = member ? groupId : TS.byId(st.people, empId).sgId; });
    return ok();
  };
  A.setSecurityAccess = function (userId, groupId, access) {
    if (!A.can("security.manage")) return fail("Only a Super User or time administrator can change security group access.");
    mut(function (st) { var g = st.users[userId].groups; var i = g.indexOf(groupId); if (access && i === -1) g.push(groupId); if (!access && i !== -1) g.splice(i, 1); });
    return ok();
  };
  A.enrollBiometric = function (empId, kind, consent) {
    var s = S();
    var supOk = A.can("devices.manage") || A.can("team.edit");
    if (!supOk && s.session.userId !== empId) return fail("You do not have permission to enroll biometrics.");
    if (!consent) return fail("Employee consent is required before enrolling biometrics (BIPA, Texas CUBI and Washington privacy laws).");
    mut(function (st) { var p = TS.byId(st.people, empId); p.bio[kind] = true; p.bio.consentAt = now(); A.auditLog("edit", { empId: empId, field: "Biometric " + kind, old: "", nw: "Enrolled", reason: "Consent recorded", text: "Biometric enrollment" }); });
    return ok({ message: kind === "face" ? "Face enrolled." : "Fingerprint enrolled." });
  };
  A.removeBiometric = function (empId) {
    if (!A.can("devices.manage") && ADP.st().session.userId !== empId) return fail("You do not have permission.");
    mut(function (st) { var p = TS.byId(st.people, empId); p.bio = { face: false, finger: false, consentAt: null }; });
    return ok({ message: "Biometric data deleted and consent withdrawn." });
  };

  /* ======================= period close and payroll ======================= */
  A.prepareChecks = function (pid) {
    var s = S();
    var per = E.period(pid);
    var items = [];
    var today = TS.clock.today();
    var emps = s.people.filter(function (p) { return p.status === "Active"; });
    var missing = [];
    var unproc = [];
    var needMgr = [];
    var needEmp = [];
    var errEx = [];
    emps.forEach(function (p) {
      var st = E.status(p.id, pid);
      var tc = E.timecard(p.id, pid);
      tc.rows.filter(function (r) { return r.open; }).forEach(function (r) { missing.push({ empId: p.id, date: r.date, detail: p.name + " " + D.fmt(r.date, "ddd MMM D") + ": Time In " + D.fmtTime(r.pair.inAt) + " has no Time Out" }); });
      if (st.dirty) unproc.push(p.name + " (" + st.dirty + ")");
      if (st.mgrRequired && st.mgr !== "Approved") needMgr.push(p);
      if (st.empRequired && !st.empApproved) needEmp.push(p);
      tc.exceptions.filter(function (e) { return e.severity === "Error" && !e.resolved && e.type !== "Missed Punch"; }).forEach(function (e) { errEx.push(e); });
    });
    items.push({ id: "missing", severity: "error", title: "Missing time pairs", count: missing.length, details: missing.map(function (m) { return m.detail; }), fix: "Open the employee's Individual Timecard and enter the missing Time Out, or choose the Use Schedule solution in Exceptions By Employee.", link: missing.length ? "/team/exceptions" : "" });
    items.push({ id: "mgr", severity: "error", title: "Missing supervisor approvals", count: needMgr.length, details: needMgr.map(function (p) { return p.name + " (" + E.status(p.id, pid).mgr + ")"; }), fix: "Supervisors approve timecards in My Team > Time & Attendance > Totals Summary.", link: needMgr.length ? "/team/totals" : "" });
    items.push({ id: "emp", severity: "error", title: "Missing employee approvals", count: needEmp.length, details: needEmp.map(function (p) { return p.name; }), fix: "Employees approve their own timecards, or a supervisor can approve on their behalf from the Totals Summary.", link: needEmp.length ? "/team/totals" : "" });
    items.push({ id: "unproc", severity: "error", title: "Unprocessed time pairs", count: unproc.length, details: unproc, fix: "Open the timecard and choose Save & Calculate, or use Process All here.", link: "", action: unproc.length ? "processAll" : "" });
    var pend = s.pendingChanges.filter(function (c) { return c.status === "Pending" && c.date >= per.start && c.date <= per.end; });
    items.push({ id: "pending", severity: "error", title: "Pending Changes awaiting approval", count: pend.length, details: pend.map(function (c) { return E.name(c.empId) + " " + D.fmt(c.date, "ddd MMM D"); }), fix: "Approve or deny correction requests in My Team > Time & Attendance > Pending Changes.", link: pend.length ? "/team/pending" : "" });
    items.push({ id: "errors", severity: "error", title: "Payroll reconciliation errors", count: 0, details: [], fix: "", link: "" });
    var recon = [];
    emps.forEach(function (p) {
      if (p.entryType === "view") return;
      if (!(p.payRate > 0)) recon.push(p.name + ": no pay rate");
      var cls = E.cls(p);
      if (cls.regularRate === "inEffect" && ADP.RATE_IN_EFFECT_BANNED.indexOf(p.workState) !== -1) recon.push(p.name + ": rate in effect is not permitted for work state " + p.workState + " at payroll");
      E.payLines(p.id, pid).forEach(function (l) { var cd = E.code(l.code); if (!cd.payroll || !cd.payroll.trim()) recon.push(p.name + ": pay code " + l.code + " has no payroll earnings code"); });
      if (!p.badge) recon.push(p.name + ": missing File #");
    });
    items[items.length - 1].count = recon.length;
    items[items.length - 1].details = recon;
    items[items.length - 1].fix = recon.length ? "Fix the pay code mapping in Setup > Time & Attendance > Pay Codes or the employee record under Maintenance > Employees." : "";
    var pto = s.timeOffReq.filter(function (r) { return r.status === "Pending" && r.from <= per.end && r.to >= per.start; });
    items.push({ id: "pto", severity: "warning", title: "Pending time off requests in this period", count: pto.length, details: pto.map(function (r) { return E.name(r.empId) + " " + D.fmt(r.from, "MMM D"); }), fix: "Approve or deny so approved hours can post to the timecard.", link: pto.length ? "/team/timeoff" : "" });
    items.push({ id: "ended", severity: "warning", title: "Pay period has not ended", count: today < per.end ? 1 : 0, details: today < per.end ? ["The period ends " + D.fmt(per.end, "dddd MMM D") + ". Time recorded after you finish needs the pay cycle to be unlocked."] : [], fix: "You can continue, or wait until the period ends.", link: "" });
    var blocking = items.filter(function (i) { return i.severity === "error" && i.count > 0; }).length;
    return { items: items, blocking: blocking };
  };
  A.processAll = function (pid) {
    if (!A.can("prepare.payroll") && !A.can("team.edit")) return fail("You do not have permission to process time pairs.");
    var per = E.period(pid);
    mut(function (st) { st.pairs.forEach(function (x) { if (x.date >= per.start && x.date <= per.end && x.dirty) x.dirty = false; }); });
    return ok({ message: "All time pairs processed." });
  };
  A.setPrepReports = function (pid, which) { mut(function (st) { var per = TS.byId(st.periods, pid); per.prepReports = per.prepReports || {}; per.prepReports[which] = now(); }); };
  function csvRows(pid) {
    var s = S();
    var per = E.period(pid);
    var rows = [];
    s.people.filter(function (p) { return p.entryType !== "view" || E.payLines(p.id, pid).length; }).forEach(function (p) {
      E.payLines(p.id, pid).forEach(function (l) {
        var temp = l.rate && Math.abs(l.rate - p.payRate) > 0.001 && !l.adjustment ? l.rate.toFixed(2) : "";
        rows.push(["NWL", "", p.empNo, p.name, l.payroll, l.units ? "" : l.hours.toFixed(2), l.units ? "" : l.rate.toFixed(2), temp, l.amount.toFixed(2), l.units ? l.units.toFixed(2) : "", l.flsaWeek, l.adjustment ? "Payroll Adjustment" : l.auto ? "Automatic Pay" : "Time & Attendance"]);
      });
    });
    return rows;
  }
  A._csvRows = csvRows;
  A._buildStatements = function (st, pid) {
    var per = E.period(pid);
    st.payStatements = st.payStatements || [];
    st.people.forEach(function (p) {
      var gross = E.gross(p.id, pid);
      if (!(gross > 0)) return;
      var fed = gross * 0.12;
      var fica = gross * 0.0765;
      var state = p.workState === "CA" ? gross * 0.04 : 0;
      st.payStatements.push({ id: nid("ps"), empId: p.id, periodId: pid, checkDate: per.checkDate, gross: gross, fed: fed, fica: fica, state: state, net: gross - fed - fica - state, lines: E.payLines(p.id, pid).map(function (l) { return { code: l.code, name: l.name, hours: l.hours, rate: l.rate, amount: l.amount }; }) });
    });
  };
  A._csvRows = csvRows;
  A._buildStatements = function (st, pid) {
    var per = E.period(pid);
    st.payStatements = st.payStatements || [];
    st.people.forEach(function (p) {
      var gross = E.gross(p.id, pid);
      if (!(gross > 0)) return;
      var fed = gross * 0.12;
      var fica = gross * 0.0765;
      var state = p.workState === "CA" ? gross * 0.04 : 0;
      st.payStatements.push({ id: nid("ps"), empId: p.id, periodId: pid, checkDate: per.checkDate, gross: gross, fed: fed, fica: fica, state: state, net: gross - fed - fica - state, lines: E.payLines(p.id, pid).map(function (l) { return { code: l.code, name: l.name, hours: l.hours, rate: l.rate, amount: l.amount }; }) });
    });
  };
  A.exportHeaders = ["Co Code", "Batch ID", "File #", "Employee Name", "Earnings Code", "Hours", "Rate", "Temp Rate", "Earnings Amount", "Units", "FLSA Work Week", "Source"];
  A.createExport = function (pid, o) {
    o = o || {};
    var s = S();
    if (!A.can("prepare.payroll")) return fail("You do not have permission to prepare payroll.");
    var per = E.period(pid);
    if (per.status !== "Open") return fail("The pay cycle is " + per.status + ". Only an Open pay cycle can be prepared.");
    var chk = A.prepareChecks(pid);
    if (chk.blocking) return fail("Resolve the " + chk.blocking + " blocking item(s) before creating the payroll export file.", { checks: chk });
    var existing = s.payroll.batches.filter(function (b) { return b.periodId === pid && b.status !== "Voided"; })[0];
    if (existing) return fail("A payroll export already exists for this pay cycle (" + existing.id + ").");
    var n = s.payroll.batches.length + 22;
    var bid = "PR-" + per.end.slice(0, 4) + "-" + n;
    var rows = csvRows(pid);
    rows.forEach(function (r) { r[1] = bid; });
    var csv = TS.csv(rows, A.exportHeaders);
    var fileName = "EPI" + per.end.replace(/-/g, "") + "_" + bid.replace(/-/g, "") + ".csv";
    var hours = TS.sum(rows, function (r) { return parseFloat(r[5] || 0); });
    var proj = null;
    if (per.end > TS.clock.today() || o.projected) proj = s.people.map(function (p) { var tc = E.timecard(p.id, pid); var rem = TS.sum(tc.days.filter(function (d) { return d.date > TS.clock.today() && d.sched; }), function (d) { return d.schedMin; }); return { empId: p.id, projectedMin: tc.total.paid + (p.entryType === "clocking" ? rem : 0), actualAtExport: tc.total.paid }; });
    mut(function (st) {
      st.payroll.batches.push({ id: bid, periodId: pid, createdAt: now(), by: st.session.userId, fileName: fileName, rows: rows.length, hours: hours, status: "Created", projected: !!proj, kind: proj ? "Projected" : "Regular", file: csv, projectedSnapshot: proj });
      var p2 = TS.byId(st.periods, pid);
      p2.prepStarted = now();
      A.auditLog("edit", { field: "Prepare for Payroll " + per.id, old: "", nw: "Export " + fileName, reason: "Payroll", text: "Payroll export created" });
    });
    TS.download(fileName, csv);
    return ok({ batchId: bid, fileName: fileName, rows: rows.length, hours: hours });
  };
  A.finishPrepare = function (pid) {
    var s = S();
    if (!A.can("prepare.payroll")) return fail("You do not have permission.");
    var b = s.payroll.batches.filter(function (x) { return x.periodId === pid && x.status === "Created"; })[0];
    if (!b) return fail("Create the payroll export file first.");
    mut(function (st) { TS.byId(st.periods, pid).status = "Locked"; TS.byId(st.periods, pid).preparedAt = now(); A.notify(practitioners(), "Payroll", "Pay cycle locked: export ready", "Batch " + b.id + " is ready to import in Process > Payroll > Payroll Cycle.", "/process/payroll"); });
    return ok({ message: "Preparation finished. The pay cycle is Locked." });
  };
  A.unlockPeriod = function (pid) {
    var s = S();
    var per = E.period(pid);
    if (!A.can("prepare.payroll") && !A.can("lockedAccess.grant")) return fail("You do not have permission to unlock a pay cycle.");
    if (per.status !== "Locked" && per.status !== "Move Failed") return fail("Only a Locked pay cycle can be unlocked.");
    var cyc = s.payroll.cycles.filter(function (c) { return c.periodId === pid && c.step === "Processed"; })[0];
    if (cyc) return fail("Payroll has already been processed for this pay cycle. Use a payroll adjustment instead.");
    mut(function (st) {
      TS.byId(st.periods, pid).status = "Open";
      st.payroll.batches.forEach(function (b) { if (b.periodId === pid && b.status !== "Processed") b.status = "Voided"; });
      st.payroll.cycles = st.payroll.cycles.filter(function (c) { return c.periodId !== pid; });
      A.auditLog("edit", { field: "Pay cycle " + pid, old: "Locked", nw: "Open", reason: "Unlock", text: "Pay cycle unlocked; export voided" });
    });
    return ok({ message: "Pay cycle unlocked. The export file was voided." });
  };
  A.grantLockedAccess = function (pid, userId, grant) {
    if (!A.can("lockedAccess.grant")) return fail("Only a payroll administrator can grant access to locked pay cycles.");
    mut(function (st) { var per = TS.byId(st.periods, pid); var i = per.lockedAccess.indexOf(userId); if (grant && i === -1) per.lockedAccess.push(userId); if (!grant && i !== -1) per.lockedAccess.splice(i, 1); });
    return ok({ message: grant ? "Access to the locked pay cycle granted." : "Access removed." });
  };
  A.toggleSignOffPrep = function (pid, on) {
    if (!A.can("signoff") && !A.can("prepare.payroll")) return fail("You do not have permission.");
    mut(function (st) { TS.byId(st.periods, pid).signOffPrep = !!on; });
    return ok({ message: on ? "Sign-off preparation is on. Employees and managers cannot edit." : "Sign-off preparation is off." });
  };
  /* payroll cycle (Process > Payroll > Payroll Cycle) */
  A.cycleFor = function (pid) { return S().payroll.cycles.filter(function (c) { return c.periodId === pid; })[0] || null; };
  A.cycleStart = function (pid) {
    var s = S();
    if (!A.can("payroll.cycle")) return fail("Only a payroll administrator can start a payroll cycle.");
    var b = s.payroll.batches.filter(function (x) { return x.periodId === pid && (x.status === "Created" || x.status === "Imported"); })[0];
    if (!b) return fail("There is no payroll export file for this pay cycle. Prepare for Payroll in Time & Attendance first.");
    if (A.cycleFor(pid)) return fail("A payroll cycle is already in progress.");
    mut(function (st) { st.payroll.cycles.push({ id: nid("pc"), periodId: pid, batchId: b.id, step: "Started", inspected: false, previews: 0, startedAt: now(), processedAt: null, processedBy: null }); });
    return ok({ message: "Payroll cycle started." });
  };
  A.cycleImport = function (pid) {
    var c = A.cycleFor(pid);
    if (!A.can("payroll.cycle")) return fail("Only a payroll administrator can do this.");
    if (!c || c.step !== "Started") return fail("Start the payroll cycle first.");
    mut(function (st) { var x = TS.byId(st.payroll.cycles, c.id); x.step = "Paydata"; TS.byId(st.payroll.batches, c.batchId).status = "Imported"; });
    return ok({ message: "Hours imported into Paydata." });
  };
  A.cycleVerify = function (pid, inspected) {
    var c = A.cycleFor(pid);
    if (!A.can("payroll.cycle")) return fail("Only a payroll administrator can do this.");
    if (!c || ["Paydata", "Verify Input", "Preview"].indexOf(c.step) === -1) return fail("Import the T&A hours into Paydata first.");
    if (!inspected) return fail("Mark the input as Inspected before continuing.");
    mut(function (st) { var x = TS.byId(st.payroll.cycles, c.id); x.step = "Verify Input"; x.inspected = true; TS.byId(st.payroll.batches, c.batchId).status = "Verified"; });
    return ok({ message: "Input verified." });
  };
  A.cyclePreview = function (pid) {
    var c = A.cycleFor(pid);
    if (!A.can("payroll.cycle")) return fail("Only a payroll administrator can do this.");
    if (!c || !c.inspected) return fail("Verify Input and mark it Inspected before previewing payroll.");
    mut(function (st) { var x = TS.byId(st.payroll.cycles, c.id); x.step = "Preview"; x.previews += 1; x.lastPreviewAt = now(); });
    return ok({ message: "Preview Payroll generated (preview " + (c.previews + 1) + ")." });
  };
  A.cycleProcess = function (pid) {
    var s = S();
    var c = A.cycleFor(pid);
    if (!A.can("payroll.cycle")) return fail("Only a payroll administrator can do this.");
    if (!c || c.step !== "Preview" || c.previews < 1) return fail("Preview Payroll at least once before processing.");
    var per = E.period(pid);
    mut(function (st) {
      var x = TS.byId(st.payroll.cycles, c.id);
      x.step = "Processed"; x.processedAt = now(); x.processedBy = st.session.userId;
      TS.byId(st.payroll.batches, c.batchId).status = "Processed";
      A._buildStatements(st, pid);
      A.notify(practitioners(), "Payroll", "Payroll processed", "Pay cycle " + D.fmt(per.start, "MMM D") + " - " + D.fmt(per.end, "MMM D") + " is processed. Move Time & Attendance to the next period.", "/time/close");
    });
    return ok({ message: "Payroll processed." });
  };
  A.moveToNext = function (pid) {
    var s = S();
    var per = E.period(pid);
    if (!A.can("period.move")) return fail("Only a payroll administrator can move to the next period.");
    if (per.status !== "Locked" && per.status !== "Move Failed") return fail("The pay cycle must be Locked (prepared for payroll) before it can be moved.");
    var c = A.cycleFor(pid);
    if (!c || c.step !== "Processed") {
      mut(function (st) { var p2 = TS.byId(st.periods, pid); p2.status = "Move Failed"; p2.failReason = "Payroll has not been processed for this pay cycle. Process payroll in Process > Payroll > Payroll Cycle, then retry."; });
      return fail("Move failed: payroll has not been processed for this pay cycle.", { moveFailed: true });
    }
    mut(function (st) { var p2 = TS.byId(st.periods, pid); p2.status = "Move Pending"; p2.failReason = ""; });
    setTimeout(function () { A.finishMove(pid); }, 700);
    return ok({ message: "Moving to the next pay period..." });
  };
  A.finishMove = function (pid) {
    var s = S();
    var per = TS.byId(s.periods, pid);
    if (!per || per.status !== "Move Pending") return;
    mut(function (st) {
      var p2 = TS.byId(st.periods, pid);
      p2.status = "Closed"; p2.closedAt = now();
      var last = st.periods[st.periods.length - 1];
      st.periods.push(ADP.makePeriod(D.addDays(last.start, 14), "Open"));
      A.auditLog("edit", { field: "Pay cycle " + pid, old: "Locked", nw: "Closed", reason: "Move to Next Period", text: "Moved to next period" });
      A.notify(Object.keys(st.users), "Payroll", "A new pay period started", "The pay period " + D.fmt(p2.start, "MMM D") + " - " + D.fmt(p2.end, "MMM D") + " is closed. Timecards in it can no longer be edited.", "/time/timecard");
    });
    A.reconcileTimeOffPosting();
    if (ADP.render) ADP.render();
  };
  A.addAdjustment = function (o) {
    var s = S();
    if (!A.can("adjust.payroll")) return fail("Only a practitioner or payroll administrator can enter a payroll adjustment.");
    var per = E.periodOf(o.date);
    if (!per || per.status !== "Closed") return fail("Payroll adjustments are for closed pay periods. Edit the timecard directly while the period is open.");
    var cd = TS.byId(s.payCodes.map(function (c) { return { id: c.code, c: c }; }), o.payCode);
    if (!cd) return fail("Choose a pay code.");
    var min = TS.dur.parse(o.hours);
    if (!(min > 0) || min > 24 * 60) return fail("Enter adjustment hours between 0.01 and 24.");
    if (!o.reason || !String(o.reason).trim()) return fail("Enter a reason for the adjustment.");
    var post = E.openPeriods()[0];
    var batch = s.payroll.batches.filter(function (b) { return b.periodId === post.id && b.status !== "Voided"; })[0];
    if (batch) post = E.openPeriods()[1] || post;
    var p = E.person(o.empId);
    mut(function (st) {
      st.pairs.push({ id: nid("tp"), empId: o.empId, date: o.date, inAt: null, outAt: null, outType: "", payCode: cd.c.code, minutes: min, units: 0, kind: "nonworked", dept: p.deptCode, job: p.jobId, loc: p.locId, rateMod: "", shiftOvr: "", source: "Payroll Adjustment", inClock: "", outClock: "", geo: null, reason: "ER-10", note: o.reason, dirty: false, approved: { by: st.session.userId, at: now() }, reqId: "", attest: null, gen: false, adj: { postPeriodId: post.id, reason: o.reason, by: st.session.userId }, createdBy: st.session.userId, createdAt: now() });
      A.auditLog("edit", { empId: o.empId, date: o.date, field: "Payroll adjustment", old: "", nw: cd.c.code + " " + TS.dur.hm(min), reason: o.reason, text: "Payroll adjustment posted to " + post.id });
      A.notify([o.empId], "Payroll", "A payroll adjustment was entered for you", D.fmt(o.date, "ddd MMM D") + ": " + cd.c.code + " " + TS.dur.hm(min) + ". It will be paid in the pay period ending " + D.fmt(post.end, "MMM D") + ".", "/time/timecard");
    });
    return ok({ message: "Payroll adjustment entered. It will be paid with the pay period ending " + D.fmt(post.end, "MMM D") + ".", postPeriod: post });
  };
  A.deleteAdjustment = function (pairId) {
    if (!A.can("adjust.payroll")) return fail("Only a practitioner or payroll administrator can do this.");
    var s = S();
    var x = TS.byId(s.pairs, pairId);
    if (!x || !x.adj) return fail("Adjustment not found.");
    var post = E.period(x.adj.postPeriodId);
    if (post.status !== "Open" || s.payroll.batches.some(function (b) { return b.periodId === post.id && b.status !== "Voided"; })) return fail("The pay period receiving this adjustment is already prepared for payroll.");
    mut(function (st) { st.pairs = st.pairs.filter(function (q) { return q.id !== pairId; }); });
    return ok({ message: "Adjustment removed." });
  };
  A.buildReconciliation = function (pid) {
    var s = S();
    if (!A.can("prepare.payroll")) return fail("You do not have permission.");
    var b = s.payroll.batches.filter(function (x) { return x.periodId === pid && x.projected && x.projectedSnapshot; })[0];
    if (!b) return fail("There is no projected-payroll batch for this pay cycle. Prepare for Payroll while the period is still running to pay on projected hours.");
    if (s.payroll.reconciliations.some(function (r) { return r.batchId === b.id; })) return fail("Reconciliation was already generated.");
    var rows = b.projectedSnapshot.map(function (r) {
      var tc = E.timecard(r.empId, pid);
      return { empId: r.empId, projectedMin: r.projectedMin, actualMin: tc.total.paid + (E.person(r.empId).cls === undefined ? 0 : 0), diffMin: tc.total.paid - r.projectedMin, status: "Pending" };
    }).filter(function (r) { return r.diffMin !== 0 && E.person(r.empId).entryType === "clocking"; });
    if (!rows.length) return fail("Projected and actual hours match. Nothing to reconcile.");
    mut(function (st) { st.payroll.reconciliations.push({ id: nid("rc"), batchId: b.id, periodId: pid, at: now(), rows: rows }); });
    return ok({ message: rows.length + " difference(s) found." });
  };
  A.reconcileDecide = function (recId, empId, decision) {
    if (!A.can("adjust.payroll")) return fail("Only a practitioner or payroll administrator can accept or reject reconciliation adjustments.");
    var s = S();
    var rec = TS.byId(s.payroll.reconciliations, recId);
    var rows = rec.rows.filter(function (r) { return r.status === "Pending" && (!empId || r.empId === empId); });
    if (!rows.length) return fail("Nothing pending.");
    var post = E.openPeriods()[0];
    if (post && s.payroll.batches.some(function (b) { return b.periodId === post.id && b.status !== "Voided"; })) post = E.openPeriods()[1] || post;
    mut(function (st) {
      var r2 = TS.byId(st.payroll.reconciliations, recId);
      r2.rows.forEach(function (r) {
        if (r.status !== "Pending" || (empId && r.empId !== empId)) return;
        r.status = decision === "Accept" ? "Accepted" : "Rejected";
        if (decision === "Accept") {
          var p = E.person(r.empId);
          st.pairs.push({ id: nid("tp"), empId: r.empId, date: E.period(rec.periodId).end, inAt: null, outAt: null, outType: "", payCode: r.diffMin > 0 ? "REG" : "REG", minutes: Math.abs(r.diffMin), units: 0, kind: "nonworked", dept: p.deptCode, job: p.jobId, loc: p.locId, rateMod: "", shiftOvr: "", source: "Payroll Adjustment", inClock: "", outClock: "", geo: null, reason: "ER-10", note: "Projected payroll reconciliation" + (r.diffMin < 0 ? " (negative: recover " + TS.dur.hm(-r.diffMin) + ")" : ""), dirty: false, approved: { by: st.session.userId, at: now() }, reqId: "", attest: null, gen: false, adj: { postPeriodId: post.id, reason: "Projected payroll reconciliation", by: st.session.userId, negative: r.diffMin < 0 }, createdBy: st.session.userId, createdAt: now() });
        }
      });
    });
    return ok({ message: decision === "Accept" ? "Adjustments accepted and posted to the next payroll." : "Adjustments rejected." });
  };
})(typeof window !== "undefined" ? window : globalThis);
