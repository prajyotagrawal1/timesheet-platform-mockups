/* QuickBooks Time mock-up: Overview page (time clock, my hours, who's working, needs attention, setup checklist). */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, K = QB.clock, C = QB.calc;

  QB.attention = function (u) {
    var s = QB.st(), out = [], today = TS.clock.today();
    var vis = QB.users().filter(function (x) { return QB.canActOn(u, "manage", x.id) || QB.canActOn(u, "approve", x.id) || QB.canActOn(u, "reports", x.id); });
    if (QB.addon("approvals") && QB.scope(u, "approve") !== "none") {
      var n = s.submissions.filter(function (x) { return x.status === "submitted" && QB.canActOn(u, "approve", x.userId); }).length;
      if (n) out.push({ icon: "clipboard", tone: "info", text: n + " submitted timesheet" + (n === 1 ? "" : "s") + " to review", path: "/approvals" });
    }
    var rq = s.timeOffRequests.filter(function (r) { return r.status === "pending" && QB.canActOn(u, "timeoff", r.userId) && r.userId !== u.id; }).length;
    if (rq && QB.addon("timeOffCodes")) out.push({ icon: "calendar", tone: "info", text: rq + " time off request" + (rq === 1 ? "" : "s") + " waiting", path: "/time-off" });
    var missed = vis.filter(function (x) { var a = QB.ts.active(x.id); return a && !QB.ts.isBreak(a) && D.diffMin(a.start, TS.clock.isoMin()) > s.settings.timeEntry.clockOutOverrideHrs * 60; });
    missed.forEach(function (x) { out.push({ icon: "alert", tone: "err", text: x.name + " may have missed a clock out (on the clock since " + QB.fmt.dt(QB.ts.active(x.id).start) + ")", path: "/time-entries", ui: { "te:user": x.id } }); });
    var geo = QB.ts.inRange(null, D.addDays(today, -7), today).filter(function (t) { return t.flags && t.flags.indexOf("geofence") !== -1 && QB.canActOn(u, "manage", t.userId); });
    if (geo.length) out.push({ icon: "pin", tone: "warn", text: geo.length + " geofence exception" + (geo.length === 1 ? "" : "s") + " in the last 7 days", path: "/time-entries", ui: { "te:flag": "geofence" } });
    if (QB.addon("overtimeAlerts")) {
      vis.forEach(function (x) {
        var cfg = C.otConfig(x);
        if (!cfg.calculate || x.exempt) return;
        var left = cfg.weekly * 60 - C.weekToDate(x.id).work;
        if (left > 0 && left <= s.settings.overtimeAlerts.warnHours * 60) out.push({ icon: "zap", tone: "warn", text: x.name + " is " + QB.fmt.hours(left) + " from weekly overtime", path: "/reports" });
      });
    }
    if (QB.isAdmin(u) || QB.isPayroll(u)) {
      var un = C.unsynced();
      if (un.length && (s.qbo.connected || QB.integrated())) out.push({ icon: "upload", tone: "info", text: un.length + " approved timesheet" + (un.length === 1 ? "" : "s") + " not exported yet", path: "/integrations" });
    }
    return out;
  };

  function setupCard(u) {
    var s = QB.st();
    if (!QB.isAdmin(u) || s.setup.hidden) return "";
    var t = s.setup.tasks;
    var tasks = [
      { id: "why", label: "Tell us how you'll use QuickBooks Time", done: t.why, path: "/settings" },
      { id: "qbtype", label: "Connect QuickBooks Online and import customers", done: s.qbo.connected, path: "/integrations/qbo" },
      { id: "team", label: "Add your team and share the company code", done: s.users.length > 3, path: "/team" },
      { id: "pay", label: "Set the pay period and overtime rules", done: t.pay, path: "/settings/payroll" },
      { id: "kiosk", label: "Set up a Time Kiosk (optional)", done: s.kiosks.some(function (k) { return k.authorized; }), path: "/settings/kiosk" },
      { id: "payroll", label: "Connect payroll or QuickBooks for exports", done: s.qbo.connected || QB.integrated(), path: "/integrations" },
    ];
    var done = tasks.filter(function (x) { return x.done; }).length;
    return QB.card("Finish setting up (" + done + " of " + tasks.length + ")", h`<ul class="qb-checklist">${tasks.map(function (x) { return h`<li class="${x.done ? "is-done" : ""}"><span class="qb-checkic">${x.done ? QB.icon("check", 14) : ""}</span><span>${x.label}</span>${x.done ? "" : QB.link("Open", "go", { path: x.path })}</li>`; })}</ul><p class="qb-sub">Company code to share with your team: <strong>${s.company.companyCode}</strong></p>`, QB.btn("Hide", "hideSetup", {}, { title: "Hide the setup checklist" }), "qb-setup");
  }
  QB.act("hideSetup", function () { QB.mut(function (s) { s.setup.hidden = true; }); });

  function myHoursCard(u) {
    var ws = D.weekStart(TS.clock.today(), QB.st().company.weekStart);
    var hr = C.hours(u.id, ws, D.addDays(ws, 6));
    var days = D.range(ws, D.addDays(ws, 6));
    var max = Math.max(8 * 60, Math.max.apply(null, days.map(function (d) { var x = hr.days[d]; return x ? x.work + x.pto : 0; })));
    var bars = days.map(function (d) {
      var x = hr.days[d] || { work: 0, pto: 0, ot: 0, dt: 0 };
      var m = x.work + x.pto;
      return h`<div class="qb-bar"><div class="qb-bar-col" title="${QB.fmt.day(d)}: ${QB.fmt.hours(m)}"><span class="qb-bar-fill ${x.ot + x.dt ? "is-ot" : ""}" style="height:${Math.round((m / max) * 100)}%"></span></div><span class="qb-bar-l">${D.fmt(d, "dd")}</span><span class="qb-bar-v">${m ? QB.fmt.hours(m) : ""}</span></div>`;
    });
    var tt = hr.totals;
    return QB.card("My hours this week", h`<div class="qb-bars">${bars}</div><dl class="qb-clock-totals"><div><dt>Regular</dt><dd>${QB.fmt.hours(tt.regular)}</dd></div><div><dt>Overtime</dt><dd>${QB.fmt.hours(tt.ot + tt.dt)}</dd></div><div><dt>Time off</dt><dd>${QB.fmt.hours(tt.pto)}</dd></div><div><dt>Total</dt><dd>${QB.fmt.hours(tt.work + tt.pto)}</dd></div></dl>`, QB.btn("Time entries", "go", { path: "/time-entries" }, {}));
  }

  function scheduleCard(u) {
    if (!QB.addon("schedule")) return "";
    var today = TS.clock.today();
    var evs = QB.st().schedule.events.filter(function (e) { return e.userIds.indexOf(u.id) !== -1 && e.date >= today && e.date <= D.addDays(today, 7) && !e.draft; }).sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; }).slice(0, 4);
    return QB.card("My upcoming shifts", evs.length ? h`<ul class="qb-list">${evs.map(function (e) { return h`<li><span class="qb-swatch-s" style="background:${e.color}"></span><strong>${QB.fmt.day(e.date)}</strong> ${QB.fmt.time(e.date + "T" + e.start)} - ${QB.fmt.time(e.date + "T" + e.end)}<span class="qb-sub">${e.jobcodeId ? QB.jcName(e.jobcodeId, true) : e.title}</span></li>`; })}</ul>` : h`<p class="qb-sub">No published shifts in the next 7 days.</p>`, QB.btn("Schedule", "go", { path: "/schedule" }, {}));
  }

  QB.view("overview", {
    title: "Overview",
    can: function (u) { return QB.hasWeb(u); },
    render: function () {
      var u = QB.me(), s = QB.st();
      var att = QB.attention(u);
      var showWW = QB.scope(u, "status") !== "own" && u.perms.status_box || QB.isAdmin(u);
      var left = [QB.clockCard(u, "Website")];
      left.push(myHoursCard(u), scheduleCard(u));
      var right = [setupCard(u)];
      if (att.length) right.push(QB.card("Needs your attention", h`<ul class="qb-attn">${att.map(function (a, i) { return h`<li class="qb-attn-${a.tone}">${QB.icon(a.icon, 16)}<span>${a.text}</span>${QB.link("View", "attnGo", { i: i })}</li>`; })}</ul>`));
      if (showWW) right.push(QB.whosWorkingCard(u));
      QB.attnList = att;
      return h`${QB.pageHead("Overview", "", "Welcome back, " + u.firstName + ". " + QB.fmt.dayLong(TS.clock.today()))}<div class="qb-grid2"><div class="qb-col">${left}</div><div class="qb-col">${right}</div></div>`;
    },
  });
  QB.act("attnGo", function (el) {
    var a = QB.attnList[+el.getAttribute("data-i")];
    if (!a) return;
    if (a.ui) Object.keys(a.ui).forEach(function (k) { QB.setUi(k, a.ui[k]); });
    QB.go(a.path);
  });
})();
