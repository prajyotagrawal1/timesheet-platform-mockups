/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: render engine (focus and scroll safe), event delegation, router, web shell
 * (hub rail, sidebar, top bar, bell, avatar menu), shared widgets, plan upgrade modal.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var K = CT.K;

  CT.V = {}; // in-memory view state (filters, selections, sort), never persisted
  CT.pages = {}; // web pages: name -> function(route) returning html
  CT.after = []; // closures run after each render
  CT.mobile = CT.mobile || {}; // mobile screens (views register on this object)
  CT.href = function () { return "#/" + Array.prototype.slice.call(arguments).filter(function (x) { return x != null && x !== ""; }).join("/"); };
  CT.go = function (path, q) { TS.route.go(path.charAt(0) === "/" ? path : "/" + path, q); };

  /* ---------------- events ---------------- */
  var HC = {};
  var HCH = {};
  var HIN = {};
  CT.on = function (name, fn) { HC[name] = fn; };
  CT.onChange = function (name, fn) { HCH[name] = fn; };
  CT.onInput = function (name, fn) { HIN[name] = fn; };
  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-a]") : null;
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
    var f = HC[el.getAttribute("data-a")];
    if (f) f(el, e);
  });
  document.addEventListener("change", function (e) {
    var el = e.target.closest ? e.target.closest("[data-c]") : null;
    if (!el) return;
    var f = HCH[el.getAttribute("data-c")];
    if (f) f(el, e);
  });
  document.addEventListener("input", function (e) {
    var el = e.target.closest ? e.target.closest("[data-i]") : null;
    if (!el) return;
    var f = HIN[el.getAttribute("data-i")];
    if (f) f(el, e);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var el = e.target.closest ? e.target.closest("[data-enter]") : null;
    if (!el) return;
    var f = HC[el.getAttribute("data-enter")];
    if (f) { e.preventDefault(); f(el, e); }
  });

  /* ---------------- render engine ---------------- */
  var pending = false;
  CT.scheduleRender = function () {
    if (pending) return;
    pending = true;
    Promise.resolve().then(function () { pending = false; CT.render(); });
  };
  function rootEl() {
    var app = document.getElementById("app");
    var r = document.getElementById("ct-root");
    if (!r) {
      r = document.createElement("div");
      r.id = "ct-root";
      r.className = "ct-root";
      app.appendChild(r);
    }
    return r;
  }
  CT.render = function () {
    var root = rootEl();
    var app = document.getElementById("app");
    var active = document.activeElement;
    var fk = active && root.contains(active) ? active.getAttribute("data-fk") : null;
    var sel = fk && active.selectionStart != null ? [active.selectionStart, active.selectionEnd] : null;
    var scrolls = {};
    TS.$$("[data-scroll]", root).forEach(function (el) { scrolls[el.getAttribute("data-scroll")] = [el.scrollTop, el.scrollLeft]; });
    CT.after = [];
    CT.cache.clear();
    app.className = "ct-surface-" + CT.surface;
    var html;
    try {
      html = CT.surface === "mobile" ? CT.mobileRoot() : CT.surface === "kiosk" ? CT.kioskRoot() : CT.webRoot();
    } catch (err) {
      html = '<div class="ct-fatal"><strong>Something went wrong drawing this screen.</strong><pre>' + CT.esc(err && err.stack ? err.stack : String(err)) + "</pre></div>";
      window.__ctRenderError = String(err && err.stack ? err.stack : err);
      TS.lastRenderError = window.__ctRenderError;
      console.error("[render]", err);
    }
    root.innerHTML = html == null ? "" : html.toString();
    TS.$$("[data-scroll]", root).forEach(function (el) {
      var s = scrolls[el.getAttribute("data-scroll")];
      if (s) { el.scrollTop = s[0]; el.scrollLeft = s[1]; }
    });
    CT.after.forEach(function (fn) { try { fn(root); } catch (e2) { console.error("[after]", e2); } });
    if (fk) {
      var again = root.querySelector('[data-fk="' + fk + '"]');
      if (again) {
        again.focus();
        if (sel && again.setSelectionRange) { try { again.setSelectionRange(sel[0], sel[1]); } catch (e3) { /* not text */ } }
      }
    }
    TS.live.tick(root);
  };

  /* ---------------- shared widgets ---------------- */
  var W = (CT.w = {});
  W.avatarName = function (u, sub) {
    if (!u) return "";
    return h`<span class="ct-person">${CT.avatar(u, 28)}<span class="ct-person-t"><strong>${u.name}</strong>${sub ? h`<small>${sub}</small>` : ""}</span></span>`;
  };
  W.head = function (title, sub, actions, crumbs) {
    return h`<div class="ct-head"><div class="ct-head-t">${crumbs || ""}<h1>${title}</h1>${sub ? h`<p>${sub}</p>` : ""}</div><div class="ct-head-a">${actions || ""}</div></div>`;
  };
  W.btn = function (label, act, o) {
    var x = o || {};
    return h`<button type="button" class="ts-btn ${x.primary ? "ts-btn-primary" : ""} ${x.danger ? "ts-btn-danger" : ""} ${x.cls || ""}" data-a="${act}" ${TS.raw(x.attrs || "")}${x.title ? TS.raw(' title="' + CT.esc(x.title) + '"') : ""}>${x.icon ? CT.i(x.icon, 15) : ""}${label}</button>`;
  };
  W.iconBtn = function (icon, act, label, attrs, cls) {
    return h`<button type="button" class="ct-ib ${cls || ""}" data-a="${act}" aria-label="${label}" title="${label}" ${TS.raw(attrs || "")}>${CT.i(icon, 16)}</button>`;
  };
  W.tabs = function (list, active, base) {
    return h`<div class="ct-tabs" role="tablist">${list.map(function (t) {
      return h`<a role="tab" class="ct-tab ${t.id === active ? "is-active" : ""}" aria-selected="${t.id === active ? "true" : "false"}" href="${base + "/" + t.id}" data-tab="${t.id}">${t.label}${t.count != null ? h` <span class="ct-count">${t.count}</span>` : ""}${t.lock ? CT.i("lock", 12) : ""}</a>`;
    })}</div>`;
  };
  W.search = function (key, value, ph) {
    return h`<label class="ct-search">${CT.i("search", 14)}<input type="search" class="ts-input" data-fk="${key}" data-i="${key}" value="${value || ""}" placeholder="${ph || "Search"}" aria-label="${ph || "Search"}"></label>`;
  };
  /** Banner + disabled body for a gated settings area. */
  W.gated = function (feature, body) {
    if (CT.plan.has(feature)) return body;
    var F = K.FEATURES[feature];
    return h`<div class="ct-gate"><div class="ct-gate-banner">${CT.i("lock", 16)}<span><strong>${F ? F.label : "This feature"}</strong> is available on the ${CT.plan.minLabel(feature)} plan and above.</span><button type="button" class="ts-btn ts-btn-primary" data-a="upgrade" data-feature="${feature}">Upgrade</button></div><div class="ct-gate-body" inert>${body}</div></div>`;
  };
  W.lockPill = function (feature) {
    if (CT.plan.has(feature)) return "";
    return h`<span class="ct-lockpill" title="Available on the ${CT.plan.minLabel(feature)} plan">${CT.i("lock", 11)} ${CT.plan.minLabel(feature)}</span>`;
  };
  W.hubPlan = function (hub) { return K.TIER_LABEL[CT.S().plan[hub || "ops"]]; };
  W.drawer = function (o) {
    var opts = Object.assign({ size: "lg", cls: "ct-drawer" }, o);
    opts.cls = "ct-drawer " + (o.cls || "");
    return CT.layer(opts);
  };
  W.statusTone = { Open: "gray", Submitted: "blue", Approved: "green", Exported: "purple" };

  /* ---------------- upgrade modal ---------------- */
  CT.upgradeModal = function (feature) {
    var F = K.FEATURES[feature] || { label: "This feature", min: "advanced" };
    var hub = F.hub || "ops";
    var cur = CT.S().plan[hub];
    var tiers = ["basic", "advanced", "expert"];
    var yearly = CT.S().plan.billing === "yearly";
    CT.layer({
      title: "Upgrade to unlock " + F.label,
      size: "lg",
      body: h`<div class="ct-upg"><p class="ct-upg-lead">${CT.i("lock", 16)} <strong>${F.label}</strong> is available on the <strong>${K.TIER_LABEL[F.min]}</strong> plan and above. You are on <strong>${K.TIER_LABEL[cur]}</strong>.</p>
        <div class="ct-upg-grid">${tiers.map(function (t) {
          var pr = K.PRICES[hub === "ops" ? "ops" : "other"][t];
          var allowed = CT.plan.rank(t) >= CT.plan.rank(F.min);
          return h`<div class="ct-upg-card ${allowed ? "is-ok" : "is-no"} ${t === cur ? "is-cur" : ""}"><strong>${K.TIER_LABEL[t]}</strong><div class="ct-upg-price">$${yearly ? pr.yearly : pr.monthly}<small>/mo for 30 users</small></div><p>${pr.seat ? "Extra users: $" + pr.seat : ""}</p>${t === cur ? h`<span class="ct-badge ct-badge-gray">Current plan</span>` : allowed ? h`<button type="button" class="ts-btn ts-btn-primary" data-a="chooseTier" data-hub="${hub}" data-tier="${t}">Upgrade to ${K.TIER_LABEL[t]}</button>` : h`<span class="ct-hint">Does not include this feature</span>`}</div>`;
        })}</div><p class="ct-hint">Prices are fixed for the first 30 users. You can change plan any time from Billing.</p></div>`,
      actions: [{ label: "Not now", id: "no" }, { label: "See all plans", id: "plans", primary: true, onClick: function () { CT.go("settings/billing"); } }],
    });
  };
  CT.on("upgrade", function (el) { CT.upgradeModal(el.getAttribute("data-feature")); });
  CT.on("chooseTier", function (el) {
    var hub = el.getAttribute("data-hub");
    var tier = el.getAttribute("data-tier");
    if (!CT.isOwner(CT.meId())) { CT.err("Only the Account Owner can change the plan."); return; }
    CT.mut(function (S) { S.plan[hub] = tier; S.plan.onTrial = false; CT.audit("Changed plan", K.HUBS.filter(function (x) { return x.id === hub; })[0].name, "Now on " + K.TIER_LABEL[tier]); });
    var m = document.querySelector(".ts-modal");
    TS.$$(".ts-backdrop").forEach(function (b) { b.remove(); });
    CT.toast("You are now on the " + K.TIER_LABEL[tier] + " plan.");
  });

  /* ---------------- personas and surfaces ---------------- */
  CT.defaultRoute = function () {
    if (CT.surface === "mobile") return "/m/home";
    if (CT.surface === "kiosk") return "/k";
    var u = CT.me();
    return CT.isAdminUser(u) ? "/overview" : "/me/clock";
  };
  CT.setPersona = function (id) {
    CT.persona.id = id;
    var def = CT.personaDef();
    CT.persona.surface = def.surface;
    CT.surface = def.surface;
    TS.geo.set(def.geo);
    CT.savePersona();
    CT.applySurface();
    TS.route.go(CT.defaultRoute());
    CT.scheduleRender();
  };
  CT.setSurface = function (s) {
    CT.persona.surface = s;
    CT.surface = s;
    CT.savePersona();
    CT.applySurface();
    TS.route.go(CT.defaultRoute());
    CT.scheduleRender();
  };
  CT.applySurface = function () {
    TS.frame(CT.surface === "mobile" ? "phone" : CT.surface === "kiosk" ? "tablet" : "desktop");
    document.body.setAttribute("data-surface", CT.surface);
  };

  /* ---------------- web shell ---------------- */
  var ROUTE_TITLES = { overview: "Overview", users: "Users", timeclock: "Time Clock", jobs: "Jobs", scheduling: "Job Scheduling", timeoff: "Time Off", forms: "Forms", tasks: "Quick Tasks", updates: "Updates", chat: "Chat", directory: "Directory", docs: "Documents", automations: "Automations", sales: "Sales & Activity", settings: "Settings", me: "My Time Clock" };
  var FEATURE_ROUTE = { timeclock: "timeclock", scheduling: "scheduling", jobs: "jobs", forms: "forms", tasks: "tasks", automations: "automations", sales: "sales", chat: "chat", updates: "updates", directory: "directory", timeoff: "timeoff", documents: "docs" };

  CT.sideItems = function () {
    var S = CT.S();
    return S.ui.sidebar;
  };
  function navItem(it, route, edit, sec, idx, n) {
    if (it.feature === "jobs") {
      var nClk = CT.clocks().filter(function (c) { return !c.archived; }).length;
      var nSc = CT.S().schedulers.length;
      if (nClk <= 2 && nSc <= 2) return "";
    }
    var path = FEATURE_ROUTE[it.feature] || it.feature;
    var active = route.parts[0] === path;
    var F = it.feature === "automations" ? "automations" : null;
    var locked = F && !CT.plan.has(F);
    var color = it.color || "#2D6CF6";
    return h`<div class="ct-nav-row ${edit ? "is-edit" : ""}" ${TS.raw(edit ? 'draggable="true" data-drag="' + sec.id + ":" + it.id + '"' : "")}><a class="ct-nav ${active ? "is-active" : ""}" href="#/${path}" ${active ? TS.raw('aria-current="page"') : ""}><span class="ct-nav-ic" style="background:${color}">${CT.i(it.icon || "clock", 15)}</span><span class="ct-nav-t">${it.title}</span>${locked ? CT.i("lock", 12) : ""}${it.feature === "chat" ? "" : ""}</a>${edit ? h`<span class="ct-nav-edit">${W.iconBtn("arrowLeft", "navUp", "Move up", 'data-sec="' + sec.id + '" data-id="' + it.id + '"', "ct-rot90")}${W.iconBtn("arrowRight", "navDown", "Move down", 'data-sec="' + sec.id + '" data-id="' + it.id + '"', "ct-rot90")}${W.iconBtn("pen", "navEdit", "Edit " + it.title, 'data-sec="' + sec.id + '" data-id="' + it.id + '"')}${it.feature === "chat" ? "" : W.iconBtn("trash", "navDel", "Remove " + it.title, 'data-sec="' + sec.id + '" data-id="' + it.id + '"')}</span>` : ""}</div>`;
  }
  function sideHtml(route) {
    var S = CT.S();
    var ui = S.ui;
    var edit = !!CT.V.sideEdit;
    var me = CT.me();
    var isAdmin = CT.isAdminUser(me);
    var secs = ui.sidebar.filter(function (s) { return s.hub === ui.hub; });
    var rail = K.HUBS.map(function (hb) {
      return h`<button type="button" class="ct-rail-b ${ui.hub === hb.id ? "is-active" : ""}" data-a="hub" data-hub="${hb.id}" title="${hb.name}" aria-label="${hb.name}" aria-pressed="${ui.hub === hb.id ? "true" : "false"}">${CT.i(hb.id === "ops" ? "briefcase" : hb.id === "comm" ? "message" : "users", 20)}<span>${hb.id === "ops" ? "Ops" : hb.id === "comm" ? "Comms" : "HR"}</span></button>`;
    });
    var hubName = K.HUBS.filter(function (x) { return x.id === ui.hub; })[0];
    return h`<div class="ct-rail">${CT.logo(32, S.company.brandColor)}<div class="ct-rail-hubs">${rail}</div><div class="ct-rail-foot"><button type="button" class="ct-rail-b" data-a="railSettings" title="Settings" aria-label="Settings">${CT.i("settings", 20)}<span>Settings</span></button></div></div>
      <aside class="ct-side ${ui.collapsed ? "is-collapsed" : ""}" aria-label="Main navigation"><div class="ct-side-top"><div class="ct-side-co"><strong>${S.company.name}</strong><small>${hubName.name}</small></div><button type="button" class="ct-ib" data-a="collapse" aria-label="${ui.collapsed ? "Expand sidebar" : "Collapse sidebar"}" title="${ui.collapsed ? "Expand sidebar" : "Collapse sidebar"}">${CT.i("sidebar", 16)}</button></div>
      <nav class="ct-side-nav" data-scroll="side"><a class="ct-nav ${route.parts[0] === "overview" ? "is-active" : ""}" href="#/overview"><span class="ct-nav-ic" style="background:#0B3858">${CT.i("home", 15)}</span><span class="ct-nav-t">Overview</span></a>
      ${isAdmin ? h`<a class="ct-nav ${route.parts[0] === "users" ? "is-active" : ""}" href="#/users/users"><span class="ct-nav-ic" style="background:#0B3858">${CT.i("users", 15)}</span><span class="ct-nav-t">${S.ui.usersLabel || "Users"}</span></a>` : ""}
      ${secs.map(function (sec) {
        return h`<div class="ct-sec"><div class="ct-sec-h"><span>${sec.name}</span>${edit ? h`<span class="ct-sec-edit">${W.iconBtn("pen", "secRename", "Rename section", 'data-sec="' + sec.id + '"')}${W.iconBtn("trash", "secDel", "Delete section", 'data-sec="' + sec.id + '"')}</span>` : ""}</div>${sec.items.map(function (it, i) { return navItem(it, route, edit, sec, i, sec.items.length); })}${edit ? h`<button type="button" class="ct-linkbtn" data-a="navAdd" data-sec="${sec.id}">${CT.i("plus", 12)} Add new feature</button>` : ""}</div>`;
      })}
      ${edit ? h`<button type="button" class="ct-linkbtn" data-a="secAdd">${CT.i("plus", 12)} Add a Section</button>` : ""}</nav>
      <div class="ct-side-foot">${isAdmin ? h`<button type="button" class="ct-linkbtn" data-a="sideEdit">${CT.i("edit", 13)} ${edit ? "Done customizing" : "Customize sidebar"}</button>` : ""}<div class="ct-plan-pill" title="${S.plan.onTrial ? "Your 14-day Expert trial" : "Current plan"}">${S.plan.onTrial ? h`${CT.i("rocket", 13)} Expert trial: ${Math.max(0, D.diffDays(CT.today(), S.plan.trialEnds))} days left` : h`${CT.i("star", 13)} ${W.hubPlan("ops")} plan`}</div></div></aside>`;
  }
  function topHtml(route) {
    var me = CT.me();
    var S = CT.S();
    var unread = CT.myAlerts().filter(function (a) { return !CT.alertRead(a, CT.meId()); }).length;
    var crumbs = (CT.pageMeta && CT.pageMeta.crumbs) || [ROUTE_TITLES[route.parts[0]] || "Overview"];
    return h`<header class="ct-top"><div class="ct-crumbs">${crumbs.map(function (c, i) { return i === crumbs.length - 1 ? h`<strong>${c.label || c}</strong>` : h`<a href="${c.href || "#/overview"}">${c.label || c}</a><span class="ct-sep">/</span>`; })}</div>
      <label class="ct-gsearch">${CT.i("search", 14)}<input type="search" class="ts-input" data-i="gsearch" data-fk="gsearch" placeholder="Search users and jobs" aria-label="Search users and jobs" autocomplete="off"></label>
      <div class="ct-top-r">${S.plan.onTrial ? h`<button type="button" class="ct-trial" data-a="goBilling">${CT.i("rocket", 13)} Trial: ${Math.max(0, D.diffDays(CT.today(), S.plan.trialEnds))} days left</button>` : ""}
      <button type="button" class="ct-ib ct-bell" data-a="bell" aria-label="Notifications" title="Notifications">${CT.i("bell", 18)}${unread ? h`<span class="ct-bell-n">${unread > 9 ? "9+" : unread}</span>` : ""}</button>
      <button type="button" class="ct-avbtn" data-a="avatarMenu" aria-label="Account menu" title="${me.name}">${CT.avatar(me, 32)}</button></div></header>`;
  }
  CT.pageMeta = null;
  CT.webRoot = function () {
    var route = TS.route.parse();
    var me = CT.me();
    var first = route.parts[0] || "overview";
    var isAdmin = CT.isAdminUser(me);
    if (!isAdmin && first !== "me" && first !== "settings") { TS.route.go("/me/clock"); route = TS.route.parse(); first = "me"; }
    if (first === "me") return CT.employeeWebRoot(route);
    CT.pageMeta = null;
    var page = CT.pages[first];
    var body = page ? page(route) : (CT.pages.overview ? CT.pages.overview(route) : h`<div class="ct-pad">${CT.empty("home", "Page not found", "Unknown route: " + first)}</div>`);
    return h`<div class="ct-web">${TS.raw(sideHtml(route))}<div class="ct-col">${TS.raw(topHtml(route))}<main class="ct-main" id="ct-main" data-scroll="main" tabindex="-1">${body}</main></div></div>`;
  };
  CT.on("hub", function (el) {
    var hub = el.getAttribute("data-hub");
    CT.mut(function (S) { S.ui.hub = hub; }, { silent: true });
    var first = CT.S().ui.sidebar.filter(function (s) { return s.hub === hub; })[0];
    if (first && first.items[0]) CT.go(FEATURE_ROUTE[first.items[0].feature] || first.items[0].feature);
    CT.scheduleRender();
  });
  CT.on("railSettings", function () { CT.go("settings/general"); });
  CT.on("collapse", function () { CT.mut(function (S) { S.ui.collapsed = !S.ui.collapsed; }, { silent: true }); CT.scheduleRender(); });
  CT.on("goBilling", function () { CT.go("settings/billing"); });
  CT.on("sideEdit", function () { CT.V.sideEdit = !CT.V.sideEdit; CT.scheduleRender(); });
  function findItem(secId, id) {
    var sec = CT.S().ui.sidebar.filter(function (s) { return s.id === secId; })[0];
    return { sec: sec, it: sec ? sec.items.filter(function (i) { return i.id === id; })[0] : null };
  }
  function moveItem(el, d) {
    var f = findItem(el.getAttribute("data-sec"), el.getAttribute("data-id"));
    if (!f.it) return;
    CT.mut(function () {
      var i = f.sec.items.indexOf(f.it);
      var j = i + d;
      if (j < 0 || j >= f.sec.items.length) return;
      f.sec.items.splice(i, 1);
      f.sec.items.splice(j, 0, f.it);
    });
  }
  CT.on("navUp", function (el) { moveItem(el, -1); });
  CT.on("navDown", function (el) { moveItem(el, 1); });
  CT.on("navDel", function (el) {
    var f = findItem(el.getAttribute("data-sec"), el.getAttribute("data-id"));
    if (!f.it) return;
    if (f.it.feature === "chat" || f.it.locked) {
      CT.err("Chat can't be removed from the sidebar.");
      return;
    }
    CT.ask({ title: "Remove " + f.it.title + " from the sidebar?", message: "The feature and its data are kept. You can add it back with Add new feature.", confirmLabel: "Remove", danger: true }).then(function (yes) {
      if (yes) CT.mut(function () { f.sec.items = f.sec.items.filter(function (i) { return i !== f.it; }); });
    });
  });
  CT.on("navEdit", function (el) {
    var f = findItem(el.getAttribute("data-sec"), el.getAttribute("data-id"));
    if (!f.it) return;
    CT.form({
      title: "Edit " + f.it.title,
      fields: [
        { name: "title", label: "Title", required: true, value: f.it.title, maxlength: 30 },
        { name: "icon", label: "Icon", type: "select", options: K.ICON_CHOICES, value: f.it.icon },
        { name: "color", label: "Color", type: "radio", options: K.SECTION_COLORS.map(function (c) { return { value: c, label: c }; }), value: f.it.color },
      ],
      onSubmit: function (v) {
        CT.mut(function () { f.it.title = v.title; f.it.icon = v.icon; f.it.color = v.color || f.it.color; });
        CT.toast("Sidebar updated.");
        return true;
      },
    });
  });
  CT.on("secRename", function (el) {
    var sec = CT.S().ui.sidebar.filter(function (s) { return s.id === el.getAttribute("data-sec"); })[0];
    CT.form({ title: "Rename section", fields: [{ name: "name", label: "Section name", required: true, value: sec.name, maxlength: 30 }], onSubmit: function (v) { CT.mut(function () { sec.name = v.name; }); return true; } });
  });
  CT.on("secDel", function (el) {
    var sec = CT.S().ui.sidebar.filter(function (s) { return s.id === el.getAttribute("data-sec"); })[0];
    if (sec.items.some(function (i) { return i.feature === "chat"; })) { CT.err("Chat can't be deleted from the sidebar."); return; }
    CT.ask({ title: "Delete section " + sec.name + "?", message: "Its features move out of the sidebar. Their data is kept.", confirmLabel: "Delete section", danger: true }).then(function (yes) {
      if (yes) CT.mut(function (S) { S.ui.sidebar = S.ui.sidebar.filter(function (s) { return s !== sec; }); });
    });
  });
  CT.on("secAdd", function () {
    CT.form({ title: "Add a Section", fields: [{ name: "name", label: "Section name", required: true, maxlength: 30, placeholder: "For example, Field operations" }], submitLabel: "Add section", onSubmit: function (v) {
      CT.mut(function (S) { S.ui.sidebar.push({ id: CT.nid("sec"), name: v.name, hub: S.ui.hub, items: [] }); });
      CT.toast("Section added.");
      return true;
    } });
  });
  CT.on("navAdd", function (el) {
    var sec = CT.S().ui.sidebar.filter(function (s) { return s.id === el.getAttribute("data-sec"); })[0];
    var used = {};
    CT.S().ui.sidebar.forEach(function (s) { s.items.forEach(function (i) { used[i.feature] = true; }); });
    var all = [
      { value: "timeclock", label: "Time Clock", icon: "clock" }, { value: "scheduling", label: "Job Scheduling", icon: "calendar" }, { value: "jobs", label: "Jobs", icon: "briefcase" }, { value: "forms", label: "Forms", icon: "clipboard" },
      { value: "tasks", label: "Quick Tasks", icon: "check" }, { value: "automations", label: "Automations", icon: "zap" }, { value: "sales", label: "Sales & Activity", icon: "chart" }, { value: "chat", label: "Chat", icon: "message" },
      { value: "updates", label: "Updates", icon: "flag" }, { value: "directory", label: "Directory", icon: "book" }, { value: "timeoff", label: "Time Off", icon: "sun" }, { value: "documents", label: "Documents", icon: "file" },
    ].filter(function (f) { return !used[f.value]; });
    if (!all.length) { CT.info("Add new feature", "<p>Every feature is already in your sidebar.</p>", "sm"); return; }
    CT.form({ title: "Add new feature", fields: [{ name: "feature", label: "Feature", type: "select", options: all.map(function (f) { return { value: f.value, label: f.label }; }) }], submitLabel: "Add", onSubmit: function (v) {
      var f = all.filter(function (x) { return x.value === v.feature; })[0];
      CT.mut(function () { sec.items.push({ id: CT.nid("i"), feature: f.value, title: f.label, icon: f.icon, color: K.SECTION_COLORS[sec.items.length % K.SECTION_COLORS.length] }); });
      return true;
    } });
  });
  // drag and drop reorder in customize mode
  document.addEventListener("dragstart", function (e) {
    var r = e.target.closest ? e.target.closest("[data-drag]") : null;
    if (r) { e.dataTransfer.setData("text/plain", r.getAttribute("data-drag")); e.dataTransfer.effectAllowed = "move"; }
  });
  document.addEventListener("dragover", function (e) { if (e.target.closest && e.target.closest("[data-drag]")) e.preventDefault(); });
  document.addEventListener("drop", function (e) {
    var t = e.target.closest ? e.target.closest("[data-drag]") : null;
    if (!t) return;
    e.preventDefault();
    var src = (e.dataTransfer.getData("text/plain") || "").split(":");
    var dst = t.getAttribute("data-drag").split(":");
    var a = findItem(src[0], src[1]);
    var b = findItem(dst[0], dst[1]);
    if (!a.it || !b.it || a.it === b.it) return;
    CT.mut(function () {
      a.sec.items = a.sec.items.filter(function (i) { return i !== a.it; });
      b.sec.items.splice(b.sec.items.indexOf(b.it), 0, a.it);
    });
  });

  /* ---------------- bell and avatar menu ---------------- */
  CT.on("bell", function (el) {
    var me = CT.meId();
    var list = CT.myAlerts().slice(0, 25);
    var icons = { geofence: "pin", overtime: "alert", autoClockedOut: "stop", pendingRequests: "inbox", submitted: "check", shiftSwap: "repeat", timeOffRequest: "sun", clockInOut: "clock", empAddsShift: "plus", empEditsShift: "edit", exceedsLimit: "alert", adminDecision: "checkCircle" };
    var html = h`<div class="ct-bellp"><div class="ct-bellp-h"><strong>Notifications</strong><button type="button" class="ct-linkbtn" data-a="alertsRead">Mark all as read</button></div>${list.length ? h`<ul class="ct-alerts">${list.map(function (a) {
      var unread = !CT.alertRead(a, me);
      return h`<li><button type="button" class="ct-alert ${unread ? "is-unread" : ""}" data-a="alertOpen" data-id="${a.id}"><span class="ct-alert-ic ct-tone-${a.kind}">${CT.i(icons[a.kind] || "bell", 15)}</span><span class="ct-alert-t">${a.text}<small>${D.fmt(a.at, "ddd MMM D, h:mm A")}</small></span>${unread ? h`<i class="ct-dot-new" aria-label="Unread"></i>` : ""}</button></li>`;
    })}</ul>` : h`<div class="ct-empty-s">You're all caught up.</div>`}</div>`;
    TS.ui.popover(el, { html: html.toString(), align: "right", width: 380, cls: "ct-pop" });
  });
  CT.on("alertsRead", function () {
    var me = CT.meId();
    CT.mut(function (S) { S.alerts.forEach(function (a) { a.readBy = a.readBy || []; if (a.readBy.indexOf(me) === -1) a.readBy.push(me); }); });
    TS.$$(".ts-popover").forEach(function (p) { p.remove(); });
  });
  CT.on("alertOpen", function (el) {
    var me = CT.meId();
    var a = CT.S().alerts.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
    if (!a) return;
    CT.mut(function () { a.readBy = a.readBy || []; if (a.readBy.indexOf(me) === -1) a.readBy.push(me); });
    TS.$$(".ts-popover").forEach(function (p) { p.remove(); });
    if (a.link) location.hash = a.link;
  });
  CT.on("avatarMenu", function (el) {
    var me = CT.me();
    var owner = CT.isOwner(me.id);
    var items = [
      { header: me.name + " \u00b7 " + CT.roleLabel(me) },
      { label: "General Settings", onClick: function () { CT.go("settings/general"); } },
      { label: "Logo and Colors", onClick: function () { CT.go("settings/logo"); } },
      { label: "Security", onClick: function () { CT.go("settings/security"); } },
      { label: "Pay Rate Settings", onClick: function () { CT.go("settings/payrates"); } },
      { label: "Integrations", onClick: function () { CT.go("settings/integrations"); } },
      { label: "Billing", onClick: function () { CT.go("settings/billing"); } },
      { divider: true },
      { label: "My Kiosk Code", onClick: function () { CT.info("Your Kiosk Code", '<p>Use this 4-digit code on a kiosk station to clock in and out.</p><p class="ct-bigcode" data-testid="kiosk-code">' + CT.esc(me.kioskCode) + "</p>", "sm"); } },
      { label: "Activity log", onClick: function () { CT.go("settings/audit"); } },
    ];
    TS.ui.menu(el, items, { align: "right", width: 240 });
  });
  CT.on("gsearchPick", function (el) {
    TS.$$(".ts-popover").forEach(function (p) { p.remove(); });
    var kind = el.getAttribute("data-kind");
    if (kind === "user") { CT.go("users/users", { u: el.getAttribute("data-id") }); }
    else CT.go("jobs", { j: el.getAttribute("data-id") });
  });
  CT.onInput("gsearch", function (el) {
    var q = el.value.trim().toLowerCase();
    TS.$$(".ct-gs-pop").forEach(function (p) { p.remove(); });
    if (!q) return;
    var us = CT.activeUsers().filter(function (u) { return (u.name + " " + u.email + " " + u.title + " " + u.dept).toLowerCase().indexOf(q) !== -1; }).slice(0, 6);
    var js = CT.S().jobs.filter(function (j) { return !j.parentId && (j.name + " " + j.code).toLowerCase().indexOf(q) !== -1; }).slice(0, 4);
    var html = h`<div class="ct-gs">${us.length ? h`<div class="ct-gs-h">Users</div>${us.map(function (u) { return h`<button type="button" class="ct-gs-i" data-a="gsearchPick" data-kind="user" data-id="${u.id}">${CT.avatar(u, 24)}<span><strong>${u.name}</strong><small>${u.title}</small></span></button>`; })}` : ""}${js.length ? h`<div class="ct-gs-h">Jobs</div>${js.map(function (j) { return h`<button type="button" class="ct-gs-i" data-a="gsearchPick" data-kind="job" data-id="${j.id}"><span class="ct-dot" style="background:${j.color}"></span><span><strong>${j.name}</strong><small>${j.code}</small></span></button>`; })}` : ""}${!us.length && !js.length ? h`<div class="ct-empty-s">No users or jobs match \u201c${el.value}\u201d.</div>` : ""}</div>`;
    var pop = document.createElement("div");
    pop.className = "ts-popover ct-gs-pop";
    pop.innerHTML = html.toString();
    var r = el.getBoundingClientRect();
    pop.style.left = r.left + "px";
    pop.style.top = r.bottom + 4 + "px";
    pop.style.width = Math.max(300, r.width) + "px";
    document.body.appendChild(pop);
    var off = function (ev) { if (!pop.contains(ev.target) && ev.target !== el) { pop.remove(); document.removeEventListener("mousedown", off); } };
    document.addEventListener("mousedown", off);
  });

  /* ---------------- shared helpers used by many views ---------------- */
  CT.fmtEntryTime = function (dt, ref) {
    if (!dt) return "";
    return D.fmtTime(dt) + (ref && D.date(dt) !== ref ? " (" + D.fmt(dt, "MMM D") + ")" : "");
  };
  /** Period selector state per clock stored in CT.V.period[clockId] = {start,end,custom} */
  CT.curPeriod = function (clockId) {
    CT.V.period = CT.V.period || {};
    var p = CT.V.period[clockId];
    if (p && p.custom) return { id: "custom", start: p.start, end: p.end, custom: true, label: C.periodLabel(p) };
    var base = p && p.start ? p.start : CT.today();
    return C.period(clockId, base);
  };
  CT.setPeriod = function (clockId, start, end, custom) {
    CT.V.period = CT.V.period || {};
    CT.V.period[clockId] = { start: start, end: end, custom: !!custom };
    CT.scheduleRender();
  };
  CT.jobPickerItems = function (uid, clockId) {
    var jobs = uid ? C.jobsFor(uid, null) : CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived && j.clockIds.indexOf(clockId) !== -1; });
    return jobs;
  };
  CT.entryJobText = function (e) {
    if (e.type === "break") { var r = C.breakRule(e.breakId); return r ? r.name : "Break"; }
    return CT.jobName(e.jobId, e.subJobId);
  };
  CT.deviceLabel = function (d) { return d ? K.DEVICES[d] || d : ""; };
  CT.locLabel = function (id) {
    if (!id) return "Not available";
    var p = CT.place(id);
    return p ? p.name.split(",")[0] : id;
  };
  CT.download = function (name, text, mime) { TS.download(name, text, mime); };
})();
