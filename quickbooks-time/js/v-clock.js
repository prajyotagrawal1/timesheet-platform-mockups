/* QuickBooks Time mock-up: clock in/out/switch/break dialogs (web, mobile, kiosk), the Time Clock card and Who's Working. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc, K = QB.clock, C = QB.calc;

  /* ---------------- custom field inputs ---------------- */
  QB.cfInputs = function (scope, jobId, vals, prefix) {
    var list = QB.cfFor(scope, jobId);
    if (!list.length) return "";
    var v = vals || {};
    return list.map(function (f) {
      var nm = (prefix || "cf_") + f.id;
      var cur = v[f.id] == null ? "" : v[f.id];
      var lbl = esc(f.name) + (f.required ? " *" : "");
      if (f.type === "dropdown") return '<div class="qb-field"><label class="ts-label" for="' + nm + '">' + lbl + '</label><select class="qb-sel qb-sel-full" id="' + nm + '" name="' + nm + '">' + TS.ui.options([{ value: "", label: "(none)" }].concat(f.options.map(function (o) { return { value: o, label: o }; })), cur).toString() + "</select></div>";
      return '<div class="qb-field"><label class="ts-label" for="' + nm + '">' + lbl + '</label><input class="qb-inp" id="' + nm + '" name="' + nm + '" value="' + esc(cur) + '"></div>';
    }).join("");
  };
  QB.readCf = function (root, prefix) {
    var out = {};
    TS.$$('[name^="' + (prefix || "cf_") + '"]', root).forEach(function (el) { out[el.name.slice((prefix || "cf_").length)] = el.value.trim(); });
    return out;
  };
  function bindCf(hd, scope, getVals, prefix) {
    var sel = hd.body.querySelector('[name="jobcodeId"]');
    var box = hd.body.querySelector("#cfbox");
    if (!sel || !box) return;
    sel.addEventListener("change", function () { box.innerHTML = QB.cfInputs(scope, sel.value, getVals(), prefix); var j = QB.jc(sel.value); var b = hd.body.querySelector('[name="billable"]'); if (b && j) b.checked = !!j.billable; });
  }

  /* ---------------- clock in ---------------- */
  QB.doClockIn = function (uid, data, via, ctx) {
    var r = K.in(uid, data, Object.assign({ via: via }, ctx || {}));
    if (r.ok) {
      var msg = "Clocked in at " + QB.fmt.time(r.t.start) + (r.t.jobcodeId ? " to " + QB.jcName(r.t.jobcodeId, true) : "") + ".";
      if (r.rounded) msg += " Rounded from " + QB.fmt.time(QB.nowMin()) + ".";
      if (r.t.pendingSync) msg = "Clocked in offline at " + QB.fmt.time(r.t.start) + ". It will sync when you're back online.";
      QB.toast(msg);
      if (r.fence && !r.fence.inside) QB.toast("You're " + r.fence.dist + " m outside the " + QB.jcName(r.t.jobcodeId, true) + " geofence. Your manager will see an exception.", "error");
    }
    return r;
  };
  QB.clockInModal = function (uid, via, o) {
    var op = o || {}, u = QB.user(uid), s = QB.st();
    var jobs = QB.jobsFor(u);
    var shift = QB.sch && QB.sch.todayShift ? QB.sch.todayShift(uid) : null;
    var def = op.jobcodeId || (shift && shift.jobcodeId) || (u.favorites && u.favorites[0]) || (jobs.length === 1 ? jobs[0].id : "");
    var dj = QB.jc(def);
    var showJobs = jobs.length > 0;
    var fields = [];
    if (showJobs) fields.push({ k: "jobcodeId", label: QB.lbl.jobOne(), type: "select", options: QB.jobOptions(u), required: true });
    fields.push({ k: "serviceItemId", label: "Service item", type: "select", options: QB.si_options(), half: true });
    fields.push({ k: "classId", label: "Class", type: "select", options: QB.class_options(), half: true });
    fields.push({ k: "billable", label: "Billable", type: "checkbox" });
    if (s.settings.timeEntry.notes) fields.push({ k: "notes", label: "Notes", type: "textarea", rows: 2 });
    fields.push({ k: "cfbox", type: "html", html: '<div id="cfbox">' + QB.cfInputs("timesheet", def, {}) + "</div>" });
    var intro = shift ? "Scheduled today: " + QB.fmt.time(shift.date + "T" + shift.start) + " - " + QB.fmt.time(shift.date + "T" + shift.end) + (shift.jobcodeId ? " at " + QB.jcName(shift.jobcodeId, true) : "") + "." : "";
    return QB.formModal({
      title: "Clock in", size: "sm", intro: intro || undefined, submit: "Clock in", values: { jobcodeId: def, billable: dj ? dj.billable : false, notes: "", classId: "", serviceItemId: "" }, fields: fields,
      onOpen: function (hd) { bindCf(hd, "timesheet", function () { return {}; }); },
      onSubmit: function (v, hd) {
        var r = QB.doClockIn(uid, { jobcodeId: v.jobcodeId || "", serviceItemId: v.serviceItemId || null, classId: v.classId || null, billable: !!v.billable, notes: v.notes || "", customFields: QB.readCf(hd.body), scheduleEventId: shift ? shift.id : null }, via, op.ctx);
        if (!r.ok) return r.error;
        if (op.after) op.after(r);
      },
    });
  };

  /* ---------------- clock out ---------------- */
  QB.needSignature = function (via) {
    var s = QB.st();
    return (QB.hasFeature("signatures") && s.settings.timeEntry.signatures && via === "iOS or Android") || (s.addons.dcaa && via !== "Website");
  };
  QB.clockOutModal = function (uid, via, o) {
    var op = o || {}, s = QB.st();
    var st = K.status(uid);
    if (st.state === "out") return QB.err("You're not clocked in.");
    var t = st.t;
    var elapsedH = D.diffMin(t.start, QB.nowMin()) / 60;
    var canAdjust = s.settings.timeEntry.adjustClockOut && elapsedH > s.settings.timeEntry.clockOutOverrideHrs && st.state === "in";
    var sig = QB.needSignature(via);
    var fields = [];
    if (s.settings.timeEntry.notes) fields.push({ k: "notes", label: "Notes", type: "textarea", rows: 3 });
    fields.push({ k: "cfbox", type: "html", html: '<div id="cfbox">' + QB.cfInputs("timesheet", t.jobcodeId, t.customFields) + "</div>" });
    if (canAdjust) fields.push({ k: "adjustEnd", label: "I forgot to clock out earlier. Change my clock-out time to", type: "time", placeholder: "e.g. 5:00 PM", help: "You've been on the clock for " + Math.floor(elapsedH) + " hours. You can only move the time backward.", validate: function (v) { if (v && !QB.parseTime(v)) return "Enter a time like 5:00 PM"; } });
    if (QB.hasFeature("attachments") || s.addons.attachments) fields.push({ k: "files", label: "Attach photos or files (up to 8)", type: "file", multiple: true });
    if (sig) fields.push({ k: "sig", type: "html", label: "Signature *", html: QB.sigHtml("sigpad-out") });
    return QB.formModal({
      title: st.state === "break" ? "End break and clock out" : "Clock out", size: "sm", submit: "Clock out", intro: "You've worked " + QB.fmt.hours(D.diffMin(t.start, QB.nowMin())) + " on " + QB.jcName(t.jobcodeId, true) + " since " + QB.fmt.time(t.start) + ".",
      values: { notes: t.notes || "" }, fields: fields,
      onOpen: function (hd) { if (sig) QB.attachPad(hd.body, "sigpad-out"); },
      onSubmit: function (v, hd) {
        var data = { notes: v.notes != null ? v.notes : t.notes, customFields: QB.readCf(hd.body) };
        if (v.adjustEnd) { var p = QB.parseTime(v.adjustEnd); data.adjustEnd = p; }
        var fileEl = hd.body.querySelector('input[type="file"]');
        if (fileEl && fileEl.files && fileEl.files.length) {
          if (fileEl.files.length + (t.attachments || []).length > 8) return "You can attach up to 8 files to a timesheet.";
          data.attachments = Array.prototype.slice.call(fileEl.files).map(function (f) { return { name: f.name, size: f.size, type: f.type }; });
        }
        if (sig) { var pad = QB.pads["sigpad-out"]; if (!pad || !pad.isInked()) return "A signature is required to clock out."; data.signature = pad.data(); }
        var r = K.out(uid, data, Object.assign({ via: via, pendingSync: !!(QB.sess.offline && via === "iOS or Android") }, op.ctx || {}));
        if (!r.ok) return r.error;
        var tot = K.dayTotals(uid);
        QB.toast("Clocked out at " + QB.fmt.time(r.t.end) + ". Today: " + QB.fmt.hours(tot.day) + (r.adjusted ? ". Clock-out adjusted; your manager was notified." : "."));
        if (op.after) op.after(r);
      },
    });
  };

  /* ---------------- switch job ---------------- */
  QB.switchModal = function (uid, via, o) {
    var op = o || {}, u = QB.user(uid), st = K.status(uid);
    if (st.state !== "in") return QB.err(st.state === "break" ? "End your break first." : "You're not clocked in.");
    var t = st.t;
    var fields = [{ k: "jobcodeId", label: "Switch to", type: "select", options: QB.jobOptions(u).filter(function (x) { return x.value !== t.jobcodeId; }), required: true },
      { k: "serviceItemId", label: "Service item", type: "select", options: QB.si_options(), half: true }, { k: "classId", label: "Class", type: "select", options: QB.class_options(), half: true },
      { k: "cfNow", type: "html", html: '<h4 class="qb-h4">Finish the current timesheet</h4>' }];
    if (QB.st().settings.timeEntry.notes) fields.push({ k: "notes", label: "Notes for " + QB.jcName(t.jobcodeId, true), type: "textarea", rows: 2 });
    fields.push({ k: "cfbox", type: "html", html: '<div id="cfbox-cur">' + QB.cfInputs("timesheet", t.jobcodeId, t.customFields, "cf_") + "</div>" });
    return QB.formModal({
      title: "Switch " + QB.lbl.jobOne().toLowerCase(), size: "sm", submit: "Switch", values: { notes: t.notes || "", jobcodeId: "" }, fields: fields,
      onSubmit: function (v, hd) {
        var cf = QB.readCf(hd.body);
        QB.mut(function () { t.notes = v.notes != null ? v.notes : t.notes; t.customFields = Object.assign({}, t.customFields, cf); });
        var r = K.switchJob(uid, { jobcodeId: v.jobcodeId, serviceItemId: v.serviceItemId || null, classId: v.classId || null, billable: QB.jc(v.jobcodeId) ? QB.jc(v.jobcodeId).billable : false }, { via: via });
        if (!r.ok) return r.error;
        QB.toast("Switched to " + QB.jcName(v.jobcodeId, true) + " at " + QB.fmt.time(r.t.start) + ".");
        if (op.after) op.after(r);
      },
    });
  };

  /* ---------------- breaks ---------------- */
  QB.startBreak = function (anchor, uid, via, after) {
    var u = QB.user(uid), rules = K.breakRules(u);
    function go(id) { var r = K.breakStart(uid, id, { via: via }); if (r.ok) { QB.toast(r.rule.name + " break started (" + (r.rule.paid ? "paid" : "unpaid") + (r.rule.autoReturn ? ", ends automatically in " + r.rule.lengthMin + " min" : "") + ")."); if (after) after(r); } }
    if (!rules.length) return QB.err("No break types are available for you today.");
    if (rules.length === 1) return go(rules[0].id);
    QB.menuAt(anchor, rules.map(function (r) { return { label: r.name + " (" + r.lengthMin + " min, " + (r.paid ? "paid" : "unpaid") + ")", onClick: function () { go(r.id); } }; }));
  };
  QB.endBreak = function (uid, via, after) {
    var r = K.breakEnd(uid, { via: via });
    if (r.ok) { QB.toast("Break ended. You're back on the clock."); if (after) after(r); }
    return r;
  };

  /* ---------------- Time Clock card (web) ---------------- */
  QB.otHint = function (u) {
    var cfg = C.otConfig(u);
    if (!cfg.calculate || u.exempt || u.trackTimeOnly) return "";
    var w = C.weekToDate(u.id).work;
    var left = cfg.weekly * 60 - w;
    if (left <= 0) return h`<div class="qb-ot qb-ot-in">${QB.icon("alert", 14)} You're in overtime this week.</div>`;
    var warn = QB.st().settings.overtimeAlerts.warnHours * 60;
    if (QB.addon("overtimeAlerts") && left <= warn) return h`<div class="qb-ot">${QB.icon("alert", 14)} ${QB.fmt.hours(left)} until weekly overtime.</div>`;
    return "";
  };
  QB.clockCard = function (u, via) {
    var st = K.status(u.id), tot = K.dayTotals(u.id), s = QB.st();
    var shift = QB.sch && QB.sch.todayShift ? QB.sch.todayShift(u.id) : null;
    var t = st.t;
    var canClock = QB.hasWeb(u) && u.active;
    var rules = K.breakRules(u);
    var main;
    if (st.state === "out") main = h`<div class="qb-clock-state is-out"><div class="qb-clock-big">${QB.fmt.hours(0, "hm")}</div><div class="qb-clock-sub">You're not clocked in</div></div>${QB.btn("Clock in", "clockIn", {}, { kind: "primary", icon: "play", cls: "qb-btn-xl qb-btn-green" })}`;
    else main = h`<div class="qb-clock-state is-${st.state}"><div class="qb-clock-big" data-live-since="${t.start}">0:00:00</div><div class="qb-clock-sub">${st.state === "break" ? "On " + (TS.byId(s.settings.breakRules, t.breakRuleId) ? TS.byId(s.settings.breakRules, t.breakRuleId).name.toLowerCase() : "a") + " break since " + QB.fmt.time(t.start) : QB.jcName(t.jobcodeId, true) + " since " + QB.fmt.time(t.start)}</div></div><div class="qb-clock-btns">${st.state === "break" ? QB.btn("End break", "breakEnd", {}, { kind: "primary", icon: "play", cls: "qb-btn-green" }) : h`${QB.btn("Clock out", "clockOut", {}, { kind: "danger", icon: "clock", cls: "qb-btn-xl" })}${QB.btn("Switch " + QB.lbl.jobOne().toLowerCase(), "switchJob", {}, { icon: "swap" })}${rules.length ? QB.btn("Start break", "breakStart", {}, { icon: "coffee" }) : ""}`}</div>`;
    return QB.card(QB.lbl.clock(), h`<div class="qb-clockcard">${main}<dl class="qb-clock-totals"><div><dt>Today</dt><dd>${QB.fmt.hours(tot.day + tot.dayPto)}</dd></div><div><dt>This week</dt><dd>${QB.fmt.hours(tot.week + tot.weekPto)}</dd></div><div><dt>Overtime</dt><dd>${QB.fmt.hours(tot.ot)}</dd></div></dl>${QB.otHint(u)}${shift ? h`<div class="qb-shiftnote">${QB.icon("calendar", 14)} Today: ${QB.fmt.time(shift.date + "T" + shift.start)} - ${QB.fmt.time(shift.date + "T" + shift.end)}${shift.jobcodeId ? " " + QB.jcName(shift.jobcodeId, true) : ""}</div>` : ""}${QB.addon("rounding") && s.settings.rounding.increment > 1 ? h`<div class="qb-sub">Punches are rounded ${s.settings.rounding.direction === "nearest" ? "to the nearest" : s.settings.rounding.direction} ${s.settings.rounding.increment} minutes.</div>` : ""}${canClock ? "" : h`<div class="qb-sub">Web time tracking isn't turned on for your account.</div>`}</div>`, h`<span class="qb-sub">${QB.fmt.dayLong(TS.clock.today())}</span>`, "qb-clockcard-wrap");
  };
  QB.act("clockIn", function () { QB.clockInModal(QB.meId(), "Website"); });
  QB.act("clockOut", function () { QB.clockOutModal(QB.meId(), "Website"); });
  QB.act("switchJob", function () { QB.switchModal(QB.meId(), "Website"); });
  QB.act("breakStart", function (el) { QB.startBreak(el, QB.meId(), "Website"); });
  QB.act("breakEnd", function () { QB.endBreak(QB.meId(), "Website"); });

  /* ---------------- Who's Working ---------------- */
  QB.wwUsers = function (u) {
    var g = QB.ui_("ww:group", "");
    return QB.users().filter(function (x) { return (QB.canActOn(u, "status", x.id) || x.id === u.id) && (!g || x.group === g); });
  };
  QB.whosWorkingCard = function (u) {
    var filter = QB.tabGet("ww", "working");
    var view = QB.ui_("ww:view", "list");
    var rows = QB.wwUsers(u).map(function (x) {
      var st = K.status(x.id), tot = K.dayTotals(x.id);
      var idle = st.state === "out";
      return { u: x, st: st, today: tot.day };
    });
    var cnt = { working: rows.filter(function (r) { return r.st.state === "in"; }).length, break: rows.filter(function (r) { return r.st.state === "break"; }).length, off: rows.filter(function (r) { return r.st.state === "out"; }).length };
    var shown = rows.filter(function (r) { return filter === "all" || (filter === "working" && r.st.state === "in") || (filter === "break" && r.st.state === "break") || (filter === "off" && r.st.state === "out"); });
    shown.sort(function (a, b) { return a.u.name < b.u.name ? -1 : 1; });
    var tabs = QB.tabsRaw("ww", [{ id: "working", label: "On the clock", count: cnt.working }, { id: "break", label: "On break", count: cnt.break }, { id: "off", label: "Off", count: cnt.off }, { id: "all", label: "Everyone", count: rows.length }], filter);
    var canManage = function (x) { return QB.canActOn(u, "manage", x.id) && x.id !== u.id; };
    var list = shown.length ? h`<ul class="qb-ww">${shown.map(function (r) {
      var t = r.st.t, x = r.u;
      var where = t && t.locIn ? t.locIn.place : t && t.via === "Website" ? "Website" : t ? t.via : "";
      var pending = t && t.remote && t.remote.status === "pending";
      return h`<li class="qb-ww-row"><span class="qb-ww-who">${QB.dot(r.st.state)}${QB.avatar(x, 30)}<span><strong>${x.name}</strong><em>${QB.grp(x.group) ? QB.grp(x.group).name : ""}</em></span></span><span class="qb-ww-job">${t ? h`${r.st.state === "break" ? "On break" : QB.jcName(t.jobcodeId, true)} <span class="qb-sub">since ${QB.fmt.time(t.start)} \u00b7 <span data-live-since="${t.start}" data-live-format="hm">0:00</span></span>${pending ? h` ${TS.ui.badge("Awaiting confirmation", "amber")}` : ""}${t.flags && t.flags.indexOf("geofence") !== -1 ? h` ${TS.ui.badge("Outside geofence", "red")}` : ""}` : h`<span class="qb-sub">${r.today ? "Worked " + QB.fmt.hours(r.today) + " today" : "Not clocked in today"}</span>`}</span><span class="qb-ww-loc">${where ? h`${QB.icon("pin", 13)} ${where}` : ""}</span><span class="qb-ww-act">${canManage(x) ? (r.st.state === "out" ? QB.btn("Clock in", "wwIn", { id: x.id }, { title: "Clock in " + x.name }) : QB.btn("Clock out", "wwOut", { id: x.id }, { title: "Clock out " + x.name })) : ""}${QB.btn("", "wwTs", { id: x.id }, { icon: "list", title: "View " + x.name + "'s time entries" })}</span></li>`;
    })}</ul>` : QB.emptyState("users", "Nobody here right now", filter === "working" ? "No one is clocked in." : "No team members match this view.");
    var pts = rows.filter(function (r) { return r.st.t && r.st.t.locIn && r.st.state !== "out"; }).map(function (r) { var l = r.st.t.points && r.st.t.points.length ? r.st.t.points[r.st.t.points.length - 1] : r.st.t.locIn; return { lat: l.lat, lng: l.lng, initials: TS.initials(r.u.name), title: r.u.name + " \u00b7 " + QB.jcName(r.st.t.jobcodeId, true), type: "user", label: r.u.firstName }; });
    var fences = QB.st().jobcodes.filter(function (j) { return j.geofence && j.geofence.enabled && j.lat != null && rows.some(function (r) { return r.st.t && r.st.t.jobcodeId === j.id; }); }).map(function (j) { return { lat: j.lat, lng: j.lng, radius: j.geofence.radius, label: j.name }; });
    var map = view === "map" ? (pts.length ? h`<div class="qb-mapbox">${QB.mapx.svg({ points: pts, fences: fences, w: 640, h: 300, title: "Who's working map" })}</div><p class="qb-sub">${pts.length} team member${pts.length === 1 ? "" : "s"} with a known location. Web and kiosk punches may not have GPS.</p>` : QB.emptyState("map", "No locations to show", "Nobody who is clocked in has shared a location. Locations come from the mobile app.")) : "";
    var gsel = QB.sel(QB.group_options("All groups"), QB.ui_("ww:group", ""), { chg: "wwGroup" }, "qb-sel-sm");
    return QB.card("Who's working", h`<div class="qb-toolbar">${tabs}<span class="qb-spacer"></span>${gsel}${QB.btn(view === "map" ? "List" : "Map", "wwView", {}, { icon: view === "map" ? "list" : "map" })}</div>${view === "map" ? map : list}`, "", "qb-ww-card");
  };
  QB.tabsRaw = function (key, tabs, active) { return QB.tabs(key, tabs, active); };
  QB.act("wwView", function () { QB.setUi("ww:view", QB.ui_("ww:view", "list") === "list" ? "map" : "list"); QB.render(); });
  QB.chgh("wwGroup", function (el) { QB.setUi("ww:group", el.value); QB.render(); });
  QB.act("wwTs", function (el) { QB.setUi("te:user", el.getAttribute("data-id")); QB.setUi("range:te", { preset: "thisweek" }); QB.go("/time-entries"); });
  QB.act("wwIn", function (el) {
    var id = el.getAttribute("data-id"), t = QB.user(id);
    QB.formModal({ title: "Clock in " + t.name, size: "sm", intro: QB.hasMobile(t) ? t.firstName + " will get a notification in the Workforce app and must confirm this clock-in. Their location is shared only after they confirm." : t.firstName + " doesn't use the mobile app, so this is recorded as a website clock-in.", values: { jobcodeId: "" }, fields: [{ k: "jobcodeId", label: QB.lbl.jobOne(), type: "select", options: QB.jobOptions(t), required: true }], submit: "Clock in", onSubmit: function (v) {
      var r = QB.hasMobile(t) ? K.remoteIn(QB.me(), id, v.jobcodeId) : QB.doClockIn(id, { jobcodeId: v.jobcodeId }, "Website", { actor: QB.meId(), skipAccess: true });
      if (!r.ok) return r.error;
    } });
  });
  QB.act("wwOut", function (el) {
    var id = el.getAttribute("data-id");
    QB.confirm({ title: "Clock out " + QB.userName(id) + "?", message: "This ends their current timesheet now. They're notified.", confirmLabel: "Clock out" }).then(function (ok) { if (ok) K.remoteOut(QB.me(), id); });
  });
})();
