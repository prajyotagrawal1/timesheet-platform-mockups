/* QuickBooks Time mock-up: render loop, QuickBooks Online shell, Classic floating-window shell, menus, banners, sign-in. */
(function () {
  "use strict";
  var D = TS.d, h = TS.html, raw = TS.raw, esc = TS.esc;

  /* ---------------- view registry ---------------- */
  QB.VIEWS = {};
  QB.view = function (id, def) { QB.VIEWS[id] = def; };
  QB.NAV = ["overview", "time-entries", "approvals", "schedule", "assignments", "team", "time-off", "reports", "projects"];
  QB.canView = function (id, u) {
    var v = QB.VIEWS[id];
    if (!v || !u) return false;
    return v.can ? !!v.can(u) : QB.hasWeb(u);
  };
  QB.R = { id: "overview", parts: [], query: {}, path: "/overview" };
  function parsePath(path, query) {
    var qi = path.indexOf("?");
    var q = Object.assign({}, query || {});
    if (qi !== -1) { new URLSearchParams(path.slice(qi + 1)).forEach(function (v, k) { q[k] = v; }); path = path.slice(0, qi); }
    var parts = path.split("/").filter(Boolean);
    return { id: parts[0] || "overview", parts: parts.slice(1), query: q, path: path };
  }
  QB.curRoute = function () {
    if (QB.sess.surface === "classic") return QB.R;
    var r = TS.route.parse();
    return parsePath(r.path, r.query);
  };
  /** Navigate: hash route on QuickBooks Online; open a window in Classic. */
  QB.go = function (path, q) {
    if (QB.sess.surface === "classic") { QB.openWin(path, q); return; }
    TS.route.go(path, q);
  };

  /* ---------------- tabs ---------------- */
  QB.tabs = function (key, tabs, active) {
    return raw('<div class="qb-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" role="tab" class="qb-tab' + (t.id === active ? " is-active" : "") + '" aria-selected="' + (t.id === active ? "true" : "false") + '" data-act="tab" data-key="' + esc(key) + '" data-id="' + esc(t.id) + '">' + esc(t.label) + (t.count != null ? ' <span class="qb-tab-count">' + esc(t.count) + "</span>" : "") + "</button>";
    }).join("") + "</div>");
  };
  /** Route sub-paths such as /team/groups pick a tab once per navigation. Returns true when the sub-path was a tab. */
  QB.routeTab = function (r, key, map) {
    var sub = r.parts[0];
    if (!sub || !map[sub]) return false;
    if (QB.ui_("rt:" + key) !== r.path) { QB.setUi("tab:" + key, map[sub]); QB.setUi("rt:" + key, r.path); }
    return true;
  };
  QB.act("tab", function (el) { QB.setUi("tab:" + el.getAttribute("data-key"), el.getAttribute("data-id")); QB.render(); });
  QB.tabGet = function (key, dflt) { return QB.ui_("tab:" + key, dflt); };

  /* ---------------- render ---------------- */
  QB.hooks = [];
  function focusKey(el) {
    if (!el || !el.tagName) return null;
    var t = el.tagName;
    if (t !== "INPUT" && t !== "TEXTAREA" && t !== "SELECT") return null;
    return { fk: el.getAttribute("data-fk"), id: el.id, name: el.getAttribute("name"), chg: el.getAttribute("data-chg"), inp: el.getAttribute("data-inp"), key: el.getAttribute("data-key"), ph: el.getAttribute("placeholder"), s: el.selectionStart, e: el.selectionEnd };
  }
  function findFocus(app, f) {
    if (f.fk) return app.querySelector('[data-fk="' + f.fk.replace(/"/g, '\\"') + '"]');
    if (f.id) return app.querySelector("#" + CSS.escape(f.id));
    var sel = "";
    if (f.name) sel = '[name="' + f.name + '"]';
    else if (f.inp) sel = '[data-inp="' + f.inp + '"]' + (f.key ? '[data-key="' + f.key + '"]' : "");
    else if (f.chg) sel = '[data-chg="' + f.chg + '"]' + (f.key ? '[data-key="' + f.key + '"]' : "");
    return sel ? app.querySelector(sel) : null;
  }
  QB.render = function () {
    var app = document.getElementById("app");
    if (!app || !QB.store) return;
    var active = document.activeElement;
    var inApp = active && app.contains(active);
    var fk = inApp ? focusKey(active) : null;
    var scrolls = {};
    TS.$$("[data-scroll]", app).forEach(function (el) { scrolls[el.getAttribute("data-scroll")] = [el.scrollTop, el.scrollLeft]; });
    var html = "";
    var s = QB.sess;
    TS.frame(s.surface === "mobile" ? "phone" : s.surface === "kiosk" ? "tablet" : "desktop");
    document.body.setAttribute("data-qb-surface", s.surface);
    try {
      var me = QB.me();
      if (s.surface === "kiosk") html = QB.kioskHtml();
      else if (s.surface === "mobile") html = me ? QB.mobileHtml(me) : QB.noPersonScreen("the mobile app");
      else if (s.signedOut) html = QB.signInHtml();
      else if (!me) html = QB.noPersonScreen("the website");
      else if (!QB.hasWeb(me)) html = QB.noWebHtml(me);
      else html = s.surface === "classic" ? QB.classicHtml(me) : QB.qboHtml(me);
    } catch (e) {
      console.error("[QBT] render failed", e && e.stack ? e.stack : e);
      html = '<div class="qb-fatal"><h2>Something went wrong drawing this page</h2><p>' + esc(String(e && e.message)) + "</p></div>";
    }
    app.innerHTML = typeof html === "string" ? html : html.toString();
    TS.$$("[data-scroll]", app).forEach(function (el) { var v = scrolls[el.getAttribute("data-scroll")]; if (v) { el.scrollTop = v[0]; el.scrollLeft = v[1]; } });
    if (fk) {
      var el = findFocus(app, fk);
      if (el) { try { el.focus({ preventScroll: true }); if (fk.s != null && el.setSelectionRange && /text|search|number|email|tel|url|password/.test(el.type || "")) el.setSelectionRange(fk.s, fk.e); } catch (x) { /* not focusable */ } }
    }
    QB.hooks.forEach(function (fn) { fn(app); });
    TS.live.tick(app);
  };
  QB.noPersonScreen = function (where) {
    return h`<div class="qb-center"><div class="qb-card qb-narrow"><div class="qb-card-b"><h2>This sign-in is a device</h2><p class="qb-sub">The Time Kiosk persona works on a shared tablet. Switch the surface to Kiosk in the review bar to use it, or pick a team member to use ${where}.</p>${QB.btn("Open the Kiosk", "surface", { s: "kiosk" }, { kind: "primary" })}</div></div></div>`;
  };
  QB.act("surface", function (el) { QB.setSurface(el.getAttribute("data-s")); });
  QB.setSurface = function (id) {
    QB.sess.surface = id;
    QB.saveSession();
    if (QB.rb) QB.rb.setSurface(id);
    QB.render();
  };
  QB.noWebHtml = function (u) {
    var why = u.perms.mobile ? "Your account is set up for the QuickBooks Workforce mobile app." : u.perms.pin_login ? "Your account is set up for the Time Kiosk with a PIN." : "Your account doesn't have web access.";
    return h`<div class="qb-center"><div class="qb-card qb-narrow"><div class="qb-card-b qb-nowebbody">${QB.logoMark(44)}<h2>You can't use the website with this account</h2><p class="qb-sub">${why} Ask an administrator to give you web permissions (for example Manage my timesheets) if you need them.</p>${QB.hasMobile(u) ? QB.btn("Open the mobile app", "surface", { s: "mobile" }, { kind: "primary", icon: "phone" }) : ""}${QB.hasKiosk(u) ? QB.btn("Go to the Time Kiosk", "surface", { s: "kiosk" }, { icon: "tablet" }) : ""}${QB.btn("Sign out", "signout", {})}</div></div></div>`;
  };

  /* ---------------- sign in / out ---------------- */
  QB.signInHtml = function () {
    var e = QB.sess.signinErr;
    var cs = QB.st().company;
    return h`<div class="qb-center qb-signin"><form class="qb-card qb-narrow" data-sub="signin" autocomplete="on"><div class="qb-card-b">${cs.logo ? h`<img class="qb-signin-logo" src="${cs.logo}" alt="${cs.name} logo" width="150" height="50">` : QB.logoMark(46)}<h2>Sign in to QuickBooks Time</h2><p class="qb-sub">${cs.name}. Use your email or user name. The sample password is Northwind1!</p>${e ? QB.alertBox("error", e) : ""}<label class="ts-label" for="si_code">Company code (mobile app)</label><input id="si_code" name="code" class="qb-inp" placeholder="${cs.companyCode}" autocomplete="off"><label class="ts-label" for="si_u">User name or email</label><input id="si_u" name="u" class="qb-inp" value="${QB.sess.signinUser || ""}" autocomplete="username"><label class="ts-label" for="si_p">Password</label><input id="si_p" name="p" type="password" class="qb-inp" autocomplete="current-password"><div class="qb-row-gap"><button class="qb-btn qb-btn-primary qb-btn-wide" type="submit">Sign in</button></div><div class="qb-links">${QB.link("Scan company QR code", "mobQr", {})} ${QB.link("Forgot password?", "forgot", {})} ${QB.link("Sign in with Intuit SSO", "sso", {})}</div></div></form></div>`;
  };
  document.addEventListener("submit", function (e) {
    var f = e.target.closest ? e.target.closest("[data-sub]") : null;
    if (!f) return;
    e.preventDefault();
    if (f.getAttribute("data-sub") !== "signin") return;
    var u = f.elements.u.value.trim(), p = f.elements.p.value, code = (f.elements.code && f.elements.code.value || "").trim();
    QB.sess.signinUser = u;
    var user = QB.st().users.filter(function (x) { return x.email.toLowerCase() === u.toLowerCase() || x.username === u.toLowerCase(); })[0];
    var pw = user ? (QB.st().passwords || {})[user.id] || "Northwind1!" : null;
    if (code && code !== QB.st().company.companyCode) QB.sess.signinErr = "That company code doesn't match Northwind Labs. Leave it blank on the web, or use " + QB.st().company.companyCode + " in the mobile app.";
    else if (!u || !p) QB.sess.signinErr = "Enter your user name and password.";
    else if (!user || p !== pw) QB.sess.signinErr = "That user name and password don't match. Check them and try again.";
    else if (!user.active || !user.access) QB.sess.signinErr = "Your access has been turned off. Contact " + QB.st().company.adminContact + ".";
    else if (QB.authBlock && QB.authBlock(user)) QB.sess.signinErr = QB.authBlock(user);
    else { QB.sess.signinErr = ""; QB.signInAs(user.id); return; }
    QB.render();
  });
  QB.signInAs = function (uid) {
    var p = QB.PERSONAS.filter(function (x) { return x.uid === uid; })[0];
    QB.sess.persona = p ? p.id : "u:" + uid;
    QB.sess.signedOut = false;
    if (QB.syncPersona) QB.syncPersona();
    QB.saveSession();
    QB.render();
  };
  QB.act("signout", function () {
    QB.sess.signedOut = true; QB.sess.signinErr = "";
    QB.sess.surface = QB.sess.surface === "classic" ? "classic" : "qbo";
    QB.saveSession(); QB.render();
  });
  QB.act("forgot", function () {
    QB.formModal({ title: "Reset your password", intro: "Enter your user name or email. We'll email a reset link.", fields: [{ k: "u", label: "User name or email", required: true }], submit: "Send reset link", onSubmit: function (v) {
      var user = QB.st().users.filter(function (x) { return x.email.toLowerCase() === v.u.toLowerCase() || x.username === v.u.toLowerCase(); })[0];
      QB.toast(user ? "Reset link sent to " + user.email.replace(/^(.).*(@.*)$/, "$1***$2") : "If that account exists, we've emailed a reset link.");
    } });
  });
  QB.act("sso", function () {
    QB.formModal({ title: "Sign in with Intuit", intro: "Single sign-on is simulated. Choose who you are.", fields: [{ k: "uid", label: "Account", type: "select", options: QB.st().users.filter(function (u) { return u.active && u.access; }).map(function (u) { return { value: u.id, label: u.name }; }) }], submit: "Continue", onSubmit: function (v) { QB.signInAs(v.uid); } });
  });

  /* ---------------- banners ---------------- */
  QB.banners = function (u) {
    var s = QB.st(), out = [];
    var b = s.billing;
    if (!b.whatsNewDismissed) out.push(h`<div class="qb-banner qb-banner-info">${QB.icon("bell", 16)}<span><strong>What's new:</strong> AI timesheet upload, tighter geofence alerts and payroll export previews.</span>${QB.link("Learn more", "help", {})}<button class="qb-x" data-act="dismissWhatsNew" aria-label="Dismiss">\u00d7</button></div>`);
    if (QB.isAdmin(u) && !b.trialDismissed && b.trialEndsOn && b.trialEndsOn >= TS.clock.today()) out.push(h`<div class="qb-banner qb-banner-info">${QB.icon("info", 16)}<span>Your Elite trial ends in ${D.diffDays(TS.clock.today(), b.trialEndsOn)} days (${QB.fmt.date(b.trialEndsOn)}). Pick a plan to keep Projects, geofencing and signatures.</span>${QB.link("Choose a plan", "go", { path: "/billing" })}<button class="qb-x" data-act="dismissTrial" aria-label="Dismiss">\u00d7</button></div>`);
    var pr = QB.clock.pendingRemote(u.id);
    pr.forEach(function (t) { out.push(h`<div class="qb-banner qb-banner-warn">${QB.icon("pin", 16)}<span>${QB.userName(t.remote.by)} clocked you in to ${QB.jcName(t.jobcodeId)} at ${QB.fmt.time(t.start)}. Confirm that this is correct.</span>${QB.btn("Confirm", "remoteOk", { id: t.id }, { kind: "primary" })}${QB.btn("Decline", "remoteNo", { id: t.id })}</div>`); });
    var ss = QB.appr.submitState(u.id);
    if (ss && ss.rejected) out.push(h`<div class="qb-banner qb-banner-err">${QB.icon("alert", 16)}<span><strong>Timesheet rejected:</strong> ${ss.rejected.reason} Fix your time, then submit again.</span>${QB.btn("Submit again", "submitTs", { from: ss.from, to: ss.to }, { kind: "primary" })}</div>`);
    else if (ss) out.push(h`<div class="qb-banner qb-banner-info">${QB.icon("send", 16)}<span>Your timesheet for ${QB.fmt.range(ss.from, ss.to)} is ready to submit for approval.</span>${QB.btn("Submit timesheet", "submitTs", { from: ss.from, to: ss.to }, { kind: "primary" })}</div>`);
    if (QB.scope(u, "approve") !== "none" && QB.addon("approvals")) {
      var cnt = s.submissions.filter(function (x) { return x.status === "submitted" && QB.canActOn(u, "approve", x.userId) && x.userId !== u.id; }).length;
      if (cnt) out.push(h`<div class="qb-banner qb-banner-info">${QB.icon("clipboard", 16)}<span>${cnt} submitted timesheet${cnt === 1 ? "" : "s"} waiting for your approval.</span>${QB.link("Review approvals", "go", { path: "/approvals" })}</div>`);
    }
    if ((QB.isAdmin(u) || QB.isPayroll(u)) && s.qbo.connected) {
      var errs = s.qbo.syncLog.filter(function (l) { return l.level === "error" && !l.resolved; }).length;
      if (errs) out.push(h`<div class="qb-banner qb-banner-err">${QB.icon("alert", 16)}<span>QuickBooks Online sync has ${errs} unresolved error${errs === 1 ? "" : "s"}.</span>${QB.link("Fix sync errors", "go", { path: "/integrations/qbo" })}</div>`);
    }
    return out.join("");
  };
  QB.act("dismissTrial", function () { QB.mut(function (s) { s.billing.trialDismissed = true; }); QB.render(); });
  QB.act("dismissWhatsNew", function () { QB.mut(function (s) { s.billing.whatsNewDismissed = true; }); QB.render(); });
  QB.act("help", function () {
    QB.infoModal("Help and support", h`<p><strong>QuickBooks Time help</strong> (simulated offline)</p><ul class="qb-bullets"><li><a href="https://quickbooks.intuit.com/learn-support/en-us/time-tracking/" target="_blank" rel="noopener">Time tracking help center</a></li><li><a href="https://quickbooks.intuit.com/time-tracking/timesheets/" target="_blank" rel="noopener">Product overview</a></li><li>Phone: <strong>1-888-834-6318</strong> (Mon\u2013Fri 6am\u20136pm PT)</li><li>In-app chat is available in production; this mock-up uses toasts only.</li></ul><p class="qb-sub">Sample flows: clock in \u2192 submit \u2192 approve \u2192 Export to QuickBooks Online under Integrations.</p>`, "md");
  });
  QB.act("mobQr", function () {
    var c = QB.st().company;
    QB.infoModal("Company QR code", h`<p class="qb-sub">Scan in the Workforce app to pre-fill the company code <strong>${c.companyCode}</strong>.</p><div class="qb-qr-sim" aria-hidden="true">${QB.icon("apps", 64)}</div><p><code>${c.companyCode}</code> \u00b7 ${c.name}</p>`, "sm");
  });
  QB.act("go", function (el) { QB.go(el.getAttribute("data-path")); });
  QB.act("remoteOk", function (el) { var r = QB.clock.confirmRemote(QB.meId(), el.getAttribute("data-id"), true); if (r.ok) QB.toast("Time confirmed."); });
  QB.act("remoteNo", function (el) { var r = QB.clock.confirmRemote(QB.meId(), el.getAttribute("data-id"), false); if (r.ok) QB.toast("Declined. The entry was removed and your manager was told."); });
  QB.act("submitTs", function (el) { QB.submitDialog(QB.meId(), el.getAttribute("data-from"), el.getAttribute("data-to")); });
  QB.submitDialog = function (uid, from, to) {
    var tot = QB.calc.hours(uid, from, to).totals;
    QB.formModal({ title: "Submit timesheet", intro: "You're submitting " + QB.fmt.range(from, to) + " (" + QB.fmt.hours(tot.work + tot.pto) + " total). Your manager will review it. You can't edit it while it's submitted.", fields: [{ k: "message", label: "Message to your approver (optional)", type: "textarea", rows: 2 }], values: { message: "" }, submit: "Submit", onSubmit: function (v) {
      var r = QB.appr.submit(uid, from, to, v.message);
      if (!r.ok) return r.error;
      QB.toast("Timesheet submitted for approval.");
    } });
  };

  /* ---------------- shared header menus ---------------- */
  QB.unread = function (uid) { return QB.notifFor(uid).filter(function (n) { return !n.read; }).length; };
  QB.openNotifs = function (anchor) {
    var u = QB.me();
    var list = QB.notifFor(u.id).slice(0, 25);
    var html = list.length ? '<div class="qb-notifs">' + list.map(function (n) {
      return '<button type="button" class="qb-notif' + (n.read ? "" : " is-unread") + '" data-act="notifOpen" data-id="' + esc(n.id) + '"><strong>' + esc(n.title) + "</strong><span>" + esc(n.body) + '</span><em>' + esc(QB.fmt.ago(n.at)) + " \u00b7 " + esc(n.channels.join(", ")) + (n.note ? " \u00b7 " + esc(n.note) : "") + "</em></button>";
    }).join("") + '</div><div class="qb-notif-foot"><button type="button" class="qb-btn" data-act="notifAll">Mark all as read</button></div>' : '<div class="qb-notifs-empty">You\'re all caught up.</div>';
    TS.ui.popover(anchor, { html: html, width: 360, align: "right", cls: "qb-pop" });
  };
  QB.act("notifOpen", function (el) {
    var id = el.getAttribute("data-id"), route = null;
    QB.mut(function (s) { var n = TS.byId(s.notifications, id); if (n) { n.read = true; route = n.route; } });
    TS.$$(".ts-popover").forEach(function (p) { p.remove(); });
    if (route) QB.go(route);
  });
  QB.act("notifAll", function () { QB.mut(function (s) { s.notifications.forEach(function (n) { if (n.to === QB.meId()) n.read = true; }); }); TS.$$(".ts-popover").forEach(function (p) { p.remove(); }); });
  QB.act("bell", function (el) { QB.openNotifs(el); });
  QB.act("help", function () {
    var topics = QB.HELP_TOPICS;
    var body = h`<div class="qb-form"><input class="qb-inp" placeholder="Search help" data-fk="help-q" data-inp="helpq" aria-label="Search help"><div id="qb-help-list">${QB.helpList("")}</div><hr><h3>Contact us</h3><p>Chat, phone and email are simulated in this mock-up.</p></div>`;
    TS.ui.modal({ title: "Help", size: "md", body: body, actions: [{ label: "Contact support", onClick: function () { QB.toast("Support request noted. A confirmation email is on its way."); } }, { label: "Close", primary: true }], cls: "qb-modal" });
  });
  QB.helpList = function (q) {
    var l = QB.HELP_TOPICS.filter(function (t) { return !q || (t[0] + " " + t[1]).toLowerCase().indexOf(q.toLowerCase()) !== -1; });
    return TS.raw(l.length ? l.map(function (t) { return h`<details class="qb-help-item"><summary>${t[0]}</summary><p>${t[1]}</p></details>`; }).join("") : '<p class="qb-sub">No help articles match your search.</p>');
  };
  QB.inph("helpq", function (el) { var box = document.getElementById("qb-help-list"); if (box) box.innerHTML = QB.helpList(el.value); });
  QB.act("profileMenu", function (el) {
    var u = QB.me();
    QB.menuAt(el, [
      { header: u.name + " \u00b7 " + (QB.USER_TYPES.filter(function (t) { return t.id === u.userType; })[0] || {}).label },
      { label: "My profile & preferences", onClick: function () { QB.openMyPrefs(); } },
      { label: "Notification settings", onClick: function () { QB.openMyPrefs("notif"); } },
      { label: "Help", onClick: function () { QB.acts.help(); } },
      { divider: true },
      { label: "Sign out", onClick: function () { QB.acts.signout(); } },
    ], { align: "right" });
  });
  QB.openMyPrefs = function () {
    var u = QB.me(), s = QB.st();
    var pr = s.prefs[u.id] || {};
    QB.formModal({
      title: "My profile & preferences", size: "md", values: { name: u.name, phone: u.phone || "", email: u.email, hoursFmt: pr.hoursFmt || (s.company.hoursFormat === "decimal" ? "dec" : "hm"), overrideN: u.notif.override ? "1" : "", nIn: u.notif.clockIn, nOut: u.notif.clockOut, ch: u.notif.channels, cur: "", np: "", np2: "" },
      fields: [
        { k: "name", label: "Name", required: true, half: true }, { k: "phone", label: "Mobile phone", half: true },
        { k: "email", label: "Email", type: "email", required: true },
        { k: "hoursFmt", label: "Show hours as", type: "radio", options: [{ value: "hm", label: "Hours and minutes (7:30)" }, { value: "dec", label: "Decimal (7.50)" }] },
        { k: "overrideN", label: "Use my own notification settings (overrides company settings)", type: "checkbox" },
        { k: "ch", label: "Send my notifications by", type: "multicheck", options: [{ value: "push", label: "Push" }, { value: "email", label: "Email" }, { value: "sms", label: "Text message" }], help: "If push and text are both chosen, we send push only." },
        { k: "cur", label: "Current password (only to change it)", type: "password", half: true }, { k: "np", label: "New password", type: "password", half: true },
        { k: "np2", label: "Confirm new password", type: "password" },
      ],
      onSubmit: function (v) {
        if (v.np || v.cur) {
          var pw = (s.passwords || {})[u.id] || "Northwind1!";
          if (v.cur !== pw) return "Your current password is incorrect.";
          if (v.np.length < s.settings.security.passwordMin) return "New password must be at least " + s.settings.security.passwordMin + " characters.";
          if (v.np !== v.np2) return "The new passwords don't match.";
        }
        QB.mut(function (st) {
          var x = TS.byId(st.users, u.id);
          x.name = v.name; x.phone = v.phone; x.email = v.email;
          var parts = v.name.split(" "); x.firstName = parts[0]; x.lastName = parts.slice(1).join(" ");
          st.prefs[u.id] = Object.assign({}, st.prefs[u.id], { hoursFmt: v.hoursFmt });
          x.notif.override = !!v.overrideN; x.notif.channels = v.ch.length ? v.ch : ["email"];
          if (v.np) { st.passwords = st.passwords || {}; st.passwords[u.id] = v.np; }
        });
        QB.toast("Preferences saved.");
      },
    });
  };

  /* ---------------- QuickBooks Online shell ---------------- */
  var TITLES = { overview: "Overview", "time-entries": "Time entries", approvals: "Approvals", schedule: "Schedule", assignments: "Assignments", team: "Team", "time-off": "Time off", reports: "Reports", projects: "Projects" };
  QB.qboHtml = function (u) {
    var r = QB.curRoute();
    QB.R = r;
    var def = QB.VIEWS[r.id];
    var navIds = QB.NAV.filter(function (id) { return QB.canView(id, u) && (id !== "projects" || QB.plan.elite()); });
    var body;
    if (!def) body = QB.emptyState("search", "Page not found", "That page doesn't exist.", QB.btn("Go to Overview", "go", { path: "/overview" }, { kind: "primary" }));
    else if (!QB.canView(r.id, u)) body = QB.noAccess(r.id);
    else body = def.render(r);
    var co = QB.st().company;
    return h`<div class="qb-shell qb-skin-qbo"><header class="qb-top"><div class="qb-top-l">${co.logo ? h`<img class="qb-co-logo" src="${co.logo}" alt="${co.name} logo" width="150" height="50">` : QB.logoMark(30)}<div class="qb-brand"><strong>QuickBooks Time</strong><span>${co.name}</span></div></div><div class="qb-top-r">${QB.btn("", "help", {}, { icon: "help", cls: "qb-top-btn", title: "Help" })}<button type="button" class="qb-top-btn qb-bell" data-act="bell" aria-label="Notifications">${QB.icon("bell", 18)}${QB.unread(u.id) ? h`<span class="qb-badge-n">${QB.unread(u.id)}</span>` : ""}</button>${QB.isAdmin(u) || QB.isPayroll(u) ? h`<button type="button" class="qb-top-btn" data-act="gearMenu" aria-label="Settings menu" title="Settings">${QB.icon("gear", 18)}</button>` : ""}<button type="button" class="qb-prof" data-act="profileMenu" aria-label="Account menu">${QB.avatar(u, 30)}<span>${u.firstName}</span>${QB.icon("chevron-down", 13)}</button></div></header><nav class="qb-nav" aria-label="Main">${navIds.map(function (id) { return h`<a href="#/${id}" class="qb-navlink ${r.id === id ? "is-active" : ""}" data-native="1">${TITLES[id]}</a>`; })}</nav><main class="qb-main" data-scroll="main" tabindex="-1">${raw(QB.banners(u))}${body}</main></div>`;
  };
  QB.noAccess = function (id) {
    return QB.emptyState("lock", "You don't have access to this page", "Your role doesn't include " + (TITLES[id] || id) + ". Ask an administrator if you need it.", QB.btn("Go to Overview", "go", { path: "/overview" }, { kind: "primary" }));
  };
  QB.act("gearMenu", function (el) {
    var u = QB.me();
    var items = [];
    if (QB.isAdmin(u)) items.push({ label: "Company settings", onClick: function () { QB.go("/settings"); } }, { label: "Add-ons", onClick: function () { QB.go("/settings/addons"); } });
    items.push({ label: "Integrations", onClick: function () { QB.go("/integrations"); } });
    if (QB.isAdmin(u)) items.push({ label: "Billing & subscription", onClick: function () { QB.go("/billing"); } }, { label: "Switch to Classic (migration)", onClick: function () { QB.setSurface("classic"); } });
    QB.menuAt(el, items, { align: "right" });
  });

  /* ---------------- Classic shell with floating windows ---------------- */
  var CLASSIC_MENU = [
    ["Timesheets", [["time-entries", "Time entries"], ["time-entries/manual", "Manual time card"], ["time-entries/slider", "Time slider"]]],
    ["Approvals", [["approvals", "Approvals"]]],
    ["Schedule", [["schedule", "Schedule"]]],
    ["Jobs", [["assignments", "Customers and jobs"], ["assignments/service", "Service items and classes"]]],
    ["Team", [["team", "Users"], ["team/groups", "Groups"], ["team/permissions", "Permissions"]]],
    ["Time off", [["time-off", "Time off"]]],
    ["Reports", [["reports", "Reports"]]],
    ["Projects", [["projects", "Projects"]]],
    ["Company", [["settings", "Company settings"], ["settings/addons", "Feature add-ons"], ["integrations", "Integrations"], ["billing", "Account & billing"]]],
  ];
  var WIN_W = { overview: 520, "time-entries": 980, approvals: 880, schedule: 1000, assignments: 860, team: 900, "time-off": 860, reports: 920, projects: 860, settings: 880, integrations: 860, billing: 760, whos: 560 };
  QB.openWin = function (path, q) {
    var r = parsePath(path, q);
    var u = QB.me();
    if (!QB.canView(r.id, u)) { TS.ui.toast("You don't have access to that window.", { type: "error" }); return; }
    var c = QB.sess.classic;
    var ex = c.win.filter(function (w) { return w.id === r.id; })[0];
    c.z += 1;
    if (ex) { ex.path = path; ex.query = r.query; ex.z = c.z; ex.min = false; }
    else { var n = c.win.length; c.win.push({ id: r.id, path: path, query: r.query, x: 24 + n * 34, y: 14 + n * 28, z: c.z, min: false }); }
    QB.saveSession(); QB.render();
  };
  QB.act("winClose", function (el) { var id = el.getAttribute("data-id"); QB.sess.classic.win = QB.sess.classic.win.filter(function (w) { return w.id !== id; }); QB.saveSession(); QB.render(); });
  QB.act("winMin", function (el) { var w = TS.byId(QB.sess.classic.win, el.getAttribute("data-id")); if (w) w.min = !w.min; QB.saveSession(); QB.render(); });
  QB.act("winFocus", function (el) { var w = TS.byId(QB.sess.classic.win, el.getAttribute("data-id")); if (w && w.z !== QB.sess.classic.z) { QB.sess.classic.z += 1; w.z = QB.sess.classic.z; var node = el.closest(".qc-win"); if (node) node.style.zIndex = w.z; QB.saveSession(); } });
  QB.act("cmenu", function (el) {
    var u = QB.me();
    var m = CLASSIC_MENU[+el.getAttribute("data-i")];
    var items = m[1].filter(function (x) { return QB.canView(x[0].split("/")[0], u) && (x[0] !== "projects" || QB.plan.elite()); }).map(function (x) { return { label: x[1], onClick: function () { QB.openWin("/" + x[0]); } }; });
    if (!items.length) items = [{ label: "Not available for your role", disabled: true }];
    QB.menuAt(el, items);
  });
  QB.classicDefaults = function (u) {
    var c = QB.sess.classic;
    if (c.win.length || c.seeded) return;
    c.seeded = true;
    var first = QB.isAdmin(u) || QB.isPayroll(u) || QB.isManager(u) ? ["overview", "time-entries"] : ["overview"];
    first.forEach(function (id, i) { if (QB.canView(id, u)) c.win.push({ id: id, path: "/" + id, query: {}, x: 24 + i * 40, y: 14 + i * 30, z: ++c.z, min: false }); });
    QB.saveSession();
  };
  QB.classicHtml = function (u) {
    QB.classicDefaults(u);
    var c = QB.sess.classic;
    var wins = c.win.filter(function (w) { return QB.canView(w.id, u); }).map(function (w) {
      QB.R = parsePath(w.path, w.query);
      var def = QB.VIEWS[w.id];
      var body;
      try { body = def.render(QB.R); } catch (e) { console.error("[QBT] window render failed", e); body = "<p>Could not draw this window.</p>"; }
      var title = w.id === "overview" ? "Time Clock & Who's Working" : (TITLES[w.id] || def.title || w.id);
      return h`<section class="qc-win ${w.min ? "is-min" : ""}" style="left:${w.x}px;top:${w.y}px;z-index:${w.z};width:${WIN_W[w.id] || 860}px" data-win="${w.id}" aria-label="${title}"><header class="qc-titlebar" data-act="winFocus" data-id="${w.id}"><span class="qc-wtitle">${title}</span><span class="qc-wbtns"><button type="button" data-act="winMin" data-id="${w.id}" aria-label="Minimize ${title}">${QB.icon("minus", 13)}</button><button type="button" data-act="winClose" data-id="${w.id}" aria-label="Close ${title}">${QB.icon("x", 13)}</button></span></header><div class="qc-wbody" data-scroll="win-${w.id}">${raw(body.toString())}</div></section>`;
    });
    var tray = c.win.map(function (w) { return h`<button type="button" class="qc-task ${w.min ? "is-min" : ""}" data-act="winMin" data-id="${w.id}">${TITLES[w.id] || w.id}</button>`; });
    return h`<div class="qb-shell qb-skin-classic"><header class="qc-top"><div class="qb-top-l">${QB.logoMark(26)}<div class="qb-brand"><strong>QuickBooks Time <em>Classic</em></strong><span>${QB.st().company.name}</span></div></div><nav class="qc-menu" aria-label="Classic menu">${CLASSIC_MENU.map(function (m, i) { return h`<button type="button" data-act="cmenu" data-i="${i}">${m[0]}${QB.icon("chevron-down", 12)}</button>`; })}</nav>${QB.st().qbo.connected || QB.isAdmin(u) || QB.isPayroll(u) ? h`<button type="button" class="qc-qbo" data-act="classicQbo">QuickBooks ${QB.icon("chevron-down", 12)}</button>` : ""}<div class="qb-top-r">${QB.btn("", "help", {}, { icon: "help", cls: "qb-top-btn", title: "Help" })}<button type="button" class="qb-top-btn qb-bell" data-act="bell" aria-label="Notifications">${QB.icon("bell", 18)}${QB.unread(u.id) ? h`<span class="qb-badge-n">${QB.unread(u.id)}</span>` : ""}</button><button type="button" class="qb-prof" data-act="profileMenu" aria-label="Account menu">${QB.avatar(u, 28)}<span>${u.firstName}</span>${QB.icon("chevron-down", 13)}</button></div></header><div class="qc-banners">${raw(QB.banners(u))}</div><div class="qc-desk" data-scroll="desk">${wins}${c.win.length ? "" : h`<div class="qc-hint">${QB.icon("apps", 30)}<p>Open a window from the menu above. Windows can be dragged by their title bar.</p></div>`}</div><footer class="qc-tray">${tray}</footer></div>`;
  };
  /* drag windows by their title bar (no re-render during the drag) */
  document.addEventListener("pointerdown", function (e) {
    var tb = e.target instanceof Element ? e.target.closest(".qc-titlebar") : null;
    if (!tb || e.target.closest("button")) return;
    var win = tb.closest(".qc-win");
    var rec = TS.byId(QB.sess.classic.win, win.getAttribute("data-win"));
    if (!rec) return;
    var sx = e.clientX, sy = e.clientY, ox = rec.x, oy = rec.y;
    QB.sess.classic.z += 1; rec.z = QB.sess.classic.z; win.style.zIndex = rec.z;
    function mv(ev) { rec.x = Math.max(-300, ox + ev.clientX - sx); rec.y = Math.max(0, oy + ev.clientY - sy); win.style.left = rec.x + "px"; win.style.top = rec.y + "px"; }
    function up() { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); QB.saveSession(); }
    document.addEventListener("pointermove", mv);
    document.addEventListener("pointerup", up);
    e.preventDefault();
  });

  /* signature pad wiring for any [data-sig-clear]/[data-sig-sample] controls */
  QB.pads = {};
  document.addEventListener("click", function (e) {
    var el = e.target instanceof Element ? e.target.closest("[data-sig-clear],[data-sig-sample]") : null;
    if (!el) return;
    var id = el.getAttribute("data-sig-clear") || el.getAttribute("data-sig-sample");
    var pad = QB.pads[id];
    if (!pad) return;
    if (el.hasAttribute("data-sig-clear")) pad.clear(); else pad.ink();
  });
  QB.attachPad = function (root, id) {
    var cv = root.querySelector("#" + id);
    if (cv) QB.pads[id] = QB.signaturePad(cv);
    return QB.pads[id];
  };
})();
