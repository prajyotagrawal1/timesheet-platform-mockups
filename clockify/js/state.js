/*
 * Clockify mock-up: store access, lookups, plans, roles and permissions, notifications, audit.
 */
(function () {
  "use strict";
  var D = TS.d;

  CK.runtime.store = null;
  CK.S = function () {
    return CK.runtime.store.get();
  };
  CK.commit = function (fn) {
    CK.runtime.store.set(fn || function () {});
  };
  CK.persist = function () {
    CK.runtime.store.save();
  };
  CK.today = function () {
    return TS.clock.today();
  };
  CK.now = function () {
    return TS.clock.iso();
  };

  /* ---------------- lookups ---------------- */
  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  CK.find = find;
  CK.user = function (id) {
    return find(CK.S().users, id);
  };
  CK.proj = function (id) {
    return find(CK.S().projects, id);
  };
  CK.client = function (id) {
    return find(CK.S().clients, id);
  };
  CK.task = function (id) {
    return find(CK.S().tasks, id);
  };
  CK.tag = function (id) {
    return find(CK.S().tags, id);
  };
  CK.group = function (id) {
    return find(CK.S().groups, id);
  };
  CK.policy = function (id) {
    return find(CK.S().policies, id);
  };
  CK.entry = function (id) {
    return find(CK.S().entries, id);
  };
  CK.userName = function (id) {
    var u = CK.user(id);
    return u ? u.name : "Deleted user";
  };
  CK.ws = function () {
    return CK.S().ws;
  };
  CK.set = function () {
    return CK.S().ws.settings;
  };
  CK.me = function () {
    var s = CK.S();
    return CK.user(s.session.userId) || s.users[0];
  };
  CK.fullUsers = function (opts) {
    var o = opts || {};
    return CK.S().users.filter(function (u) {
      if (u.status === "LIMITED") return false;
      if (o.active && u.status !== "ACTIVE") return false;
      return true;
    });
  };
  CK.activeUsers = function () {
    return CK.S().users.filter(function (u) {
      return u.status === "ACTIVE";
    });
  };

  /* ---------------- personas ---------------- */
  CK.PERSONAS = [
    { id: "owner", label: "Owner: Maya Chen", userId: "u1" },
    { id: "admin", label: "Admin: Chloe Dubois", userId: "u10" },
    { id: "tm_sam", label: "Team manager: Sam Okafor", userId: "u5" },
    { id: "tm_jordan", label: "Team manager: Jordan Hale", userId: "u2" },
    { id: "pm", label: "Project manager: Lena Fischer", userId: "u6" },
    { id: "user_priya", label: "Regular user: Priya Shah", userId: "u3" },
    { id: "user_alex", label: "Regular user: Alex Rivera", userId: "u4" },
    { id: "kiosk", label: "Kiosk device: Front Desk", userId: "u10" },
  ];
  CK.SURFACES = [
    { id: "web", label: "Web app" },
    { id: "mobile", label: "Mobile app" },
    { id: "ext", label: "Browser extension popup" },
    { id: "desktop", label: "Desktop app (mini timer)" },
    { id: "kiosk", label: "Kiosk (tablet)" },
  ];

  /* ---------------- plans ---------------- */
  var ORDER = ["free", "basic", "standard", "pro", "enterprise"];
  CK.PLAN_NAMES = { free: "Free", basic: "Basic", standard: "Standard", pro: "Pro", enterprise: "Enterprise", bundle: "CAKE.com Bundle" };
  CK.PLAN_PRICE = { free: [0, 0], basic: [3.99, 4.99], standard: [5.49, 6.99], pro: [7.99, 9.99], enterprise: [11.99, 14.99], bundle: [12.99, 15.99] };
  var FEATURE_MIN = {
    privateProjects: "basic", permissions: "basic", pm: "basic", groups: "basic", billable: "basic", estimates: "basic", projectTemplates: "basic",
    export: "basic", shareReports: "basic", addTimeForOthers: "basic", timeAudit: "basic", requiredFields: "basic", decimalFormat: "basic",
    favorites: "basic", split: "basic", breaks: "basic", importData: "basic", kiosk: "basic", userCap: "basic", longRange: "basic",
    kioskQr: "standard", kioskPhoto: "pro", timeoff: "standard", invoicing: "standard", approval: "standard", lock: "standard", rounding: "standard",
    reminders: "standard", teamManager: "standard", taskRates: "standard", attendance: "standard",
    bulkSubmit: "pro", scheduling: "pro", assignments: "pro", budget: "pro", expenses: "pro", costRates: "pro", customFields: "pro",
    scheduledReports: "pro", forceTimer: "pro", gps: "pro", monitoring: "pro", clientCurrency: "pro", dataRegion: "pro", userFields: "pro",
    sso: "enterprise", scim: "enterprise", audit: "enterprise", accountControl: "enterprise", subdomain: "enterprise",
  };
  var FEATURE_LABEL = {
    privateProjects: "Private projects", permissions: "Roles & permissions", pm: "Project managers", groups: "User groups", billable: "Billable rates",
    estimates: "Project estimates", projectTemplates: "Project templates", export: "CSV and Excel export", shareReports: "Shared reports",
    addTimeForOthers: "Add time for others", timeAudit: "Time audit", requiredFields: "Required fields", decimalFormat: "Decimal duration format",
    favorites: "Favorite entries", split: "Split time", breaks: "Breaks", importData: "Import data", kiosk: "Kiosk", longRange: "Reports longer than 31 days",
    kioskQr: "Kiosk QR code", kioskPhoto: "Kiosk photo capture", timeoff: "Time off", invoicing: "Invoicing", approval: "Timesheet approval",
    lock: "Lock timesheets", rounding: "Time rounding", reminders: "Team reminders", teamManager: "Team managers", taskRates: "Task rates",
    attendance: "Attendance report", bulkSubmit: "Submit for others", scheduling: "Scheduling", assignments: "Assignments", budget: "Project budget",
    expenses: "Expenses", costRates: "Cost rates and profit", customFields: "Custom fields", scheduledReports: "Scheduled reports",
    forceTimer: "Force timer", gps: "GPS tracking", monitoring: "Activity monitoring", clientCurrency: "Client currency", dataRegion: "Data regions",
    userFields: "User fields", sso: "Single sign-on", scim: "SCIM provisioning", audit: "Audit log", accountControl: "Account control", subdomain: "Custom subdomain",
  };
  CK.plan = {
    order: ORDER,
    base: function () {
      return CK.S().ws.plan;
    },
    trialDaysLeft: function () {
      var t = CK.S().ws.trial;
      if (!t || !t.active) return 0;
      return Math.max(0, D.diffDays(CK.today(), t.endsAt));
    },
    trialActive: function () {
      var t = CK.S().ws.trial;
      return !!(t && t.active && CK.today() < t.endsAt);
    },
    /** Effective plan: an active trial unlocks every Pro feature. */
    current: function () {
      if (CK.plan.trialActive()) return "pro";
      return CK.S().ws.plan === "bundle" ? "enterprise" : CK.S().ws.plan;
    },
    rank: function (p) {
      return ORDER.indexOf(p);
    },
    has: function (feature) {
      var min = FEATURE_MIN[feature] || "free";
      return ORDER.indexOf(CK.plan.current()) >= ORDER.indexOf(min);
    },
    minFor: function (feature) {
      return FEATURE_MIN[feature] || "free";
    },
    label: function (feature) {
      return FEATURE_LABEL[feature] || feature;
    },
    /** Run cb when the plan allows it, otherwise explain and offer the upgrade. */
    gate: function (feature, cb) {
      if (CK.plan.has(feature)) return cb && cb();
      CK.plan.upsell(feature);
      return null;
    },
    upsell: function (feature, custom) {
      var min = FEATURE_MIN[feature] || "pro";
      var me = CK.me();
      var canUp = CK.perm.isAdmin(me);
      TS.ui.modal({
        title: "Upgrade to " + CK.PLAN_NAMES[min],
        size: "sm",
        cls: "ck-modal",
        body: CK.h`<div class="ck-upsell"><div class="ck-upsell-ic">${CK.icon("lock", 28)}</div><p><strong>${CK.plan.label(feature)}</strong> is available on the <strong>${CK.PLAN_NAMES[min]}</strong> plan and above.</p><p class="ck-muted">${custom || "Your workspace is on the " + CK.PLAN_NAMES[CK.plan.current()] + " plan."}${canUp ? "" : " Ask a workspace admin to upgrade."}</p></div>`,
        actions: [{ label: "CANCEL" }].concat(
          canUp
            ? [{ label: "UPGRADE", primary: true, id: "upgrade", onClick: function () { TS.route.go("/subscription"); } }]
            : []
        ),
      });
    },
  };

  /* ---------------- roles and permissions ---------------- */
  var P = (CK.perm = CK.perm || {});
  P.isOwner = function (u) {
    return !!(u && u.owner);
  };
  P.isAdmin = function (u) {
    return !!(u && (u.owner || u.admin));
  };
  P.isPM = function (u) {
    if (!u) return false;
    return CK.S().projects.some(function (p) {
      return !p.archived && p.members.some(function (m) {
        return m.userId === u.id && m.manager;
      });
    });
  };
  P.managedProjects = function (u) {
    return CK.S().projects.filter(function (p) {
      return p.members.some(function (m) {
        return m.userId === u.id && m.manager;
      });
    });
  };
  P.isTM = function (u) {
    if (!u || !CK.plan.has("teamManager")) return false;
    return P.managedUserIds(u).length > 0;
  };
  /** Users a team manager manages: members of groups they manage plus directly assigned users. */
  P.managedUserIds = function (u) {
    var ids = (u.tmOf || []).slice();
    CK.S().groups.forEach(function (g) {
      if ((g.managerIds || []).indexOf(u.id) !== -1) g.memberIds.forEach(function (m) {
        if (ids.indexOf(m) === -1) ids.push(m);
      });
    });
    return ids.filter(function (id) {
      return id !== u.id;
    });
  };
  P.manages = function (u, targetId) {
    return P.managedUserIds(u).indexOf(targetId) !== -1;
  };
  P.roleLabels = function (u) {
    var out = [];
    if (u.owner) out.push("Owner");
    else if (u.admin) out.push("Admin");
    if (P.isPM(u)) out.push("Project manager");
    if (CK.S().groups.length && P.isTM(u)) out.push("Team manager");
    if (!out.length) out.push("Member");
    return out;
  };
  var SCOPES = {
    everyone: { label: "Everyone", test: function () { return true; } },
    admins: { label: "Admins", test: function (u) { return P.isAdmin(u); } },
    admins_pm: { label: "Admins and project managers", test: function (u) { return P.isAdmin(u) || P.isPM(u); } },
    admins_tm: { label: "Admins and team managers", test: function (u) { return P.isAdmin(u) || P.isTM(u); } },
    admins_tm_pm: { label: "Admins, team managers and project managers", test: function (u) { return P.isAdmin(u) || P.isTM(u) || P.isPM(u); } },
    nobody: { label: "No one", test: function () { return false; } },
  };
  CK.SCOPES = SCOPES;
  P.scopeTest = function (val, u) {
    var s = SCOPES[val] || SCOPES.admins;
    return s.test(u || CK.me());
  };
  /** Workspace permission setting, with the Free plan forcing the unrestricted values. */
  P.setting = function (key) {
    var perms = CK.S().ws.settings.permissions;
    if (!CK.plan.has("permissions")) {
      var forced = { createProjects: "everyone", createClients: "everyone", createTasks: "everyone", createTags: "everyone", editOthers: "nobody", seeRates: "everyone", billableStatus: "everyone", projectStatus: "everyone", teamDashboard: "everyone", invoices: "admins", assignments: "admins" };
      if (forced[key] != null) return forced[key];
    }
    return perms[key];
  };
  P.can = function (key, u) {
    return P.scopeTest(P.setting(key), u);
  };
  P.canSeeRates = function (u) {
    if (!CK.plan.has("billable")) return false;
    return P.can("seeRates", u);
  };
  P.canEditOthers = function (u, targetId) {
    u = u || CK.me();
    if (u.id === targetId) return true;
    if (P.isAdmin(u)) return CK.plan.has("addTimeForOthers");
    var v = P.setting("editOthers");
    if (v === "admins" || v === "nobody") return false;
    if ((v === "admins_tm" || v === "admins_tm_pm") && P.manages(u, targetId)) return true;
    if (v === "admins_tm_pm" && P.isPM(u)) return CK.S().projects.some(function (p) {
      return p.members.some(function (m) {
        return m.userId === u.id && m.manager && p.members.some(function (x) {
          return x.userId === targetId;
        });
      });
    });
    return false;
  };
  /** Pages hidden from regular users by "Hide pages from regular users". */
  P.isRegular = function (u) {
    return !P.isAdmin(u) && !P.isPM(u) && !P.isTM(u);
  };
  P.pageHidden = function (page, u) {
    u = u || CK.me();
    if (!P.isRegular(u)) return false;
    if (!CK.plan.has("permissions")) return false;
    return (CK.S().ws.settings.permissions.hidePages || []).indexOf(page) !== -1;
  };
  /** Users whose time the viewer may see in reports/dashboards. */
  P.visibleUserIds = function (u) {
    u = u || CK.me();
    var all = CK.S().users;
    if (P.isAdmin(u)) return all.map(function (x) { return x.id; });
    var ids = [u.id];
    if (P.isTM(u)) ids = ids.concat(P.managedUserIds(u));
    if (P.isPM(u)) {
      P.managedProjects(u).forEach(function (p) {
        all.forEach(function (x) {
          if (ids.indexOf(x.id) === -1) ids.push(x.id);
        });
      });
    }
    var see = CK.S().ws.settings.permissions.regularSees;
    if (CK.plan.has("permissions") && see === "own" && P.isRegular(u)) return [u.id];
    if (!P.isRegular(u)) return TS.uniq(ids.concat(all.map(function (x) { return x.id; })));
    return all.map(function (x) { return x.id; });
  };
  /** Which project time rows a viewer can see (PM sees whole projects, regular users see public projects or own time). */
  P.canSeeEntry = function (u, e) {
    if (P.isAdmin(u) || e.userId === u.id) return true;
    var p = CK.proj(e.projectId);
    if (P.isTM(u) && P.manages(u, e.userId)) return true;
    if (p && P.isPM(u) && p.members.some(function (m) { return m.userId === u.id && m.manager; })) return true;
    var s = CK.S().ws.settings.permissions;
    if (!CK.plan.has("permissions")) return true;
    if (s.regularSees === "own") return false;
    if (s.regularSees === "public") return !p || p.public || !p.members.length || p.members.some(function (m) { return m.userId === u.id; });
    return true;
  };

  /* ---------------- notifications, emails, audit ---------------- */
  CK.notify = function (userIds, text, link, kind) {
    var s = CK.S();
    TS.uniq([].concat(userIds)).forEach(function (uid) {
      if (!uid) return;
      s.notifications.unshift({ id: CK.id("n"), userId: uid, at: CK.now(), text: text, link: link || "", kind: kind || "info", read: false });
    });
    if (s.notifications.length > 300) s.notifications.length = 300;
  };
  CK.email = function (to, subject, body, kind) {
    var s = CK.S();
    s.emails.unshift({ id: CK.id("m"), to: to, at: CK.now(), subject: subject, body: body, kind: kind || "notification" });
    if (s.emails.length > 200) s.emails.length = 200;
  };
  /** Email preferences: whether a user wants a mail for a kind of event. */
  CK.wantsEmail = function (userId, key) {
    var u = CK.user(userId);
    if (!u) return false;
    var p = u.prefs.emailNotif || {};
    return p[key] !== false;
  };
  CK.audit = function (category, action, target, prev, next) {
    var s = CK.S();
    s.audit.unshift({ id: CK.id("a"), at: CK.now(), userId: CK.me().id, category: category, action: action, target: target || "", prev: prev == null ? "" : String(prev), next: next == null ? "" : String(next) });
    if (s.audit.length > 800) s.audit.length = 800;
  };
  CK.fire = function (event, payload) {
    var s = CK.S();
    (s.webhooks || []).forEach(function (w) {
      if (!w.enabled || w.event !== event) return;
      w.deliveries = w.deliveries || [];
      w.deliveries.unshift({ at: CK.now(), event: event, status: 200, payload: JSON.stringify(payload || {}).slice(0, 300) });
      if (w.deliveries.length > 20) w.deliveries.length = 20;
    });
  };
})();
