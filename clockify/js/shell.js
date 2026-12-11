/*
 * Clockify mock-up: web app shell (header, sidebar, router, banners) and the render/refresh cycle.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var h = CK.h;
  var W = (CK.web = {});

  /* ---------------- navigation model ---------------- */
  function orgWord(kind) {
    var o = CK.S().ws.settings.general.organizeBy;
    return o[kind] || CK.cap(kind);
  }
  CK.word = orgWord;
  function plural(w) {
    return /s$/i.test(w) ? w : w + "s";
  }
  CK.words = function (kind) {
    return plural(orgWord(kind));
  };
  W.nav = function () {
    var s = CK.S();
    var set = s.ws.settings;
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    var mgr = admin || CK.perm.isTM(me) || CK.perm.isPM(me);
    var reg = CK.perm.isRegular(me);
    function hidden(p) {
      return CK.perm.pageHidden(p, me);
    }
    var pending = s.approvals.filter(function (r) { return r.state === "PENDING" && CK.api.canApprove(me, r); }).length;
    var items = [
      { id: "tracker", label: "TIME TRACKER", icon: "clock", path: "/tracker", show: true },
      { id: "timesheet", label: "TIMESHEET", icon: "timesheet", path: "/timesheet", show: set.timesheet.enabled },
      { id: "calendar", label: "CALENDAR", icon: "calendar", path: "/calendar", show: true },
      { id: "scheduling", label: "SCHEDULE", icon: "schedule", path: "/scheduling", show: set.planning.scheduleEnabled && (admin || CK.perm.isPM(me) || CK.perm.isTM(me) || set.permissions.regularSeesAllAssignments || !reg || true), feature: "scheduling" },
      { id: "expenses", label: "EXPENSES", icon: "expenses", path: "/expenses", show: true, feature: "expenses" },
      { id: "time-off", label: "TIME OFF", icon: "timeoff", path: "/time-off", show: set.planning.timeOffEnabled, feature: "timeoff" },
      { caption: "ANALYZE" },
      { id: "dashboard", label: "DASHBOARD", icon: "dashboard", path: "/dashboard", show: !hidden("dashboard") },
      { id: "reports", label: "REPORTS", icon: "reports", path: "/reports/summary", show: !hidden("reports"), children: true },
      { caption: "MANAGE" },
      { id: "kiosk", label: "KIOSKS", icon: "kiosk", path: "/kiosk", show: mgr && set.kiosk.enabled, feature: "kiosk" },
      { id: "approvals", label: "APPROVALS", icon: "approvals", path: "/approvals", show: mgr && (admin || CK.perm.isTM(me) || CK.perm.isPM(me)), feature: "approval", dot: pending > 0 },
      { id: "projects", label: CK.words("project").toUpperCase(), icon: "projects", path: "/projects", show: !hidden("projects") },
      { id: "team", label: "TEAM", icon: "team", path: "/team", show: !hidden("team") },
      { id: "clients", label: CK.words("client").toUpperCase(), icon: "clients", path: "/clients", show: !hidden("clients") },
      { id: "tags", label: "TAGS", icon: "tags", path: "/tags", show: !hidden("tags") },
      { id: "invoices", label: "INVOICES", icon: "invoices", path: "/invoices", show: CK.perm.can("invoices", me), feature: "invoicing" },
      { id: "activity", label: "ACTIVITY", icon: "activity", path: "/activity", show: admin },
      { id: "monitoring", label: "MONITORING", icon: "monitoring", path: "/monitoring", show: admin, feature: "monitoring" },
    ];
    return items;
  };
  var REPORT_NAV = [
    { cap: "TIME" },
    { id: "summary", label: "Summary" },
    { id: "detail", label: "Detailed" },
    { id: "weekly", label: "Weekly" },
    { id: "shared", label: "Shared" },
    { cap: "TEAM" },
    { id: "attendance", label: "Attendance", feature: "attendance" },
    { id: "assignments", label: "Assignments", feature: "assignments" },
    { id: "timeoff", label: "Time off", feature: "timeoff" },
    { cap: "EXPENSES" },
    { id: "expense", label: "Detailed", feature: "expenses" },
  ];
  W.reportNav = REPORT_NAV;

  /* ---------------- chrome ---------------- */
  function runningOf(userId) {
    return CK.api.running(userId);
  }
  function sidebarHtml(route) {
    var me = CK.me();
    var run = runningOf(me.id);
    var first = route.parts[0] || "tracker";
    var out = W.nav()
      .map(function (it) {
        if (it.caption) return h`<div class="ck-nav-cap">${it.caption}</div>`;
        if (!it.show) return "";
        var on = first === it.id;
        var locked = it.feature && !CK.plan.has(it.feature);
        var label = it.id === "tracker" && run ? h`<span data-ck-live="${run.start}" class="ck-nav-live">${F.durFull(CK.calc.sec(run))}</span>` : it.label;
        var li = h`<a class="ck-nav ${on ? "is-on" : ""}" href="#${it.path}" data-nav="${it.id}" title="${it.label}">${CK.icon(it.icon, 22)}<span class="ck-nav-l">${label}</span>${locked ? h`<span class="ck-nav-lock" title="Upgrade required">${CK.icon("lock", 13)}</span>` : ""}${it.dot && !locked ? h`<span class="ck-navdot" aria-label="Pending approvals"></span>` : ""}</a>`;
        if (it.children && on) {
          var cur = route.parts[1] || "summary";
          var sub = REPORT_NAV.map(function (r) {
            if (r.cap) return h`<div class="ck-nav-subcap">${r.cap}</div>`;
            var lk = r.feature && !CK.plan.has(r.feature);
            return h`<a class="ck-nav-sub ${cur === r.id ? "is-on" : ""}" href="#/reports/${r.id}">${r.label}${lk ? h` ${CK.icon("lock", 11)}` : ""}</a>`;
          });
          return h`${li}<div class="ck-nav-subs">${sub}</div>`;
        }
        return li;
      });
    var collapsed = !!CK.runtime.ui.sideCollapsed;
    return h`<nav class="ck-side ${collapsed ? "is-collapsed" : ""}" aria-label="Main navigation">${out}</nav>`;
  }
  function headerHtml() {
    var s = CK.S();
    var me = CK.me();
    var unread = s.notifications.filter(function (n) { return n.userId === me.id && !n.read; }).length;
    var admin = CK.perm.isAdmin(me);
    var showUp = admin && (CK.plan.trialActive() || ["free", "basic", "standard", "pro"].indexOf(s.ws.plan) !== -1);
    var collapsed = !!CK.runtime.ui.sideCollapsed;
    return h`<header class="ck-head">
      <button class="ck-hbtn" data-act="side-toggle" aria-label="${collapsed ? "Expand sidebar" : "Collapse sidebar"}">${CK.icon("menu", 22)}</button>
      <button class="ck-hbtn" data-act="apps-menu" aria-label="CAKE.com apps" aria-haspopup="menu">${CK.icon("apps", 22)}</button>
      <a class="ck-brand" href="#/tracker" aria-label="Clockify time tracker">${CK.logo(28)}<span class="ck-brand-name">Clockify</span></a>
      <button class="ck-wsname" data-act="ws-menu" aria-haspopup="menu"><span>${s.ws.name}</span>${CK.icon("dotsH", 18)}</button>
      <div class="ck-head-sp"></div>
      ${showUp ? h`<a class="ck-upgrade" href="#/subscription">UPGRADE</a>` : ""}
      <button class="ck-hbtn" data-act="addons-open" aria-label="Integrations and add-ons" title="Integrations & add-ons">${CK.icon("puzzle", 22)}</button>
      <button class="ck-hbtn ck-bell" data-act="bell" aria-label="Notifications" aria-haspopup="dialog">${CK.icon("bell", 22)}${unread ? h`<span class="ck-bellbadge">${unread > 9 ? "9+" : unread}</span>` : ""}</button>
      <button class="ck-hbtn" data-act="help-menu" aria-label="Help" aria-haspopup="menu">${CK.icon("help", 22)}</button>
      <button class="ck-hbtn ck-avbtn" data-act="avatar-menu" aria-label="Profile menu" aria-haspopup="menu">${U.avatar(me, 34)}</button>
    </header>`;
  }
  function bannerHtml() {
    var s = CK.S();
    var me = CK.me();
    var out = [];
    if (CK.plan.trialActive()) {
      var d = CK.plan.trialDaysLeft();
      out.push(h`<div class="ck-trial"><span><strong>${d} ${d === 1 ? "day" : "days"} left in trial</strong>${s.ws.sampleData ? " - You are currently using sample data to help you explore." : ""}</span><a href="#/subscription" class="ck-trial-link">Manage</a></div>`);
    }
    return out;
  }

  /* ---------------- views and routing ---------------- */
  var ROUTES = {
    tracker: "tracker", timesheet: "timesheet", calendar: "calendar", scheduling: "schedule", expenses: "expenses", "time-off": "timeoff", dashboard: "dashboard",
    reports: "reports", kiosk: "kiosks", approvals: "approvals", projects: "projects", team: "team", clients: "clients", tags: "tags", invoices: "invoices",
    activity: "activity", monitoring: "monitoring", settings: "settings", subscription: "subscription", profile: "profile", integrations: "integrations", beta: "beta",
    emails: "emails",
  };
  W.resolve = function (route) {
    var first = route.parts[0];
    if (!first) return { view: "tracker", redirect: "/tracker" };
    var name = ROUTES[first];
    if (!name) return { view: "tracker", redirect: "/tracker" };
    var me = CK.me();
    var pageId = first === "time-off" ? null : first;
    if (pageId && CK.perm.pageHidden(pageId, me)) return { view: "tracker", redirect: "/tracker" };
    return { view: name };
  };

  /* ---------------- render ---------------- */
  var lastRouteKey = "";
  W.render = function (root) {
    var s = CK.S();
    document.body.classList.toggle("ck-dark", CK.me().prefs.theme === "dark");
    var route = TS.route.parse();
    var res = W.resolve(route);
    if (res.redirect) {
      history.replaceState(null, "", "#" + res.redirect);
      route = TS.route.parse();
    }
    var view = CK.views[res.view];
    var main;
    try {
      main = view ? view.render(route) : U.noAccess("This page is not available.");
    } catch (err) {
      main = h`<div class="ck-card ck-pad"><h2 class="ck-h2">Something went wrong</h2><p class="ck-muted">${String(err && err.message)}</p></div>`;
      setTimeout(function () { throw err; }, 0);
    }
    var routeKey = route.path;
    var prevMain = root.querySelector("#ck-main");
    var scroll = prevMain && lastRouteKey === routeKey ? prevMain.scrollTop : 0;
    lastRouteKey = routeKey;
    root.className = "ck-web" + (CK.me().prefs.compact ? " ck-compact" : "");
    root.innerHTML = h`${bannerHtml()}${headerHtml()}<div class="ck-body">${sidebarHtml(route)}<main id="ck-main" class="ck-main" tabindex="-1">${main}</main></div>`.toString();
    var mainEl = root.querySelector("#ck-main");
    if (scroll) mainEl.scrollTop = scroll;
    if (view && view.mount) view.mount(mainEl, route);
    updateTitle();
  };
  function updateTitle() {
    var run = CK.api.running(CK.me().id);
    document.title = (run ? F.durFull(CK.calc.sec(run)) + " - " : "") + "Clockify - " + CK.S().ws.name + " (mock-up)";
  }
  W.updateTitle = updateTitle;

  /* ---------------- refresh with focus + scroll preservation ---------------- */
  var refreshQueued = false;
  CK.refresh = function () {
    var root = document.getElementById("app");
    if (!root) return;
    var ae = document.activeElement;
    var fk = ae && root.contains(ae) ? ae.getAttribute("data-fk") : null;
    var sel = fk && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    var val = fk && "value" in ae ? ae.value : null;
    CK.api.housekeeping();
    CK.render();
    if (fk) {
      var nu = root.querySelector('[data-fk="' + fk + '"]');
      if (nu) {
        if (val != null && nu.value !== val && ae.getAttribute("data-keepval") != null) nu.value = val;
        nu.focus();
        if (sel && nu.setSelectionRange) {
          try { nu.setSelectionRange(sel[0], sel[1]); } catch (e) { /* not a text control */ }
        }
      }
    }
  };
  CK.refreshSoon = function () {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(function () {
      refreshQueued = false;
      CK.refresh();
    });
  };
  CK.render = function () {
    var root = document.getElementById("app");
    var s = CK.S();
    if (s.session.loggedOut) return CK.surfaces.auth.render(root);
    var surface = s.session.surface;
    document.body.classList.toggle("ck-dark", CK.me().prefs.theme === "dark");
    if (surface === "mobile") {
      TS.frame("phone");
      root.className = "ck-mobile";
      return CK.surfaces.mobile.render(root);
    }
    if (surface === "kiosk") {
      TS.frame("tablet");
      root.className = "ck-kioskapp";
      return CK.surfaces.kiosk.render(root);
    }
    if (surface === "ext") {
      TS.frame("desktop");
      root.className = "ck-extwrap";
      return CK.surfaces.ext.render(root);
    }
    if (surface === "desktop") {
      TS.frame("desktop");
      root.className = "ck-extwrap";
      return CK.surfaces.ext.renderDesktop(root);
    }
    TS.frame("desktop");
    return W.render(root);
  };

  /* ---------------- header menus ---------------- */
  CK.act["side-toggle"] = function () {
    CK.runtime.ui.sideCollapsed = !CK.runtime.ui.sideCollapsed;
    CK.render();
  };
  CK.act["apps-menu"] = function (el) {
    TS.ui.menu(el, [
      { header: "CAKE.com apps" },
      { label: "Clockify (current)", checked: true },
      { label: "Pumble", onClick: function () { CK.web.pumbleModal(); } },
      { label: "Plaky", onClick: function () { CK.web.plakyModal(); } },
      { divider: true },
      { label: "CAKE.com Account", onClick: function () { W.cakeAccount("members"); } },
    ]);
  };
  CK.act["ws-menu"] = function (el) {
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    TS.ui.menu(el, [
      { label: "Workspace settings", disabled: !admin, onClick: function () { TS.route.go("/settings/general"); } },
      { label: "Subscription", disabled: !admin, onClick: function () { TS.route.go("/subscription"); } },
      { label: "Manage workspaces", onClick: function () { W.workspacesModal(); } },
    ]);
  };
  CK.act["addons-open"] = function () {
    if (!CK.perm.isAdmin(CK.me())) return U.error("Only admins can manage integrations and add-ons.");
    TS.route.go("/settings/integrations");
  };
  CK.act.bell = function (el) {
    var s = CK.S();
    var me = CK.me();
    var list = s.notifications.filter(function (n) { return n.userId === me.id; }).slice(0, 20);
    var node = document.createElement("div");
    node.className = "ck-notif";
    function draw() {
      node.innerHTML =
        '<div class="ck-notif-h"><strong>Notifications</strong><button type="button" class="ck-link" data-n="all">Mark all as read</button></div>' +
        (list.length
          ? list.map(function (n) {
              return '<button type="button" class="ck-notif-i' + (n.read ? "" : " is-unread") + '" data-n="' + n.id + '"><span class="ck-notif-t">' + TS.esc(n.text) + '</span><span class="ck-notif-d">' + TS.esc(D.fmt(n.at, "MMM D, h:mm a")) + "</span></button>";
            }).join("")
          : '<div class="ck-notif-empty">You have no notifications.</div>') +
        '<div class="ck-notif-f"><button type="button" class="ck-link" data-n="prefs">Notification settings</button></div>';
    }
    draw();
    node.addEventListener("click", function (e) {
      var b = e.target.closest("[data-n]");
      if (!b) return;
      var id = b.getAttribute("data-n");
      if (id === "all") {
        list.forEach(function (n) { n.read = true; });
        CK.persist();
        draw();
        CK.refresh();
      } else if (id === "prefs") {
        pop.close();
        TS.route.go("/profile/email");
      } else {
        var n = TS.byId(s.notifications, id);
        if (n) {
          n.read = true;
          CK.persist();
          pop.close();
          if (n.link) TS.route.go(n.link.split("?")[0], n.link.indexOf("?") !== -1 ? Object.fromEntries(new URLSearchParams(n.link.split("?")[1])) : {});
          CK.refresh();
        }
      }
    });
    var pop = TS.ui.popover(el, { node: node, width: 380, align: "right", cls: "ck-pop" });
  };
  CK.act["help-menu"] = function (el) {
    TS.ui.menu(el, [
      { label: "Help Center", onClick: function () { W.helpCenter(); } },
      { label: "What's new", onClick: function () { W.whatsNew(); } },
      { label: "Keyboard shortcuts", onClick: function () { W.shortcuts(); } },
      { label: "Product tour", onClick: function () { CK.tour.start(); } },
      { label: "Contact support", onClick: function () { W.contactSupport(); } },
      { divider: true },
      { label: "Beta testing program", onClick: function () { TS.route.go("/beta"); } },
      { label: "Notification emails (mock-up outbox)", onClick: function () { TS.route.go("/emails"); } },
    ], { align: "right" });
  };
  CK.act["avatar-menu"] = function (el) {
    var me = CK.me();
    TS.ui.menu(el, [
      { header: me.name },
      { label: "Profile settings", onClick: function () { TS.route.go("/profile/general"); } },
      { label: "Manage CAKE.com account", onClick: function () { W.cakeAccount("members"); } },
      { divider: true },
      { label: "Log out", onClick: function () { CK.commit(function (s) { s.session.loggedOut = true; }); } },
    ], { align: "right" });
  };

  /* ---------------- small modals reached from the chrome ---------------- */
  W.helpCenter = function () {
    var articles = [
      ["Track time with the timer", "Type what you are working on, pick a project and press START. Press STOP to save the entry."],
      ["Enter a weekly timesheet", "Open TIMESHEET, add rows for each project and task, then type durations such as 8, 7:30 or 1h30 into the day cells."],
      ["Submit time for approval", "Use SUBMIT FOR APPROVAL on the Timesheet or the Time Tracker week header. Approved weeks are locked."],
      ["Rates and billable amounts", "Rates resolve in this order: project member rate, task rate, project rate, member rate, workspace rate."],
      ["Set up time off", "Time Off > Policies > Create policy. Choose accrual, approvers and whether time entries are created automatically."],
      ["Run a kiosk", "Kiosks > Create kiosk, assign people, then Launch. People clock in with a PIN or QR code."],
    ];
    U.modal({
      title: "Help Center", size: "lg",
      body: h`<div class="ck-form"><input class="ck-input" id="hc-q" placeholder="Search help articles" aria-label="Search help articles"><div id="hc-list">${articles.map(function (a) { return h`<div class="ck-helpitem"><strong>${a[0]}</strong><p class="ck-muted">${a[1]}</p></div>`; })}</div></div>`,
      actions: [{ label: "CLOSE", primary: true }],
      onOpen: function (hd) {
        hd.el.querySelector("#hc-q").addEventListener("input", function (e) {
          var q = e.target.value.toLowerCase();
          hd.el.querySelector("#hc-list").innerHTML = articles.filter(function (a) { return (a[0] + a[1]).toLowerCase().indexOf(q) !== -1; }).map(function (a) { return '<div class="ck-helpitem"><strong>' + TS.esc(a[0]) + '</strong><p class="ck-muted">' + TS.esc(a[1]) + "</p></div>"; }).join("") || '<div class="ck-muted">No articles match.</div>';
        });
      },
    });
  };
  W.whatsNew = function () {
    var items = [
      ["Dec 2026", "Bulk edit and delete all entries in a day; Dashboard PDF export and user filter."],
      ["Nov 2026", "Per-seat pricing for Marketplace add-ons; Submit for others on Pro."],
      ["Oct 2026", "Productivity rules renamed; switch between global, regional and subdomain workspaces."],
      ["Aug 2026", "Public holidays import runs automatically every year."],
      ["Jul 2026", "Separate approval workflow for expenses; Member role label on the Team page."],
    ];
    U.modal({ title: "What's new", body: h`<div class="ck-form">${items.map(function (i) { return h`<div class="ck-helpitem"><strong>${i[0]}</strong><p class="ck-muted">${i[1]}</p></div>`; })}</div>`, actions: [{ label: "CLOSE", primary: true }] });
  };
  W.shortcuts = function () {
    var rows = [["n", "Start a new timer"], ["c", "Continue the latest entry"], ["s", "Stop the timer"], ["m", "Switch to Manual mode"], ["1 - 5", "Start favorite 1 to 5"], ["Esc", "Close dialogs and menus"], ["Ctrl+Enter", "Quick-create a project or tag from a picker"]];
    U.modal({ title: "Keyboard shortcuts", body: h`<table class="ck-table ck-table-plain"><tbody>${rows.map(function (r) { return h`<tr><td><kbd class="ck-kbd">${r[0]}</kbd></td><td>${r[1]}</td></tr>`; })}</tbody></table>`, actions: [{ label: "CLOSE", primary: true }] });
  };
  W.contactSupport = function () {
    U.modal({
      title: "Contact support",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Subject</label><input class="ck-input" name="subject" maxlength="120"></div><div class="ck-field"><label class="ck-label">How can we help?</label><textarea class="ck-input" name="body" rows="5"></textarea></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SEND", primary: true, onClick: function (hd, v) {
        if (!String(v.subject).trim() || !String(v.body).trim()) { hd.el.querySelector("[data-err]").textContent = "Add a subject and a message."; return false; }
        CK.email("support@clockify.me", v.subject, v.body, "support");
        CK.persist();
        U.toast("Message sent to support@clockify.me");
      } }],
    });
  };
  W.pumbleModal = function () {
    var me = CK.me();
    var list = CK.S().notifications.filter(function (n) { return n.userId === me.id; }).slice(0, 8);
    U.modal({ title: "Pumble", body: h`<p class="ck-muted">Pumble is CAKE.com's team chat. Clockify notifications you turned on under Profile settings > Pumble notifications arrive in the #clockify channel (simulated).</p>${list.length ? list.map(function (n) { return h`<div class="ck-helpitem"><strong>Clockify bot</strong> <span class="ck-muted">${D.fmt(n.at, "MMM D, h:mm a")}</span><p>${n.text}</p></div>`; }) : h`<div class="ck-muted">No Clockify messages yet.</div>`}`, actions: [{ label: "CLOSE", primary: true }] });
  };
  W.plakyModal = function () {
    U.modal({ title: "Plaky", body: h`<p class="ck-muted">Plaky is CAKE.com's project management app. With the Plaky add-on, a board item gets a Start timer button and tracked time appears on the item (simulated in this mock-up).</p>`, actions: [{ label: "CLOSE", primary: true }] });
  };
  W.workspacesModal = function () {
    var s = CK.S();
    U.modal({
      title: "Manage workspaces", size: "md",
      body: h`<div class="ck-form"><div>${s.ws.workspaces.map(function (w) { return h`<div class="ck-wsrow"><div><strong>${w.id === s.ws.id ? s.ws.name : w.name}</strong><div class="ck-muted">${w.role}</div></div>${w.id === s.ws.id ? U.badge("Current", "green") : h`<button class="ck-btn" data-act="ws-switch" data-id="${w.id}">SWITCH</button>`}</div>`; })}</div>
      <div class="ck-field"><label class="ck-label">Create or join a workspace</label><div class="ck-inline"><input class="ck-input" name="wsname" placeholder="Workspace name or invite code" maxlength="100"><button class="ck-btn ck-btn-primary" data-act="ws-create">CREATE</button></div><div class="ck-hint">The list below grows, but this mock-up keeps one set of sample data.</div></div></div>`,
      actions: [{ label: "CLOSE", primary: true }],
    });
  };
  CK.act["ws-create"] = function (el) {
    var inp = el.closest(".ck-modal").querySelector('[name="wsname"]');
    var name = inp.value.trim();
    if (!name) return U.error("Enter a workspace name.");
    CK.commit(function (s) { s.ws.workspaces.push({ id: CK.id("ws"), name: name, role: "Owner" }); });
    el.closest(".ck-modal").querySelector(".ts-modal-x").click();
    U.toast("Workspace " + name + " created");
    W.workspacesModal();
  };
  CK.act["ws-switch"] = function (el) {
    var w = TS.byId(CK.S().ws.workspaces, el.getAttribute("data-id"));
    el.closest(".ck-modal").querySelector(".ts-modal-x").click();
    U.toast("Switching to " + w.name + ". This mock-up has one sample workspace, so Northwind Labs stays open.", { type: "info" });
  };
  W.cakeAccount = function (tab) {
    var s = CK.S();
    var me = CK.me();
    var admin = CK.perm.isAdmin(me);
    var hd = U.modal({
      title: "CAKE.com Account", size: "lg",
      body: h`<div class="ts-tabs ck-tabs">${["members", "billing", "security"].map(function (t) { return h`<button class="ts-tab ${t === tab ? "is-active" : ""}" data-cake="${t}">${CK.cap(t)}</button>`; })}</div><div data-cake-body>${cakeBody(tab)}</div>`,
      actions: [{ label: "CLOSE", primary: true }],
    });
    hd.el.addEventListener("click", function (e) {
      var t = e.target.closest("[data-cake]");
      if (t) {
        tab = t.getAttribute("data-cake");
        hd.el.querySelectorAll("[data-cake]").forEach(function (b) { b.classList.toggle("is-active", b === t); });
        hd.el.querySelector("[data-cake-body]").innerHTML = cakeBody(tab).toString();
      }
      var tr = e.target.closest("[data-transfer]");
      if (tr) {
        U.confirm("Transfer ownership of " + s.ws.name + " to " + CK.userName(tr.getAttribute("data-transfer")) + "? You will become an Admin.", "Transfer ownership", "TRANSFER").then(function (ok) {
          if (!ok) return;
          CK.commit(function (st) {
            var old = TS.byId(st.users, st.ws.ownerId);
            var nu = TS.byId(st.users, tr.getAttribute("data-transfer"));
            old.owner = false;
            old.admin = true;
            nu.owner = true;
            nu.admin = false;
            st.ws.ownerId = nu.id;
            CK.audit("Users", "Transferred ownership", nu.name, old.name, nu.name);
          });
          hd.close();
          U.toast("Ownership transferred");
        });
      }
      var del = e.target.closest("[data-delete-user]");
      if (del) {
        var uid = del.getAttribute("data-delete-user");
        U.confirmDelete("Delete " + CK.userName(uid) + " from the CAKE.com account? Their time is kept and shown as a deleted user.", "Delete user").then(function (ok) {
          if (!ok) return;
          var r = CK.api.deleteUser(uid);
          if (!U.check(r, "User deleted")) return;
          hd.close();
        });
      }
    });
    function cakeBody(t) {
      if (t === "members") {
        return h`<p class="ck-muted">Everyone in your CAKE.com organization. Deleting a user and transferring ownership are completed here.</p><table class="ck-table"><thead><tr><th>Name</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody>${s.users.filter(function (u) { return u.status !== "LIMITED"; }).map(function (u) { return h`<tr><td>${u.name || "(invited)"}</td><td>${u.email}</td><td>${u.status}</td><td class="ck-right">${me.owner && !u.owner && u.status === "ACTIVE" ? h`<button class="ck-btn ck-btn-ghost" data-transfer="${u.id}">Transfer ownership</button>` : ""}${admin && !u.owner && u.status === "INACTIVE" ? h`<button class="ck-btn ck-btn-ghost ck-danger" data-delete-user="${u.id}">Delete user</button>` : ""}</td></tr>`; })}</tbody></table>`;
      }
      if (t === "billing") return h`<p>Plan: <strong>${CK.PLAN_NAMES[s.ws.plan]}</strong>. Manage the subscription from Clockify's <a href="#/subscription" class="ck-link">Subscription</a> page.</p>`;
      return h`<p class="ck-muted">Single sign-on, two-step verification and active sessions for your CAKE.com account.</p><label class="ck-check"><input type="checkbox" checked disabled><span>Email and password sign-in</span></label><br><label class="ck-check"><input type="checkbox" disabled><span>Two-step verification (not set up)</span></label>`;
    }
  };

  /* ---------------- shared guards ---------------- */
  /** Render a view body only when allowed; otherwise a no-access or upgrade page. */
  W.guard = function (feature, blurb, allowed, body) {
    if (feature && !CK.plan.has(feature)) return U.upsellPage(feature, blurb);
    if (allowed === false) return U.noAccess();
    return body();
  };
})();
