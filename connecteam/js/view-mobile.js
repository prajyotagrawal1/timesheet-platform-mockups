/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: employee mobile app shell, Home, Time Clock and More screens.
 * Screens register on CT.mobile[name](route). Routes: #/m/<screen>[/<arg>].
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var A = CT.act;
  var M = CT.mobile;

  var TABS = [
    { id: "home", label: "Home", icon: "home" },
    { id: "clock", label: "Time Clock", icon: "clock" },
    { id: "schedule", label: "Schedule", icon: "calendar" },
    { id: "timeoff", label: "Time Off", icon: "sun" },
    { id: "more", label: "More", icon: "menu" },
  ];
  var QA_CATALOG = {
    clock: { label: "Time Clock", icon: "clock", color: "#2D6CF6" },
    schedule: { label: "Schedule", icon: "calendar", color: "#7B4DFF" },
    timeoff: { label: "Time Off", icon: "sun", color: "#0B8A6F" },
    forms: { label: "Forms", icon: "clipboard", color: "#E07B00" },
    tasks: { label: "Tasks", icon: "check", color: "#D6336C" },
    updates: { label: "Updates", icon: "flag", color: "#E07B00" },
    chat: { label: "Chat", icon: "message", color: "#2D6CF6" },
    docs: { label: "Documents", icon: "file", color: "#0B3858" },
  };
  M.head = function (title, o) {
    var x = o || {};
    return h`<header class="ct-m-head">${x.back ? h`<a class="ct-m-back" href="${x.back}" aria-label="Back">${CT.i("arrowLeft", 20)}</a>` : ""}<h1>${title}</h1><span class="ct-m-head-r">${x.right || ""}</span></header>`;
  };
  M.unread = function (uid) {
    var S = CT.S();
    return S.taMessages.filter(function (t) { return t.toUserId === uid && !t.read; }).length;
  };
  M.notifications = function (uid) {
    var S = CT.S();
    var pushes = S.outbox.filter(function (o) { return o.toUserId === uid && o.channel === "push"; }).map(function (o) { return { at: o.at, title: o.subject, text: o.body, link: o.link || "", kind: o.kind }; });
    var ta = S.taMessages.filter(function (t) { return t.toUserId === uid; }).map(function (t) { return { at: t.at, title: "Time Assistant", text: t.text, link: "#/m/timesheets", kind: "ta", id: t.id, unread: !t.read }; });
    return pushes.concat(ta).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 30);
  };

  CT.mobileRoot = function () {
    var route = TS.route.parse();
    var me = CT.me();
    if (CT.V.loggedOut) return h`<div class="ct-m ct-m-login"><div class="ct-m-loginbox">${CT.logo(48)}<h1>Connecteam</h1><p>You're logged out.</p><button type="button" class="ct-m-cta" data-a="mLogin">Log in as ${me ? me.name : "user"}</button></div></div>`;
    if (!me) return h`<div class="ct-m ct-m-login"><div class="ct-m-loginbox"><p>Choose a user in the review bar.</p></div></div>`;
    if (route.parts[0] !== "m") { TS.route.go("/m/home"); route = TS.route.parse(); }
    var screen = route.parts[1] || "home";
    var tsOnly = CT.timesheetsOnly(me.id);
    if (tsOnly && screen === "clock") { TS.route.go("/m/timesheets"); screen = "timesheets"; }
    var fn = M[screen] || M.home;
    var body = fn(route);
    var tabOf = { home: "home", clock: "clock", timesheets: "clock", requests: "clock", schedule: "schedule", timeoff: "timeoff", more: "more", chat: "more", forms: "more", tasks: "more", updates: "more", docs: "more", admin: "more", profile: "more", notifs: "home" };
    var active = tabOf[screen] || "home";
    var run = C.running(me.id);
    return h`<div class="ct-m" data-surface-root="mobile"><main class="ct-m-screen" data-scroll="m-${screen}" id="ct-m-screen" tabindex="-1">${body}</main>
      <nav class="ct-m-tabs" aria-label="Main">${TABS.map(function (t) {
        var href = t.id;
        var label = t.label;
        var icon = t.icon;
        if (tsOnly && t.id === "clock") { href = "timesheets"; label = "Timesheets"; icon = "clipboard"; }
        else href = t.id;
        var isOn = (t.id === "clock" && tsOnly && (active === "clock" || screen === "timesheets" || screen === "requests")) || (t.id !== "clock" && t.id === active) || (t.id === "clock" && !tsOnly && active === "clock");
        return h`<a class="ct-m-tab ${isOn ? "is-active" : ""}" href="#/m/${href}" ${isOn ? TS.raw('aria-current="page"') : ""}><span class="ct-m-tab-i">${CT.i(icon, 22)}${t.id === "clock" && run && !tsOnly ? h`<span class="ct-m-dot" aria-label="Clocked in"></span>` : ""}</span><span>${label}</span></a>`;
      })}</nav></div>`;
  };
  CT.on("mLogin", function () { CT.V.loggedOut = false; CT.scheduleRender(); });

  /* ---------------- Home ---------------- */
  M.home = function () {
    var me = CT.me();
    var S = CT.S();
    var today = CT.today();
    var st = C.status(me.id, today);
    var unread = M.unread(me.id);
    var hour = +D.time(CT.now()).slice(0, 2);
    var greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    var tasksOpen = CT.tasksFor(me.id).filter(function (t) { return t.status !== "done"; }).length;
    var formsN = CT.formsFor(me.id).length;
    var unsigned = CT.docsFor(me.id).filter(function (d) { return !d.signed[me.id]; }).length;
    var newUpdates = S.updates.filter(function (u) { return !u.scheduled && u.readBy.indexOf(me.id) === -1; }).length;
    var qaIds = (S.ui.mobileQuickActions || Object.keys(QA_CATALOG)).filter(function (id) { return QA_CATALOG[id] && !(CT.timesheetsOnly(me.id) && id === "clock"); });
    var tiles = qaIds.map(function (id) {
      var t = QA_CATALOG[id];
      var n = id === "forms" ? formsN : id === "tasks" ? tasksOpen : id === "updates" ? newUpdates : id === "docs" ? unsigned : 0;
      return { id: id, label: id === "clock" && CT.timesheetsOnly(me.id) ? "Timesheets" : t.label, icon: t.icon, color: t.color, n: n };
    });
    var admin = CT.isAdminUser(me);
    var shifts = C.schedFor(me.id, today, true);
    var ups = S.updates.filter(function (u) { return !u.scheduled; }).slice(0, 2);
    return h`<div class="ct-m-home">
      <header class="ct-m-top"><div class="ct-m-brand">${CT.logo(28)}<strong>${S.company.name}</strong></div><button type="button" class="ct-m-bell" data-a="mNotifs" aria-label="Notifications">${CT.i("bell", 22)}${unread ? h`<span class="ct-m-badge" data-testid="m-bell-n">${unread}</span>` : ""}</button></header>
      <section class="ct-m-hello"><p>${greet},</p><h1>${CT.firstName(me.id)}</h1><small>${D.fmt(today, "dddd, MMMM D")}</small></section>
      ${st.running && !CT.timesheetsOnly(me.id) ? h`<a class="ct-m-ongoing" href="#/m/clock" data-testid="ongoing-shift"><span class="ct-m-pulse"></span><span class="ct-m-ongoing-t"><strong>${st.onBreak ? "On break" : "You're clocked in"}</strong><small>${CT.jobName(st.running.jobId, st.running.subJobId)}</small></span><span class="ct-m-ongoing-time" data-live-since="${st.onBreak ? st.onBreak.start : st.running.start}"></span></a>` : ""}
      ${shifts.length && !st.running ? h`<section class="ct-m-card" data-testid="today-shift"><h2>Today's shift</h2>${shifts.map(function (s) {
        return h`<div class="ct-m-shiftrow"><span class="ct-m-bar" style="background:${s.color}"></span><div><strong>${s.title || "Shift"}</strong><small>${D.fmtTime(s.date + "T" + s.start)} \u2013 ${D.fmtTime(C.shiftEnd(s))}${s.jobId ? " \u00b7 " + CT.jobName(s.jobId, s.subJobId) : ""}</small></div><a class="ct-m-chipbtn" href="#/m/clock">Open</a></div>`;
      })}</section>` : ""}
      <section class="ct-m-card"><div class="ct-m-sec"><h2>Quick actions</h2>${admin ? h`<button type="button" class="ct-linkbtn" data-a="mEditQuick">Customize</button>` : ""}</div><div class="ct-m-grid" data-testid="m-quick-actions">${tiles.map(function (t) {
        var href = t.id === "clock" && CT.timesheetsOnly(me.id) ? "#/m/timesheets" : "#/m/" + t.id;
        return h`<a class="ct-m-tile" href="${href}"><span class="ct-m-tile-i" style="background:${t.color}">${CT.i(t.icon, 22)}${t.n ? h`<span class="ct-m-badge">${t.n}</span>` : ""}</span><span>${t.label}</span></a>`;
      })}</div></section>
      <section class="ct-m-card"><div class="ct-m-sec"><h2>Updates</h2><a href="#/m/updates">See all</a></div>${ups.length ? ups.map(function (u) {
        return h`<a class="ct-m-upd" href="#/m/updates/${u.id}"><strong>${u.pinned ? CT.i("flag", 12) : ""} ${u.title}</strong><small>${CT.userName(u.by)} \u00b7 ${D.fmt(u.at, "MMM D")}</small></a>`;
      }) : h`<p class="ct-m-muted">No updates yet.</p>`}</section>
    </div>`;
  };
  CT.on("mNotifs", function () {
    var me = CT.meId();
    var list = M.notifications(me);
    var body = list.length
      ? h`<ul class="ct-m-notifs" data-testid="m-notifs">${list.map(function (n) {
        return h`<li class="${n.unread ? "is-unread" : ""}"><strong>${n.title}</strong><span>${n.text}</span><small>${D.fmt(n.at, "MMM D, h:mm A")}</small></li>`;
      })}</ul>`
      : CT.empty("bell", "No notifications", "You're all caught up.");
    CT.mut(function (S) { S.taMessages.forEach(function (t) { if (t.toUserId === me) t.read = true; }); }, { silent: true });
    CT.layer({ title: "Notifications", body: body, actions: [{ label: "Close", primary: true, id: "close" }] });
    CT.scheduleRender();
  });

  function shiftOpensAt(s, cfg) {
    if (!s || !CT.plan.has("limitations") || !cfg.limitations.clockInWindow) return null;
    return D.addMin(s.date + "T" + s.start, -cfg.limitations.windowMin);
  }
  function tooEarlyShift(s, cfg) {
    var opens = shiftOpensAt(s, cfg);
    return opens && CT.now() < opens ? opens : null;
  }

  /* ---------------- Time Clock ---------------- */
  CT.on("mEditQuick", function () {
    var S = CT.S();
    var opts = Object.keys(QA_CATALOG).map(function (id) { return { value: id, label: QA_CATALOG[id].label }; });
  var cur = S.ui.mobileQuickActions || Object.keys(QA_CATALOG);
    CT.form({
      title: "Quick actions on Home",
      intro: "Choose which shortcuts employees see. Order matches the list below.",
      fields: [{ name: "ids", label: "Show on Home", type: "multi", options: opts, value: cur, required: true }],
      onSubmit: function (v) {
        if (!v.ids.length) return "Pick at least one shortcut.";
        CT.mut(function (S2) { S2.ui.mobileQuickActions = v.ids; CT.audit("Updated mobile quick actions", v.ids.join(", ")); });
        CT.toast("Quick actions updated.");
        return true;
      },
    });
  });

  M.clock = function () {
    var me = CT.me();
    var clock = CT.clockOf(me.id);
    var today = CT.today();
    if (!clock) return h`${M.head("Time Clock")}<div class="ct-m-pad">${CT.empty("clock", "No time clock yet", "Ask your admin to add you to a time clock.")}</div>`;
    if (CT.timesheetsOnly(me.id)) {
      return h`${M.head("Timesheets")}<div class="ct-m-pad ct-m-tsonly" data-testid="m-timesheets-only">
        <p class="ct-m-info">${CT.i("info", 16)} Your admins turned on <strong>Timesheets app mode</strong>. Clock in/out is off — add shifts manually.</p>
        <button type="button" class="ct-m-start" data-a="mAddShift">${CT.i("plus", 22)} Add shift</button>
        <a class="ct-m-chipbtn" href="#/m/timesheets">Open my timesheet</a></div>`;
    }
    var cfg = clock.settings;
    var st = C.status(me.id, today);
    var run = st.running;
    var br = st.onBreak;
    var shifts = C.schedFor(me.id, today, true);
    var period = C.period(clock.id, today);
    var pay = C.timesheet(me.id, period.start, today);
    var todayMin = C.day(me.id, today).net;
    var loc = CT.locationInfo(me.id, run ? run.jobId : null, run ? run.subJobId : null);
    var a = C.approval(me.id, period.start);
    var reqs = CT.S().requests.filter(function (r) { return r.userId === me.id && r.status === "pending"; }).length;
    var canBreak = CT.plan.has("breaks") && C.breakRulesFor(me.id, today).some(function (r) { return r.kind === "manual"; });
    var active = CT.clockActive(clock);
    var brRule = br ? C.breakRule(br.breakId) : null;
    var shiftOnly = CT.plan.has("limitations") && cfg.limitations.shiftOnly;
    var autoBanner = C.entriesOn(me.id, today).filter(function (e) { return e.type === "shift" && e.auto && e.end; })[0];
    var autoMsg = autoBanner ? CT.S().taMessages.filter(function (t) { return t.toUserId === me.id && t.text.indexOf("ended automatically") !== -1; }).slice(-1)[0] : null;
    var offline = CT.V.offline || (typeof navigator !== "undefined" && navigator.onLine === false);
    var nfcOn = CT.plan.has("nfc") && cfg.tracking.devices.indexOf("nfc") !== -1;
    var main;
    if (run) {
      main = h`<section class="ct-m-run ${br ? "is-break" : ""}" data-testid="run-panel">
        <p class="ct-m-run-l">${br ? "On break: " + (brRule ? brRule.name : "Break") + (brRule && !brRule.paid ? " (unpaid)" : " (paid)") : "Shift in progress"}</p>
        <div class="ct-m-timer" data-testid="run-timer" data-live-since="${br ? br.start : run.start}">0:00:00</div>
        <p class="ct-m-run-job"><span class="ct-m-dotc" style="background:${(CT.job(run.jobId) || {}).color || "#2D6CF6"}"></span>${CT.jobName(run.jobId, run.subJobId)}</p>
        <p class="ct-m-run-s">Started ${D.fmtTime(run.start)}${br ? " \u00b7 break since " + D.fmtTime(br.start) : ""} \u00b7 ${CT.hrs(D.diffMin(run.start, CT.now()), "hm")} h so far</p>
        <div class="ct-m-runbtns">${br ? h`<button type="button" class="ct-m-big is-purple" data-a="endBreak" data-testid="btn-end-break">${CT.i("play", 20)} End Break</button>`
          : h`${canBreak ? h`<button type="button" class="ct-m-big is-purple" data-a="startBreak" data-testid="btn-start-break">${CT.i("coffee", 20)} Start Break</button>` : ""}<button type="button" class="ct-m-big is-light" data-a="switchJob" data-testid="btn-switch-job">${CT.i("switch", 20)} ${shiftOnly ? "Switch Shift" : "Switch Job"}</button>`}
          <button type="button" class="ct-m-big is-end" data-a="endShift" data-testid="btn-end-shift">${CT.i("stop", 20)} End Shift</button></div>
        <div class="ct-m-runlinks"><button type="button" data-a="runNote">${CT.i("message", 14)} Add note</button><button type="button" data-a="runPhoto">${CT.i("camera", 14)} Add photo</button></div></section>`;
    } else {
      main = h`<section class="ct-m-idle" data-testid="idle-panel">${shifts.length ? h`<div class="ct-m-card ct-m-next">${shifts.map(function (s) {
          var opens = tooEarlyShift(s, cfg);
          var tasks = (s.tasks || []).length ? h`<ul class="ct-m-tasks">${s.tasks.map(function (t) { return h`<li>${t}</li>`; })}</ul>` : "";
          return h`<div class="ct-m-shiftrow"><span class="ct-m-bar" style="background:${s.color}"></span><div><strong>${s.title || "Scheduled shift"}</strong><small>${D.fmtTime(s.date + "T" + s.start)} \u2013 ${D.fmtTime(C.shiftEnd(s))}${s.jobId ? " \u00b7 " + CT.jobName(s.jobId, s.subJobId) : ""}</small>${tasks}</div><button type="button" class="ct-m-chipbtn" data-a="startShift" data-shift="${s.id}" ${opens || offline ? "disabled" : ""} ${opens ? 'data-countdown-until="' + opens + '"' : ""}>${opens ? "Opens soon" : "Start"}</button></div>`;
        })}</div>` : ""}
        ${st.key === "clockedOut" ? h`<p class="ct-m-run-s ct-m-center">You worked ${CT.hrs(todayMin, "hm")} h today.</p>` : ""}
        ${st.timeOff ? h`<p class="ct-m-run-s ct-m-center">You're on time off today.</p>` : ""}
        <button type="button" class="ct-m-start" data-a="startShift" data-testid="btn-start-shift" ${active && !offline ? "" : "disabled"}><span>${CT.i("play", 34)}</span>Start Shift</button>
        ${active ? "" : h`<p class="ct-m-warn">This time clock is inactive on your current plan.</p>`}</section>`;
    }
    var headRight = h`${nfcOn ? h`<button type="button" class="ct-m-nfc" data-a="mNfc" aria-label="NFC clock" data-testid="m-nfc">${CT.i("nfc", 22)}</button>` : ""}<span class="ct-m-clockname">${clock.name}</span>`;
    return h`${M.head("Time Clock", { right: headRight })}
      <div class="ct-m-pad">
      ${offline ? h`<p class="ct-m-warn ct-m-offline" data-testid="m-offline">${CT.i("alert", 16)} No internet connection. Clock in/out needs a connection.</p>` : ""}
      ${autoBanner ? h`<p class="ct-m-info" data-testid="m-auto-out">${CT.i("info", 16)} ${autoMsg ? autoMsg.text : "Your last shift ended automatically. Review it in Timesheets."}</p>` : ""}
      <div class="ct-m-loc is-${loc.tone}" data-testid="m-location"><span class="ct-m-loc-i">${CT.i("pin", 16)}</span><span class="ct-m-loc-t"><strong>${loc.label}</strong>${loc.detail ? h`<small>${loc.detail}</small>` : h`<small>${loc.fix.lat == null ? "Location permission denied" : "Accuracy " + loc.fix.accuracy + " m"}</small>`}</span><button type="button" class="ct-m-chipbtn" data-a="geoRefresh">Refresh</button></div>
      ${main}
      <section class="ct-m-card ct-m-sum"><div class="ct-m-sumrow"><div><small>Today</small><strong data-testid="m-today-hrs">${CT.hrs(todayMin, "hm")}</strong></div><div><small>This pay period</small><strong data-testid="m-period-hrs">${CT.hrs(pay.totals.paidMin, "hm")}</strong></div><div><small>Status</small><strong>${a.approvedAt ? "Approved" : a.submittedAt ? "Submitted" : "Open"}</strong></div></div>
        <div class="ct-m-links"><a href="#/m/timesheets">${CT.i("clipboard", 16)} Timesheets${C.issueCount(me.id, period.start, today) ? h`<span class="ct-m-badge is-inline">${C.issueCount(me.id, period.start, today)}</span>` : ""}</a><a href="#/m/requests">${CT.i("inbox", 16)} My requests${reqs ? h`<span class="ct-m-badge is-inline">${reqs}</span>` : ""}</a></div></section></div>`;
  };

  /* ---------------- More ---------------- */
  M.more = function () {
    var me = CT.me();
    var S = CT.S();
    var admin = CT.isAdminUser(me);
    var rows = [
      { to: "chat", label: "Chat", icon: "message" },
      { to: "forms", label: "Forms", icon: "clipboard" },
      { to: "tasks", label: "Tasks", icon: "check" },
      { to: "updates", label: "Updates", icon: "flag" },
      { to: "docs", label: "Documents", icon: "file" },
      { to: "requests", label: "My requests", icon: "inbox" },
      { to: "profile", label: "Profile & settings", icon: "user" },
    ];
    if (admin) rows.unshift({ to: "admin", label: "Manage (admin)", icon: "users" });
    return h`${M.head("More")}<div class="ct-m-pad"><div class="ct-m-card ct-m-me">${CT.avatar(me, 52)}<div><strong>${me.name}</strong><small>${me.title} \u00b7 ${CT.roleLabel(me)}</small></div></div>
      <ul class="ct-m-list" data-testid="m-more">${rows.map(function (r) { return h`<li><a href="#/m/${r.to}">${CT.i(r.icon, 20)}<span>${r.label}</span>${CT.i("chevR", 16)}</a></li>`; })}</ul>
      <button type="button" class="ct-m-out" data-a="mLogout">${CT.i("logout", 16)} Log out</button><p class="ct-m-muted ct-m-center">${S.company.name} \u00b7 Connecteam mock-up</p></div>`;
  };
  CT.on("mLogout", function () { CT.V.loggedOut = true; CT.scheduleRender(); });

  M.profile = function () {
    var me = CT.me();
    var S = CT.S();
    var cfg = CT.cfgOf(me.id);
    var np = CT.V.devNotif = CT.V.devNotif || { shift: true, timeOff: true, chat: true, tasks: true, reminders: true };
    var rec = C.rateRec(me.id, CT.today());
    var showRate = CT.canSeePay(me.id) && rec;
    var clk = CT.clockOf(me.id);
    var period = clk ? C.period(clk.id, CT.today()) : null;
    var pay = period ? C.timesheet(me.id, period.start, period.end) : null;
    return h`${M.head("Profile", { back: "#/m/more" })}<div class="ct-m-pad">
      <div class="ct-m-card ct-m-me">${CT.avatar(me, 64)}<div><strong>${me.name}</strong><small>${me.title}</small></div></div>
      <section class="ct-m-card"><h2>My info</h2><dl class="ct-m-kv"><div><dt>Email</dt><dd>${me.email}</dd></div><div><dt>Phone</dt><dd>${me.phone}</dd></div><div><dt>Department</dt><dd>${me.dept}</dd></div><div><dt>Branch</dt><dd>${CT.branchName(me.branch)}</dd></div><div><dt>Manager</dt><dd>${me.managerId ? CT.userName(me.managerId) : "None"}</dd></div><div><dt>Employee number</dt><dd>${me.empNo}</dd></div><div><dt>Hire date</dt><dd>${D.fmt(me.hired, "MMM D, YYYY")}</dd></div>${showRate ? h`<div><dt>Pay rate</dt><dd data-testid="m-rate">${CT.money(rec.rate)}${rec.type === "hourly" ? "/hr" : "/yr"}</dd></div>` : ""}</dl>
        <div class="ct-m-btnrow"><button type="button" class="ct-m-chipbtn" data-a="mEditProfile">Edit phone</button><button type="button" class="ct-m-chipbtn" data-a="mKioskCode">My Kiosk Code</button></div></section>
      <section class="ct-m-card"><h2>Notifications on this device</h2>${[["shift", "Shift and schedule changes"], ["timeOff", "Time off decisions"], ["chat", "Chat messages"], ["tasks", "Tasks"], ["reminders", "Clock reminders"]].map(function (x) {
        return h`<label class="ct-m-toggle"><span>${x[1]}</span>${CT.switchEl("dn_" + x[0], !!np[x[0]], 'data-c="mDevNotif" data-key="' + x[0] + '"', x[1])}</label>`;
      })}</section>
      <section class="ct-m-card"><h2>Reminders</h2><p class="ct-m-muted">${cfg.reminders.clockInOn ? "Clock-in reminder at " + D.fmtTime("2000-01-01T" + cfg.reminders.clockIn) : "No clock-in reminder is set by your admin."}</p></section>
      ${S.company.ewa !== false && S.otherInt && S.otherInt.clair && S.otherInt.clair.connected ? h`<section class="ct-m-card ct-m-ewa" data-testid="m-ewa"><h2>Earned Wage Access</h2><p class="ct-m-muted">Get paid early with Clair. Available balance is estimated from approved hours.</p><strong>${CT.money(Math.max(0, Math.round((rec && rec.type === "hourly" ? rec.rate : 22) * (pay ? pay.totals.paidMin / 60 : 0) * 0.4)))}</strong><button type="button" class="ct-m-chipbtn" data-a="mEwa">Open Clair</button></section>` : ""}</div>`;
  };
  CT.on("mAddShift", function () { CT.entryForm({ uid: CT.meId(), type: "shift", date: CT.today() }); });
  CT.on("mEwa", function () { CT.info("Clair Earned Wage Access", h`<p>This mock-up simulates the Clair widget on your profile. In production you would open the Clair app to transfer wages.</p>`, "sm"); });
  CT.on("mNfc", function () {
    var me = CT.meId();
    var tags = CT.S().nfc;
    if (!tags.length) { CT.err("No NFC tags are set up."); return; }
    CT.form({
      title: "NFC clock",
      intro: "Choose a tag to simulate a tap on your phone.",
      size: "sm",
      fields: [{ name: "tag", label: "Tag", type: "select", options: tags.map(function (t) { return { value: t.id, label: t.display }; }), value: tags[0].id }],
      submitLabel: "Tap tag",
      onSubmit: function (v) {
        var tag = tags.filter(function (t) { return t.id === v.tag; })[0];
        var r = A.nfcTap(me, tag, null);
        if (!r.ok && r.code === "needJob") {
          CT.startShiftFlow(me, { device: "nfc" });
          return true;
        }
        if (!r.ok) return r.error;
        CT.toast(r.message);
        return true;
      },
    });
  });
  CT.onChange("mDevNotif", function (el) { CT.V.devNotif[el.getAttribute("data-key")] = el.checked; CT.toast("Notification setting saved."); CT.scheduleRender(); });
  CT.on("mKioskCode", function () { CT.info("Your Kiosk Code", h`<p>Use this 4-digit code on a kiosk station to clock in and out.</p><p class="ct-bigcode" data-testid="kiosk-code">${CT.me().kioskCode}</p>`, "sm"); });
  CT.on("mEditProfile", function () {
    var me = CT.me();
    CT.form({ title: "Edit phone", size: "sm", fields: [{ name: "phone", label: "Phone", type: "tel", required: true, value: me.phone, validate: function (v) { return /^[\d\s()+-]{7,20}$/.test(v) ? "" : "Enter a valid phone number."; } }], onSubmit: function (v) {
      CT.mut(function () { me.phone = v.phone; });
      CT.toast("Profile updated.");
      return true;
    } });
  });
})();
