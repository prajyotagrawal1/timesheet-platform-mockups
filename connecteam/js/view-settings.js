/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: Time Clock settings (General, Time Tracking, Payroll, Limitations, Location tracking,
 * Geofences, NFC, Shift Entries, Reminders, Notifications, Timesheet issues, Auto Reports, Integrations).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var W = CT.w;
  var K = CT.K;

  var TABS = [
    { id: "general", label: "General" }, { id: "tracking", label: "Time Tracking" }, { id: "payroll", label: "Payroll" }, { id: "limitations", label: "Limitations", feature: "limitations" },
    { id: "location", label: "Location tracking" }, { id: "geofences", label: "Geofences" }, { id: "nfc", label: "NFC" }, { id: "shiftEntries", label: "Shift Entries", feature: "shiftEntries" },
    { id: "reminders", label: "Reminders" }, { id: "notifications", label: "Notifications" }, { id: "issues", label: "Timesheet issues" }, { id: "autoReports", label: "Auto Reports", feature: "autoReports" }, { id: "integrations", label: "Integrations" },
  ];
  var DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];

  function getPath(o, path) { return path.split(".").reduce(function (x, k) { return x == null ? x : x[k]; }, o); }
  function setPath(o, path, v) { var p = path.split("."); var last = p.pop(); var t = p.reduce(function (x, k) { return (x[k] = x[k] == null ? {} : x[k]); }, o); t[last] = v; }

  /* ---------------- generic row renderer ---------------- */
  function row(clock, r) {
    var cfg = clock.settings;
    if (r.show && !r.show(cfg)) return "";
    var v = r.path ? getPath(cfg, r.path) : null;
    var locked = r.feature && !CT.plan.has(r.feature);
    var attrs = 'data-clock="' + clock.id + '" data-path="' + r.path + '" data-t="' + r.type + '"' + (r.num ? ' data-num="1"' : "") + (r.min != null ? ' data-min="' + r.min + '"' : "") + (r.max != null ? ' data-max="' + r.max + '"' : "") + (locked ? ' data-locked="' + r.feature + '"' : "");
    var ctl = "";
    var id = "s_" + (r.path || r.id).replace(/\W/g, "_");
    if (r.type === "toggle") ctl = CT.switchEl(r.path, !!v, 'data-c="setf" ' + attrs, r.label);
    else if (r.type === "number") ctl = h`<input class="ts-input ct-w-s" type="number" id="${id}" value="${v}" data-c="setf" ${TS.raw(attrs)} ${r.min != null ? TS.raw('min="' + r.min + '"') : ""} ${r.max != null ? TS.raw('max="' + r.max + '"') : ""} ${r.step ? TS.raw('step="' + r.step + '"') : ""} aria-label="${r.label}"> ${r.unit ? h`<span class="ct-unit">${r.unit}</span>` : ""}`;
    else if (r.type === "time") ctl = h`<input class="ts-input ct-w-s" type="time" id="${id}" value="${v}" data-c="setf" ${TS.raw(attrs)} aria-label="${r.label}">`;
    else if (r.type === "text") ctl = h`<input class="ts-input" type="text" id="${id}" value="${v}" data-c="setf" ${TS.raw(attrs)} aria-label="${r.label}">`;
    else if (r.type === "select") ctl = h`<select class="ts-select ct-w-m" id="${id}" data-c="setf" ${TS.raw(attrs)} aria-label="${r.label}">${(typeof r.options === "function" ? r.options(cfg) : r.options).map(function (o) { var ov = typeof o === "object" ? o.value : o; var ol = typeof o === "object" ? o.label : o; return h`<option value="${ov}" ${String(ov) === String(v) ? TS.raw("selected") : ""}>${ol}</option>`; })}</select>`;
    else if (r.type === "days") ctl = h`<div class="ct-daychips" role="group" aria-label="${r.label}">${DAYS.map(function (d) { return h`<label class="ct-daychip ${(v || []).indexOf(d[0]) !== -1 ? "is-on" : ""}"><input type="checkbox" data-c="setDays" data-clock="${clock.id}" data-path="${r.path}" data-day="${d[0]}" ${(v || []).indexOf(d[0]) !== -1 ? TS.raw("checked") : ""}> ${d[1]}</label>`; })}</div>`;
    else if (r.type === "checks") ctl = h`<div class="ct-daychips" role="group" aria-label="${r.label}">${r.options.map(function (o) { return h`<label class="ct-daychip ${(v || []).indexOf(o.value) !== -1 ? "is-on" : ""}"><input type="checkbox" data-c="setChecks" data-clock="${clock.id}" data-path="${r.path}" data-val="${o.value}" ${(v || []).indexOf(o.value) !== -1 ? TS.raw("checked") : ""}> ${o.label}</label>`; })}</div>`;
    else if (r.type === "custom") ctl = r.html(cfg, clock);
    return h`<div class="ct-srow ${locked ? "is-locked" : ""}" data-testid="srow-${r.path || r.id}"><div class="ct-srow-t"><label for="${id}">${r.label}</label>${locked ? W.lockPill(r.feature) : ""}${r.hint ? h`<small>${r.hint}</small>` : ""}</div><div class="ct-srow-c">${ctl}</div></div>`;
  }
  function section(clock, title, desc, rows, feature) {
    var inner = h`<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>${title}</h3>${desc ? h`<p class="ct-hint">${desc}</p>` : ""}</div></div>${rows.map(function (r) { return row(clock, r); })}</section>`;
    return feature ? W.gated(feature, inner) : inner;
  }
  function saveSetting(clock, path, v, label, silentToast) {
    var me = CT.meId();
    if (!CT.can("editSettings", { actor: me, clockId: clock.id })) { CT.err("You don't have the \u201cEdit Settings\u201d permission for this time clock."); CT.scheduleRender(); return false; }
    CT.mut(function (S) {
      var c = S.clocks.filter(function (x) { return x.id === clock.id; })[0];
      var old = getPath(c.settings, path);
      setPath(c.settings, path, v);
      CT.audit("Changed time clock setting", c.name, (label || path) + ": " + JSON.stringify(old) + " \u2192 " + JSON.stringify(v));
    });
    if (!silentToast) CT.toast("Setting saved");
    return true;
  }
  CT.saveSetting = saveSetting;
  CT.onChange("setf", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var t = el.getAttribute("data-t");
    var path = el.getAttribute("data-path");
    var lock = el.getAttribute("data-locked");
    if (lock && !CT.plan.has(lock)) { CT.upgradeModal(lock); CT.scheduleRender(); return; }
    var v;
    if (t === "toggle") v = el.checked;
    else if (t === "number") {
      v = el.value === "" ? NaN : Number(el.value);
      var mn = el.getAttribute("data-min");
      var mx = el.getAttribute("data-max");
      if (isNaN(v) || (mn != null && v < +mn) || (mx != null && v > +mx)) { CT.err("Enter a number between " + (mn != null ? mn : "0") + " and " + (mx != null ? mx : "any") + "."); CT.scheduleRender(); return; }
    } else {
      v = el.value;
      if (el.getAttribute("data-num") === "1" && v !== "" && !isNaN(Number(v))) v = Number(v);
    }
    if (path === "general.autoClockOutH" && v < clock.settings.general.dailyLimitH && clock.settings.general.dailyLimitOn) { CT.err("The automatic clock-out has to be later than the daily limit (" + clock.settings.general.dailyLimitH + " hours)."); CT.scheduleRender(); return; }
    if (path === "general.dailyLimitH" && clock.settings.general.autoClockOutOn && v > clock.settings.general.autoClockOutH) { CT.err("The daily limit can't be longer than the automatic clock-out (" + clock.settings.general.autoClockOutH + " hours)."); CT.scheduleRender(); return; }
    saveSetting(clock, path, v, el.getAttribute("aria-label"));
  });
  CT.onChange("setDays", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var path = el.getAttribute("data-path");
    var d = Number(el.getAttribute("data-day"));
    var cur = getPath(clock.settings, path).slice();
    var i = cur.indexOf(d);
    if (el.checked && i === -1) cur.push(d); else if (!el.checked && i !== -1) cur.splice(i, 1);
    saveSetting(clock, path, cur.sort(), path);
  });
  CT.onChange("setChecks", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var path = el.getAttribute("data-path");
    var val = el.getAttribute("data-val");
    var cur = getPath(clock.settings, path).slice();
    var i = cur.indexOf(val);
    if (el.checked && i === -1) cur.push(val); else if (!el.checked && i !== -1) cur.splice(i, 1);
    if (path === "tracking.devices" && !cur.length) { CT.err("Keep at least one device enabled."); CT.scheduleRender(); return; }
    saveSetting(clock, path, cur, path);
  });

  /* ---------------- page ---------------- */
  CT.pages.clockSettings = function (clock, tab, route) {
    var me = CT.meId();
    CT.pageMeta = { crumbs: [{ label: "Overview", href: "#/overview" }, { label: "Time Clock", href: "#/timeclock" }, { label: clock.name, href: "#/timeclock/" + clock.id + "/today" }, "Settings"] };
    if (!CT.can("view", { actor: me, clockId: clock.id })) return h`<div class="ct-pad">${CT.noAccess("Settings")}</div>`;
    var canEdit = CT.can("editSettings", { actor: me, clockId: clock.id });
    var def = TABS.filter(function (t) { return t.id === tab; })[0] || TABS[0];
    var body = (SETTINGS[def.id] || SETTINGS.general)(clock, route);
    return h`<div class="ct-pad"><div class="ct-clockhead"><div class="ct-clockhead-t"><a class="ct-back" href="#/timeclock/${clock.id}/today" aria-label="Back to the time clock">${CT.i("arrowLeft", 16)}</a><div><h1>${clock.name} settings</h1><p>${canEdit ? "Changes save automatically." : "View only. You need the Edit Settings permission to change these."}</p></div></div></div>
      <div class="ct-setlayout"><nav class="ct-settabs" aria-label="Time clock settings">${TABS.map(function (t) { return h`<a class="ct-settab ${t.id === def.id ? "is-active" : ""}" href="#/timeclock/${clock.id}/settings/${t.id}" ${t.id === def.id ? TS.raw('aria-current="page"') : ""}>${t.label}${t.feature && !CT.plan.has(t.feature) ? CT.i("lock", 11) : ""}</a>`; })}</nav><div class="ct-setbody ${canEdit ? "" : "is-readonly"}" ${canEdit ? "" : TS.raw("inert")}>${body}</div></div></div>`;
  };

  var userPick = function () { return CT.S().users.filter(function (u) { return !u.archived; }).map(function (u) { return { value: u.id, label: u.name }; }); };
  var SETTINGS = {};

  SETTINGS.general = function (clock) {
    return h`${section(clock, "Working days and hours", "Used for empty-day issues, daily limits and scheduled-versus-worked comparisons.", [
      { type: "days", path: "general.workDays", label: "Work days" },
      { type: "time", path: "general.defaultStart", label: "Default shift start", hint: "Used when an admin adds hours." },
      { type: "time", path: "general.defaultEnd", label: "Default shift end" },
    ])}${section(clock, "Hour limits", "", [
      { type: "toggle", path: "general.dailyLimitOn", label: "Daily limit", hint: "Notify admins and users when someone is clocked in too long.", feature: "dailyLimit" },
      { type: "number", path: "general.dailyLimitH", label: "Daily limit (hours)", min: 1, max: 24, unit: "hours", show: function (c) { return c.general.dailyLimitOn; }, feature: "dailyLimit" },
      { type: "toggle", path: "general.autoClockOutOn", label: "Automatic clock out", hint: "Clock users out if they forget.", feature: "autoClockOut" },
      { type: "number", path: "general.autoClockOutH", label: "Clock out after (hours)", min: 1, max: 24, unit: "hours", show: function (c) { return c.general.autoClockOutOn; }, feature: "autoClockOut" },
      { type: "number", path: "general.overtimeWarnH", label: "Warn admins at (weekly hours)", min: 1, max: 80, unit: "hours", hint: "Sends an \u201capproaching overtime\u201d notification.", feature: "overtime" },
    ])}${section(clock, "Timesheet display", "", [
      { type: "toggle", path: "general.schedVsWorked", label: "Show scheduled vs worked", feature: "schedVsActual" },
      { type: "number", path: "general.svwHighlight", label: "Highlight difference over (minutes)", min: 0, max: 240, unit: "min", show: function (c) { return c.general.schedVsWorked; }, feature: "schedVsActual" },
      { type: "select", path: "general.showPayRates", label: "Who sees pay rates on timesheets", options: [{ value: "admins", label: "Admins with permission" }, { value: "users", label: "Admins and the user" }], feature: "payRates" },
      { type: "select", path: "general.rounding", num: true, label: "Round time entries", hint: "Rounds start and end times when pay is calculated.", feature: "rounding", options: [{ value: 0, label: "Don't round" }, { value: 5, label: "5 minutes" }, { value: 6, label: "6 minutes" }, { value: 10, label: "10 minutes" }, { value: 15, label: "15 minutes" }, { value: 30, label: "30 minutes" }] },
    ])}`;
  };
  SETTINGS.tracking = function (clock) {
    var devs = [{ value: "mobile", label: "Mobile app" }, { value: "pc", label: "Computer" }, { value: "kiosk", label: "Kiosk" }, { value: "nfc", label: "NFC tag" }];
    return h`${section(clock, "Where users can clock in", "", [
      { type: "checks", path: "tracking.devices", label: "Allowed devices", options: devs, hint: "NFC and Kiosk depend on your plan.", feature: "trackOptions" },
      { type: "toggle", path: "tracking.kioskOnly", label: "Kiosk only", hint: "Users can only clock in at a kiosk.", feature: "kioskOnly" },
      { type: "toggle", path: "tracking.clockScheduled", label: "Allow clocking in to scheduled shifts" },
      { type: "toggle", path: "tracking.clockUnscheduled", label: "Allow clocking in without a scheduled shift" },
      { type: "toggle", path: "tracking.timesheetsApp", label: "Timesheets app mode", hint: "Users can't clock in/out. They add shifts manually on mobile and web (no Time Clock tab)." },
    ])}${section(clock, "Timesheets for users", "", [
      { type: "toggle", path: "tracking.timesheetAccess", label: "Users can view their timesheets" },
      { type: "toggle", path: "tracking.userAdd", label: "Users can add shifts and breaks manually" },
      { type: "toggle", path: "tracking.userAddApproval", label: "Added shifts need admin approval", show: function (c) { return c.tracking.userAdd; }, feature: "modifyApprovals" },
      { type: "toggle", path: "tracking.userEdit", label: "Users can edit and delete shifts and breaks" },
      { type: "toggle", path: "tracking.userEditApproval", label: "Edits need admin approval", show: function (c) { return c.tracking.userEdit; }, feature: "modifyApprovals" },
      { type: "toggle", path: "tracking.futureDates", label: "Allow entries on future dates" },
    ])}`;
  };
  SETTINGS.payroll = function (clock) {
    var cfg = clock.settings.payroll;
    var users = userPick();
    return h`${section(clock, "Pay period", "Defines the timesheet period, the overtime week and the payday.", [
      { type: "select", path: "payroll.cycle", label: "Payroll cycle", options: K.CYCLES, feature: "payrollPeriod" },
      { type: "select", path: "payroll.weekStart", num: true, label: "Week starts on", options: [{ value: 1, label: "Monday" }, { value: 0, label: "Sunday" }, { value: 6, label: "Saturday" }] },
      { type: "text", path: "payroll.closingDate", label: "First period start date (YYYY-MM-DD)", show: function (c) { return ["2w", "4w"].indexOf(c.payroll.cycle) !== -1; }, hint: "Anchors repeating 2 and 4 week periods." },
      { type: "number", path: "payroll.twiceFirst", label: "First period ends on day", min: 1, max: 28, show: function (c) { return c.payroll.cycle === "twice"; } },
      { type: "number", path: "payroll.payDateOffset", label: "Payday (days after the period ends)", min: 0, max: 30, unit: "days", show: function (c) { return ["2w", "4w", "twice", "none"].indexOf(c.payroll.cycle) !== -1; } },
      { type: "select", path: "payroll.payDateWeekday", num: true, label: "Payday weekday", options: [{ value: 5, label: "Friday" }, { value: 4, label: "Thursday" }, { value: 3, label: "Wednesday" }, { value: 1, label: "Monday" }], show: function (c) { return c.payroll.cycle === "1w"; } },
      { type: "toggle", path: "payroll.overnightStartDay", label: "Overnight shifts count on the start day" },
    ])}${section(clock, "Approvals", "Employees send timesheets for approval, approvers lock the period.", [
      { type: "toggle", path: "payroll.approvalOn", label: "Timesheet approval", feature: "tsApproval" },
      { type: "toggle", path: "payroll.requireSubmit", label: "Users have to submit their timesheet", show: function (c) { return c.payroll.approvalOn; }, feature: "employeeSubmit" },
      { type: "custom", id: "approvers", label: "Approvers", hint: "Admins who can approve timesheets.", show: function (c) { return c.payroll.approvalOn; }, html: function (c) { return h`<span>${c.payroll.approvers.map(CT.userName).join(", ") || "None"}</span> <button type="button" class="ts-btn" data-a="setPeople" data-clock="${clock.id}" data-path="payroll.approvers" data-title="Approvers">Edit</button>`; } },
      { type: "custom", id: "reopeners", label: "Who can reopen timesheets", show: function (c) { return c.payroll.approvalOn; }, html: function (c) { return h`<span>${c.payroll.reopeners.map(CT.userName).join(", ") || "None"}</span> <button type="button" class="ts-btn" data-a="setPeople" data-clock="${clock.id}" data-path="payroll.reopeners" data-title="Who can reopen timesheets">Edit</button>`; } },
      { type: "toggle", path: "payroll.preventSelf", label: "Prevent admins from approving their own timesheet", show: function (c) { return c.payroll.approvalOn; } },
      { type: "toggle", path: "payroll.closePeriods", label: "Allow closing pay periods", hint: "Needs the Payroll Manager permission.", feature: "closePeriods" },
      { type: "toggle", path: "payroll.remindUsers", label: "Remind users to submit", show: function (c) { return c.payroll.approvalOn; }, feature: "reminders" },
      { type: "number", path: "payroll.remindUsersDays", label: "Days before the period ends", min: 0, max: 14, show: function (c) { return c.payroll.approvalOn && c.payroll.remindUsers; } },
      { type: "toggle", path: "payroll.remindAdmins", label: "Remind approvers", show: function (c) { return c.payroll.approvalOn; }, feature: "reminders" },
    ])}${W.gated("payRates", h`<section class="ct-card ct-sset" data-testid="location-pay-rules"><div class="ct-card-h"><div><h3>Location-based pay rates</h3><p class="ct-hint">Override hourly rates after enough hours at a branch or on a job. Rates apply when timesheets are calculated.</p></div><button type="button" class="ts-btn ts-btn-primary" data-a="lprAdd">${CT.i("plus", 14)} Add rule</button></div>
      <table class="ct-table ct-table-s"><thead><tr><th>Rule</th><th>Branch</th><th>Job</th><th>After (hours)</th><th>Rate</th><th></th></tr></thead><tbody>${(CT.S().locationPayRules || []).map(function (lr) {
        return h`<tr><td>${lr.name}</td><td>${lr.branchId || "Any"}</td><td>${lr.jobId ? CT.jobName(lr.jobId) : "Any"}</td><td>${lr.afterHours || 0}</td><td>${CT.money(lr.rate)}</td><td class="ct-r">${W.iconBtn("pen", "lprEdit", "Edit", 'data-id="' + lr.id + '"')}${W.iconBtn("trash", "lprDel", "Delete", 'data-id="' + lr.id + '"')}</td></tr>`;
      })}${(CT.S().locationPayRules || []).length ? "" : h`<tr><td colspan="6">${CT.empty("pin", "No location rules", "Add a rule to pay different rates by site.")}</td></tr>`}</tbody></table></section>`)}`;
  };
  function lprForm(rule) {
    var jobs = [{ value: "", label: "Any job" }].concat(CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived; }).map(function (j) { return { value: j.id, label: j.name }; }));
    var branches = [{ value: "", label: "Any branch" }].concat(CT.S().locations.map(function (l) { return { value: l.id, label: l.name }; }));
    CT.form({
      title: rule ? "Edit location pay rule" : "Add location pay rule",
      fields: [
        { name: "name", label: "Name", required: true, value: rule ? rule.name : "" },
        { name: "branchId", label: "Branch", type: "select", options: branches, value: rule ? rule.branchId || "" : "" },
        { name: "jobId", label: "Job", type: "select", options: jobs, value: rule ? rule.jobId || "" : "" },
        { name: "afterHours", label: "After hours worked at site", type: "number", min: 0, value: rule ? rule.afterHours || 0 : 0 },
        { name: "rate", label: "Hourly rate ($)", type: "number", min: 0, step: "0.01", required: true, value: rule ? rule.rate : "" },
      ],
      onSubmit: function (v) {
        CT.mut(function (S) {
          S.locationPayRules = S.locationPayRules || [];
          var row = rule ? S.locationPayRules.filter(function (x) { return x.id === rule.id; })[0] : null;
          if (!row) { row = { id: CT.nid("lpr") }; S.locationPayRules.push(row); }
          Object.assign(row, { name: v.name, branchId: v.branchId || null, jobId: v.jobId || null, afterHours: Number(v.afterHours) || 0, rate: Number(v.rate) });
          CT.audit(rule ? "Edited location pay rule" : "Added location pay rule", row.name);
        });
        CT.toast("Rule saved.");
        return true;
      },
    });
  }
  CT.on("lprAdd", function () { if (CT.gate("payRates")) lprForm(null); });
  CT.on("lprEdit", function (el) {
    var id = el.getAttribute("data-id");
    var rule = (CT.S().locationPayRules || []).filter(function (r) { return r.id === id; })[0];
    if (rule) lprForm(rule);
  });
  CT.on("lprDel", function (el) {
    var id = el.getAttribute("data-id");
    CT.ask({ title: "Delete this rule?", confirmLabel: "Delete", danger: true }).then(function (y) {
      if (!y) return;
      CT.mut(function (S) { S.locationPayRules = (S.locationPayRules || []).filter(function (r) { return r.id !== id; }); });
      CT.toast("Rule deleted.");
    });
  });
  CT.on("setPeople", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var path = el.getAttribute("data-path");
    var cur = getPath(clock.settings, path);
    var admins = CT.S().users.filter(function (u) { return CT.isAdminUser(u) && !u.archived; }).map(function (u) { return { value: u.id, label: u.name + " (" + CT.roleLabel(u) + ")" }; });
    CT.form({ title: el.getAttribute("data-title"), fields: [{ name: "ids", label: "Choose admins", type: "multi", options: admins, value: cur }], onSubmit: function (v) {
      if (!v.ids.length) return "Pick at least one admin.";
      if (saveSetting(clock, path, v.ids, el.getAttribute("data-title"))) return true;
      return false;
    } });
  });
  SETTINGS.limitations = function (clock) {
    var L = clock.settings.limitations;
    var groups = CT.S().smartGroups;
    return h`${W.gated("limitations", h`${section(clock, "Clock-in limitations", "Control when users are allowed to clock in.", [
      { type: "toggle", path: "limitations.clockInWindow", label: "Only allow clock in close to the scheduled start" },
      { type: "number", path: "limitations.windowMin", label: "Minutes before the shift start", min: 0, max: 240, unit: "min", show: function (c) { return c.limitations.clockInWindow; } },
      { type: "toggle", path: "limitations.shiftOnly", label: "Only allow clock in during scheduled shifts" },
      { type: "toggle", path: "limitations.autoOutAtShiftEnd", label: "Clock users out automatically at shift end" },
      { type: "select", path: "limitations.autoOutMode", label: "Clock out", options: [{ value: "at", label: "At shift end" }, { value: "after", label: "After the shift end plus a buffer" }], show: function (c) { return c.limitations.autoOutAtShiftEnd; } },
      { type: "number", path: "limitations.autoOutAfterMin", label: "Buffer after shift end", min: 0, max: 240, unit: "min", show: function (c) { return c.limitations.autoOutAtShiftEnd && c.limitations.autoOutMode !== "at"; } },
    ])}<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>Custom limitations by group</h3><p class="ct-hint">Override the minutes-before-start window for a Smart Group.</p></div><button type="button" class="ts-btn" data-a="limAdd" data-clock="${clock.id}">${CT.i("plus", 14)} Add custom limitation</button></div>
      ${Object.keys(L.custom || {}).length ? h`<table class="ct-table ct-table-s"><tbody>${Object.keys(L.custom).map(function (gid) { var g = CT.group(gid); return h`<tr><td>${g ? g.name : gid}</td><td>${L.custom[gid]} min before the shift</td><td class="ct-r">${W.iconBtn("trash", "limDel", "Remove limitation for " + (g ? g.name : gid), 'data-clock="' + clock.id + '" data-g="' + gid + '"')}</td></tr>`; })}</tbody></table>` : h`<p class="ct-hint ct-pad-s">No custom limitations yet.</p>`}</section>`)}`;
  };
  CT.on("limAdd", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    CT.form({ title: "Add custom limitation", fields: [{ name: "g", label: "Smart Group", type: "select", required: true, options: CT.S().smartGroups.map(function (g) { return { value: g.id, label: g.name }; }) }, { name: "m", label: "Minutes before the shift start", type: "number", min: 0, max: 240, value: 15, required: true }], onSubmit: function (v) {
      var cur = Object.assign({}, clock.settings.limitations.custom || {});
      cur[v.g] = v.m;
      return saveSetting(clock, "limitations.custom", cur, "Custom limitations") ? true : false;
    } });
  });
  CT.on("limDel", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var cur = Object.assign({}, clock.settings.limitations.custom);
    delete cur[el.getAttribute("data-g")];
    saveSetting(clock, "limitations.custom", cur, "Custom limitations");
  });
  SETTINGS.location = function (clock) {
    return h`${section(clock, "Location tracking", "How Connecteam records where users clock in and out.", [
      { type: "select", path: "location.mode", label: "Tracking mode", options: [{ value: "off", label: "Off" }, { value: "clock", label: "Clock in & out" }, { value: "breadcrumbs", label: "Breadcrumbs (live tracking)" }], hint: "Breadcrumbs record the route while someone is clocked in.", feature: "gps" },
      { type: "toggle", path: "location.required", label: "Require location to clock in", hint: "Users with location services off can't clock in.", show: function (c) { return c.location.mode !== "off"; } },
    ])}${section(clock, "Geofence rules", "Applies to jobs that have a geofence.", [
      { type: "select", path: "location.fenceMode", label: "When a user is outside the geofence", options: [{ value: "block", label: "Block clocking in" }, { value: "warn", label: "Warn but allow" }], feature: "geofence" },
      { type: "toggle", path: "location.approvalOutsideFence", label: "Admin approval for clocking out outside the geofence", feature: "geofence" },
      { type: "custom", id: "exempt", label: "Exempt users", hint: "These users aren't limited by geofences.", html: function (c) { return h`<span>${(c.location.exempt || []).map(CT.userName).join(", ") || "Nobody"}</span> <button type="button" class="ts-btn" data-a="setPeopleAny" data-clock="${clock.id}" data-path="location.exempt" data-title="Exempt users">Edit</button>`; } },
    ])}<p class="ct-hint">Manage the sites in <a href="#/timeclock/${clock.id}/settings/geofences">Geofences</a>.</p>`;
  };
  CT.on("setPeopleAny", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var path = el.getAttribute("data-path");
    CT.form({ title: el.getAttribute("data-title"), fields: [{ name: "ids", label: "Choose users", type: "multi", options: userPick(), value: getPath(clock.settings, path) }], onSubmit: function (v) { return saveSetting(clock, path, v.ids, el.getAttribute("data-title")) ? true : false; } });
  });

  /* ---------------- geofences ---------------- */
  SETTINGS.geofences = function (clock) {
    var S = CT.S();
    var cap = CT.plan.limit("geofences");
    var list = S.geofences.filter(function (g) { return g.clockIds.indexOf(clock.id) !== -1; });
    var can = CT.plan.has("geofence");
    var pins = list.map(function (g) { return g; });
    var minLat = Math.min.apply(null, pins.map(function (g) { return g.lat; }).concat([30.2])) - 0.01;
    var maxLat = Math.max.apply(null, pins.map(function (g) { return g.lat; }).concat([30.3])) + 0.01;
    var minLng = Math.min.apply(null, pins.map(function (g) { return g.lng; }).concat([-97.8])) - 0.01;
    var maxLng = Math.max.apply(null, pins.map(function (g) { return g.lng; }).concat([-97.7])) + 0.01;
    var px = function (lng) { return ((lng - minLng) / (maxLng - minLng)) * 560 + 20; };
    var py = function (lat) { return (1 - (lat - minLat) / (maxLat - minLat)) * 280 + 20; };
    var scale = 560 / ((maxLng - minLng) * 96000);
    return W.gated("geofence", h`<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>Sites and geofences</h3><p class="ct-hint">${list.length} of ${cap === Infinity ? "unlimited" : cap} geofences on ${W.hubPlan("ops")}. A geofence ties a radius to jobs and users.</p></div><button type="button" class="ts-btn ts-btn-primary" data-a="gfAdd" data-clock="${clock.id}">${CT.i("plus", 14)} Add site</button></div>
      <svg class="ct-map ct-map-s" viewBox="0 0 600 320" role="img" aria-label="Map of geofences"><rect width="600" height="320" fill="#EAF1F8"/><path d="M0 220 C120 180 220 260 340 200 S520 160 600 190" stroke="#CFE0F0" stroke-width="14" fill="none"/>${list.map(function (g) { return h`<circle cx="${px(g.lng)}" cy="${py(g.lat)}" r="${Math.max(14, g.radius * scale * 0.25)}" fill="#2D6CF6" fill-opacity=".18" stroke="#2D6CF6"/><circle cx="${px(g.lng)}" cy="${py(g.lat)}" r="4" fill="#0B3858"/><text x="${px(g.lng) + 8}" y="${py(g.lat) - 8}" font-size="11" fill="#0B3858">${g.name}</text>`; })}</svg>
      <table class="ct-table ct-table-s" data-testid="geofences"><thead><tr><th>Site</th><th>Address</th><th class="ct-r">Radius</th><th>Applies to</th><th>When a user leaves</th><th></th></tr></thead><tbody>${list.map(function (g, i) { return h`<tr><td><strong>${g.name}</strong>${i >= cap ? CT.badge("Over plan limit", "amber") : ""}</td><td>${g.address || g.lat.toFixed(4) + ", " + g.lng.toFixed(4)}</td><td class="ct-r ct-num">${g.radius} m</td><td>${g.jobs === "all" ? "All jobs" : g.jobs.map(function (j) { return CT.job(j) ? CT.job(j).name : j; }).join(", ")}</td><td>${{ nothing: "Do nothing", remind: "Remind the user", auto: "Clock out automatically" }[g.onLeave]}</td><td class="ct-r">${W.iconBtn("pen", "gfEdit", "Edit " + g.name, 'data-id="' + g.id + '" data-clock="' + clock.id + '"')}${W.iconBtn("trash", "gfDel", "Delete " + g.name, 'data-id="' + g.id + '"')}</td></tr>`; })}${list.length ? "" : h`<tr><td colspan="6">${CT.empty("pin", "No sites yet", "Add a site to limit where people can clock in.")}</td></tr>`}</tbody></table></section>`);
  };
  function gfForm(clock, g) {
    var S = CT.S();
    var places = TS.geo.places.filter(function (p) { return p.lat != null; });
    var jobs = S.jobs.filter(function (j) { return !j.parentId && !j.archived && j.clockIds.indexOf(clock.id) !== -1; });
    CT.form({
      title: g ? "Edit site" : "Add site",
      size: "lg",
      fields: [
        { name: "name", label: "Site name", required: true, value: g ? g.name : "", maxlength: 40 },
        { name: "place", label: "Pick a location", type: "select", options: [{ value: "", label: "Enter coordinates manually" }].concat(places.map(function (p) { return { value: p.id, label: p.name }; })), value: "", hint: "Choosing a place fills in the coordinates and address." },
        { name: "address", label: "Address", value: g ? g.address : "", half: true },
        { name: "radius", label: "Radius (meters)", type: "number", min: 25, max: 5000, value: g ? g.radius : 150, required: true, half: true },
        { name: "lat", label: "Latitude", type: "number", step: "0.0001", min: -90, max: 90, value: g ? g.lat : "", half: true },
        { name: "lng", label: "Longitude", type: "number", step: "0.0001", min: -180, max: 180, value: g ? g.lng : "", half: true },
        { name: "jobs", label: "Applies to", type: "multi", options: [{ value: "all", label: "All jobs" }].concat(jobs.map(function (j) { return { value: j.id, label: j.name }; })), value: g ? (g.jobs === "all" ? ["all"] : g.jobs) : ["all"] },
        { name: "onLeave", label: "When a user leaves the geofence", type: "select", options: [{ value: "nothing", label: "Do nothing" }, { value: "remind", label: "Remind the user to clock out" }, { value: "auto", label: "Clock the user out automatically" }], value: g ? g.onLeave : "remind", feature: "geoAutoClockOut" },
      ],
      onChange: function (v, hd) {
        if (v.place) { var p = TS.geo.places.filter(function (x) { return x.id === v.place; })[0]; if (p) { hd.el.querySelector('[name="lat"]').value = p.lat; hd.el.querySelector('[name="lng"]').value = p.lng; hd.el.querySelector('[name="address"]').value = p.name; } }
      },
      onSubmit: function (v) {
        if (v.lat === "" || v.lng === "") return "Enter coordinates or pick a location.";
        if (v.onLeave === "auto" && !CT.plan.has("geoAutoClockOut")) { CT.upgradeModal("geoAutoClockOut"); return false; }
        var jobsV = v.jobs.indexOf("all") !== -1 || !v.jobs.length ? "all" : v.jobs;
        if (!g && S.geofences.filter(function (x) { return x.clockIds.indexOf(clock.id) !== -1; }).length >= CT.plan.limit("geofences")) { CT.upgradeModal("geofence"); return false; }
        CT.mut(function (st) {
          if (g) { var x = st.geofences.filter(function (y) { return y.id === g.id; })[0]; Object.assign(x, { name: v.name, address: v.address, radius: v.radius, lat: v.lat, lng: v.lng, jobs: jobsV, onLeave: v.onLeave }); }
          else st.geofences.push({ id: CT.nid("gf"), name: v.name, type: "site", branchId: null, jobId: null, address: v.address, lat: v.lat, lng: v.lng, radius: v.radius, jobs: jobsV, onLeave: v.onLeave, clockIds: [clock.id] });
          CT.audit(g ? "Edited geofence" : "Added geofence", v.name, v.radius + " m");
        });
        CT.toast(g ? "Site updated." : "Site added.");
        return true;
      },
    });
  }
  CT.on("gfAdd", function (el) { gfForm(CT.clock(el.getAttribute("data-clock")), null); });
  CT.on("gfEdit", function (el) { gfForm(CT.clock(el.getAttribute("data-clock")), CT.S().geofences.filter(function (g) { return g.id === el.getAttribute("data-id"); })[0]); });
  CT.on("gfDel", function (el) {
    var id = el.getAttribute("data-id");
    var g = CT.S().geofences.filter(function (x) { return x.id === id; })[0];
    CT.ask({ title: "Delete " + g.name + "?", message: "Users will no longer be restricted to this site.", confirmLabel: "Delete", danger: true }).then(function (y) { if (y) { CT.mut(function (S) { S.geofences = S.geofences.filter(function (x) { return x.id !== id; }); CT.audit("Deleted geofence", g.name); }); CT.toast("Site deleted."); } });
  });

  /* ---------------- NFC ---------------- */
  SETTINGS.nfc = function (clock) {
    var S = CT.S();
    return W.gated("nfc", h`<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>NFC tags</h3><p class="ct-hint">Users tap a tag with their phone to clock in or out. Each tag can be limited to jobs.</p></div><span><button type="button" class="ts-btn" data-a="nfcOrder">${CT.i("send", 14)} Order NFC</button> <button type="button" class="ts-btn ts-btn-primary" data-a="nfcAdd">${CT.i("plus", 14)} Add NFC</button></span></div>
      <table class="ct-table ct-table-s" data-testid="nfc-table"><thead><tr><th>Tag ID</th><th>Name</th><th>Location</th><th>Jobs</th><th></th></tr></thead><tbody>${S.nfc.map(function (n) { return h`<tr><td><code>${n.id}</code></td><td>${n.display}</td><td>${CT.locLabel(n.location)}</td><td>${n.mode === "any" ? "Any job" : n.jobs.map(function (j) { return CT.job(j) ? CT.job(j).name : j; }).join(", ")}</td><td class="ct-r"><button type="button" class="ts-btn" data-a="nfcTap" data-id="${n.id}">Simulate tap</button>${W.iconBtn("pen", "nfcEdit", "Edit " + n.display, 'data-id="' + n.id + '"')}${W.iconBtn("trash", "nfcDel", "Delete " + n.display, 'data-id="' + n.id + '"')}</td></tr>`; })}${S.nfc.length ? "" : h`<tr><td colspan="5">${CT.empty("nfc", "No NFC tags", "Order tags or add one you already have.")}</td></tr>`}</tbody></table></section>`);
  };
  function nfcForm(n) {
    var jobs = CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived; });
    CT.form({
      title: n ? "Edit NFC tag" : "Add NFC",
      fields: [
        { name: "id", label: "Tag ID (printed on the tag)", required: true, value: n ? n.id : "", maxlength: 24, disabled: !!n, validate: function (v) { return !n && CT.S().nfc.some(function (x) { return x.id.toLowerCase() === v.toLowerCase(); }) ? "This tag is already added." : ""; } },
        { name: "display", label: "Display name", required: true, value: n ? n.display : "", maxlength: 40 },
        { name: "location", label: "Location", type: "select", options: TS.geo.places.filter(function (p) { return p.lat != null; }).map(function (p) { return { value: p.id, label: p.name }; }), value: n ? n.location : "hq" },
        { name: "mode", label: "Jobs", type: "radio", options: [{ value: "any", label: "Users pick any job" }, { value: "jobs", label: "Only these jobs" }], value: n ? n.mode : "any" },
        { name: "jobs", label: "Allowed jobs", type: "multi", options: jobs.map(function (j) { return { value: j.id, label: j.name }; }), value: n ? n.jobs : [], show: function (v) { return v.mode === "jobs"; } },
      ],
      onSubmit: function (v) {
        if (v.mode === "jobs" && !v.jobs.length) return { jobs: "Pick at least one job." };
        CT.mut(function (S) {
          if (n) Object.assign(S.nfc.filter(function (x) { return x.id === n.id; })[0], { display: v.display, location: v.location, mode: v.mode, jobs: v.mode === "jobs" ? v.jobs : [] });
          else S.nfc.push({ id: v.id.trim(), display: v.display, location: v.location, mode: v.mode, jobs: v.mode === "jobs" ? v.jobs : [] });
          CT.audit(n ? "Edited NFC tag" : "Added NFC tag", v.display);
        });
        CT.toast(n ? "Tag updated." : "NFC tag added.");
        return true;
      },
    });
  }
  CT.on("nfcAdd", function () { nfcForm(null); });
  CT.on("nfcEdit", function (el) { nfcForm(CT.S().nfc.filter(function (n) { return n.id === el.getAttribute("data-id"); })[0]); });
  CT.on("nfcDel", function (el) { var id = el.getAttribute("data-id"); CT.ask({ title: "Delete this tag?", confirmLabel: "Delete", danger: true }).then(function (y) { if (y) { CT.mut(function (S) { S.nfc = S.nfc.filter(function (n) { return n.id !== id; }); }); CT.toast("Tag deleted."); } }); });
  CT.on("nfcOrder", function () {
    CT.form({ title: "Order NFC", intro: "NFC tags are shipped in packs. They arrive programmed and ready to stick on a wall or a door.", fields: [{ name: "qty", label: "Number of tags", type: "number", min: 1, max: 100, value: 5, required: true, half: true }, { name: "name", label: "Ship to", required: true, half: true, value: CT.userName(CT.meId()) }, { name: "addr", label: "Shipping address", required: true, value: "100 Congress Ave, Austin, TX 78701" }], submitLabel: "Place order", onSubmit: function (v) {
      CT.mut(function (S) { CT.audit("Ordered NFC tags", v.qty + " tags", "Shipping to " + v.addr); });
      CT.out("email", CT.meId(), "Your NFC order", v.qty + " NFC tags will ship to " + v.addr + " within 5 business days.", "nfcOrder");
      CT.toast("Order placed for " + v.qty + " tags. A confirmation email is in the outbox.");
      return true;
    } });
  });
  CT.on("nfcTap", function (el) {
    var tag = CT.S().nfc.filter(function (n) { return n.id === el.getAttribute("data-id"); })[0];
    var clock = CT.clock(TS.route.parse().parts[1]) || CT.S().clocks[0];
    var users = CT.usersOfClock(clock.id).map(function (u) { return { value: u.id, label: u.name }; });
    CT.form({ title: "Simulate an NFC tap", intro: "Pretend this person taps " + tag.display + " with their phone.", fields: [{ name: "uid", label: "Who taps?", type: "select", options: users, value: users[0].value }, { name: "job", label: "Job", type: "select", options: [{ value: "", label: "Any (ask the user)" }].concat(tag.mode === "jobs" ? tag.jobs.map(function (j) { return { value: j, label: CT.job(j).name }; }) : []) }], submitLabel: "Tap", onSubmit: function (v) {
      var r = CT.act.nfcTap(v.uid, tag, v.job);
      if (!r.ok) return r.error;
      CT.toast(r.message);
      return true;
    } });
  });

  /* ---------------- shift entries ---------------- */
  var FIELD_TYPES = [{ value: "text", label: "Text" }, { value: "number", label: "Number" }, { value: "dropdown", label: "Dropdown" }, { value: "checkbox", label: "Checkbox" }, { value: "image", label: "Photo" }, { value: "date", label: "Date" }];
  SETTINGS.shiftEntries = function (clock) {
    var se = clock.settings.shiftEntries;
    var jobs = CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived && j.clockIds.indexOf(clock.id) !== -1; });
    return W.gated("shiftEntries", h`${section(clock, "Job selection", "How users pick a job when they clock in.", [
      { type: "select", path: "shiftEntries.job.mode", label: "Job selection", options: [{ value: "flexible", label: "Users choose any qualified job" }, { value: "fixed", label: "Fixed job per device" }], feature: "trackOptions" },
      ...["mobile", "pc", "kiosk", "nfc"].map(function (d) { return { type: "select", path: "shiftEntries.job.fixed." + d, label: "Job for " + CT.deviceLabel(d), options: [{ value: "", label: "No fixed job" }].concat(jobs.map(function (j) { return { value: j.id, label: j.name }; })), show: function (c) { return c.shiftEntries.job.mode === "fixed"; } }; }),
    ])}<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>Shift attachments</h3><p class="ct-hint">Extra questions users answer when they clock out (mileage, status, photos).</p></div><button type="button" class="ts-btn ts-btn-primary" data-a="sfAdd" data-clock="${clock.id}">${CT.i("plus", 14)} Add field</button></div>
      <table class="ct-table ct-table-s" data-testid="shift-fields"><thead><tr><th>Field</th><th>Type</th><th>Required</th><th>Options</th><th></th></tr></thead><tbody>${se.fields.map(function (f, i) { return h`<tr><td>${CT.i(f.icon || "clipboard", 14)} <strong>${f.name}</strong></td><td>${(FIELD_TYPES.filter(function (t) { return t.value === f.type; })[0] || {}).label}</td><td>${f.required ? "Required" : "Optional"}</td><td>${(f.options || []).join(", ")}</td><td class="ct-r">${W.iconBtn("chevU", "sfMove", "Move up", 'data-clock="' + clock.id + '" data-i="' + i + '" data-d="-1"')}${W.iconBtn("chevD", "sfMove", "Move down", 'data-clock="' + clock.id + '" data-i="' + i + '" data-d="1"')}${W.iconBtn("pen", "sfEdit", "Edit " + f.name, 'data-clock="' + clock.id + '" data-id="' + f.id + '"')}${W.iconBtn("trash", "sfDel", "Delete " + f.name, 'data-clock="' + clock.id + '" data-id="' + f.id + '"')}</td></tr>`; })}${se.fields.length ? "" : h`<tr><td colspan="5">${CT.empty("clipboard", "No fields yet", "Add a field to collect info with each shift.")}</td></tr>`}</tbody></table></section>`);
  };
  function sfForm(clock, f) {
    CT.form({
      title: f ? "Edit field" : "Add field",
      fields: [
        { name: "name", label: "Question", required: true, value: f ? f.name : "", maxlength: 60 },
        { name: "type", label: "Answer type", type: "select", options: FIELD_TYPES, value: f ? f.type : "text", half: true },
        { name: "icon", label: "Icon", type: "select", options: ["clipboard", "car", "camera", "message", "tag", "flag"], value: f ? f.icon : "clipboard", half: true },
        { name: "options", label: "Dropdown options (one per line)", type: "textarea", rows: 3, value: f ? (f.options || []).join("\n") : "", show: function (v) { return v.type === "dropdown"; } },
        { name: "required", label: "Required to clock out", type: "checkbox", value: f ? f.required : false },
      ],
      onSubmit: function (v) {
        var opts = v.type === "dropdown" ? v.options.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) : [];
        if (v.type === "dropdown" && opts.length < 2) return { options: "Add at least two options." };
        var list = clock.settings.shiftEntries.fields.slice();
        if (f) list = list.map(function (x) { return x.id === f.id ? Object.assign({}, x, { name: v.name, type: v.type, icon: v.icon, options: opts, required: v.required }) : x; });
        else list.push({ id: "sf_" + CT.nid("f").slice(-5), name: v.name, type: v.type, icon: v.icon, options: opts, required: v.required });
        return saveSetting(clock, "shiftEntries.fields", list, "Shift attachments") ? true : false;
      },
    });
  }
  CT.on("sfAdd", function (el) { sfForm(CT.clock(el.getAttribute("data-clock")), null); });
  CT.on("sfEdit", function (el) { var c = CT.clock(el.getAttribute("data-clock")); sfForm(c, c.settings.shiftEntries.fields.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0]); });
  CT.on("sfDel", function (el) {
    var c = CT.clock(el.getAttribute("data-clock"));
    var id = el.getAttribute("data-id");
    CT.ask({ title: "Delete this field?", message: "Answers already saved on shifts are kept.", confirmLabel: "Delete", danger: true }).then(function (y) { if (y) saveSetting(c, "shiftEntries.fields", c.settings.shiftEntries.fields.filter(function (x) { return x.id !== id; }), "Shift attachments"); });
  });
  CT.on("sfMove", function (el) {
    var c = CT.clock(el.getAttribute("data-clock"));
    var i = Number(el.getAttribute("data-i"));
    var j = i + Number(el.getAttribute("data-d"));
    var list = c.settings.shiftEntries.fields.slice();
    if (j < 0 || j >= list.length) return;
    var x = list.splice(i, 1)[0];
    list.splice(j, 0, x);
    saveSetting(c, "shiftEntries.fields", list, "Shift attachments", true);
  });

  /* ---------------- reminders / notifications / issues ---------------- */
  SETTINGS.reminders = function (clock) {
    return W.gated("reminders", h`${section(clock, "Clock in and out reminders", "Push notifications to users on the days below.", [
      { type: "days", path: "reminders.days", label: "Remind on" },
      { type: "toggle", path: "reminders.clockInOn", label: "Remind users to clock in" },
      { type: "time", path: "reminders.clockIn", label: "Clock-in reminder time", show: function (c) { return c.reminders.clockInOn; } },
      { type: "toggle", path: "reminders.clockOutOn", label: "Remind users to clock out" },
      { type: "time", path: "reminders.clockOut", label: "Clock-out reminder time", show: function (c) { return c.reminders.clockOutOn; } },
    ])}${section(clock, "Break and limit reminders", "", [
      { type: "toggle", path: "reminders.breakStart", label: "Remind users to take a break" },
      { type: "toggle", path: "reminders.breakEnd", label: "Remind users to end their break" },
      { type: "toggle", path: "reminders.dailyLimit", label: "Tell users when they reach the daily limit" },
      { type: "toggle", path: "reminders.submitOn", label: "Remind users to submit timesheets" },
    ])}`);
  };
  SETTINGS.notifications = function (clock) {
    var me = CT.meId();
    var S = CT.S();
    var pref = S.adminNotif[me] || {};
    return h`<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>My admin notifications</h3><p class="ct-hint">Choose how ${CT.userName(me)} hears about activity. These settings are personal.</p></div></div>
      <table class="ct-table ct-table-s" data-testid="notif-matrix"><thead><tr><th>Notify me when</th><th class="ct-c">Push</th><th class="ct-c">Web</th><th class="ct-c">Email</th></tr></thead><tbody>${K.NOTIFY_KINDS.map(function (k) { var p = pref[k.id] || { push: true, web: true, email: false }; return h`<tr><td>${k.label}</td>${["push", "web", "email"].map(function (ch) { return h`<td class="ct-c"><input type="checkbox" data-c="notifSet" data-kind="${k.id}" data-ch="${ch}" ${p[ch] ? TS.raw("checked") : ""} aria-label="${k.label} by ${ch}"></td>`; })}</tr>`; })}</tbody></table></section>`;
  };
  CT.onChange("notifSet", function (el) {
    var me = CT.meId();
    var kind = el.getAttribute("data-kind");
    var ch = el.getAttribute("data-ch");
    CT.mut(function (S) { S.adminNotif[me] = S.adminNotif[me] || {}; var p = S.adminNotif[me][kind] || { push: true, web: true, email: false }; p[ch] = el.checked; S.adminNotif[me][kind] = p; });
    CT.toast("Notification preference saved");
  });
  SETTINGS.issues = function (clock) {
    return W.gated("tsIssues", h`${section(clock, "Timesheet issues", "Choose which issues are detected and shown on timesheets and Payroll Prep.", [
      { type: "toggle", path: "issues.conflicts", label: "Conflicts (overlapping shifts, breaks inside shifts, time off over shifts)", feature: "conflicts" },
      { type: "toggle", path: "issues.breaks", label: "Break issues (missed, late, short, outside hours)", feature: "breaks" },
      { type: "toggle", path: "issues.waived", label: "Waived breaks", show: function (c) { return c.issues.breaks; } },
      { type: "toggle", path: "issues.missingRate", label: "Missing pay rate" },
      { type: "toggle", path: "issues.autoClockOut", label: "Automatic clock out" },
      { type: "toggle", path: "issues.outsideFence", label: "Clocked outside geofence" },
      { type: "toggle", path: "issues.pendingTimeOff", label: "Pending time off requests" },
      { type: "toggle", path: "issues.emptyDays", label: "Empty working days" },
    ])}`);
  };

  /* ---------------- auto reports ---------------- */
  SETTINGS.autoReports = function (clock) {
    var S = CT.S();
    var list = S.autoReports.filter(function (r) { return r.clockId === clock.id; });
    return W.gated("autoReports", h`<section class="ct-card ct-sset"><div class="ct-card-h"><div><h3>Auto Reports</h3><p class="ct-hint">Email timesheet files to payroll on a schedule.</p></div><button type="button" class="ts-btn ts-btn-primary" data-a="arAdd" data-clock="${clock.id}">${CT.i("plus", 14)} New auto report</button></div>
      <table class="ct-table ct-table-s" data-testid="auto-reports"><thead><tr><th>Name</th><th>When</th><th>Recipients</th><th>Files</th><th>Last run</th><th>Active</th><th></th></tr></thead><tbody>${list.map(function (r) { return h`<tr><td><strong>${r.name}</strong></td><td>${r.frequency} at ${D.fmtTime("2000-01-01T" + r.time)}</td><td>${r.recipients.join(", ")}</td><td>${r.types.join(", ")}</td><td>${r.lastRun ? D.fmt(r.lastRun, "MMM D, h:mm A") : "Never"}</td><td>${CT.switchEl("ar_" + r.id, r.active, 'data-c="arActive" data-id="' + r.id + '"', "Active")}</td><td class="ct-r"><button type="button" class="ts-btn" data-a="arRun" data-id="${r.id}">Run now</button>${W.iconBtn("pen", "arEdit", "Edit " + r.name, 'data-id="' + r.id + '" data-clock="' + clock.id + '"')}${W.iconBtn("trash", "arDel", "Delete " + r.name, 'data-id="' + r.id + '"')}</td></tr>`; })}${list.length ? "" : h`<tr><td colspan="7">${CT.empty("mail", "No auto reports", "Create one to get timesheets by email automatically.")}</td></tr>`}</tbody></table></section>
      <section class="ct-card ct-sset"><div class="ct-card-h"><h3>Weekly summary email</h3></div><div class="ct-srow"><div class="ct-srow-t"><label>Send admins a weekly summary</label></div><div class="ct-srow-c">${CT.switchEl("wk_admins", S.weeklyEmail.admins, 'data-c="weeklySet" data-k="admins"', "Admins")}</div></div><div class="ct-srow"><div class="ct-srow-t"><label>Send users their weekly hours</label></div><div class="ct-srow-c">${CT.switchEl("wk_users", S.weeklyEmail.users, 'data-c="weeklySet" data-k="users"', "Users")}</div></div></section>`);
  };
  CT.onChange("weeklySet", function (el) { CT.mut(function (S) { S.weeklyEmail[el.getAttribute("data-k")] = el.checked; }); CT.toast("Setting saved"); });
  CT.onChange("arActive", function (el) { var id = el.getAttribute("data-id"); CT.mut(function (S) { S.autoReports.filter(function (r) { return r.id === id; })[0].active = el.checked; }); CT.toast(el.checked ? "Auto report turned on" : "Auto report paused"); });
  function arForm(clock, r) {
    CT.form({
      title: r ? "Edit auto report" : "New auto report",
      size: "lg",
      fields: [
        { name: "name", label: "Report name", required: true, value: r ? r.name : "", maxlength: 50 },
        { name: "frequency", label: "Send", type: "select", options: ["Daily", "Weekly (Monday)", "Weekly (Friday)", "Every pay period", "Monthly (1st)"], value: r ? r.frequency : "Weekly (Monday)", half: true },
        { name: "time", label: "Time", type: "time", value: r ? r.time : "08:00", required: true, half: true },
        { name: "recipients", label: "Recipients (emails, comma separated)", required: true, value: r ? r.recipients.join(", ") : "", validate: function (v) { return v.split(",").map(function (x) { return x.trim(); }).filter(Boolean).some(function (x) { return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); }) ? "Enter valid email addresses." : ""; } },
        { name: "types", label: "Files to attach", type: "multi", options: ["Timesheets (.xlsx)", "Payroll Totals (.xlsx)", "Timesheets (.csv)", "Payroll Totals (.csv)"].map(function (x) { return { value: x, label: x }; }), value: r ? r.types : ["Timesheets (.xlsx)"] },
      ],
      onSubmit: function (v) {
        if (!v.types.length) return { types: "Choose at least one file." };
        CT.mut(function (S) {
          var rec = { name: v.name, frequency: v.frequency, time: v.time, recipients: v.recipients.split(",").map(function (x) { return x.trim(); }).filter(Boolean), types: v.types };
          if (r) Object.assign(S.autoReports.filter(function (x) { return x.id === r.id; })[0], rec);
          else S.autoReports.push(Object.assign({ id: CT.nid("ar"), clockId: clock.id, filterJobs: [], active: true, lastRun: null }, rec));
          CT.audit(r ? "Edited auto report" : "Created auto report", v.name);
        });
        CT.toast(r ? "Auto report updated." : "Auto report created.");
        return true;
      },
    });
  }
  CT.on("arAdd", function (el) { arForm(CT.clock(el.getAttribute("data-clock")), null); });
  CT.on("arEdit", function (el) { arForm(CT.clock(el.getAttribute("data-clock")), CT.S().autoReports.filter(function (r) { return r.id === el.getAttribute("data-id"); })[0]); });
  CT.on("arDel", function (el) { var id = el.getAttribute("data-id"); CT.ask({ title: "Delete this auto report?", confirmLabel: "Delete", danger: true }).then(function (y) { if (y) { CT.mut(function (S) { S.autoReports = S.autoReports.filter(function (r) { return r.id !== id; }); }); CT.toast("Auto report deleted."); } }); });
  CT.on("arRun", function (el) {
    var r = CT.S().autoReports.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
    var clock = CT.clock(r.clockId);
    var period = CT.curPeriod(clock.id);
    var files = [];
    r.types.forEach(function (t) {
      var built = /Payroll/.test(t) ? CT.buildPayrollTotals(clock, period, null) : CT.buildTimesheets(clock, period, null);
      var csv = /csv/.test(t);
      files.push({ name: t.replace(/ \(.*/, "").replace(/\s+/g, "_") + "_" + period.start + (csv ? ".csv" : ".xls"), text: csv ? TS.csv(built.rows, built.headers) : CT.sheetXml("Report", built.headers, built.rows) });
    });
    r.recipients.forEach(function (to) {
      CT.mut(function (S) { S.outbox.unshift({ id: CT.nid("ob"), at: TS.clock.iso().slice(0, 16), channel: "email", toUserId: null, to: to, subject: r.name, body: "Attached: " + files.map(function (f) { return f.name; }).join(", ") + " for " + C.periodLabel(period) + ".", kind: "autoReport" }); }, { silent: true });
    });
    CT.mut(function (S) { S.autoReports.filter(function (x) { return x.id === r.id; })[0].lastRun = CT.now(); CT.audit("Ran auto report", r.name, files.length + " files to " + r.recipients.length + " recipients"); });
    CT.downloadBlob(r.name.replace(/\W+/g, "_") + ".zip", CT.zip(files), files.map(function (f) { return f.name; }).join("\n"));
    CT.toast("Sent " + r.name + " to " + CT.plural(r.recipients.length, "recipient") + ". A copy was downloaded.");
  });
  SETTINGS.integrations = function (clock) {
    return CT.integrationsPanel ? CT.integrationsPanel(clock) : h``;
  };
})();
