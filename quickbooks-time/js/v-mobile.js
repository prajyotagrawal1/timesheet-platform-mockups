/* QuickBooks Time mock-up: QuickBooks Workforce mobile app shell. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, K = QB.clock, C = QB.calc;

  var TABS = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "clock", label: "Track Time", icon: "clock" },
    { id: "schedule", label: "Schedule", icon: "calendar" },
    { id: "timeoff", label: "Time Off", icon: "coffee" },
    { id: "more", label: "More", icon: "more-h" },
  ];
  var DEF_SECTIONS = ["hero", "hours", "team", "schedule", "balances"];

  QB.mobileHtml = function (u) {
    var scr = QB.sess.mob.screen;
    if (scr === "crew") return mobShell(u, mobCrew(u));
    if (scr === "projects") return mobShell(u, mobProjects(u));
    if (scr === "notif") return mobShell(u, mobNotif(u));
    var tab = QB.sess.mob.tab || "overview";
    var body = tab === "clock" ? trackTime(u) : tab === "schedule" ? mobSchedule(u) : tab === "timeoff" ? mobTimeOff(u) : tab === "more" ? mobMore(u) : mobOverview(u);
    return mobShell(u, body);
  };

  function mobShell(u, body) {
    var offline = QB.sess.offline ? h`<div class="qm-offline">${QB.icon("wifi", 16)} Offline \u2014 punches save on this device. ${QB.btn("Sync", "mobSync", {}, { kind: "primary" })}</div>` : "";
    var tab = QB.sess.mob.tab || "overview";
    var back = QB.sess.mob.screen ? h`<button type="button" class="qm-back" data-act="mobBack">\u2190 Back</button>` : "";
    return h`<div class="qm-app">${offline}<header class="qm-head">${back}<div class="qm-brand">${QB.logoMark(22)}<span>Workforce</span></div><button type="button" class="qb-top-btn" data-act="bell" aria-label="Notifications">${QB.icon("bell", 18)}${QB.unread(u.id) ? h`<span class="qb-badge-n">${QB.unread(u.id)}</span>` : ""}</button></header><main class="qm-main" data-scroll="mob">${body}</main>${QB.sess.mob.screen ? "" : h`<nav class="qm-tabs" aria-label="Mobile">${TABS.map(function (t) { return h`<button type="button" class="qm-tab ${tab === t.id ? "is-active" : ""}" data-act="mobTab" data-id="${t.id}">${QB.icon(t.icon, 20)}<span>${t.label}</span></button>`; })}</nav>`}</div>`;
  }

  function sectionOrder() {
    var o = QB.sess.mob.sections;
    if (!o || !o.length) { o = DEF_SECTIONS.slice(); QB.sess.mob.sections = o; }
    return o;
  }

  function mobOverview(u) {
    var st = K.status(u.id), tot = K.dayTotals(u.id);
    var today = TS.clock.today();
    var ev = QB.st().schedule.events.filter(function (e) { return !e.draft && e.userIds.indexOf(u.id) !== -1 && e.date === today; })[0];
    var shift = ev ? { date: ev.date, start: ev.start, end: ev.end, jobcodeId: ev.jobcodeId } : null;
    var parts = {
      hero: h`<section class="qm-hero" data-sec="hero">${st.state === "out" ? h`<p>You're off the clock</p>${QB.btn("Clock in", "mobIn", {}, { kind: "primary", cls: "qb-btn-xl qb-btn-green" })}` : h`<p class="qm-live" data-live-since="${st.t.start}">On the clock</p><p>${QB.jcName(st.t.jobcodeId, true)}</p>${QB.btn("Clock out", "mobOut", {}, { kind: "danger", cls: "qb-btn-xl" })}`}</section>`,
      hours: QB.card("Hours today", h`<p class="qm-big">${QB.fmt.hours(tot.day + tot.dayPto)}</p><p class="qb-sub">This week ${QB.fmt.hours(tot.week + tot.weekPto)}</p>`, ""),
      team: mobTeamHours(u),
      schedule: shift ? QB.card("Schedule", h`<p>${QB.fmt.time(shift.date + "T" + shift.start)} \u2013 ${QB.fmt.time(shift.date + "T" + shift.end)}</p><p class="qb-sub">${shift.jobcodeId ? QB.jcName(shift.jobcodeId, true) : ""}</p>${st.state === "out" ? QB.btn("Clock in to shift", "mobIn", { job: shift.jobcodeId || "" }, { kind: "primary" }) : ""}`, "") : "",
      balances: QB.card("Time off balances", h`<ul class="qb-bullets">${QB.st().timeOffCodes.slice(0, 3).map(function (c) { return h`<li>${c.name}: <strong>${C.balance(u.id, c.id)} h</strong></li>`; })}</ul>`, QB.link("Request time off", "mobTab", { id: "timeoff" })),
    };
    var order = sectionOrder();
    return h`<div class="qm-sections">${h`<p class="qb-sub">Customize overview</p><div class="qm-sec-ctl">${order.map(function (id, i) { return h`<span>${id}</span>${i ? QB.iconBtn("chevron-up", "mobSecUp", { id: id }, "Move up") : ""}${i < order.length - 1 ? QB.iconBtn("chevron-down", "mobSecDn", { id: id }, "Move down") : ""}`; })}</div>`}${order.map(function (id) { return parts[id] || ""; })}</div>`;
  }

  function mobTeamHours(u) {
    if (QB.scope(u, "status") === "none" && QB.managedGroups(u.id).length === 0) return "";
    var wk = D.weekStart(TS.clock.today(), QB.st().company.weekStart);
    var people = QB.managedGroups(u.id).length ? QB.users().filter(function (x) { return QB.managedGroups(u.id).some(function (g) { return g.id === x.group; }); }) : QB.visibleUsers(u, "status");
    var rows = people.slice(0, 8).map(function (x) {
      var t = C.hours(x.id, wk, D.addDays(wk, 6)).totals, st = K.status(x.id);
      return h`<li>${QB.avatar(x, 24)}${QB.dot(st.state)}<span>${x.firstName}</span><em>${QB.fmt.hours(t.work + t.pto)}</em></li>`;
    });
    if (!rows.length) return "";
    return QB.card("Hours by team member", h`<ul class="qm-crewlist">${rows}</ul>`, QB.link("Crew & remote punches", "mobCrewOpen", {}));
  }

  function mobCrew(u) {
    var grp = QB.managedGroups(u.id)[0];
    var people = grp ? QB.users().filter(function (x) { return x.group === grp.id; }) : [];
    return h`<h2>Crew</h2><p class="qb-sub">${grp ? grp.name + " \u2014 clock in remotely or review who's working." : "You're not a group manager in the sample data."}</p><ul class="qm-crewlist">${people.map(function (x) { var st = K.status(x.id); return h`<li><button type="button" data-act="mobCrewPick" data-uid="${x.id}">${QB.avatar(x, 32)}${QB.dot(st.state)}<div><strong>${x.name}</strong><em>${st.state === "in" ? "On the clock" : st.state === "break" ? "On break" : "Off"}</em></div></button></li>`; })}</ul>`;
  }

  function mobProjects(u) {
    if (!QB.hasFeature("projects")) return QB.emptyState("folder", "Projects require Elite", "Upgrade to Elite on the web to track project activity.");
    var ps = QB.st().projects.filter(function (p) { return p.status !== "archived"; }).slice(0, 6);
    return h`<h2>Projects</h2>${ps.map(function (p) { var posts = (p.posts || []).length; return h`<section class="qm-proj"><strong>${p.name}</strong><p class="qb-sub">${custName(p.jobcodeId)} \u00b7 ${posts} post${posts === 1 ? "" : "s"}</p>${(p.posts || []).slice(0, 1).map(function (post) { return h`<p class="qm-post">${QB.userName(post.userId)}: ${post.text.slice(0, 120)}</p>`; })}</section>`; })}`;
  }
  function custName(jid) { var c = QB.customerOf(jid); return c ? c.name : ""; }

  function mobNotif(u) {
    var n = u.notif || {};
    return h`<h2>Notification settings</h2><label class="qb-check"><input type="checkbox" data-chg="mobNotifCh" data-k="clockIn" ${n.clockIn !== false ? raw("checked") : ""}><span>Clock-in alerts</span></label><label class="qb-check"><input type="checkbox" data-chg="mobNotifCh" data-k="clockOut" ${n.clockOut !== false ? raw("checked") : ""}><span>Clock-out reminders</span></label><p class="qb-sub">Channels: ${(n.channels || ["push", "email"]).join(", ")}. Override full settings on the web under Team member \u2192 Notifications.</p>`;
  }

  function trackTime(u) {
    var st = K.status(u.id), tot = K.dayTotals(u.id);
    var main = st.state === "out"
      ? h`<div class="qm-clockpad is-out"><div class="qm-pad-time">${QB.fmt.hours(0)}</div>${QB.btn("Clock In", "mobIn", {}, { cls: "qm-punch qb-btn-green" })}</div>`
      : h`<div class="qm-clockpad is-in"><div class="qm-pad-time" data-live-since="${st.t.start}">0:00:00</div><p>${QB.jcName(st.t.jobcodeId, true)}</p><div class="qm-pad-btns">${QB.btn("Clock Out", "mobOut", {}, { cls: "qm-punch qb-btn-danger" })}${QB.btn("Switch", "mobSwitch", {}, { cls: "qm-pill" })}${QB.btn("Break", "mobBreak", {}, { cls: "qm-pill" })}</div></div>`;
    return h`${main}<p class="qb-sub center">Today ${QB.fmt.hours(tot.day)} \u00b7 Week ${QB.fmt.hours(tot.week + tot.weekPto)}</p>${QB.btn("Add timesheet", "mobAddTs", {}, { icon: "plus" })}`;
  }

  function mobSchedule(u) {
    var wk = D.weekStart(TS.clock.today(), QB.st().company.weekStart);
    var q = (QB.ui_("mob:sq", "") || "").toLowerCase();
    var evs = QB.st().schedule.events.filter(function (e) {
      if (e.draft || e.userIds.indexOf(u.id) === -1 || e.date < wk || e.date >= D.addDays(wk, 14)) return false;
      if (!q) return true;
      var blob = (e.title + " " + (e.jobcodeId ? QB.jcName(e.jobcodeId, true) : "") + " " + e.notes).toLowerCase();
      return blob.indexOf(q) !== -1;
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return h`<div class="qb-search">${QB.icon("search", 14)}<input class="qb-inp" placeholder="Search schedule" data-inp="mobSq" value="${QB.ui_("mob:sq", "")}"></div>${evs.length ? h`<ul class="qm-list">${evs.map(function (e) { return h`<li><strong>${QB.fmt.day(e.date)}</strong><span>${QB.fmt.time(e.start)} \u2013 ${QB.fmt.time(e.end)}</span><em>${e.jobcodeId ? QB.jcName(e.jobcodeId, true) : e.title || "Shift"}</em></li>`; })}</ul>` : QB.emptyState("calendar", "No shifts", "Your published schedule will show here.")}`;
  }

  function mobTimeOff(u) {
    var rows = QB.st().timeOffCodes.map(function (c) { return h`<tr><td>${c.name}</td><td class="num">${C.balance(u.id, c.id)} h</td></tr>`; });
    var reqs = QB.st().timeOffRequests.filter(function (r) { return r.userId === u.id; }).slice(0, 5);
    return h`${QB.card("Balances", h`<table class="qb-table"><tbody>${rows}</tbody></table>`, QB.btn("Add request", "mobToReq", {}, { kind: "primary" }))}${QB.card("Recent requests", reqs.length ? h`<ul class="qm-list">${reqs.map(function (r) { return h`<li>${QB.fmt.range(r.days[0].date, r.days[r.days.length - 1].date)} \u2014 ${QB.statusBadge(r.status)}</li>`; })}</ul>` : h`<p class="qb-sub">No requests yet.</p>`, "")}`;
  }

  function mobMore(u) {
    var pending = K.pendingCount(u.id);
    var items = [
      { act: "mobSync", label: "Sync" + (pending ? " (" + pending + ")" : ""), icon: "sync" },
      { act: "mobCrewOpen", label: "Crew management", icon: "users", hide: !QB.managedGroups(u.id).length && QB.scope(u, "status") === "none" },
      { act: "mobAppr", label: "Approve time", icon: "check", hide: QB.scope(u, "approve") === "none" },
      { act: "mobProjOpen", label: "Projects", icon: "folder", hide: !QB.plan.elite() },
      { act: "mobNotifOpen", label: "Notification settings", icon: "bell" },
      { act: "go", path: "/time-entries", label: "Timesheets", icon: "list" },
      { act: "profileMenu", label: "Profile", icon: "user" },
      { act: "signout", label: "Sign out", icon: "logout" },
    ];
    return h`<ul class="qm-menu">${items.filter(function (x) { return !x.hide; }).map(function (x) { return h`<li><button type="button" data-act="${x.act}" ${x.path ? raw('data-path="' + x.path + '"') : ""}>${QB.icon(x.icon, 18)} ${x.label}</button></li>`; })}</ul><p class="qb-sub qm-legal">Location is only tracked while you're on the clock.</p>`;
  }

  QB.act("mobTab", function (el) { QB.sess.mob.tab = el.getAttribute("data-id"); QB.sess.mob.screen = null; QB.saveSession(); QB.render(); });
  QB.act("mobBack", function () { QB.sess.mob.screen = null; QB.saveSession(); QB.render(); });
  QB.act("mobCrewOpen", function () { QB.sess.mob.screen = "crew"; QB.saveSession(); QB.render(); });
  QB.act("mobProjOpen", function () { QB.sess.mob.screen = "projects"; QB.saveSession(); QB.render(); });
  QB.act("mobNotifOpen", function () { QB.sess.mob.screen = "notif"; QB.saveSession(); QB.render(); });
  QB.act("mobSecUp", function (el) { var id = el.getAttribute("data-id"), o = sectionOrder(), i = o.indexOf(id); if (i > 0) { o.splice(i, 1); o.splice(i - 1, 0, id); QB.saveSession(); QB.render(); } });
  QB.act("mobSecDn", function (el) { var id = el.getAttribute("data-id"), o = sectionOrder(), i = o.indexOf(id); if (i !== -1 && i < o.length - 1) { o.splice(i, 1); o.splice(i + 1, 0, id); QB.saveSession(); QB.render(); } });
  QB.act("mobCrewPick", function (el) {
    var uid = el.getAttribute("data-uid");
    QB.menuAt(el, [
      { label: "Remote clock in", onClick: function () { var r = QB.clock.remoteIn(QB.me(), uid, ""); if (r.ok) QB.toast("Remote clock-in sent."); else if (r.error) QB.err(r.error); } },
      { label: "View on Who's Working", onClick: function () { QB.setSurface("qbo"); QB.go("/overview"); } },
    ]);
  });
  QB.inph("mobSq", function (el) { QB.setUi("mob:sq", el.value); QB.requestRender(); });
  QB.chgh("mobNotifCh", function (el) { var k = el.getAttribute("data-k"); QB.mut(function (s) { var u = TS.byId(s.users, QB.meId()); if (u && u.notif) u.notif[k] = el.checked; }); });
  QB.act("mobIn", function (el) {
    var job = el.getAttribute("data-job") || "";
    QB.clockInModal(QB.meId(), "iOS or Android", { jobcodeId: job || undefined, ctx: { pendingSync: QB.sess.offline } });
  });
  QB.act("mobOut", function () { QB.clockOutModal(QB.meId(), "iOS or Android", { ctx: { pendingSync: QB.sess.offline } }); });
  QB.act("mobSwitch", function () { QB.switchModal(QB.meId(), "iOS or Android"); });
  QB.act("mobBreak", function (el) {
    var st = K.status(QB.meId());
    if (st.state === "break") K.breakEnd(QB.meId(), { via: "iOS or Android" });
    else QB.startBreak(el, QB.meId(), "iOS or Android");
  });
  QB.act("mobAddTs", function () { QB.go("/time-entries"); QB.setSurface("qbo"); });
  QB.act("mobSync", function () { QB.clock.sync(); });
  QB.act("mobToReq", function () { if (QB.to && QB.to.openRequest) QB.to.openRequest(QB.meId()); else QB.toast("Use Time off on the web to add requests with accruals."); });
  QB.act("mobAppr", function () { QB.go("/approvals"); QB.setSurface("qbo"); });
})();