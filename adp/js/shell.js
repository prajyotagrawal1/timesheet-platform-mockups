/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: Workforce Now shell (role selector, top menus, MyADP rail, notifications, search, help), router and renderer. */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var raw = UI.raw;
  var V = ADP.V;
  function S() { return ADP.st(); }

  var TA = "Time & Attendance";
  function teamItems(role) {
    var it = [
      ["Team Dashboard", "/team/dashboard"], ["Individual Timecard", "/time/individual"], ["Totals Summary", "/team/totals"], ["Exceptions By Employee", "/team/exceptions"], ["Group Timecard", "/team/group"],
      ["Pending Changes", "/team/pending"], ["Time Off", "/team/timeoff"], ["Schedules", "/team/schedules"], ["Attendance", "/team/attendance"], ["Pay Period Close", "/time/close"],
    ];
    return it.map(function (i) { return { label: i[0], path: i[1] }; });
  }
  ADP.menus = function (role) {
    var can = A.can;
    var home = { id: "home", label: "Home", path: "/home" };
    var res = { id: "resources", label: "Resources", groups: [{ items: [{ label: "Help Center and Glossary", path: "/resources" }, { label: "Legend", act: "legend" }] }] };
    if (role === "Employee") return [home, { id: "myself", label: "Myself", groups: [{ title: TA, items: [{ label: "My Timecard", path: "/time/timecard" }, { label: "My Schedule", path: "/time/schedule" }, { label: "Time Off", path: "/time/timeoff" }, { label: "My Attendance", path: "/time/attendance" }] }, { title: "Personal", items: [{ label: "My Profile", path: "/profile" }, { label: "My Pay", path: "/pay" }, { label: "Benefits and Time Off Plans", path: "/benefits" }] }] }, res];
    var m = [home, { id: "team", label: "My Team", groups: [{ title: TA, items: teamItems(role) }] }];
    var people = [{ label: "Employee Directory", path: "/people/directory" }];
    if (role === "Practitioner" && can("users.manage")) people.push({ label: "Employees (Maintenance)", path: "/setup/employees" }, { label: "Users", path: "/setup/users" });
    if (role === "Practitioner" && can("security.manage")) people.push({ label: "Security Groups", path: "/setup/security" }, { label: "Product Profiles and Access Profiles", path: "/setup/access" });
    m.push({ id: "people", label: "People", groups: [{ items: people }] });
    if (role === "Practitioner") {
      var proc = [];
      if (can("payroll.cycle")) proc.push({ label: "Payroll Cycle", path: "/process/payroll" });
      proc.push({ label: "Prepare for Payroll", path: "/prepare" });
      m.push({ id: "process", label: "Process", groups: [{ title: "Payroll", items: proc }] });
      var time = [{ label: "Prepare for Payroll", path: "/prepare" }, { label: "Pay Cycles / End of Period", path: "/time/cycles" }, { label: "Projected Payroll and Reconciliation", path: "/time/reconciliation" }, { label: "Payroll Adjustments", path: "/time/adjustments" }, { label: "Time Clocks", path: "/setup/clocks" }];
      m.push({ id: "time", label: "Time", groups: [{ title: TA, items: time }] });
    }
    m.push({ id: "talent", label: "Talent", groups: [{ items: [{ label: "Org Chart", path: "/talent/org" }] }] });
    m.push({ id: "reports", label: "Reports", groups: [{ title: "Reports & Analytics", items: [{ label: "Standard Reports > " + TA, path: "/reports" }, { label: "Saved Reports (Favorites)", path: "/reports?fav=1" }] }] });
    if (role === "Practitioner" && (can("setup.manage") || can("devices.manage"))) {
      var groups = {};
      (ADP.setupSections || []).forEach(function (sx) { if (sx.cap && !can(sx.cap)) return; (groups[sx.group] = groups[sx.group] || []).push({ label: sx.label, path: "/setup/" + sx.id }); });
      m.push({ id: "setup", label: "Setup", groups: Object.keys(groups).map(function (g) { return { title: g, items: groups[g] }; }) });
    }
    m.push(res);
    return m;
  };
  var CRUMB = {};
  ADP.crumbFor = function (path) { var r = ADP.routes[path]; return r && r.crumb ? r.crumb : []; };

  /* ---------------- guard for unsaved edits ---------------- */
  ADP.isDirty = function () { return !!(V.draft && V.draft.dirty); };
  ADP.guard = function (fn) {
    if (!ADP.isDirty()) { fn(); return; }
    UI.confirm({ title: "Unsaved changes", message: "The current page has unsaved changes. Are you sure you want to proceed?", confirmLabel: "Yes", cancelLabel: "No" }).then(function (yes) { if (yes) { V.draft = null; fn(); } });
  };

  /* ---------------- rendering ---------------- */
  var surface = "web";
  try { surface = sessionStorage.getItem("adp.surface") || "web"; } catch (e) { surface = "web"; }
  ADP.surface = function () { return surface; };
  ADP.setSurface = function (id) { surface = id; try { sessionStorage.setItem("adp.surface", id); } catch (e) { /* ignore */ } V.menu = null; TS.frame(id === "mobile" ? "phone" : id === "kiosk" || id === "clock700" ? "tablet" : "desktop"); ADP.render(); };

  function railItems() { return [["Home", "/home", "home"], ["Profile", "/profile", "user"], ["Pay", "/pay", "dollar"], ["Time", "/time/timecard", "clock"], ["Benefits", "/benefits", "star"]]; }
  function shellTop(role, user, p) {
    var unread = A.myNotifications().filter(function (n) { return !n.read; }).length;
    var menus = ADP.menus(role);
    var q = TS.route.parse();
    var roleOpts = user.accessRoles.map(function (r) { return { value: r, label: r }; });
    return h`<header class="adp-top" role="banner">
      <a class="adp-brand" href="#/home" data-nav aria-label="ADP Workforce Now home">${UI.logo("Workforce Now")}</a>
      <label class="adp-rolesel"><span class="sr-only">Role Selector</span><select data-chg="role" aria-label="Role Selector">${UI.opts(roleOpts, role)}</select></label>
      <nav class="adp-nav" aria-label="Main menu">${menus.map(function (m) {
        if (!m.groups) return h`<a class="adp-nav-i${q.path === m.path ? " on" : ""}" href="#${m.path}" data-nav>${m.label}</a>`;
        return h`<span class="adp-nav-w"><button type="button" class="adp-nav-i${V.menu === m.id ? " open" : ""}" data-act="menu" data-id="${m.id}" aria-haspopup="true" aria-expanded="${V.menu === m.id}">${m.label} ${UI.icon("down", 12)}</button>${V.menu === m.id ? h`<div class="adp-dd" role="menu">${m.groups.map(function (g) { return h`<div class="adp-dd-g">${g.title ? h`<div class="adp-dd-t">${g.title}</div>` : ""}${g.items.map(function (i) { return i.act ? h`<button type="button" class="adp-dd-i" role="menuitem" data-act="${i.act}">${i.label}</button>` : h`<a class="adp-dd-i" role="menuitem" href="#${i.path}" data-nav>${i.label}</a>`; })}</div>`; })}</div>` : ""}</span>`;
      })}</nav>
      <div class="adp-top-r">
        <label class="adp-gsearch">${UI.icon("search", 14)}<input type="search" placeholder="Search" aria-label="Search" data-fk="gsearch" data-enter="gsearch" /></label>
        <button type="button" class="adp-ibtn" data-act="bell" aria-label="Notifications, ${unread} unread" title="Notifications">${UI.icon("bell", 18)}${unread ? h`<span class="adp-dot" data-count>${unread}</span>` : ""}</button>
        <button type="button" class="adp-ibtn" data-act="help" aria-label="Help" title="Help">${UI.icon("help", 18)}</button>
        <button type="button" class="adp-myself" data-act="myself" aria-haspopup="true">${TS.ui.avatar(p, 26)} <span>Myself</span> ${UI.icon("down", 12)}</button>
      </div>
    </header>`;
  }
  function crumbBar(def, q) {
    if (!def || !def.crumb) return "";
    return h`<div class="adp-crumb"><span>Starting Point:</span> ${def.crumb.map(function (c, i) { return h`<span class="${i === def.crumb.length - 1 ? "cur" : ""}">${c}</span>${i < def.crumb.length - 1 ? h`<i>&gt;</i>` : ""}`; })}</div>`;
  }
  function noAccess(role, def) {
    var u = ADP.user();
    var alts = u.accessRoles.filter(function (r) { return r !== role && (!def.roles || def.roles.indexOf(r) !== -1); });
    return h`<div class="adp-page"><h1 class="adp-h1">Access denied</h1>${UI.callout("err", h`You do not have access to this page${def && def.roles ? " as " + role : ""}.`, alts.length ? h` Switch the Role Selector to ${alts.map(function (r) { return UI.btn(r, "role-switch", { cls: "sm", data: { role: r } }); })}.` : "")}</div>`;
  }
  function signedOutView() {
    return h`<div class="adp-signed"><div class="adp-signed-c">${UI.logo("Workforce Now")}<h1>You have signed out</h1><p>For your security, close the browser window if you are on a shared computer.</p><form id="adp-login"><label class="adp-field"><span class="adp-lbl">User ID</span><input class="adp-in" name="uid" value="${ADP.me().email}" readonly /></label><label class="adp-field"><span class="adp-lbl">Password</span><input class="adp-in" name="pw" type="password" value="demo-password" /></label>${UI.btn("Sign in", "signin", { cls: "primary" })}</form></div></div>`;
  }
  var lastRenderKey = "";
  ADP.render = function () {
    var rootEl = document.getElementById("app");
    if (!rootEl) return;
    if (!rootEl.classList.contains("adp")) rootEl.classList.add("adp");
    var ae = document.activeElement;
    var fk = ae && ae.getAttribute ? ae.getAttribute("data-fk") : null;
    var caret = fk && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    var mainEl = rootEl.querySelector(".adp-main");
    var scroll = mainEl ? mainEl.scrollTop : 0;
    var q = TS.route.parse();
    var key = surface + "|" + q.path;
    if (key !== lastRenderKey) { scroll = 0; lastRenderKey = key; V.menu = null; }
    try {
      if (surface === "mobile") { ADP.mobile.render(rootEl); finish(); return; }
      if (surface === "kiosk" || surface === "clock700") { ADP.kiosk.render(rootEl, surface); finish(); return; }
      if (V.signedOut) { rootEl.innerHTML = signedOutView().toString(); finish(); return; }
      var s = S();
      var role = s.session.role;
      var user = ADP.user();
      var p = ADP.me();
      var path = q.path === "/" ? "/home" : q.path;
      var def = ADP.routes[path];
      var body;
      if (!def) body = h`<div class="adp-page"><h1 class="adp-h1">Page not found</h1><p>${UI.nav("Go to Home", "/home")}</p></div>`;
      else if ((def.roles && def.roles.indexOf(role) === -1) || (def.cap && !A.can(def.cap))) body = noAccess(role, def);
      else {
        var out = def.render(q.query, role);
        body = out;
      }
      var rail = role === "Employee" ? h`<nav class="adp-rail" aria-label="MyADP">${railItems().map(function (r) { var on = q.path === r[1] || (r[0] === "Time" && q.path.indexOf("/time/") === 0) || (r[0] === "Home" && q.path === "/"); return h`<a class="adp-rail-i${on ? " on" : ""}" href="#${r[1]}" data-nav>${UI.icon(r[2], 20)}<span>${r[0]}</span></a>`; })}</nav>` : "";
      var st = s.session;
      rootEl.innerHTML = h`<div class="adp-shell">${shellTop(role, user, p)}${def && def.crumb && role !== "Employee" ? crumbBar(def, q.query) : ""}<div class="adp-body">${rail}<main class="adp-main" id="adp-main" tabindex="-1">${body}</main></div></div>`.toString();
      document.title = (def && def.title ? def.title + " - " : "") + "ADP Workforce Now";
      if (def && def.after) def.after(rootEl, q.query);
    } catch (err) {
      rootEl.innerHTML = '<div class="adp-page"><div class="adp-callout adp-c-err">Something went wrong rendering this page: ' + TS.esc(err && err.message) + "</div></div>";
      if (root.console && root.console.error) root.console.error("[ADP render]", err);
    }
    finish();
    function finish() {
      var m2 = rootEl.querySelector(".adp-main, .adp-mob-scroll, .adp-kiosk");
      if (m2 && scroll) m2.scrollTop = scroll;
      if (fk) {
        var again = rootEl.querySelector('[data-fk="' + fk + '"]');
        if (again) { again.focus(); if (caret && again.setSelectionRange) try { again.setSelectionRange(caret[0], caret[1]); } catch (e2) { /* not text */ } }
      }
      TS.live.tick(rootEl);
    }
  };
  var pending = null;
  ADP.refresh = function () { if (pending) return; pending = setTimeout(function () { pending = null; ADP.render(); }, 0); };

  /* ---------------- events ---------------- */
  ADP.mount = function () {
    var rootEl = document.getElementById("app");
    rootEl.addEventListener("click", function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var nav = t.closest("a[data-nav]");
      if (nav) {
        if (ADP.isDirty()) { e.preventDefault(); var href = nav.getAttribute("href"); ADP.guard(function () { root.location.hash = href; }); return; }
        V.menu = null;
        return;
      }
      var el = t.closest("[data-act]");
      if (el && rootEl.contains(el)) {
        var fn = ADP.H[el.getAttribute("data-act")];
        if (fn) { if (el.tagName === "A") e.preventDefault(); fn(el, e); }
        return;
      }
    });
    rootEl.addEventListener("change", function (e) {
      var el = e.target.closest ? e.target.closest("[data-chg]") : null;
      if (!el) return;
      var fn = ADP.C[el.getAttribute("data-chg")];
      if (fn) fn(el, e);
    });
    rootEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.getAttribute && e.target.getAttribute("data-enter")) {
        var fn = ADP.H[e.target.getAttribute("data-enter")];
        if (fn) { e.preventDefault(); fn(e.target, e); }
      }
      if (e.key === "Escape" && V.menu) { V.menu = null; ADP.render(); }
    });
    /* Modals, menus and popovers live on document.body, outside #app, so delegate their data-act / data-chg here. */
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!(t instanceof Element) || rootEl.contains(t)) return;
      var layer = t.closest(".ts-modal, .ts-popover, .ts-menu");
      if (!layer) return;
      var el = t.closest("[data-act]");
      if (!el || !layer.contains(el)) return;
      var fn = ADP.H[el.getAttribute("data-act")];
      if (fn) { if (el.tagName === "A") e.preventDefault(); fn(el, e); }
    });
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (!(t instanceof Element) || rootEl.contains(t)) return;
      if (!t.closest(".ts-modal, .ts-popover")) return;
      var el = t.closest("[data-chg]");
      var fn = el && ADP.C[el.getAttribute("data-chg")];
      if (fn) fn(el, e);
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      if (e.key !== "Enter" || !(t instanceof Element) || rootEl.contains(t) || !t.closest(".ts-modal") || !t.getAttribute("data-enter")) return;
      var fn = ADP.H[t.getAttribute("data-enter")];
      if (fn) { e.preventDefault(); fn(t, e); }
    });
    /* Modals, menus and popovers live on document.body, outside #app, so delegate their data-act / data-chg here. */
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!(t instanceof Element) || rootEl.contains(t)) return;
      var layer = t.closest(".ts-modal, .ts-popover, .ts-menu");
      if (!layer) return;
      var el = t.closest("[data-act]");
      if (!el || !layer.contains(el)) return;
      var fn = ADP.H[el.getAttribute("data-act")];
      if (fn) { if (el.tagName === "A") e.preventDefault(); fn(el, e); }
    });
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (!(t instanceof Element) || rootEl.contains(t)) return;
      if (!t.closest(".ts-modal, .ts-popover")) return;
      var el = t.closest("[data-chg]");
      var fn = el && ADP.C[el.getAttribute("data-chg")];
      if (fn) fn(el, e);
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      if (e.key !== "Enter" || !(t instanceof Element) || rootEl.contains(t) || !t.closest(".ts-modal") || !t.getAttribute("data-enter")) return;
      var fn = ADP.H[t.getAttribute("data-enter")];
      if (fn) { e.preventDefault(); fn(t, e); }
    });
    document.addEventListener("mousedown", function (e) {
      if (V.menu && !(e.target.closest && e.target.closest(".adp-nav-w"))) { V.menu = null; ADP.render(); }
    });
    TS.route.onChange(function () { ADP.render(); });
  };

  ADP.on("menu", function (el) { V.menu = V.menu === el.getAttribute("data-id") ? null : el.getAttribute("data-id"); ADP.render(); });
  ADP.onChange("role", function (el) {
    var role = el.value;
    ADP.guard(function () { var r = A.setRole(role); UI.flash(r); if (r.ok) UI.go("/home"); else ADP.render(); });
    el.value = ADP.role();
  });
  ADP.on("role-switch", function (el) { ADP.guard(function () { A.setRole(el.getAttribute("data-role")); UI.go("/home"); ADP.render(); }); });
  ADP.on("legend", function () { V.menu = null; ADP.render(); UI.openLegend(); });
  ADP.on("help", function () {
    var q = TS.route.parse();
    var def = ADP.routes[q.path === "/" ? "/home" : q.path] || {};
    UI.modal({ title: "Help: " + (def.title || "Workforce Now"), size: "md", body: h`<p>${def.help || "Use the Role Selector to switch between Employee, Manager and Practitioner views. Menus change with the role."}</p><p class="adp-muted">Need more? Open Resources > Help Center and Glossary for terms such as Pay Class, Time Pair and Out Type.</p>`, actions: [{ label: "Help Center", onClick: function () { UI.go("/resources"); } }, { label: "Close", primary: true }] });
  });
  ADP.on("myself", function (el) {
    var items = [{ label: "My Profile", onClick: function () { UI.go("/profile"); } }, { label: "User Options", onClick: function () { ADP.userOptions(); } }, { divider: true }, { label: "Sign out", onClick: function () { ADP.guard(function () { V.signedOut = true; ADP.render(); }); } }];
    TS.ui.menu(el, items, { align: "right" });
  });
  ADP.on("signin", function () { V.signedOut = false; ADP.render(); });
  ADP.on("bell", function (el) {
    var list = A.myNotifications().slice(0, 12);
    var node = document.createElement("div");
    node.className = "adp-bell";
    node.innerHTML = h`<div class="adp-bell-h"><b>Notifications</b><button type="button" class="adp-a" data-bell="all">Mark all read</button></div>${list.length ? list.map(function (n) { return h`<button type="button" class="adp-bell-i${n.read ? "" : " unread"}" data-bell="open" data-id="${n.id}" data-link="${n.link}"><span class="adp-bell-k">${n.kind}</span><b>${n.title}</b><span>${n.body}</span><i>${UI.stamp(n.at)}</i></button>`; }) : h`<div class="adp-empty">No notifications</div>`}`.toString();
    var pop = TS.ui.popover(el, { node: node, align: "right", width: 380 });
    node.addEventListener("click", function (e) {
      var b = e.target.closest("[data-bell]");
      if (!b) return;
      if (b.getAttribute("data-bell") === "all") { A.markAllNotifications(); pop.close(); return; }
      A.markNotification(b.getAttribute("data-id"), true);
      pop.close();
      var link = b.getAttribute("data-link");
      if (link) { var qi = link.indexOf("?"); UI.go(qi === -1 ? link : link.slice(0, qi), qi === -1 ? {} : Object.fromEntries(new URLSearchParams(link.slice(qi + 1)))); }
    });
  });
  ADP.on("gsearch", function (el) {
    var qv = el.value.trim().toLowerCase();
    if (!qv) return;
    var role = ADP.role();
    var res = [];
    var ids = E.visibleEmps(S().session.userId, role);
    ids.forEach(function (id) { var p = E.person(id); if ((p.name + " " + p.empNo + " " + p.title).toLowerCase().indexOf(qv) !== -1) res.push({ label: p.name + " (" + p.empNo + ")", sub: p.title, path: role === "Employee" ? "/time/timecard" : "/time/individual", query: { emp: id } }); });
    ADP.menus(role).forEach(function (m) { (m.groups || []).forEach(function (g) { g.items.forEach(function (i) { if (i.path && i.label.toLowerCase().indexOf(qv) !== -1) res.push({ label: i.label, sub: "Page", path: i.path.split("?")[0], query: {} }); }); }); });
    var node = document.createElement("div");
    node.className = "ts-menu";
    node.innerHTML = res.length ? res.slice(0, 10).map(function (r, i) { return '<button type="button" class="ts-menu-item" data-i="' + i + '">' + TS.esc(r.label) + ' <small style="color:#6b7280">' + TS.esc(r.sub) + "</small></button>"; }).join("") : '<div class="ts-picker-empty">No results for "' + TS.esc(el.value) + '"</div>';
    var pop = TS.ui.popover(el, { node: node, width: 320 });
    node.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (!b) return; var r = res[+b.getAttribute("data-i")]; pop.close(); UI.go(r.path, r.query); });
  });
  ADP.userOptions = function () {
    var s = S();
    var p = ADP.me();
    var u = ADP.user();
    var canEdit = A.can("team.edit") || ADP.role() !== "Employee";
    UI.formModal({
      title: "User Options", size: "md", saveLabel: "Save",
      body: h`<div class="adp-form">${UI.field("Language and culture", UI.select("culture", [{ value: "en-US", label: "English (United States)" }, { value: "en-GB", label: "English (United Kingdom)" }, { value: "es-US", label: "Espa\u00f1ol (Estados Unidos)" }, { value: "fr-CA", label: "Fran\u00e7ais (Canada)" }], p.culture), "", "Changes how dates and times are written on your screens.")}${canEdit ? UI.field("Default edit reason", UI.select("reason", [{ value: "", label: "Use company default (" + E.reason(s.defaultEditReason) + ")" }].concat(s.editReasons.filter(function (r) { return r.active; }).map(function (r) { return { value: r.id, label: r.name }; })), p.defaultEditReason || ""), "", "Pre-selected when you edit a timecard. An edit reason is always required.") : ""}${UI.field("Time format", UI.select("fmt24", [{ value: "12", label: "12-hour (8:30 AM)" }, { value: "24", label: "24-hour (08:30)" }], (s.prefs[p.id] || {}).fmt24 || "12"))}</div>`,
      save: function (v) { A.mut(function (st) { var pp = TS.byId(st.people, p.id); pp.culture = v.culture; if (v.reason !== undefined) pp.defaultEditReason = v.reason || null; st.prefs[p.id] = Object.assign(st.prefs[p.id] || {}, { fmt24: v.fmt24 }); }); return { ok: true, message: "User options saved." }; },
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
