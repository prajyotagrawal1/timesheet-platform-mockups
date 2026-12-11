/* QuickBooks Time mock-up: Time off (requests, approval, balances ledger, adjustments, codes and accruals, holidays). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, C = QB.calc, O = QB.to;

  function fail(m) { return { ok: false, error: m }; }
  function canManageTo(u) { return QB.isAdmin(u) || !!u.perms.manage_timeoff || QB.isManager(u); }
  O.canAdmin = function (u) { return QB.isAdmin(u) || !!u.perms.manage_timeoff; };
  O.dayList = function (from, to, hours, partialStart) {
    var s = QB.st().settings.timeOff;
    return D.range(from, to).filter(function (d) { return s.allowedDays.indexOf(D.dow(d)) !== -1; }).map(function (d) { return { date: d, hours: hours, startTime: partialStart || "" }; });
  };
  O.requestableCodes = function (uid) {
    var u = QB.user(uid);
    return QB.st().timeOffCodes.filter(function (c) { var j = QB.jc(c.jobcodeId); return j && j.active; });
  };
  /** Create a request. Managers/admins entering for someone else are approved immediately. */
  O.create = function (actor, d) {
    var s = QB.st(), uid = d.userId || actor.id, u = QB.user(uid), code = QB.code(d.codeId);
    if (!u || !code) return fail("Choose a team member and a time off type.");
    if (uid !== actor.id) {
      if (!QB.canActOn(actor, "timeoff", uid)) return fail("You can only enter time off for team members you manage.");
      if (!s.settings.timeOff.adminsManagersEnter) return fail("Entering time off for others is turned off in settings.");
    }
    if (!d.days.length) return fail("None of the selected dates fall on a day when time off is allowed (" + s.settings.timeOff.allowedDays.map(function (x) { return D.DAYS[x]; }).join(", ") + ").");
    var bad = d.days.filter(function (x) { return !(x.hours > 0 && x.hours <= 24); });
    if (bad.length) return fail("Hours per day must be between 0.25 and 24.");
    var y = D.parts(TS.clock.today()).y;
    if (!s.settings.timeOff.outsideAccrualYear) { var off = d.days.filter(function (x) { return D.parts(x.date).y !== y; })[0]; if (off) return fail("Time off can only be requested inside the current accrual year (" + y + "). Ask an administrator to allow other years."); }
    var clash = s.timeOffRequests.filter(function (r) { return r.userId === uid && r.status !== "denied" && r.status !== "canceled" && r.days.some(function (x) { return d.days.some(function (z) { return z.date === x.date; }); }); })[0];
    if (clash) return fail(u.name + " already has time off requested on " + QB.fmt.date(clash.days.filter(function (x) { return d.days.some(function (z) { return z.date === x.date; }); })[0].date) + ".");
    var locked = d.days.filter(function (x) { return QB.ts.dateLocked(uid, x.date); })[0];
    if (locked) return fail(QB.fmt.date(locked.date) + " is in a locked period (approved). Unapprove time first.");
    var pol = C.policy(u, code), need = d.days.reduce(function (n, x) { return n + x.hours; }, 0);
    if (pol.method !== "none") { var after = C.balance(uid, code.id) - need - pendingHours(uid, code.id); if (after < (pol.minBalance || 0)) return fail("Not enough " + code.name + " balance. " + u.name + " has " + C.balance(uid, code.id) + " h" + (pendingHours(uid, code.id) ? " (" + pendingHours(uid, code.id) + " h already pending)" : "") + " and this needs " + need + " h."); }
    var auto = uid !== actor.id || !s.settings.timeOff.approvalRequired;
    var req = { id: QB.nextId("tr"), userId: uid, codeId: code.id, days: d.days, note: d.note || "", status: "pending", createdAt: QB.nowMin(), decidedBy: null, decidedAt: null, managerNote: "", tsIds: [], enteredBy: actor.id };
    QB.mut(function (st) {
      st.timeOffRequests.push(req);
      if (!auto) QB.notify({ to: QB.managersOf(uid).concat(st.users.filter(function (x) { return QB.isAdmin(x) && x.id !== uid; }).map(function (x) { return x.id; })), kind: "timeoff", title: u.name + " requested time off", body: code.name + ", " + QB.fmt.date(d.days[0].date) + (d.days.length > 1 ? " - " + QB.fmt.date(d.days[d.days.length - 1].date) : "") + " (" + need + " h)", route: "/time-off" });
    });
    if (auto) { var r = O.approve(actor, req.id, "", true); if (!r.ok) { QB.mut(function (st) { st.timeOffRequests = st.timeOffRequests.filter(function (x) { return x.id !== req.id; }); }); return r; } if (uid !== actor.id) QB.mut(function () { QB.notify({ to: [uid], kind: "timeoff", title: actor.name + " added time off for you", body: code.name + " " + QB.fmt.date(d.days[0].date) + (d.days.length > 1 ? " - " + QB.fmt.date(d.days[d.days.length - 1].date) : ""), route: "/time-off" }); }); }
    return { ok: true, req: req, auto: auto };
  };
  function pendingHours(uid, codeId) { return QB.st().timeOffRequests.filter(function (r) { return r.userId === uid && r.codeId === codeId && r.status === "pending"; }).reduce(function (n, r) { return n + r.days.reduce(function (m, x) { return m + x.hours; }, 0); }, 0); }
  O.approve = function (actor, id, note, system) {
    var s = QB.st(), req = TS.byId(s.timeOffRequests, id);
    if (!req || req.status !== "pending") return fail("That request isn't pending anymore.");
    if (!system) {
      if (!QB.canActOn(actor, "timeoff", req.userId)) return fail("You can't approve time off for " + QB.userName(req.userId) + ".");
      if (req.userId === actor.id && !QB.isAdmin(actor)) return fail("You can't approve your own request.");
    }
    var code = QB.code(req.codeId), u = QB.user(req.userId), pol = C.policy(u, code);
    var locked = req.days.filter(function (x) { return QB.ts.dateLocked(req.userId, x.date); })[0];
    if (locked) return fail(QB.fmt.date(locked.date) + " is in a locked period. Unapprove the time before approving this request.");
    var need = req.days.reduce(function (n, x) { return n + x.hours; }, 0);
    if (pol.method !== "none" && C.balance(req.userId, code.id) - need < (pol.minBalance || 0)) return fail("Not enough balance. " + u.name + " has " + C.balance(req.userId, code.id) + " h of " + code.name + ".");
    QB.mut(function (st) {
      var r = TS.byId(st.timeOffRequests, id);
      r.tsIds = [];
      r.days.forEach(function (x) {
        var tid = QB.newTsId();
        st.timesheets.push({ id: tid, userId: r.userId, type: "manual", date: x.date, start: x.date + "T00:00", end: null, durationMin: Math.round(x.hours * 60), jobcodeId: code.jobcodeId, serviceItemId: null, classId: null, billable: false, billableRate: 0, notes: "Time off: " + code.name + (r.note ? " \u2014 " + r.note : ""), customFields: {}, attachments: [], via: "Website", flags: [], miles: 0, tz: u.tz, timeOffReqId: r.id });
        r.tsIds.push(tid);
        st.timeOffLedger.push({ id: "tl_" + tid, userId: r.userId, codeId: code.id, date: x.date, type: "Use", hours: -x.hours, note: "Time off request " + r.id });
        QB.ts.log(tid, "Added", "Time off approved: " + code.name + " " + QB.fmt.hours(x.hours * 60), "Website", actor.id);
      });
      r.status = "approved"; r.decidedBy = actor.id; r.decidedAt = QB.nowMin(); r.managerNote = note || "";
      if (r.userId !== actor.id || !system) QB.notify({ to: [r.userId], kind: "timeoff", title: "Your time off was approved", body: code.name + " " + QB.fmt.date(r.days[0].date) + (r.days.length > 1 ? " - " + QB.fmt.date(r.days[r.days.length - 1].date) : "") + (note ? ". " + note : ""), route: "/time-off", channels: st.settings.notifications.timeOff.decided.filter(function (c) { return c !== "web"; }).map(function (c) { return c === "mobile" ? "push" : c; }) });
    });
    return { ok: true };
  };
  O.deny = function (actor, id, note) {
    var s = QB.st(), req = TS.byId(s.timeOffRequests, id);
    if (!req || req.status !== "pending") return fail("That request isn't pending anymore.");
    if (!QB.canActOn(actor, "timeoff", req.userId) || (req.userId === actor.id && !QB.isAdmin(actor))) return fail("You can't deny this request.");
    if (!(note || "").trim()) return fail("Add a short reason so the team member knows why.");
    QB.mut(function (st) { var r = TS.byId(st.timeOffRequests, id); r.status = "denied"; r.decidedBy = actor.id; r.decidedAt = QB.nowMin(); r.managerNote = note; QB.notify({ to: [r.userId], kind: "timeoff", title: "Your time off was denied", body: note, route: "/time-off" }); });
    return { ok: true };
  };
  O.cancel = function (actor, id) {
    var s = QB.st(), req = TS.byId(s.timeOffRequests, id);
    if (!req || req.status === "denied" || req.status === "canceled") return fail("That request can't be canceled.");
    var own = req.userId === actor.id;
    if (!own && !QB.canActOn(actor, "timeoff", req.userId)) return fail("You can't cancel this request.");
    if (own && req.status === "approved" && !QB.canActOn(actor, "timeoff", req.userId) && req.days[0].date <= TS.clock.today()) return fail("Approved time off that has started can only be canceled by a manager.");
    if (req.status === "approved") {
      var lk = req.tsIds.map(QB.ts.byId).filter(function (t) { return t && QB.ts.locked(t); })[0];
      if (lk) return fail("Some of this time off is locked (" + QB.ts.lockReason(lk).toLowerCase() + "). Unlock it before canceling.");
    }
    QB.mut(function (st) {
      var r = TS.byId(st.timeOffRequests, id);
      if (r.status === "approved") { st.timesheets = st.timesheets.filter(function (t) { return r.tsIds.indexOf(t.id) === -1; }); st.timeOffLedger = st.timeOffLedger.filter(function (l) { return r.tsIds.map(function (x) { return "tl_" + x; }).indexOf(l.id) === -1; }); }
      r.status = "canceled"; r.tsIds = [];
      if (!own) QB.notify({ to: [r.userId], kind: "timeoff", title: "Your time off was canceled", body: QB.fmt.date(r.days[0].date), route: "/time-off" });
    });
    return { ok: true };
  };

  /* ---------------- view ---------------- */
  QB.view("time-off", {
    title: "Time off",
    can: function (u) { return QB.hasWeb(u) && QB.addon("timeOffCodes"); },
    render: function () {
      var u = QB.me(), s = QB.st();
      var tabs = [{ id: "requests", label: "Requests", count: s.timeOffRequests.filter(function (r) { return r.status === "pending" && (r.userId === u.id || QB.canActOn(u, "timeoff", r.userId)); }).length || null }, { id: "balances", label: "Balances" }];
      if (O.canAdmin(u)) tabs.push({ id: "codes", label: "Time off types & accruals" }, { id: "holidays", label: "Holidays" });
      var tab = QB.tabGet("to", "requests");
      if (!tabs.some(function (x) { return x.id === tab; })) tab = "requests";
      var body = tab === "balances" ? balancesHtml(u) : tab === "codes" ? codesHtml(u) : tab === "holidays" ? holidaysHtml(u) : requestsHtml(u);
      var acts = h`${QB.btn("Request time off", "toNew", {}, { kind: "primary", icon: "plus" })}`;
      return h`${QB.pageHead("Time off", acts)}${QB.tabs("to", tabs, tab)}${body}`;
    },
  });
  function scopeUsers(u) { return QB.users().filter(function (x) { return x.id === u.id || QB.canActOn(u, "timeoff", x.id); }); }
  function daysText(r) { var a = r.days[0].date, b = r.days[r.days.length - 1].date; return a === b ? QB.fmt.date(a) : QB.fmt.date(a) + " - " + QB.fmt.date(b) + " (" + r.days.length + " days)"; }
  function requestsHtml(u) {
    var s = QB.st();
    var users = scopeUsers(u);
    var f = QB.ui_("to:status", ""), who = QB.ui_("to:user", "all");
    var rows = s.timeOffRequests.filter(function (r) { return users.some(function (x) { return x.id === r.userId; }) && (!f || r.status === f) && (who === "all" || r.userId === who); }).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
    var upcoming = s.timeOffRequests.filter(function (r) { return r.status === "approved" && r.days.some(function (x) { return x.date >= TS.clock.today() && x.date <= D.addDays(TS.clock.today(), 30); }) && users.some(function (x) { return x.id === r.userId; }); });
    var pg = QB.page("to", rows, 20);
    return h`<div class="qb-toolbar">${users.length > 1 ? QB.sel([{ value: "all", label: "All team members" }].concat(users.map(function (x) { return { value: x.id, label: x.name }; })), who, { chg: "toFilter", key: "user" }, "qb-sel-sm") : ""}${QB.sel([{ value: "", label: "Any status" }, "pending", "approved", "denied", "canceled"].map(function (x) { return typeof x === "string" ? { value: x, label: x[0].toUpperCase() + x.slice(1) } : x; }), f, { chg: "toFilter", key: "status" }, "qb-sel-sm")}<span class="qb-spacer"></span><span class="qb-sub">${upcoming.length} approved in the next 30 days</span></div>
      ${rows.length ? h`<div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Team member</th><th>Type</th><th>Dates</th><th class="num">Hours</th><th>Status</th><th>Requested</th><th>Note</th><th></th></tr></thead><tbody>${pg.rows.map(function (r) {
        var code = QB.code(r.codeId), tot = r.days.reduce(function (n, x) { return n + x.hours; }, 0);
        var canDecide = r.status === "pending" && QB.canActOn(u, "timeoff", r.userId) && (r.userId !== u.id || QB.isAdmin(u));
        var canCancel = (r.status === "pending" && r.userId === u.id) || (r.status === "approved" && (r.userId === u.id || QB.canActOn(u, "timeoff", r.userId))) || (r.status === "pending" && QB.canActOn(u, "timeoff", r.userId));
        return h`<tr><td>${QB.userName(r.userId)}</td><td>${code ? code.name : "?"}</td><td>${daysText(r)}</td><td class="num">${tot}</td><td>${QB.statusBadge(r.status === "approved" ? "Approved" : r.status === "pending" ? "Pending" : r.status === "denied" ? "Denied" : "Canceled")}${r.managerNote ? h`<div class="qb-sub">${r.managerNote}</div>` : ""}</td><td>${QB.fmt.ago(r.createdAt)}${r.enteredBy && r.enteredBy !== r.userId ? h`<div class="qb-sub">by ${QB.userName(r.enteredBy)}</div>` : ""}</td><td>${r.note}</td><td class="qb-rowact">${canDecide ? h`${QB.btn("Approve", "toApprove", { id: r.id }, { kind: "primary" })}${QB.btn("Deny", "toDeny", { id: r.id })}` : ""}${canCancel ? QB.btn("Cancel", "toCancel", { id: r.id }) : ""}</td></tr>`;
      })}</tbody></table>${pg.pager}</div>` : QB.emptyState("calendar", "No time off requests", "Requests you can see appear here.", QB.btn("Request time off", "toNew", {}, { kind: "primary" }))}`;
  }
  QB.chgh("toFilter", function (el) { QB.setUi("to:" + el.getAttribute("data-key"), el.value); QB.render(); });
  QB.act("toApprove", function (el) {
    var u = QB.me(), id = el.getAttribute("data-id");
    QB.formModal({ title: "Approve time off", intro: "Approved time off becomes timesheets with the time off type and reduces the balance.", fields: [{ k: "note", label: "Note to team member (optional)", type: "textarea", rows: 2 }], submit: "Approve", onSubmit: function (v) { var r = O.approve(u, id, v.note); if (!r.ok) return r.error; QB.toast("Time off approved. Timesheets were added and the balance updated."); } });
  });
  QB.act("toDeny", function (el) {
    var u = QB.me(), id = el.getAttribute("data-id");
    QB.formModal({ title: "Deny time off", fields: [{ k: "note", label: "Reason", type: "textarea", rows: 2, required: true }], submit: "Deny", danger: true, onSubmit: function (v) { var r = O.deny(u, id, v.note); if (!r.ok) return r.error; QB.toast("Request denied."); } });
  });
  QB.act("toCancel", function (el) {
    var u = QB.me(), id = el.getAttribute("data-id");
    QB.confirm({ title: "Cancel this time off?", message: "If it was approved, its timesheets are removed and the hours go back to the balance.", confirmLabel: "Cancel time off", danger: true }).then(function (ok) { if (!ok) return; var r = O.cancel(u, id); if (!r.ok) return QB.err(r.error); QB.toast("Time off canceled."); });
  });
  QB.act("toNew", function () { QB.newRequestModal(); });
  QB.newRequestModal = function (opts) {
    var u = QB.me(), s = QB.st();
    var users = scopeUsers(u).filter(function (x) { return x.id === u.id || s.settings.timeOff.adminsManagersEnter; });
    var codes = s.timeOffCodes.filter(function (c) { var j = QB.jc(c.jobcodeId); return j && j.active; });
    if (!codes.length) return QB.err("No time off types are set up yet.");
    var today = TS.clock.today();
    var fields = [];
    if (users.length > 1) fields.push({ k: "userId", label: "Team member", type: "select", options: users.map(function (x) { return { value: x.id, label: x.name + (x.id === u.id ? " (me)" : "") }; }) });
    fields.push({ k: "codeId", label: "Time off type", type: "select", options: codes.map(function (c) { return { value: c.id, label: c.name }; }), required: true });
    fields.push({ k: "from", label: "From", type: "date", required: true, half: true }, { k: "to", label: "To", type: "date", required: true, half: true });
    fields.push({ k: "hours", label: "Hours per day", type: "number", min: 0.25, max: 24, step: "0.25", required: true, half: true });
    fields.push({ k: "start", label: "Starts at (partial day, optional)", type: "time", placeholder: "1:00 PM", half: true });
    fields.push({ k: "note", label: "Note", type: "textarea", rows: 2 });
    fields.push({ k: "bal", type: "html", html: '<div id="to-bal" class="qb-sub"></div>' });
    QB.formModal({
      title: "Request time off", size: "md", values: Object.assign({ userId: u.id, codeId: codes[0].id, from: D.addDays(today, 1), to: D.addDays(today, 1), hours: 8, start: "", note: "" }, opts || {}), fields: fields, submit: users.length > 1 ? "Submit" : "Submit request",
      validate: function (v) { if (v.to < v.from) return "The end date must be on or after the start date."; },
      onOpen: function (hd) {
        var b = hd.body;
        function upd() { var uid = (b.querySelector('[name="userId"]') || { value: u.id }).value, cid = b.querySelector('[name="codeId"]').value, code = QB.code(cid), pol = C.policy(QB.user(uid), code); b.querySelector("#to-bal").textContent = pol.method === "none" ? code.name + " isn't tracked with a balance." : "Available " + code.name + " balance: " + C.balance(uid, cid) + " h" + (pendingHours(uid, cid) ? " (" + pendingHours(uid, cid) + " h pending)" : "") + "."; }
        b.addEventListener("change", upd); upd();
      },
      onSubmit: function (v) {
        var days = O.dayList(v.from, v.to, v.hours, v.start ? QB.parseTime(v.start) : "");
        var r = O.create(u, { userId: v.userId || u.id, codeId: v.codeId, days: days, note: v.note });
        if (!r.ok) return r.error;
        QB.toast(r.auto ? "Time off approved and added to timesheets." : "Request sent to your manager.");
      },
    });
  };

  /* ---------------- balances ---------------- */
  function balancesHtml(u) {
    var s = QB.st(), users = scopeUsers(u), codes = s.timeOffCodes;
    var canAdj = O.canAdmin(u);
    return h`<div class="qb-toolbar"><span class="qb-sub">Balances include accruals, approved use and adjustments through today.</span><span class="qb-spacer"></span>${canAdj ? QB.btn("Adjust balance", "toAdjust", {}, { icon: "edit" }) : ""}${QB.btn("Export CSV", "toBalCsv", {}, { icon: "download" })}${canAdj ? QB.btn("Upload CSV", "toBalUpload", {}, { icon: "upload" }) : ""}</div>
      <div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Team member</th>${codes.map(function (c) { return h`<th class="num">${c.name}</th>`; })}</tr></thead><tbody>${users.map(function (x) { return h`<tr><td>${x.name}</td>${codes.map(function (c) { var pol = C.policy(x, c); var tracked = pol.method !== "none"; var b = C.balance(x.id, c.id); return h`<td class="num">${tracked || b ? h`<button type="button" class="qb-link-btn ${b < 0 ? "qb-red" : ""}" data-act="toLedger" data-user="${x.id}" data-code="${c.id}">${b} h</button>` : raw('<span class="qb-sub">n/a</span>')}</td>`; })}</tr>`; })}</tbody></table></div>`;
  }
  QB.act("toLedger", function (el) {
    var uid = el.getAttribute("data-user"), cid = el.getAttribute("data-code"), code = QB.code(cid);
    var list = C.ledgerFor(uid, cid), run = 0;
    var body = h`<p class="qb-sub">${QB.userName(uid)} \u00b7 ${code.name} \u00b7 balance <strong>${C.balance(uid, cid)} h</strong></p><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Date</th><th>Type</th><th>Note</th><th class="num">Hours</th><th class="num">Balance</th></tr></thead><tbody>${list.map(function (l) { run += l.hours; return h`<tr><td>${QB.fmt.date(l.date)}</td><td>${l.type}</td><td>${l.note}</td><td class="num ${l.hours < 0 ? "qb-red" : ""}">${l.hours > 0 ? "+" : ""}${l.hours}</td><td class="num">${Math.round(run * 100) / 100}</td></tr>`; })}${list.length ? "" : h`<tr><td colspan="5" class="qb-sub">No ledger entries yet.</td></tr>`}</tbody></table></div>`;
    QB.infoModal("Balance history", body, "lg", [{ label: "Download CSV", onClick: function () { var r2 = 0; QB.csvDownload("time-off-ledger.csv", ["Date", "Type", "Note", "Hours", "Balance"], list.map(function (l) { r2 += l.hours; return [l.date, l.type, l.note, l.hours, Math.round(r2 * 100) / 100]; })); return false; } }]);
  });
  QB.act("toBalCsv", function () {
    var u = QB.me(), s = QB.st();
    QB.csvDownload("time-off-balances.csv", ["Team member"].concat(s.timeOffCodes.map(function (c) { return c.name + " (h)"; })), scopeUsers(u).map(function (x) { return [x.name].concat(s.timeOffCodes.map(function (c) { return C.balance(x.id, c.id); })); }));
  });
  QB.act("toBalUpload", function () {
    QB.pickFiles({ accept: ".csv" }, function (files) {
      var f = files[0];
      QB.formModal({ title: "Upload time off balances", intro: "Simulated bulk upload from " + f.name + ". Matching is by employee # in column 1.", fields: [{ k: "confirm", label: "I reviewed the CSV format", type: "checkbox" }], submit: "Apply balances", onSubmit: function (v) {
        if (!v.confirm) return "Check the box to confirm.";
        QB.mut(function (st) { st.logs.unshift({ id: "lg_balup", at: TS.clock.isoMin(), actor: QB.meId(), action: "Bulk balance upload", detail: f.name + " (simulated, 0 rows changed in sample)" }); });
        QB.toast("Upload processed (simulated). No balances changed in the sample company.");
      } });
    });
  });
  QB.act("toAdjust", function () {
    var u = QB.me(), s = QB.st();
    QB.formModal({ title: "Adjust time off balance", intro: "Adjustments appear in the ledger with your name and the reason.", values: { date: TS.clock.today(), hours: "", reason: "" }, fields: [
      { k: "userId", label: "Team member", type: "select", options: scopeUsers(u).map(function (x) { return { value: x.id, label: x.name }; }), required: true },
      { k: "codeId", label: "Time off type", type: "select", options: s.timeOffCodes.map(function (c) { return { value: c.id, label: c.name }; }), required: true },
      { k: "hours", label: "Hours to add (negative to remove)", type: "number", step: "0.25", required: true, half: true }, { k: "date", label: "Effective date", type: "date", required: true, half: true },
      { k: "reason", label: "Reason", type: "textarea", rows: 2, required: true }], submit: "Apply adjustment",
    onSubmit: function (v) {
      if (!v.hours) return "Enter a non-zero number of hours.";
      var code = QB.code(v.codeId), usr = QB.user(v.userId), pol = C.policy(usr, code), cur = C.balance(v.userId, v.codeId);
      if (pol.maxBalance && cur + v.hours > pol.maxBalance) return "That would put the balance over the maximum of " + pol.maxBalance + " h.";
      if (cur + v.hours < (pol.minBalance || 0) && pol.method !== "none") return "That would put the balance below the minimum of " + (pol.minBalance || 0) + " h.";
      QB.mut(function (st) { st.timeOffLedger.push({ id: "adj|" + v.userId + "|" + v.codeId + "|" + QB.nowMin() + "|" + st.timeOffLedger.length, userId: v.userId, codeId: v.codeId, date: v.date, type: "Adjustment", hours: Math.round(v.hours * 100) / 100, note: v.reason + " (" + u.name + ")" }); QB.sysLog("Time off adjusted", usr.name + " " + code.name + " " + v.hours + " h: " + v.reason); });
      QB.toast("Balance adjusted. " + usr.name + " now has " + C.balance(v.userId, v.codeId) + " h of " + code.name + ".");
    } });
  });

  /* ---------------- codes and accruals ---------------- */
  O.policyText = function (p) {
    var m = { none: "No accrual", manual: "Manual (admin adds hours)", yearly: "Yearly grant of " + p.hours + " h", perPayPeriod: p.hours + " h every pay period", hoursWorked: p.accrueHours + " h for every " + p.perHours + " h worked" }[p.method];
    return m + (p.maxBalance ? ", max " + p.maxBalance + " h" : "") + (p.loseIt ? ", use it or lose it" : "");
  };
  function codesHtml(u) {
    var s = QB.st();
    var through = TS.clock.today();
    return h`<div class="qb-toolbar"><span class="qb-sub">Accruals run automatically each night and can be run now. Last accrued through ${s.timeOffAccruedThrough ? QB.fmt.date(s.timeOffAccruedThrough) : "never"}.</span><span class="qb-spacer"></span>${QB.btn("Run accruals now", "toAccrue", {}, { icon: "refresh" })}${QB.btn("Add time off type", "toCodeAdd", {}, { kind: "primary", icon: "plus" })}</div>
      <div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Type</th><th>Paid</th><th>Accrual policy</th><th class="num">Max</th><th></th></tr></thead><tbody>${s.timeOffCodes.map(function (c) { var j = QB.jc(c.jobcodeId); return h`<tr><td><strong>${c.name}</strong>${j && !j.active ? h` ${TS.ui.badge("Archived", "gray")}` : ""}</td><td>${c.paid ? "Paid" : "Unpaid"}</td><td>${O.policyText(c.accrual)}</td><td class="num">${c.accrual.maxBalance || ""}</td><td class="qb-rowact">${QB.iconBtn("edit", "toCodeEdit", { id: c.id }, "Edit " + c.name)}${QB.iconBtn("trash", "toCodeDel", { id: c.id }, "Delete " + c.name)}</td></tr>`; })}</tbody></table></div>
      <p class="qb-sub">Settings: ${s.settings.timeOff.approvalRequired ? "Requests need approval" : "Requests are approved automatically"} \u00b7 allowed days ${s.settings.timeOff.allowedDays.map(function (x) { return D.DAYS[x].slice(0, 3); }).join(", ")} \u00b7 ${QB.link("change in Company settings", "go", { path: "/settings/timeoff" })}</p>`;
  }
  QB.act("toAccrue", function () {
    var through = TS.clock.today(), n = 0, people = {};
    QB.mut(function () { var added = C.accrue(through, true); n = added.length; added.forEach(function (a) { people[a.userId] = 1; }); });
    QB.toast(n ? "Accruals applied: " + n + " entries for " + Object.keys(people).length + " team members." : "Accruals are already up to date.");
  });
  function codeFields() {
    return [
      { k: "name", label: "Name", required: true, maxlength: 40 }, { k: "paid", label: "Paid time off", type: "checkbox" },
      { k: "method", label: "Accrual method", type: "select", options: [{ value: "none", label: "None" }, { value: "manual", label: "Manual" }, { value: "yearly", label: "Yearly" }, { value: "perPayPeriod", label: "Every pay period" }, { value: "hoursWorked", label: "Based on hours worked" }] },
      { k: "hours", label: "Hours granted", type: "number", min: 0, step: "0.25", half: true }, { k: "perHours", label: "Per hours worked", type: "number", min: 1, step: "1", half: true },
      { k: "accrueHours", label: "Hours earned", type: "number", min: 0, step: "0.25", half: true }, { k: "delayDays", label: "Delay after period end (days)", type: "number", min: 0, step: "1", half: true },
      { k: "maxBalance", label: "Maximum balance (0 = no cap)", type: "number", min: 0, half: true }, { k: "minBalance", label: "Minimum balance (negative allows borrowing)", type: "number", step: "1", half: true },
      { k: "waitDays", label: "Waiting period after hire (days)", type: "number", min: 0, step: "1", half: true }, { k: "startFrom", label: "Yearly grant date", type: "select", options: [{ value: "calendar", label: "January 1" }, { value: "hire", label: "Hire anniversary" }], half: true },
      { k: "loseIt", label: "Use it or lose it (balance resets each year)", type: "checkbox" }, { k: "carryover", label: "Hours carried over at reset", type: "number", min: 0 },
    ];
  }
  function codeSync(hd) {
    var b = hd.body;
    function sync() {
      var m = b.querySelector('[name="method"]').value;
      var show = { hours: m === "yearly" || m === "perPayPeriod", perHours: m === "hoursWorked", accrueHours: m === "hoursWorked", delayDays: m === "perPayPeriod" || m === "hoursWorked", maxBalance: m !== "none", minBalance: m !== "none", waitDays: m === "yearly" || m === "perPayPeriod" || m === "hoursWorked", startFrom: m === "yearly", loseIt: m === "yearly", carryover: m === "yearly" };
      Object.keys(show).forEach(function (k) { var e = b.querySelector('[data-field="' + k + '"]'); if (e) e.hidden = !show[k]; });
    }
    b.addEventListener("change", sync); sync();
  }
  function codeSave(v, existing) {
    var s = QB.st();
    if (s.timeOffCodes.some(function (c) { return c.name.toLowerCase() === v.name.toLowerCase() && (!existing || c.id !== existing.id); })) return "A time off type named " + v.name + " already exists.";
    if (v.method === "yearly" && !(v.hours > 0)) return "Enter the hours granted each year.";
    if (v.method === "perPayPeriod" && !(v.hours > 0)) return "Enter the hours earned each pay period.";
    if (v.method === "hoursWorked" && (!(v.perHours > 0) || !(v.accrueHours > 0))) return "Enter hours earned and the hours worked they are earned for.";
    var acc = { method: v.method, hours: v.hours || 0, perHours: v.perHours || 30, accrueHours: v.accrueHours || 1, maxBalance: v.maxBalance || 0, minBalance: v.minBalance || 0, loseIt: !!v.loseIt, resetDate: "01-01", carryover: v.carryover || 0, startFrom: v.startFrom || "calendar", delayDays: v.delayDays == null || v.delayDays === "" ? 5 : v.delayDays, waitDays: v.waitDays || 0, anniversary: false };
    QB.mut(function (st) {
      if (existing) { var c = TS.byId(st.timeOffCodes, existing.id); c.name = v.name; c.paid = !!v.paid; c.accrual = acc; var j = TS.byId(st.jobcodes, c.jobcodeId); j.name = v.name; j.paid = !!v.paid; }
      else { var id = QB.nextId("to_"), jid = "jt_" + id; st.jobcodes.push({ id: jid, parentId: null, name: v.name, shortCode: v.name.slice(0, 4).toUpperCase(), type: "pto", paid: !!v.paid, billable: false, billableRate: 0, assignedToAll: true, assignedUserIds: [], active: true, address: "", lat: null, lng: null, geofence: { enabled: false, radius: 200 }, customFields: {}, kind: "system" }); st.timeOffCodes.push({ id: id, name: v.name, jobcodeId: jid, paid: !!v.paid, accrual: acc }); }
    });
    QB.toast(existing ? "Time off type updated." : "Time off type added.");
  }
  QB.act("toCodeAdd", function () { QB.formModal({ title: "Add time off type", fields: codeFields(), values: { paid: true, method: "manual", hours: 0, perHours: 30, accrueHours: 1, delayDays: 5, maxBalance: 0, minBalance: 0, waitDays: 0, startFrom: "calendar" }, onOpen: codeSync, onSubmit: function (v) { return codeSave(v, null); } }); });
  QB.act("toCodeEdit", function (el) {
    var c = QB.code(el.getAttribute("data-id"));
    QB.formModal({ title: "Edit " + c.name, fields: codeFields(), values: Object.assign({ name: c.name, paid: c.paid }, c.accrual), onOpen: codeSync, onSubmit: function (v) { return codeSave(v, c); } });
  });
  QB.act("toCodeDel", function (el) {
    var c = QB.code(el.getAttribute("data-id")), s = QB.st();
    var used = s.timesheets.some(function (t) { return t.jobcodeId === c.jobcodeId; }) || s.timeOffLedger.some(function (l) { return l.codeId === c.id; });
    QB.confirm({ title: used ? "Archive " + c.name + "?" : "Delete " + c.name + "?", message: used ? "It has timesheets or balances, so it's archived: it disappears from new requests but history stays." : "This type has no history, so it is removed.", confirmLabel: used ? "Archive" : "Delete", danger: true }).then(function (ok) {
      if (!ok) return;
      QB.mut(function (st) { if (used) { TS.byId(st.jobcodes, c.jobcodeId).active = false; } else { st.timeOffCodes = st.timeOffCodes.filter(function (x) { return x.id !== c.id; }); st.jobcodes = st.jobcodes.filter(function (j) { return j.id !== c.jobcodeId; }); } });
      QB.toast(used ? c.name + " archived." : c.name + " deleted.");
    });
  });

  /* ---------------- holidays ---------------- */
  function holidaysHtml() {
    var s = QB.st();
    var list = s.holidays.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).filter(function (x) { return x.date >= D.addDays(TS.clock.today(), -30); });
    return h`<div class="qb-toolbar"><span class="qb-sub">Holidays count as holiday pay in overtime rules and show on the schedule.</span><span class="qb-spacer"></span>${QB.btn("Add holiday", "toHolAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Date</th><th>Holiday</th><th></th></tr></thead><tbody>${list.map(function (x) { return h`<tr><td>${QB.fmt.dayLong(x.date)}</td><td>${x.name}</td><td class="qb-rowact">${QB.iconBtn("trash", "toHolDel", { d: x.date }, "Delete " + x.name)}</td></tr>`; })}</tbody></table></div>`;
  }
  QB.act("toHolAdd", function () {
    QB.formModal({ title: "Add holiday", fields: [{ k: "date", label: "Date", type: "date", required: true }, { k: "name", label: "Name", required: true, maxlength: 50 }], onSubmit: function (v) {
      if (QB.st().holidays.some(function (x) { return x.date === v.date; })) return "There's already a holiday on " + QB.fmt.date(v.date) + ".";
      QB.mut(function (s) { s.holidays.push({ date: v.date, name: v.name }); }); QB.toast("Holiday added.");
    } });
  });
  QB.act("toHolDel", function (el) { var d = el.getAttribute("data-d"); QB.mut(function (s) { s.holidays = s.holidays.filter(function (x) { return x.date !== d; }); }); QB.toast("Holiday removed."); });
})();
