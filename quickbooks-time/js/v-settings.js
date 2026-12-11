/* QuickBooks Time mock-up: Company settings (company, time entry, time off, payroll, rounding, alerts, location, notifications, security, approvals, selector, schedule, mobile, kiosk) and Feature add-ons. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc;
  var S = (QB.settings = QB.settings || {});
  var SECTIONS = [], FORMS = {};
  S.add = function (o) { SECTIONS.push(o); };
  S.sections = function () { return SECTIONS; };
  var DAYS = [[0, "Sun"], [1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"]].map(function (d) { return { value: d[0], label: d[1] }; });
  var CH = [{ value: "push", label: "Push" }, { value: "email", label: "Email" }, { value: "sms", label: "Text message" }];
  var TZ = [["America/New_York", "Eastern Time (US & Canada)"], ["America/Chicago", "Central Time (US & Canada)"], ["America/Denver", "Mountain Time (US & Canada)"], ["America/Phoenix", "Arizona"], ["America/Los_Angeles", "Pacific Time (US & Canada)"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"]];
  var tv = QB.timeInputVal;

  /* ---------------- shell ---------------- */
  QB.view("settings", { title: "Settings", can: function (u) { return QB.isAdmin(u); }, render: function (r) {
    var u = QB.me(), id = { timeoff: "time-off", payrate: "pay-rate" }[r.parts[0]] || r.parts[0] || "company";
    var avail = SECTIONS.filter(function (x) { return !x.show || x.show(); });
    var sec = TS.byId(avail, id) || avail[0];
    var groups = {}; avail.forEach(function (x) { (groups[x.group] = groups[x.group] || []).push(x); });
    var nav = Object.keys(groups).map(function (g) { return h`<div class="qb-sidegroup">${g}</div>${groups[g].map(function (x) { return h`<a href="#/settings/${x.id}" class="qb-sidelink ${x.id === sec.id ? "is-active" : ""}" data-act="go" data-path="/settings/${x.id}" ${x.id === sec.id ? raw('aria-current="page"') : ""}>${x.label}</a>`; })}`; });
    return h`${QB.pageHead("Settings", "", "Company-wide rules. Changes apply right away.")}<div class="qb-settings"><nav class="qb-sidenav" aria-label="Settings sections">${nav}</nav><div class="qb-setbody">${sec.render()}</div></div>`;
  } });
  QB.act("settingsGo", function (el) { QB.go("/settings/" + el.getAttribute("data-id")); });

  /** An inline form card. save(values) runs inside QB.mut; return a string to show it as an error. */
  S.form = function (id, title, fields, vals, save, o) {
    FORMS[id] = { fields: fields, save: save, after: o && o.after };
    var op = o || {};
    return h`<section class="qb-card" data-form="${id}"><header class="qb-card-h"><h2>${title}</h2></header><div class="qb-card-b"><div class="qb-formerr" role="alert" hidden></div>${op.intro ? h`<p class="qb-sub">${op.intro}</p>` : ""}<div class="qb-form">${raw(QB.formHtml(fields, vals))}</div>${op.extra || ""}<div class="qb-actions-row">${QB.btn("Save", "stSave", { id: id }, { kind: "primary" })}</div></div></section>`;
  };
  QB.act("stSave", function (el) {
    var id = el.getAttribute("data-id"), f = FORMS[id], box = el.closest("[data-form]");
    if (!f || !box) return;
    var v = QB.validateForm(box, f.fields);
    if (!v) return;
    var err = null;
    QB.mut(function (st) { err = f.save(v, st); });
    var top = document.querySelector('[data-form="' + id + '"] .qb-formerr');
    if (typeof err === "string") { QB.err(err); if (top) { top.textContent = err; top.hidden = false; } return; }
    QB.sysLog("Settings changed", id);
    if (f.after) f.after(v);
    QB.toast("Settings saved.");
  });
  /** Wire show/hide dependencies in an inline form after each render. */
  QB.hooks.push(function (app) {
    app.querySelectorAll("[data-form]").forEach(function (box) {
      var fn = S.deps[box.getAttribute("data-form")];
      if (fn && !box._depsBound) { box._depsBound = true; box.addEventListener("change", function () { fn(box); }); }
      if (fn) fn(box);
    });
  });
  S.deps = {};
  function show(box, k, on) { var f = box.querySelector('[data-field="' + k + '"]'); if (f) f.hidden = !on; }
  function chk(box, k) { var e = box.querySelector('[name="' + k + '"]'); return !!(e && e.checked); }
  function val(box, k) { var e = box.querySelector('[name="' + k + '"]:checked') || box.querySelector('[name="' + k + '"]'); return e ? e.value : ""; }
  function head(t) { return { k: "h_" + t.replace(/\W+/g, ""), type: "html", html: '<h3 class="qb-h4">' + esc(t) + "</h3>" }; }

  /* ---------------- company ---------------- */
  S.add({ id: "company", group: "Company", label: "Company profile", render: function () {
    var c = QB.st().company;
    var logo = c.logo ? h`<img class="qb-logo-prev" src="${c.logo}" alt="${c.name} logo">` : h`<span class="qb-sub">No logo uploaded. The QuickBooks Time logo is used on reports.</span>`;
    return h`${S.form("company", "Company profile", [
      { k: "name", label: "Company name", required: true, maxlength: 60 }, { k: "legalName", label: "Legal name", maxlength: 80 }, { k: "address", label: "Address" }, { k: "phone", label: "Phone", half: true }, { k: "website", label: "Website", half: true }, { k: "adminContact", label: "Administrator contact shown to team members" },
      { k: "timezone", label: "Time zone", type: "select", options: TZ.map(function (z) { return { value: z[0], label: z[1] }; }), half: true }, { k: "weekStart", label: "Week starts on", type: "select", options: DAYS, half: true },
      { k: "dateFormat", label: "Date format", type: "select", options: [{ value: "MM/DD/YYYY", label: "MM/DD/YYYY" }, { value: "DD/MM/YYYY", label: "DD/MM/YYYY" }, { value: "YYYY-MM-DD", label: "YYYY-MM-DD" }], half: true }, { k: "timeFormat", label: "Time format", type: "select", options: [{ value: "12", label: "12 hour (3:30 PM)" }, { value: "24", label: "24 hour (15:30)" }], half: true },
      { k: "hoursFormat", label: "Show hours as", type: "radio", options: [{ value: "hhmm", label: "Hours and minutes (7:30)" }, { value: "decimal", label: "Decimal (7.50)" }] },
      { k: "jobLabel", label: "Call jobs", type: "select", options: [{ value: "Customers", label: "Customers" }, { value: "Jobs", label: "Jobs" }, { value: "Projects", label: "Projects" }, { value: "Clients", label: "Clients" }], half: true }, { k: "timeClockLabel", label: "Name for the time clock", maxlength: 24, half: true },
    ], Object.assign({}, c, { weekStart: c.weekStart }), function (v, st) {
      var tz = TZ.filter(function (z) { return z[0] === v.timezone; })[0];
      Object.assign(st.company, v, { weekStart: Number(v.weekStart), tzLabel: tz ? tz[1] : st.company.tzLabel });
    }, { extra: h`<h3 class="qb-h4">Logo</h3><div class="qb-logo-row">${logo}${QB.btn("Upload logo", "stLogo")}${c.logo ? QB.btn("Remove", "stLogoRm") : ""}</div><h3 class="qb-h4">Company code</h3><div class="qb-copybox"><input class="qb-inp" readonly value="${c.companyCode}" aria-label="Company code">${QB.btn("Copy", "stCopyCode")}</div><p class="qb-sub">Team members enter this code the first time they sign in on the mobile app.</p>` })}`;
  } });
  QB.act("stLogo", function () { QB.pickFiles({ accept: "image/*" }, function (out) { var f = out[0]; if (!f.thumb) return QB.err("Choose an image under 400 KB."); QB.mut(function (st) { st.company.logo = f.thumb; }); QB.toast("Logo updated."); }); });
  QB.act("stLogoRm", function () { QB.mut(function (st) { st.company.logo = null; }); QB.toast("Logo removed."); });
  QB.act("stCopyCode", function () { try { navigator.clipboard.writeText(QB.st().company.companyCode); } catch (e) { /* clipboard may be blocked on file:// */ } QB.toast("Company code copied."); });

  /* ---------------- time entry ---------------- */
  S.add({ id: "time-entry", group: "Time tracking", label: "Time entry", render: function () {
    var t = QB.st().settings.timeEntry;
    var f = [{ k: "manageOwn", label: "Team members can add and edit their own time", type: "checkbox" }, { k: "mobileTrack", label: "Allow time tracking in the mobile app", type: "checkbox" }, { k: "notes", label: "Let team members add notes", type: "checkbox" }, { k: "requireNotes", label: "Require a note on every timesheet", type: "checkbox" },
      head("Missed clock-outs"), { k: "adjustClockOut", label: "Automatically clock people out after a long shift", type: "checkbox" }, { k: "clockOutOverrideHrs", label: "Clock out after (hours)", type: "number", min: 1, max: 48 }, { k: "emailMgrOnAdjust", label: "Email managers when a clock-out is adjusted", type: "checkbox" }, { k: "notifyAdminOnAdjust", label: "Email administrators too", type: "checkbox" }, { k: "emailMgrOnNotes", label: "Email managers when a note is added", type: "checkbox" },
      head("Display and rules"), { k: "hideHours", label: "Hide hour totals from team members", type: "checkbox" }, { k: "splitMidnight", label: "Split timesheets at midnight", type: "checkbox" }, { k: "signOutAfterPunch", label: "Sign out of the web app after clocking in or out", type: "checkbox" }, { k: "allowFuture", label: "Allow time in the future", type: "checkbox" }];
    if (QB.hasFeature("signatures")) f.splice(14, 0, { k: "signatures", label: "Require a signature when clocking out", type: "checkbox" });
    else f.push({ k: "sg", type: "html", html: '<div class="qb-help">Signatures are part of QuickBooks Time Elite.</div>' });
    return S.form("time-entry", "Time entry", f, t, function (v, st) { Object.keys(v).forEach(function (k) { if (k in st.settings.timeEntry || k === "signatures") st.settings.timeEntry[k] = k === "clockOutOverrideHrs" ? v[k] : !!v[k]; }); st.settings.timeEntry.clockOutOverrideHrs = v.clockOutOverrideHrs || 10; });
  } });
  S.deps["time-entry"] = function (b) { show(b, "requireNotes", chk(b, "notes")); var a = chk(b, "adjustClockOut"); ["clockOutOverrideHrs", "emailMgrOnAdjust", "notifyAdminOnAdjust"].forEach(function (k) { show(b, k, a); }); };

  /* ---------------- time off settings ---------------- */
  S.add({ id: "time-off", group: "Time tracking", label: "Time off rules", show: function () { return QB.addon("timeOffCodes"); }, render: function () {
    var t = QB.st().settings.timeOff;
    return S.form("time-off", "Time off rules", [{ k: "approvalRequired", label: "Requests need approval", type: "checkbox" }, { k: "adminsManagersEnter", label: "Admins and managers can enter time off for others", type: "checkbox" }, { k: "allMembers", label: "All team members can request time off", type: "checkbox" }, { k: "allowedDays", label: "Days time off can be requested", type: "multicheck", options: DAYS }, { k: "includeInOT", label: "Count time off toward overtime", type: "checkbox" }, { k: "outsideAccrualYear", label: "Allow requests outside the accrual year", type: "checkbox" }], t, function (v, st) {
      if (!v.allowedDays.length) return "Choose at least one day.";
      Object.assign(st.settings.timeOff, { approvalRequired: !!v.approvalRequired, adminsManagersEnter: !!v.adminsManagersEnter, allMembers: !!v.allMembers, allowedDays: v.allowedDays.map(Number), includeInOT: !!v.includeInOT, outsideAccrualYear: !!v.outsideAccrualYear });
    }, { intro: "Types and accruals are managed on the Time off page." });
  } });

  /* ---------------- payroll and overtime ---------------- */
  S.add({ id: "payroll", group: "Payroll", label: "Pay period and overtime", render: function () {
    var s = QB.st(), p = s.settings.payroll, o = p.overtime, pre = QB.addon("payRateEngine");
    var f = [{ k: "paySchedule", label: "Pay schedule", type: "select", options: [{ value: "weekly", label: "Weekly" }, { value: "biweekly", label: "Every two weeks" }, { value: "semimonthly", label: "Twice a month" }, { value: "fourweek", label: "Every four weeks" }, { value: "monthly", label: "Monthly" }], half: true }, { k: "periodEndAnchor", label: "A pay period end date", type: "date", half: true, help: "Used to work out every other period." },
      head("Overtime"), { k: "calculate", label: "Calculate overtime", type: "checkbox" }, { k: "weekly", label: "Weekly overtime after (hours)", type: "number", min: 0, max: 168, half: true }, { k: "daily", label: "Daily overtime after (hours)", type: "number", min: 0, max: 24, half: true }, { k: "dtOn", label: "Double time", type: "checkbox" }, { k: "dt", label: "Double time after (hours in a day)", type: "number", min: 0, max: 24 }, { k: "california", label: "Use California overtime rules (8 and 12 hours a day, seventh day)", type: "checkbox" }];
    if (pre) f.push(head("Advanced overtime"), { k: "usePRE", label: "Use the Pay Rate Engine for overtime and premiums (replaces the basic rules above)", type: "checkbox", help: "Build rules and sets under Pay Rate Engine." });
    var vals = { paySchedule: p.paySchedule, periodEndAnchor: p.periodEndAnchor, calculate: o.calculate, weekly: o.weekly, daily: o.daily, dtOn: o.dtOn, dt: o.dt, california: o.california, usePRE: !!p.usePRE };
    return S.form("payroll", "Pay period and overtime", f, vals, function (v, st) {
      var pp = st.settings.payroll; pp.paySchedule = v.paySchedule; pp.periodEndAnchor = v.periodEndAnchor || pp.periodEndAnchor;
      pp.overtime = { calculate: !!v.calculate, weekly: v.weekly == null || v.weekly === "" ? 40 : v.weekly, daily: v.daily == null || v.daily === "" ? 8 : v.daily, dtOn: !!v.dtOn, dt: v.dt || 12, california: !!v.california };
      if (v.california) { pp.overtime.daily = 8; pp.overtime.dtOn = true; pp.overtime.dt = 12; }
      pp.usePRE = !!v.usePRE && QB.addon("payRateEngine");
      st.setup.tasks.pay = true;
    }, { intro: "Changing these recalculates overtime for every open and approved period." });
  } });
  S.deps.payroll = function (b) { var on = chk(b, "calculate"), ca = chk(b, "california"); ["weekly", "daily", "dtOn", "california"].forEach(function (k) { show(b, k, on); }); show(b, "dt", on && chk(b, "dtOn") && !ca); };

  /* ---------------- rounding ---------------- */
  S.add({ id: "rounding", group: "Payroll", label: "Timesheet rounding", show: function () { return QB.addon("rounding"); }, render: function () {
    var r = QB.st().settings.rounding;
    return S.form("rounding", "Timesheet rounding", [{ k: "direction", label: "Round", type: "select", options: [{ value: "nearest", label: "To the nearest increment" }, { value: "up", label: "Up" }, { value: "down", label: "Down" }], half: true }, { k: "increment", label: "Increment", type: "select", options: [1, 5, 6, 10, 15, 30].map(function (n) { return { value: n, label: n === 1 ? "No rounding (1 minute)" : n + " minutes" }; }), half: true }, { k: "roundIn", label: "Round clock-in times", type: "checkbox" }, { k: "roundOut", label: "Round clock-out times", type: "checkbox" }], r, function (v, st) { Object.assign(st.settings.rounding, { direction: v.direction, increment: Number(v.increment), roundIn: !!v.roundIn, roundOut: !!v.roundOut }); }, { intro: "Rounding applies to new punches only. Typed and manual times are never rounded." });
  } });

  /* ---------------- overtime alerts ---------------- */
  S.add({ id: "overtime-alerts", group: "Payroll", label: "Overtime alerts", show: function () { return QB.addon("overtimeAlerts"); }, render: function () {
    var a = QB.st().settings.overtimeAlerts;
    return S.form("overtime-alerts", "Overtime alerts", [{ k: "warnHours", label: "Warn this many hours before overtime starts", type: "number", min: 0.25, max: 20, step: "0.25" }, { k: "notifyEmployee", label: "Notify the team member", type: "checkbox" }, { k: "notifyManager", label: "Notify their manager", type: "checkbox" }, { k: "notifyAdmin", label: "Notify administrators", type: "checkbox" }, { k: "channels", label: "Send by", type: "multicheck", options: CH }], a, function (v, st) { if (!v.notifyEmployee && !v.notifyManager && !v.notifyAdmin) return "Choose at least one person to notify."; Object.assign(st.settings.overtimeAlerts, { warnHours: v.warnHours, notifyEmployee: !!v.notifyEmployee, notifyManager: !!v.notifyManager, notifyAdmin: !!v.notifyAdmin, channels: v.channels.length ? v.channels : ["email"] }); });
  } });

  /* ---------------- location ---------------- */
  S.add({ id: "location", group: "Time tracking", label: "Location and geofencing", render: function () {
    var l = QB.st().settings.location, el = QB.hasFeature("geofencing");
    var f = [{ k: "tracking", label: "Location tracking on the mobile app", type: "select", options: [{ value: "off", label: "Off" }, { value: "optional", label: "Optional (team members can turn it off)" }, { value: "required", label: "Required to clock in" }] }, { k: "gpsIntervalMin", label: "Record a location point every", type: "select", options: [5, 10, 15, 30, 60].map(function (n) { return { value: n, label: n + " minutes" }; }) }];
    if (el) f.push(head("Geofencing"), { k: "geofencing", label: "Flag clock-ins and outs outside the job's geofence", type: "checkbox" }, { k: "allowAwayFromFence", label: "Let team members clock in away from the fence (it is flagged)", type: "checkbox" }, { k: "allowNearby", label: "Show nearby jobs when choosing a job", type: "checkbox" }, { k: "geofenceNotifyHours", label: "Notify managers about exceptions", type: "select", options: [{ value: "all", label: "At any time" }, { value: "work", label: "During scheduled work hours only" }] });
    else f.push({ k: "up", type: "html", html: '<div class="qb-alert qb-alert-info">Geofencing and signatures need QuickBooks Time Elite. <a class="qb-link" href="#/billing" data-act="go" data-path="/billing">See plans</a></div>' });
    return S.form("location", "Location and geofencing", f, l, function (v, st) { Object.assign(st.settings.location, { tracking: v.tracking, gpsIntervalMin: Number(v.gpsIntervalMin) }); if (el) Object.assign(st.settings.location, { geofencing: !!v.geofencing, allowAwayFromFence: !!v.allowAwayFromFence, allowNearby: !!v.allowNearby, geofenceNotifyHours: v.geofenceNotifyHours }); });
  } });

  /* ---------------- notifications ---------------- */
  S.add({ id: "notifications", group: "Time tracking", label: "Notifications", render: function () {
    var n = QB.st().settings.notifications, sc = n.schedule, ap = n.approvals;
    var vals = { ciOn: n.clockIn.enabled, ciT: tv(n.clockIn.time), ciCh: n.clockIn.channels, coOn: n.clockOut.enabled, coT: tv(n.clockOut.time), coCh: n.clockOut.channels, days: n.days, adj: n.notifyAdjust, nts: n.notifyNotes, scPub: sc.published, scChg: sc.changed, scRm: sc.removed, scRem: sc.reminderHrs, scLate: sc.lateClockIn, scMiss: sc.missed, scCh: sc.channels, toDec: n.timeOff.decided, apSD: ap.submitReminderDay, apST: tv(ap.submitReminderTime), apAD: ap.approverReminderDay, apAT: tv(ap.approverReminderTime), apMsg: ap.message, apPer: ap.period };
    var who = [{ value: "admins_managers", label: "Administrators and managers" }, { value: "admins", label: "Administrators only" }, { value: "none", label: "Nobody" }];
    var f = [head("Reminders to clock in and out"), { k: "ciOn", label: "Remind people to clock in", type: "checkbox" }, { k: "ciT", label: "Clock-in reminder time", type: "time", half: true }, { k: "ciCh", label: "Send by", type: "multicheck", options: CH }, { k: "coOn", label: "Remind people to clock out", type: "checkbox" }, { k: "coT", label: "Clock-out reminder time", type: "time", half: true }, { k: "coCh", label: "Send by", type: "multicheck", options: CH }, { k: "days", label: "On these days", type: "multicheck", options: DAYS },
      head("Edits and notes"), { k: "adj", label: "Tell when time is adjusted", type: "select", options: who, half: true }, { k: "nts", label: "Tell when notes are added", type: "select", options: who, half: true },
      head("Schedule"), { k: "scPub", label: "Schedule published", type: "checkbox" }, { k: "scChg", label: "Shift changed", type: "checkbox" }, { k: "scRm", label: "Shift removed", type: "checkbox" }, { k: "scRem", label: "Remind before a shift starts (hours, 0 for never)", type: "number", min: 0, max: 24, half: true }, { k: "scLate", label: "Tell managers about late clock-ins", type: "checkbox" }, { k: "scMiss", label: "Tell managers about missed shifts", type: "checkbox" }, { k: "scCh", label: "Send by", type: "multicheck", options: CH },
      head("Time off"), { k: "toDec", label: "Tell the team member when a request is decided by", type: "multicheck", options: [{ value: "web", label: "In the web app" }, { value: "mobile", label: "Push" }, { value: "email", label: "Email" }] }];
    if (QB.addon("approvals")) f.push(head("Approvals"), { k: "apSD", label: "Remind to submit on", type: "select", options: DAYS, half: true }, { k: "apST", label: "at", type: "time", half: true }, { k: "apAD", label: "Remind approvers on", type: "select", options: DAYS, half: true }, { k: "apAT", label: "at", type: "time", half: true }, { k: "apMsg", label: "Message in the submission email", maxlength: 120 }, { k: "apPer", label: "Reminders cover", type: "select", options: [{ value: "payperiod", label: "The pay period" }, { value: "week", label: "The week" }] });
    return S.form("notifications", "Notifications", f, vals, function (v, st) {
      var ci = tv, ps = QB.parseTime;
      var nn = st.settings.notifications;
      nn.clockIn = { enabled: !!v.ciOn, time: ps(v.ciT) || "08:00", channels: v.ciCh.length ? v.ciCh : ["email"] }; nn.clockOut = { enabled: !!v.coOn, time: ps(v.coT) || "17:00", channels: v.coCh.length ? v.coCh : ["email"] };
      nn.days = v.days.map(Number); nn.notifyAdjust = v.adj; nn.notifyNotes = v.nts;
      nn.schedule = { published: !!v.scPub, changed: !!v.scChg, removed: !!v.scRm, reminderHrs: v.scRem || 0, lateClockIn: !!v.scLate, missed: !!v.scMiss, channels: v.scCh.length ? v.scCh : ["email"] }; nn.timeOff.decided = v.toDec;
      if (QB.addon("approvals")) nn.approvals = { submitReminderDay: Number(v.apSD), submitReminderTime: ps(v.apST) || "09:00", approverReminderDay: Number(v.apAD), approverReminderTime: ps(v.apAT) || "09:00", message: v.apMsg, period: v.apPer };
      return ci ? undefined : undefined;
    });
  } });

  /* ---------------- security ---------------- */
  S.add({ id: "security", group: "Company", label: "Security", render: function () {
    var sec = QB.st().settings.security, here = QB.sess.deviceId || (QB.sess.deviceId = "pc-" + Math.random().toString(36).slice(2, 7));
    var comps = sec.computers.map(function (c, i) { return h`<li>${c.name} <span class="qb-sub">added ${QB.fmt.date(c.at)}</span> ${QB.btn("Remove", "stCompRm", { i: i })}</li>`; });
    return S.form("security", "Security", [{ k: "authorization", label: "Restrict where people can sign in from", type: "radio", options: [{ value: "none", label: "Anywhere" }, { value: "computers", label: "Authorized computers only" }, { value: "ips", label: "Approved IP addresses only" }] }, { k: "ips", label: "Approved IP addresses (one per line)", type: "textarea", rows: 3, help: "This device appears as 203.0.113.10." }, { k: "passwordMin", label: "Minimum password length", type: "number", min: 6, max: 32, half: true }, { k: "sso", label: "Allow Sign in with Intuit", type: "checkbox" }], { authorization: sec.authorization, ips: sec.ips.join("\n"), passwordMin: sec.passwordMin, sso: sec.sso }, function (v, st) {
      var ips = v.ips.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
      if (v.authorization === "ips") { if (!ips.length) return "Add at least one IP address."; if (ips.some(function (x) { return !/^\d{1,3}(\.\d{1,3}){3}$/.test(x); })) return "Each IP address must look like 203.0.113.10."; if (ips.indexOf("203.0.113.10") === -1) return "Add this device's address (203.0.113.10) so you don't lock yourself out."; }
      if (v.authorization === "computers" && !st.settings.security.computers.some(function (c) { return c.id === here; })) return "Authorize this computer first so you don't lock yourself out.";
      Object.assign(st.settings.security, { authorization: v.authorization, ips: ips, passwordMin: v.passwordMin || 8, sso: !!v.sso });
    }, { extra: h`<h3 class="qb-h4">Authorized computers</h3><ul class="qb-bullets">${comps.length ? comps : h`<li class="qb-sub">None yet.</li>`}</ul>${QB.btn("Authorize this computer", "stCompAdd")}` });
  } });
  S.deps.security = function (b) { show(b, "ips", val(b, "authorization") === "ips"); };
  QB.act("stCompAdd", function () { var id = QB.sess.deviceId; QB.mut(function (st) { var c = st.settings.security.computers; if (!c.some(function (x) { return x.id === id; })) c.push({ id: id, name: "Chrome on " + (QB.sess.deviceId || "this computer"), at: TS.clock.today() }); }); QB.toast("This computer is authorized."); });
  QB.act("stCompRm", function (el) { var i = +el.getAttribute("data-i"); QB.mut(function (st) { st.settings.security.computers.splice(i, 1); }); QB.toast("Computer removed."); });
  /** Sign-in gate used by the sign-in screen. Returns a message when this device may not sign in. */
  QB.authBlock = function (user) {
    var sec = QB.st().settings.security;
    if (QB.isAdmin(user)) return null;
    if (sec.authorization === "computers" && !sec.computers.some(function (c) { return c.id === QB.sess.deviceId; })) return "This computer isn't authorized. Ask " + QB.st().company.adminContact + " to authorize it.";
    if (sec.authorization === "ips" && sec.ips.indexOf("203.0.113.10") === -1) return "Your network address isn't approved. Ask " + QB.st().company.adminContact + " for help.";
    return null;
  };

  /* ---------------- approvals, selector, schedule, mobile ---------------- */
  S.add({ id: "approvals", group: "Time tracking", label: "Approvals", show: function () { return QB.addon("approvals"); }, render: function () {
    var a = QB.st().settings.approvals;
    return S.form("approvals", "Approvals", [{ k: "requireSubmit", label: "Team members submit their timesheets before approval", type: "checkbox", help: "When off, managers can approve any time without a submission." }], a, function (v, st) { st.settings.approvals.requireSubmit = !!v.requireSubmit; }, { intro: "Approving locks time through the end of the report range. Unapprove to unlock it." });
  } });
  S.add({ id: "time-card", group: "Time tracking", label: "Time card selector", show: function () { return QB.addon("timeCardSelector"); }, render: function () {
    var t = QB.st().settings.timeCardSelector;
    return S.form("time-card", "Time card selector", [{ k: "tools", label: "Tools team members can use", type: "multicheck", options: [{ value: "clock", label: "Time clock" }, { value: "manual", label: "Weekly time card" }, { value: "slider", label: "Time slider" }, { value: "timesheets", label: "Timesheet list" }] }, { k: "defaultTool", label: "Opens to", type: "select", options: [{ value: "clock", label: "Time clock" }, { value: "manual", label: "Weekly time card" }, { value: "slider", label: "Time slider" }, { value: "timesheets", label: "Timesheet list" }] }], { tools: Object.keys(t.tools).filter(function (k) { return t.tools[k]; }), defaultTool: t.defaultTool }, function (v, st) {
      if (!v.tools.length) return "Turn on at least one tool.";
      if (v.tools.indexOf(v.defaultTool) === -1) return "The default tool must be one of the tools that are turned on.";
      var tl = {}; ["clock", "manual", "slider", "timesheets"].forEach(function (k) { tl[k] = v.tools.indexOf(k) !== -1; }); st.settings.timeCardSelector = { tools: tl, defaultTool: v.defaultTool };
    }, { intro: "Administrators and managers always see every tool." });
  } });
  S.add({ id: "schedule", group: "Time tracking", label: "Schedule preferences", show: function () { return QB.addon("schedule"); }, render: function () {
    var p = QB.st().settings.schedulePrefs;
    return S.form("schedule", "Schedule preferences", [{ k: "publishBy", label: "Who can publish the schedule", type: "select", options: [{ value: "managers", label: "Managers and administrators" }, { value: "admins", label: "Administrators only" }] }, { k: "openShifts", label: "Use open shifts", type: "checkbox" }, { k: "claimOpenShifts", label: "Team members can claim open shifts", type: "checkbox" }, { k: "showTotals", label: "Show weekly totals on the schedule", type: "checkbox" }], p, function (v, st) { Object.assign(st.settings.schedulePrefs, { publishBy: v.publishBy, openShifts: !!v.openShifts, claimOpenShifts: !!v.claimOpenShifts, showTotals: !!v.showTotals }); });
  } });
  S.add({ id: "mobile", group: "Time tracking", label: "Mobile app", render: function () {
    var m = QB.st().settings.mobile;
    return S.form("mobile", "Mobile app", [{ k: "requireLocation", label: "Require location services to be on to clock in", type: "checkbox" }, { k: "hideHours", label: "Hide hour totals in the app", type: "checkbox" }, { k: "autoTz", label: "Use the phone's time zone", type: "checkbox" }], m, function (v, st) { Object.assign(st.settings.mobile, { requireLocation: !!v.requireLocation, hideHours: !!v.hideHours, autoTz: !!v.autoTz }); });
  } });

  /* ---------------- kiosk ---------------- */
  S.add({ id: "kiosk", group: "Time tracking", label: "Time Clock Kiosk", show: function () { return QB.addon("kiosk"); }, render: function () {
    var s = QB.st();
    return h`${QB.card("Kiosk devices", h`<div class="qb-toolbar"><span class="qb-sub">Install the kiosk on a shared tablet. It is authorized with a six digit code.</span><span class="qb-spacer"></span>${QB.btn("Add kiosk", "ksAdd", {}, { kind: "primary", icon: "plus" })}</div><div class="qb-tablewrap"><table class="qb-table"><thead><tr><th>Name</th><th>Status</th><th>Last active</th><th>Photo</th><th></th></tr></thead><tbody>${s.kiosks.map(function (k) { return h`<tr><td>${k.name}</td><td>${k.authorized ? QB.statusBadge("Active") : h`${TS.ui.badge("Waiting for code " + k.code, "amber")}`}</td><td>${k.lastActive ? QB.fmt.ago(k.lastActive) : "Never"}</td><td>${k.prefs.requirePhoto ? "Required" : "Off"}</td><td class="qb-rowact">${QB.iconBtn("gear", "ksEdit", { id: k.id }, "Settings for " + k.name)}${k.authorized ? QB.iconBtn("lock", "ksRevoke", { id: k.id }, "Revoke " + k.name) : QB.btn("Open kiosk", "ksOpen", { id: k.id })}${QB.iconBtn("trash", "ksDelete", { id: k.id }, "Delete " + k.name)}</td></tr>`; })}</tbody></table></div>`)}${S.form("kiosk-defaults", "Kiosk defaults", [{ k: "inactivitySec", label: "Return to the start screen after (seconds)", type: "number", min: 5, max: 120 }], s.settings.kioskDefaults, function (v, st) { st.settings.kioskDefaults.inactivitySec = v.inactivitySec || 10; })}`;
  } });
  QB.act("ksAdd", function () {
    QB.formModal({ title: "Add kiosk", fields: [{ k: "name", label: "Kiosk name", required: true, maxlength: 40 }], values: {}, onSubmit: function (v) {
      if (QB.st().kiosks.some(function (k) { return k.name.toLowerCase() === v.name.toLowerCase(); })) return "A kiosk with that name already exists.";
      var code = String(100000 + Math.floor(Math.random() * 899999));
      QB.mut(function (st) { st.kiosks.push({ id: QB.nextId("k"), name: v.name, authorized: false, lastActive: null, code: code, prefs: { members: [], requirePhoto: true, language: "English", recordLocation: true, showList: true, showStatus: true, inactivitySec: 10, facialRecognition: false } }); });
      QB.toast("Kiosk added. On the tablet, choose Activate device and enter " + code + ".");
    } });
  });
  QB.act("ksOpen", function (el) { QB.sess.kiosk.deviceId = el.getAttribute("data-id"); QB.setSurface("kiosk"); });
  QB.act("ksEdit", function (el) {
    var k = TS.byId(QB.st().kiosks, el.getAttribute("data-id")), users = QB.users().filter(function (u) { return u.perms.pin_login; });
    QB.formModal({ title: "Kiosk settings: " + k.name, size: "md", values: { name: k.name, requirePhoto: k.prefs.requirePhoto, recordLocation: k.prefs.recordLocation, showList: k.prefs.showList, showStatus: k.prefs.showStatus, language: k.prefs.language, facial: k.prefs.facialRecognition, restrict: k.prefs.members.length ? "1" : "", members: k.prefs.members.slice(), inact: k.prefs.inactivitySec }, fields: [
      { k: "name", label: "Name", required: true, maxlength: 40 }, { k: "language", label: "Language", type: "select", options: ["English", "Spanish", "French"].map(function (l) { return { value: l, label: l }; }), half: true }, { k: "inact", label: "Return to start after (seconds)", type: "number", min: 5, max: 120, half: true },
      { k: "requirePhoto", label: "Take a photo at every punch", type: "checkbox" }, { k: "facial", label: "Match the photo to the person (facial recognition)", type: "checkbox" }, { k: "recordLocation", label: "Record the kiosk's location with each punch", type: "checkbox" }, { k: "showList", label: "Show a list of names", type: "checkbox" }, { k: "showStatus", label: "Show who is clocked in", type: "checkbox" },
      { k: "restrict", label: "Only some people can use this kiosk", type: "checkbox" }, { k: "members", label: "People allowed", type: "multicheck", options: users.map(function (u) { return { value: u.id, label: u.name }; }) }],
      onOpen: function (hd) { var b = hd.body; function sync() { show(b, "members", chk(b, "restrict")); } b.addEventListener("change", sync); sync(); },
      onSubmit: function (v) {
        if (v.restrict && !v.members.length) return "Choose who can use this kiosk, or turn the restriction off.";
        QB.mut(function (st) { var x = TS.byId(st.kiosks, k.id); x.name = v.name; x.prefs = { members: v.restrict ? v.members : [], requirePhoto: !!v.requirePhoto, language: v.language, recordLocation: !!v.recordLocation, showList: !!v.showList, showStatus: !!v.showStatus, inactivitySec: v.inact || 10, facialRecognition: !!v.facial }; });
        QB.toast("Kiosk settings saved.");
      } });
  });
  QB.act("ksRevoke", function (el) {
    var id = el.getAttribute("data-id"), k = TS.byId(QB.st().kiosks, id);
    QB.confirm({ title: "Revoke " + k.name + "?", message: "The device is signed out and needs a new code to be used again.", confirmLabel: "Revoke", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { var x = TS.byId(st.kiosks, id); x.authorized = false; x.code = String(100000 + Math.floor(Math.random() * 899999)); }); QB.toast("Kiosk revoked."); });
  });
  QB.act("ksDelete", function (el) {
    var id = el.getAttribute("data-id"), k = TS.byId(QB.st().kiosks, id);
    QB.confirm({ title: "Delete " + k.name + "?", message: "Punches already recorded stay in timesheets.", confirmLabel: "Delete", danger: true }).then(function (ok) { if (!ok) return; QB.mut(function (st) { st.kiosks = st.kiosks.filter(function (x) { return x.id !== id; }); }); QB.toast("Kiosk deleted."); });
  });

  /* ---------------- feature add-ons ---------------- */
  var SETTINGS_FOR = { breaks: "breaks", rounding: "rounding", overtimeAlerts: "overtime-alerts", timeOffCodes: "time-off", kiosk: "kiosk", schedule: "schedule", timeCardSelector: "time-card", payRateEngine: "pay-rate", approvals: "approvals", customFields: null, qbo: null };
  S.add({ id: "addons", group: "Company", label: "Feature add-ons", render: function () {
    var s = QB.st(), cats = ["Time Entry", "Approvals", "Payroll", "Reporting", "Integration"];
    var tile = function (a) {
      var on = !!s.addons[a.id], blocked = (a.elite && !QB.plan.elite()) ? "Needs Elite" : (a.notIfIntegrated && QB.integrated() && !on) ? "Unavailable with an integration" : "";
      var link = on && SETTINGS_FOR[a.id] ? h` ${QB.link("Settings", "settingsGo", { id: SETTINGS_FOR[a.id] })}` : on && (a.id === "qbo" || QB.PAYROLL_CONNECTORS.indexOf(a.id) !== -1 || a.id === "qbd" || a.id === "api") ? h` ${QB.link("Open integration", "go", { path: "/integrations" + (a.id === "qbo" ? "/qbo" : "") })}` : "";
      return h`<div class="qb-addon ${on ? "is-on" : ""}"><div><strong>${a.name}</strong> ${on ? TS.ui.badge("Installed", "green") : ""}</div><p class="qb-sub">${a.desc}</p><div class="qb-addon-f">${blocked ? h`<span class="qb-sub">${blocked}</span>` : on ? QB.btn("Uninstall", "adToggle", { id: a.id }) : QB.btn("Install", "adToggle", { id: a.id }, { kind: "primary" })}${link}</div></div>`;
    };
    return h`${cats.map(function (c) { var l = QB.ADDONS.filter(function (a) { return a.cat === c; }); return l.length ? h`<section class="qb-card"><header class="qb-card-h"><h2>${c}</h2></header><div class="qb-card-b qb-addons">${l.map(tile)}</div></section>` : ""; })}`;
  } });
  var UNINSTALL_NOTE = { approvals: "Existing approvals stay locked, but people can no longer submit or approve until you reinstall it.", timeOffCodes: "Balances and requests are kept. Time off can't be requested while it is off.", kiosk: "Kiosk devices stop working. Punches already recorded stay.", payRateEngine: "Overtime goes back to the basic weekly and daily rules.", customFields: "Field values stay but are hidden.", breaks: "Break rules stop applying. Recorded breaks stay.", schedule: "Shifts are kept but hidden.", qbo: "The QuickBooks Online connection is disconnected. Exported time keeps its exported status." };
  QB.act("adToggle", function (el) {
    var id = el.getAttribute("data-id"), a = TS.byId(QB.ADDONS, id), on = !!QB.st().addons[id];
    function flip() { QB.mut(function (st) { st.addons[id] = !on; if (id === "payRateEngine" && on) st.settings.payroll.usePRE = false; if (id === "qbo" && on) st.qbo.connected = false; }); QB.sysLog("Add-on " + (on ? "uninstalled" : "installed"), a.name); QB.toast(a.name + (on ? " uninstalled." : " installed.")); }
    if (!on) { if (a.elite && !QB.plan.elite()) return QB.err(a.name + " needs QuickBooks Time Elite."); if (a.notIfIntegrated && QB.integrated()) return QB.err("Invoicing isn't available while an integration is connected."); return flip(); }
    QB.confirm({ title: "Uninstall " + a.name + "?", message: UNINSTALL_NOTE[id] || "You can install it again at any time.", confirmLabel: "Uninstall", danger: true }).then(function (ok) { if (ok) flip(); });
  });
})();
