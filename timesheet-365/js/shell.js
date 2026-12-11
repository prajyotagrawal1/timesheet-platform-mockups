/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Timesheet 365 mock-up: routing, SharePoint suite bar, left rail, Teams chrome, access denied, plan lock, trial banner, search.
 */
(function () {
  "use strict";
  const T = window.T365;
  const D = TS.d;
  const h = T.h;
  const U = T.ui;
  const P = T.P;

  T.rt = { open: {}, drawer: false, lastPath: "", hooks: [], guardFn: null };
  T.def = (key, def) => {
    T.views[key] = def;
  };
  T.hook = (fn) => T.rt.hooks.push(fn);
  T.href = (path, q) => "#" + path + (q && Object.keys(q).length ? "?" + new URLSearchParams(q).toString() : "");
  T.go = (path, q) => T.guard(() => TS.route.go(path, q));
  T.guard = (fn) => (T.rt.guardFn ? T.rt.guardFn(fn) : fn());
  T.refresh = () => T.render();
  T.curRoute = () => TS.route.parse();

  /* ---------- navigation tree ---------- */
  const dlg = () => !["Project Observer", "Project Coordinator", "No access"].includes(P.role(T.session.uid));
  T.navTree = () => {
    const S = T.s();
    const cu = S.settings.features.customization;
    const uid = T.session.uid;
    const lockable = (cond, feat) => (cond ? { show: true, lock: T.has(feat) ? null : feat } : { show: false });
    const sub = (arr) => arr.filter((x) => x && x.show !== false);
    const ts = sub([
      { label: "Weekly Timesheet", to: "/home/weekly", icon: "calendar" },
      cu.dailyTracking ? { label: "Track Time", to: "/home/track", icon: "timer" } : null,
      Object.assign({ label: "Monthly Timesheet", to: "/timesheet/monthly", icon: "grid" }, lockable(cu.monthly, "monthly")),
      Object.assign({ label: "Pending Weekly Timesheet", to: "/timesheet/pending", icon: "hourglass" }, lockable(cu.pendingWeekly && P.can(uid, "pending"), "pendingReminders")),
    ]);
    const rep = sub([
      { label: "All Reports", to: "/reports/all", icon: "chart" },
      P.nav("projectReports") ? { label: "Project Reports", to: "/reports/project", icon: "chart" } : null,
      P.nav("projectReports") ? { label: "Project Report (Hourly)", to: "/reports/hourly", icon: "chart" } : null,
      Object.assign({ label: "Client Reports", to: "/reports/client", icon: "chart" }, lockable(P.nav("projectReports"), "clientReports")),
      Object.assign({ label: "My Teams", to: "/reports/teams", icon: "users" }, lockable(P.nav("teams"), "myTeam")),
      P.nav("invoiceReport") && S.settings.invoice.enabled ? { label: "Invoice Report", to: "/reports/invoice", icon: "receipt" } : null,
      { label: "Login-Logout Report", to: "/reports/login", icon: "clock" },
      P.can(uid, "pending") ? { label: "Status Report", to: "/reports/status", icon: "list" } : null,
    ]);
    const adm = sub([
      P.nav("clients") ? { label: T.titleP("client"), to: "/admin/clients", icon: "folder" } : null,
      P.nav("projects") ? { label: T.titleP("project"), to: "/admin/projects", icon: "clipboard" } : null,
      P.nav("tasks") ? { label: T.titleP("task"), to: "/admin/tasks", icon: "check" } : null,
      Object.assign({ label: T.titleP("activity"), to: "/admin/activities", icon: "tag" }, lockable(P.nav("activities"), "activities")),
      Object.assign({ label: "Approval Workflow", to: "/admin/workflows", icon: "flow" }, lockable(P.nav("workflows"), "workflow")),
      Object.assign({ label: "Delegation", to: "/admin/delegation", icon: "swap" }, lockable(dlg(), "delegation")),
      P.nav("planner") ? { label: "Resource Planner", to: "/admin/planner", icon: "planner" } : null,
    ]);
    const tree = [{ id: "home", label: "Home", icon: "home", to: "/home/weekly", base: "/home" }, { id: "ts", label: "Timesheet", icon: "clipboard", children: ts }, { id: "reports", label: "Reports", icon: "chart", children: rep }];
    if (P.can(uid, "dashboard")) tree.push(Object.assign({ id: "dash", label: "Dashboard", icon: "dash", to: "/dashboard", base: "/dashboard" }, T.has("dashboard") ? {} : { lock: "dashboard" }));
    if (adm.length) tree.push({ id: "admin", label: "Administration", icon: "admin", children: adm });
    if (P.nav("invoice")) tree.push({ id: "invoice", label: "Invoice", icon: "card", to: "/invoice", base: "/invoice", lock: T.has("invoice") ? null : "invoice" });
    if (P.nav("settings")) tree.push({ id: "settings", label: "Settings", icon: "gear", to: "/settings", base: "/settings" });
    tree.push({ id: "help", label: "Help", icon: "help", children: [{ label: "User Guide", help: "user" }, { label: "Admin Guide", help: "admin" }, { label: "Feedback", help: "feedback" }, { label: "Product Activation / License Validation", help: "license" }] });
    return tree;
  };
  T.flatNav = () => {
    const out = [];
    T.navTree().forEach((n) => (n.children ? n.children.filter((c) => c.to).forEach((c) => out.push({ label: n.label + " > " + c.label, to: c.to })) : n.to && out.push({ label: n.label, to: n.to })));
    return out;
  };
  const pathNow = () => TS.route.parse().path;
  const isOn = (it) => {
    const p = pathNow();
    return it.to ? (it.base ? p.indexOf(it.base) === 0 : p === it.to) : false;
  };

  /* ---------- sibling apps (Time Off Manager 365, Expense 365) ---------- */
  T.APPS = {
    leave: { id: "leave", name: "Time Off Manager 365", cls: "t-app-leave", home: "/leave/home", nav: () => [] },
    expense: { id: "expense", name: "Expense 365", cls: "t-app-exp", home: "/expense/home", nav: () => [] },
  };
  T.appOf = (path) => (path.indexOf("/leave") === 0 ? T.APPS.leave : path.indexOf("/expense") === 0 ? T.APPS.expense : null);

  /* ---------- rail ---------- */
  const navItem = (it, collapsed) => {
    const on = isOn(it);
    if (it.lock) return h`<button type="button" class="t-ni ${on ? "is-on" : ""}" data-act="upgrade" data-f="${it.lock}" title="${it.label}">${T.icon(it.icon || "dot", 18)}<span class="t-ni-l">${it.label}</span>${U.lock(it.lock)}</button>`;
    return h`<a class="t-ni ${on ? "is-on" : ""}" href="${T.href(it.to)}" title="${it.label}" data-nav="${it.to}">${T.icon(it.icon || "dot", 18)}<span class="t-ni-l">${it.label}</span></a>`;
  };
  T.railHtml = (collapsed) => {
    const app = T.appOf(pathNow());
    const items = app ? (T.siblingNav ? T.siblingNav(app.id) : []) : T.navTree();
    const body = items
      .map((n) => {
        if (!n.children) return navItem(n, collapsed).s;
        const anyOn = n.children.some((c) => c.to && pathNow() === c.to);
        const open = !collapsed && (T.rt.open[n.id] != null ? T.rt.open[n.id] : anyOn);
        if (collapsed) return h`<button type="button" class="t-ni ${anyOn ? "is-on" : ""}" data-act="nav-flyout" data-id="${n.id}" title="${n.label}">${T.icon(n.icon, 18)}<span class="t-ni-l">${n.label}</span></button>`.s;
        return h`<div class="t-ng"><button type="button" class="t-ni t-ng-h ${anyOn ? "is-on" : ""}" data-act="nav-group" data-id="${n.id}" aria-expanded="${open ? "true" : "false"}">${T.icon(n.icon, 18)}<span class="t-ni-l">${n.label}</span>${T.icon(open ? "chevu" : "chevd", 13, "t-ng-c")}</button><div class="t-ng-b" ${open ? "" : "hidden"}>${T.j(
          n.children.map((c) => (c.help ? h`<button type="button" class="t-ni t-ni-sub" data-act="help-item" data-id="${c.help}"><span class="t-ni-l">${c.label}</span></button>` : c.lock ? h`<button type="button" class="t-ni t-ni-sub ${pathNow() === c.to ? "is-on" : ""}" data-act="upgrade" data-f="${c.lock}"><span class="t-ni-l">${c.label}</span>${U.lock(c.lock)}</button>` : h`<a class="t-ni t-ni-sub ${pathNow() === c.to ? "is-on" : ""}" href="${T.href(c.to)}" data-nav="${c.to}"><span class="t-ni-l">${c.label}</span></a>`))
        )}</div></div>`.s;
      })
      .join("");
    const logo = app ? h`<span class="t-rail-logo t-rail-logo-app">${T.icon(app.id === "leave" ? "plane" : "receipt", 20)}</span>` : h`<span class="t-rail-logo">${T.logo(26)}</span>`;
    const brand = S_brand(app);
    return h`<nav class="t-rail ${collapsed ? "is-collapsed" : ""}" aria-label="Main navigation"><button type="button" class="t-rail-burger" data-act="rail-toggle" aria-label="${collapsed ? "Expand navigation" : "Collapse navigation"}" aria-expanded="${collapsed ? "false" : "true"}">${T.icon("menu", 18)}</button><div class="t-rail-brand">${logo}<span class="t-rail-name">${brand}</span></div><div class="t-rail-items">${T.raw(body)}</div></nav>`;
  };
  const S_brand = (app) => (app ? app.name : "Timesheet 365");
  T.act("rail-toggle", () => {
    if (T.rt.mobile()) T.rt.drawer = !T.rt.drawer;
    else T.commit((s) => (s.ui.railCollapsed = !s.ui.railCollapsed));
    T.render();
  });
  T.rt.mobile = () => T.session.surface === "mobile" || (document.getElementById("app") || {}).clientWidth < 700;
  T.act("drawer", () => {
    T.rt.drawer = !T.rt.drawer;
    T.render();
  });
  T.act("nav-group", (el) => {
    const id = el.getAttribute("data-id");
    const cur = T.rt.open[id];
    const grp = T.navTree().find((n) => n.id === id);
    const anyOn = grp && grp.children && grp.children.some((c) => c.to && pathNow() === c.to);
    T.rt.open[id] = cur == null ? !anyOn : !cur;
    T.render();
  });
  T.act("nav-flyout", (el) => {
    const grp = T.navTree().find((n) => n.id === el.getAttribute("data-id"));
    if (!grp) return;
    TS.ui.menu(el, grp.children.map((c) => ({ label: c.label + (c.lock ? "  (" + T.planFor(c.lock) + ")" : ""), onClick: () => (c.help ? T.help(c.help) : c.lock ? U.upgradePrompt(c.lock) : T.go(c.to)) })));
  });
  T.act("upgrade", (el) => U.upgradePrompt(el.getAttribute("data-f")));
  T.act("go", (el) => T.go(el.getAttribute("data-path")));
  T.act("help-item", (el) => T.help(el.getAttribute("data-id")));

  /* ---------- suite bar ---------- */
  T.suiteBar = () => {
    const unread = T.unreadFor(T.session.uid).length;
    const me = T.me();
    const mob = T.session.surface === "mobile";
    const isRole = me && me.role !== "No access";
    return h`<header class="t-suite"><button type="button" class="t-sb-i t-sb-burger" data-act="drawer" aria-label="Open navigation">${T.icon("menu", 18)}</button><button type="button" class="t-sb-i" data-act="waffle" aria-label="App launcher" title="App launcher">${T.icon("waffle", 18)}</button><span class="t-sb-brand">SharePoint</span><div class="t-sb-search">${T.icon("search", 15)}<input type="search" data-input="site-search" data-key="site-search-key" placeholder="Search this site" aria-label="Search this site" autocomplete="off" /><div class="t-sr" id="t-sr" hidden></div></div><span class="t-sb-tz" title="Time zone used for dates and reminders (${T.s().settings.general.timezone})">CT (UTC-06:00)</span>${
      mob ? "" : h`<button type="button" class="t-sb-i" data-act="whatsnew" title="What's new" aria-label="What's new">${T.icon("megaphone", 17)}</button><button type="button" class="t-sb-i" data-act="flows" title="Power Automate flow runs" aria-label="Power Automate flow runs">${T.icon("flow", 17)}</button>`
    }${isRole && P.can(T.session.uid, "settings") ? h`<button type="button" class="t-sb-i" data-act="go" data-path="/settings" title="Settings" aria-label="Settings">${T.icon("gear", 17)}</button>` : ""}<button type="button" class="t-sb-i" data-act="help-menu" title="Help" aria-label="Help">${T.icon("help", 17)}</button><button type="button" class="t-sb-i t-sb-bell" data-act="go" data-path="/notifications" title="Notifications" aria-label="Notifications, ${unread} unread">${T.icon("bell", 17)}${unread ? h`<span class="t-badge-n">${unread > 99 ? "99+" : unread}</span>` : ""}</button><button type="button" class="t-sb-i t-sb-user" data-act="user-menu" title="${me ? me.name : ""}" aria-label="Account menu">${T.avatar(T.session.uid, 28)}</button></header>`;
  };
  T.act("waffle", (el) => {
    const apps = [
      { id: "ts", name: "Timesheet 365", icon: "clock", go: "/home/weekly" },
      { id: "leave", name: "Time Off Manager 365", icon: "plane", go: "/leave/home" },
      { id: "exp", name: "Expense 365", icon: "receipt", go: "/expense/home" },
      { id: "site", name: "Site contents", icon: "sp", go: "/site" },
      { id: "pbi", name: "Power BI", icon: "pbi", go: "/powerbi" },
      { id: "teams", name: "Microsoft Teams", icon: "chat", surface: "teams" },
      { id: "ol", name: "Outlook", icon: "mail", surface: "outlook" },
    ];
    TS.ui.popover(el, {
      cls: "t-waffle",
      width: 320,
      html: h`<div class="t-wf-h">Apps</div><div class="t-wf-g">${T.j(apps.map((a) => h`<button type="button" class="t-wf-t" data-act="app-go" data-id="${a.id}"><span class="t-wf-ic">${T.icon(a.icon, 22)}</span><span>${a.name}</span></button>`))}</div>`,
      onOpen: (pe) =>
        pe.addEventListener("click", (e) => {
          const b = e.target.closest("[data-id]");
          if (!b) return;
          const a = apps.find((x) => x.id === b.getAttribute("data-id"));
          document.querySelectorAll(".ts-popover").forEach((p) => p.remove());
          if (a.surface) T.setSurface(a.surface);
          else T.go(a.go);
        }),
    });
  });
  T.act("app-go", () => {});
  T.setSurface = (id) => {
    T.session.surface = id;
    T.saveSession();
    if (T.syncBar) T.syncBar();
    T.rt.drawer = false;
    T.render();
  };
  T.act("user-menu", (el) => {
    const me = T.me();
    TS.ui.menu(
      el,
      [
        { header: me.name + " (" + (T.ROLE_SHORT[me.role] || me.role) + ")" },
        { label: "My status", onClick: () => T.go("/home/status") },
        { label: "Notifications (" + T.unreadFor(me.id).length + " unread)", onClick: () => T.go("/notifications") },
        { label: "Time zone: " + T.s().settings.general.timezone, disabled: true },
        { label: "Language: " + T.s().settings.general.language, disabled: true },
        { divider: true },
        { label: "Sign out (mock-up)", onClick: () => U.alertBox("Signed out", "Signing out is not simulated. Use the review bar to switch the signed-in person.") },
      ],
      { align: "right" }
    );
  });
  T.act("help-menu", (el) =>
    TS.ui.menu(
      el,
      [
        { label: "User Guide", onClick: () => T.help("user") },
        { label: "Admin Guide", onClick: () => T.help("admin") },
        { label: "Feedback", onClick: () => T.help("feedback") },
        { label: "Product Activation / License Validation", onClick: () => T.help("license") },
      ],
      { align: "right" }
    )
  );

  /* ---------- Search this site ---------- */
  T.searchResults = (q) => {
    const S = T.s();
    const uid = T.session.uid;
    const lq = q.toLowerCase();
    const out = [];
    T.flatNav().forEach((n) => n.label.toLowerCase().indexOf(lq) !== -1 && out.push({ label: n.label, sub: "Page", to: n.to }));
    if (P.can(uid, "projects.view")) S.projects.forEach((p) => (p.name + " " + p.code).toLowerCase().indexOf(lq) !== -1 && out.push({ label: p.name, sub: "Project - " + (T.client(p.clientId) || {}).name, to: "/admin/projects", q: { open: p.id } }));
    if (P.can(uid, "clients.view")) S.clients.forEach((c) => c.name.toLowerCase().indexOf(lq) !== -1 && out.push({ label: c.name, sub: "Client", to: "/admin/clients" }));
    if (P.can(uid, "tasks.view")) S.tasks.forEach((t) => t.name.toLowerCase().indexOf(lq) !== -1 && out.push({ label: t.name, sub: "Task", to: "/admin/tasks" }));
    if (P.can(uid, "users")) S.users.forEach((u) => (u.name + u.email).toLowerCase().indexOf(lq) !== -1 && out.push({ label: u.name, sub: "Person - " + u.role, to: "/users" }));
    return out.slice(0, 9);
  };
  T.act("site-search", (el) => {
    const box = document.getElementById("t-sr");
    if (!box) return;
    const q = el.value.trim();
    if (!q) {
      box.hidden = true;
      return;
    }
    const res = T.searchResults(q);
    box.hidden = false;
    box.innerHTML = res.length
      ? res.map((r, i) => '<button type="button" class="t-sr-i" data-act="sr-go" data-i="' + i + '"><b>' + TS.esc(r.label) + "</b><small>" + TS.esc(r.sub) + "</small></button>").join("")
      : '<div class="t-sr-e">No results for "' + TS.esc(q) + '"</div>';
    box._res = res;
  });
  T.act("sr-go", (el) => {
    const box = document.getElementById("t-sr");
    const r = box._res[Number(el.getAttribute("data-i"))];
    box.hidden = true;
    T.go(r.to, r.q);
  });
  T.act("site-search-key", (el, e) => {
    if (e.key === "Escape") {
      const box = document.getElementById("t-sr");
      if (box) box.hidden = true;
      el.value = "";
    }
    if (e.key === "Enter") {
      const box = document.getElementById("t-sr");
      if (box && box._res && box._res[0]) {
        const r = box._res[0];
        box.hidden = true;
        T.go(r.to, r.q);
      }
    }
  });
  document.addEventListener("mousedown", (e) => {
    const box = document.getElementById("t-sr");
    if (box && !box.hidden && !e.target.closest(".t-sb-search")) box.hidden = true;
  });

  /* ---------- banners, denied, locked ---------- */
  T.trialBanner = () => {
    const S = T.s();
    if (S.ui.licensed || S.ui.trialDismissed || T.myRole() !== "Admin") return "";
    const end = D.addDays(S.trial.startedAt, S.trial.days);
    const left = D.diffDays(T.today(), end);
    return h`<div class="t-banner" role="status">${T.icon("info", 16)}<span><b>${S.trial.days}-day trial</b> - ${left > 0 ? left + " day(s) left (ends " + T.fd(end) + ")" : "ended"}. After expiry Timesheet 365 is limited to <b>3 users</b>.</span><button type="button" class="t-btn t-btn-sec" data-act="help-item" data-id="license">Validate license</button><button type="button" class="t-ib" data-act="trial-dismiss" aria-label="Dismiss trial banner">${T.icon("x", 14)}</button></div>`;
  };
  T.act("trial-dismiss", () => T.commit((s) => (s.ui.trialDismissed = true)));
  T.deniedPage = (title, why) => {
    const role = T.myRole();
    const admins = T.activeUsers().filter((u) => u.role === "Admin").map((u) => u.name).join(", ");
    const noAcc = role === "No access";
    return h`<div class="t-denied" role="alert"><div class="t-denied-ic">${T.icon("lock", 42)}</div><h1>${T.t("Access denied")}</h1><p>${why || "Your role (" + (T.ROLE_SHORT[role] || role) + ") does not include access to " + (title || "this page") + "."}</p>${noAcc ? h`<ul class="t-denied-list"><li>You are signed in as <b>${T.uname(T.session.uid)}</b> with the <b>No access</b> role.</li><li>Timesheet 365 navigation is hidden until an administrator assigns Employee or another role in Settings → Users.</li><li>Administrators on this site: ${admins || "—"}.</li></ul>` : ""}<div class="t-denied-a">${U.btn("Back to Home", "go", { primary: true, a: { "data-path": "/home/weekly" } })}${noAcc ? U.btn("Request access", "request-access", { sec: true }) : ""}</div></div>`;
  };
  T.lockedPage = (feature, title) =>
    h`<div class="t-denied"><div class="t-denied-ic">${T.icon("lock", 42)}</div><h1>${title || T.FEATURE_NAME[feature]} needs the ${T.planFor(feature)} plan</h1><p>${T.lockTip(feature)}. Your site is on the <b>${(T.PLANS.find((p) => p.id === T.s().plan) || {}).name}</b> plan.</p><div class="t-denied-a">${U.btn("Compare plans", "show-plans", { primary: true })}${U.btn("Back to Home", "go", { sec: true, a: { "data-path": "/home/weekly" } })}</div></div>`;
  T.act("request-access", () => {
    const admins = T.activeUsers().filter((u) => u.role === "Admin").map((u) => u.id);
    T.notify({ key: "sys-access", to: admins, ctx: { userName: T.uname(T.session.uid) }, channel: "Email" });
    T.audit("Access requested", "User", T.uname(T.session.uid) + " requested access");
    T.save();
    U.alertBox("Request sent", "Your request was e-mailed to the Timesheet 365 administrators (AccessRequest template). Ask Chloe Dubois to set your role in Settings > Users.");
  });
  T.act("show-plans", () => T.showPlans());

  /* ---------- Home tab buttons ---------- */
  T.homeTabs = (active) => {
    const cu = T.s().settings.features.customization;
    const tabs = [
      { id: "status", label: "Status", icon: "list" },
      { id: "mytask", label: "My Task", icon: "user" },
      { id: "weekly", label: "Weekly Timesheet", icon: "plus" },
      cu.dailyTracking ? { id: "track", label: "Track Time", icon: "plus" } : null,
      P.nav("approval") ? { id: "approval", label: "Approval", icon: "check" } : null,
      { id: "taskstatus", label: "Task status", icon: "list" },
    ].filter(Boolean);
    return h`<nav class="t-tabbtns" aria-label="Home tabs">${T.j(tabs.map((t) => h`<a class="t-tabbtn ${t.id === active ? "is-on" : ""}" href="${T.href("/home/" + t.id)}" data-nav="/home/${t.id}">${T.icon(t.icon, 15)}<span>${T.t(t.label)}</span></a>`))}</nav>`;
  };

  /* ---------- page resolution ---------- */
  T.resolveView = (r) => {
    const k2 = r.parts.slice(0, 2).join("/");
    return T.views[k2] || T.views[r.parts[0]] || null;
  };
  T.pageHtml = (r) => {
    if (T.myRole() === "No access") return T.deniedPage("Timesheet 365", "You do not have a Timesheet 365 role on this site. Ask an administrator to assign you Employee access in Settings → Users.");
    const def = T.resolveView(r);
    if (!def) return def === null && r.parts.length ? h`<div class="t-denied"><h1>Page not found</h1><p>${r.path} does not exist.</p>${U.btn("Back to Home", "go", { primary: true, a: { "data-path": "/home/weekly" } })}</div>` : "";
    if (def.feature && !T.has(def.feature)) return T.lockedPage(def.feature, def.title);
    if (def.perm && !def.perm(r)) return T.deniedPage(def.title);
    try {
      return def.render(r);
    } catch (e) {
      console.error("[T365] view failed: " + r.path, e);
      return h`<div class="t-denied"><h1>Something went wrong</h1><p>${String(e && e.message)}</p></div>`;
    }
  };

  /* ---------- render ---------- */
  const keepScroll = () => {
    const out = { main: 0, bars: [] };
    const m = document.getElementById("t-main");
    if (m) out.main = m.scrollTop;
    document.querySelectorAll("[data-keep]").forEach((e) => out.bars.push([e.getAttribute("data-keep"), e.scrollLeft, e.scrollTop]));
    return out;
  };
  const restoreScroll = (s) => {
    const m = document.getElementById("t-main");
    if (m) m.scrollTop = s.main;
    s.bars.forEach((b) => {
      const e = document.querySelector('[data-keep="' + b[0] + '"]');
      if (e) {
        e.scrollLeft = b[1];
        e.scrollTop = b[2];
      }
    });
  };
  T.themeCls = () => {
    const t = T.s().settings.general.theme;
    return t === "Dark Mode" ? "t-th-dark" : t === "Site Theme" ? "t-th-site" : t === "Custom Theme" ? "t-th-custom" : "t-th-light";
  };
  T.themeVars = () => {
    const g = T.s().settings.general;
    if (g.theme !== "Custom Theme") return "";
    const c = g.customTheme;
    return "--t-suite:" + c.suite + ";--t-brand:" + c.primary + ";--t-brand2:" + c.secondary + ";--t-head:" + c.header + ";--t-sec:" + c.button + ";";
  };
  T.chrome = {};
  T.render = () => {
    const app = document.getElementById("app");
    if (!app || !T.store) return;
    const r = TS.route.parse();
    const sc = r.path === T.rt.lastPath ? keepScroll() : null;
    const surface = T.session.surface;
    TS.frame(surface === "mobile" ? "phone" : "desktop");
    const fn = T.chrome[surface] || T.chrome.sharepoint;
    let html;
    try {
      html = fn(r);
    } catch (e) {
      console.error("[T365] render failed", e);
      html = '<div class="t-denied"><h1>Something went wrong</h1><p>' + TS.esc(e && e.message) + "</p></div>";
    }
    app.innerHTML = html && html.s != null ? html.s : html;
    /* Dialogs, pickers and menus live outside #app, so the theme tokens are also set on <html>. */
    const de = document.documentElement;
    de.className = de.className.replace(/\bt-(vars|th-\S+)/g, "").trim() + " t-vars " + T.themeCls();
    de.style.cssText = T.themeVars();
    T.rt.lastPath = r.path;
    if (sc) restoreScroll(sc);
    else {
      const m = document.getElementById("t-main");
      if (m) m.scrollTop = 0;
    }
    const def = T.resolveView(r);
    if (def && def.after) def.after(r, app);
    T.rt.hooks.forEach((fn2) => fn2(r, app));
    document.title = (def && def.title ? def.title + " - " : "") + "Timesheet 365 (mock-up)";
  };

  /** Brand logo / theme classes shared by the chromes. */
  T.rootCls = (extra) => {
    const app = T.appOf(pathNow());
    const g = T.s().settings.general;
    const hide = (g.hide || {});
    const title = g.displayTitle ? " t-custom-title" : "";
    return (
      "t-root " +
      T.themeCls() +
      " " +
      (app ? app.cls : "") +
      " " +
      (extra || "") +
      (T.rt.mobile() ? " t-mob" : "") +
      (hide.commandBar ? " t-hide-cmd" : "") +
      (hide.siteHeader ? " t-hide-sitehdr" : "") +
      (hide.comments ? " t-hide-comments" : "") +
      title
    );
  };

  /* ---------- SharePoint (and mobile browser) chrome ---------- */
  T.chrome.sharepoint = T.chrome.mobile = (r) => {
    const S = T.s();
    const collapsed = S.ui.railCollapsed && !T.rt.mobile();
    const noAccess = T.myRole() === "No access";
    const page = T.pageHtml(r);
    const drawer = T.rt.mobile() && T.rt.drawer;
    return h`<div class="${T.rootCls("t-s-sp" + (drawer ? " is-drawer" : "") + (collapsed ? " is-rail-c" : ""))}" style="${T.themeVars()}" data-surface="${T.session.surface}">${T.suiteBar()}<div class="t-shell">${noAccess ? "" : T.railHtml(collapsed)}${drawer ? T.raw('<div class="t-scrim" data-act="drawer"></div>') : ""}<main class="t-main" id="t-main" tabindex="-1">${noAccess ? "" : T.raw(T.trialBanner().s || "")}${page}</main></div></div>`;
  };

  /* ---------- Teams chrome (personal tab and channel tab) ---------- */
  T.chrome.teams = (r) => {
    const S = T.s();
    const channel = T.session.teams === "channel";
    const collapsed = S.ui.railCollapsed;
    const page = T.pageHtml(r);
    const unread = T.unreadFor(T.session.uid).filter((n) => n.channel === "Teams").length;
    const onFeed = r.parts[0] === "teams";
    const rail = [
      { id: "activity", icon: "bell", label: "Activity", go: "/teams/activity", n: unread },
      { id: "chat", icon: "chat", label: "Chat", go: "/teams/chat" },
      { id: "teams", icon: "users", label: "Teams", go: "/teams/channel" },
      { id: "cal", icon: "calendar", label: "Calendar", go: "/teams/calendar" },
      { id: "app", icon: "clock", label: "Timesheet 365", go: "/home/weekly", on: !onFeed },
    ];
    const teamsMob = T.rt.mobile();
    return h`<div class="${T.rootCls("t-s-teams" + (teamsMob ? " t-teams-mo" : ""))}" data-surface="teams"><header class="t-tbar"><span class="t-tb-logo">${T.icon("users", 18)}</span><div class="t-tb-nav"><button type="button" class="t-sb-i" aria-label="Back" data-act="history" data-d="-1">${T.icon("chevl", 16)}</button><button type="button" class="t-sb-i" aria-label="Forward" data-act="history" data-d="1">${T.icon("chevr", 16)}</button></div><div class="t-tb-search">${T.icon("search", 14)}<input type="search" data-input="site-search" data-key="site-search-key" placeholder="Search" aria-label="Search" autocomplete="off" /><div class="t-sr" id="t-sr" hidden></div></div><span class="t-tb-sp"></span><button type="button" class="t-sb-i" data-act="teams-variant" title="Switch between the personal app and a channel tab">${T.icon("swap", 15)}<span class="t-tb-v">${channel ? "Channel tab" : "Personal app"}</span></button><button type="button" class="t-sb-i" data-act="user-menu" aria-label="Account menu">${T.avatar(T.session.uid, 26)}</button></header><div class="t-tbody"><nav class="t-trail" aria-label="Teams apps">${T.j(rail.map((x) => h`<button type="button" class="t-tr-i ${x.on || r.path === x.go ? "is-on" : ""}" data-act="go" data-path="${x.go}" title="${x.label}">${T.icon(x.icon, 20)}<span>${x.label}</span>${x.n ? h`<span class="t-badge-n">${x.n}</span>` : ""}</button>`))}</nav><section class="t-tapp">${
      channel
        ? h`<div class="t-chan"><div class="t-chan-t"><b>Consulting Delivery</b> &gt; General</div><div class="t-chan-tabs"><span>Posts</span><span>Files</span><span class="is-on">Timesheet 365</span><span>+</span></div></div>`
        : h`<div class="t-pers"><b>Timesheet 365</b><small>Personal app</small></div>`
    }<div class="t-shell">${T.railHtml(collapsed)}<main class="t-main" id="t-main" tabindex="-1">${onFeed ? "" : T.raw(T.trialBanner().s || "")}${
      channel && !onFeed ? h`<div class="t-note t-note-info">Channel tab bound to the Northwind Labs team site (${T.s().settings.general.useSpUrlTeams ? "using the SharePoint URL" : "native Teams app"}). Everyone in the channel sees only their own data.</div>` : ""
    }${page}</main></div></section></div></div>`;
  };
  T.act("teams-variant", () => {
    T.session.teams = T.session.teams === "channel" ? "personal" : "channel";
    T.saveSession();
    T.render();
  });
  T.act("history", (el) => window.history.go(Number(el.getAttribute("data-d"))));

  /* ---------- Outlook task pane chrome ---------- */
  T.chrome.outlook = (r) => {
    const S = T.s();
    const evs = S.calendarEvents.filter((e) => e.userId === T.session.uid).slice(0, 6);
    return h`<div class="${T.rootCls("t-s-outlook")}" data-surface="outlook"><header class="t-olbar"><span>${T.logo(22)}</span><b>Timesheet 365</b><span class="t-muted">Outlook add-in (mock)</span></header><div class="t-olbody"><aside class="t-ol-side" aria-label="Calendar preview"><h3>Today's meetings</h3>${evs.length ? T.j(evs.map((e) => T.h`<div class="t-ol-ev"><b>${e.subject}</b><small>${e.start}–${e.end}</small></div>`)) : U.empty("No meetings")}${U.btn("Sync to weekly grid", "go", { primary: true, a: { "data-path": "/home/weekly" } })}</aside><main class="t-main t-ol-main" id="t-main" tabindex="-1">${T.pageHtml(r)}</main></div></div>`;
  };

  /* ---------- Teams feed views ---------- */
  const teamsMsgs = () => T.s().notifications.filter((n) => n.toId === T.session.uid && n.channel === "Teams");
  T.def("teams/activity", {
    title: "Activity",
    render: () => {
      const list = teamsMsgs();
      return h`<div class="t-page">${U.pageHead("Activity", { sub: "Timesheet 365 Smart Reminder notifications posted to you in Teams" })}${
        list.length
          ? T.j(list.slice(0, 30).map((n) => h`<div class="t-msg ${n.read ? "" : "is-unread"}"><div class="t-msg-h">${T.icon("clock", 16)}<b>Timesheet 365</b><small>${T.fdt(n.at)}</small></div><div class="t-msg-t">${n.subject}</div><div class="t-msg-b">${T.raw(String(n.body).replace(/<table[\s\S]*<\/table>/g, "[table]").replace(/<[^>]+>/g, " "))}</div><div class="t-msg-a">${U.btn("Open timesheet", "teams-open", { primary: true, a: { "data-id": n.id } })}${n.read ? "" : U.btn("Mark as read", "msg-read", { sec: true, a: { "data-id": n.id } })}</div></div>`))
          : U.empty("No Teams notifications", "Smart Reminder messages appear here when a timesheet is missing or pending.")
      }</div>`;
    },
  });
  T.def("teams/chat", {
    title: "Chat",
    render: () => {
      const list = teamsMsgs().slice(0, 12).reverse();
      return h`<div class="t-page">${U.pageHead("Chat: Timesheet 365 bot", { sub: "Smart reminders and approval outcomes (Chat.ReadWrite, Chat.Create)" })}<div class="t-chat">${list.length ? T.j(list.map((n) => h`<div class="t-bubble"><small>${T.fdt(n.at)}</small><div>${n.subject}</div></div>`)) : U.empty("No messages yet")}</div></div>`;
    },
  });
  T.def("teams/channel", {
    title: "Teams",
    render: () => {
      const g = T.s().settings.general;
      return h`<div class="t-page">${U.pageHead("Consulting Delivery", { sub: "Configure the Timesheet 365 channel tab binding" })}<div class="t-dash-card"><h3>Channel tab configuration</h3><p class="t-muted">The tab is scoped to this team site. Each member sees only their own timesheet data.</p><div class="t-cols t-cols-2">${U.fld("Team channel", U.in("chanName", "General", { disabled: true })).s}${U.fld("SharePoint site URL", U.in("spUrl", "https://northwindlabs.sharepoint.com/sites/consulting", { disabled: true })).s}${U.fld("App URL mode", U.sel("spMode", [{ value: "native", label: "Native Teams app" }, { value: "sp", label: "SharePoint URL in Teams" }], g.useSpUrlTeams ? "sp" : "native")).s}${U.fld("Published", U.chk("chanPub", true, "Tab visible to channel members")).s}</div><p class="t-muted">Last bound by Maya Chen on ${T.fd("2026-11-15")}. Requires <code>TeamsAppInstallation.ReadWriteSelfForTeam</code>.</p>${U.btn("Open Timesheet 365 tab", "teams-chan", { primary: true })}${U.btn("Republish tab", "teams-pub", { sec: true })}</div></div>`;
    },
  });
  T.act("teams-pub", () => {
    T.audit("Teams tab republished", "Teams", "Consulting Delivery / General");
    T.ok("Channel tab republished to the General channel.");
  });
  T.def("teams/calendar", { title: "Calendar", render: () => h`<div class="t-page">${U.pageHead("Calendar")}${U.note("Use the Sync Calender Events icon in Weekly Timesheet to turn meetings into time.")}${U.btn("Open Weekly Timesheet", "go", { primary: true, a: { "data-path": "/home/weekly" } })}</div>` });
  T.act("teams-chan", () => {
    T.session.teams = "channel";
    T.saveSession();
    T.go("/home/weekly");
  });
  T.act("teams-open", (el) => {
    const n = T.byId(T.s().notifications, el.getAttribute("data-id"));
    if (n) {
      n.read = true;
      T.save();
    }
    T.go("/home/weekly", n && n.refTs ? { week: (n.refTs.match(/\d{4}-\d{2}-\d{2}$/) || [""])[0] } : {});
  });
  T.act("msg-read", (el) => {
    const n = T.byId(T.s().notifications, el.getAttribute("data-id"));
    if (n) n.read = true;
    T.save();
    T.render();
  });
})();
