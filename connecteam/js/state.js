/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: store, accessors, plan gating, permissions, notifications, audit, event bus.
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var K = CT.K;

  CT.store = TS.store.create("connecteam", function (today) { return CT.seedState(today); }, { version: 6 });
  CT.S = function () { return CT.store.get(); };

  /* ---------- memo cache, cleared on every mutation ---------- */
  CT.cache = {
    m: {},
    clear: function () { CT.cache.m = {}; },
    get: function (key, fn) {
      var m = CT.cache.m;
      if (!(key in m)) m[key] = fn();
      return m[key];
    },
  };
  CT.mut = function (fn, o) {
    var st = CT.store;
    CT.cache.clear();
    if (o && o.silent) {
      fn(st.get());
      CT.cache.clear();
      st.save();
      return;
    }
    st.set(function (s) { fn(s); CT.cache.clear(); });
  };
  CT.nid = function (p) { return TS.uid(p || "id"); };
  CT.now = function () { return TS.clock.isoMin(); };
  CT.today = function () { return TS.clock.today(); };

  /* ---------- personas ---------- */
  CT.PERSONAS = [
    { id: "owner", userId: "u1", label: "Account Owner: Maya Chen", surface: "web", geo: "hq" },
    { id: "admin", userId: "u10", label: "Admin: Chloe Dubois", surface: "web", geo: "hq" },
    { id: "manager", userId: "u5", label: "Manager: Sam Okafor", surface: "web", geo: "hq" },
    { id: "alex", userId: "u4", label: "Employee: Alex Rivera (field tech)", surface: "mobile", geo: "acme" },
    { id: "priya", userId: "u3", label: "Employee: Priya Shah", surface: "mobile", geo: "hq" },
    { id: "kiosk", userId: null, label: "Kiosk station", surface: "kiosk", geo: "hq" },
  ];
  CT.persona = { id: "owner", surface: "web" };
  CT.loadPersona = function () {
    try {
      var p = sessionStorage.getItem("ct.persona");
      var s = sessionStorage.getItem("ct.surface");
      if (p && CT.PERSONAS.some(function (x) { return x.id === p; })) CT.persona.id = p;
      if (s) CT.persona.surface = s;
      else CT.persona.surface = CT.personaDef().surface;
    } catch (e) { /* storage unavailable */ }
    CT.surface = CT.persona.surface;
  };
  CT.savePersona = function () {
    try {
      sessionStorage.setItem("ct.persona", CT.persona.id);
      sessionStorage.setItem("ct.surface", CT.persona.surface);
    } catch (e) { /* ignore */ }
  };
  CT.personaDef = function () {
    return CT.PERSONAS.filter(function (p) { return p.id === CT.persona.id; })[0] || CT.PERSONAS[0];
  };
  CT.meId = function () { return CT.personaDef().userId; };
  CT.me = function () { return CT.user(CT.meId()); };

  /* ---------- accessors ---------- */
  CT.user = function (id) {
    var us = CT.S().users;
    for (var i = 0; i < us.length; i++) if (us[i].id === id) return us[i];
    return null;
  };
  CT.userName = function (id) { var u = CT.user(id); return u ? u.name : "Unknown"; };
  CT.firstName = function (id) { return CT.userName(id).split(" ")[0]; };
  CT.allUsers = function () { return CT.S().users; };
  CT.activeUsers = function () { return CT.S().users.filter(function (u) { return !u.archived; }); };
  CT.isAdminUser = function (u) { return !!u && (u.role === "owner" || u.role === "admin" || u.role === "manager"); };
  CT.roleLabel = function (u) {
    if (!u) return "";
    return { owner: "Account Owner", admin: "Admin", manager: "Manager", employee: "User" }[u.role] || "User";
  };
  CT.job = function (id) {
    var js = CT.S().jobs;
    for (var i = 0; i < js.length; i++) if (js[i].id === id) return js[i];
    return null;
  };
  CT.jobName = function (id, subId) {
    var j = CT.job(id);
    if (!j) return id ? "Unknown job" : "No job";
    var s = subId ? CT.job(subId) : null;
    return j.name + (s ? " / " + s.name : "");
  };
  CT.clock = function (id) {
    var cs = CT.S().clocks;
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
    return null;
  };
  CT.clocks = function (includeArchived) {
    return CT.S().clocks.filter(function (c) { return includeArchived || !c.archived; });
  };
  CT.branchName = function (id) {
    var l = CT.S().locations.filter(function (x) { return x.id === id; })[0];
    return l ? l.name : "";
  };
  CT.place = function (id) {
    return TS.byId(TS.geo.places, id);
  };

  /* ---------- smart groups ---------- */
  CT.groupField = function (u, f) {
    if (f === "branch") return u.branch;
    if (f === "managerId") return u.managerId || "";
    return u[f] == null ? "" : u[f];
  };
  CT.groupMatches = function (g, u) {
    if (g.system) return !u.archived;
    if (!g.rules || !g.rules.length) return false;
    var res = g.rules.map(function (r) {
      var v = String(CT.groupField(u, r.field));
      if (r.op === "is") return v === String(r.value);
      if (r.op === "isnot") return v !== String(r.value);
      if (r.op === "contains") return v.toLowerCase().indexOf(String(r.value).toLowerCase()) !== -1;
      return false;
    });
    return g.match === "any" ? res.some(Boolean) : res.every(Boolean);
  };
  CT.group = function (id) {
    return CT.S().smartGroups.filter(function (g) { return g.id === id; })[0] || null;
  };
  CT.groupMembers = function (id, includeArchived) {
    return CT.cache.get("gm|" + id + "|" + !!includeArchived, function () {
      var g = CT.group(id);
      if (!g) return [];
      return CT.S().users.filter(function (u) { return (includeArchived || !u.archived) && (g.system ? true : CT.groupMatches(g, u)); });
    });
  };
  CT.inGroup = function (uid, gid) {
    var g = CT.group(gid);
    var u = CT.user(uid);
    return !!(g && u && (g.system ? true : CT.groupMatches(g, u)));
  };
  CT.clockOf = function (uid) {
    var cs = CT.S().clocks;
    for (var i = 0; i < cs.length; i++) if (!cs[i].archived && CT.inGroup(uid, cs[i].groupId)) return cs[i];
    var u = CT.user(uid);
    if (u && u.archived) for (var j = 0; j < cs.length; j++) if (CT.groupMatches(CT.group(cs[j].groupId) || { rules: [] }, u)) return cs[j];
    return null;
  };
  CT.cfg = function (clockId) {
    var c = CT.clock(clockId);
    return c ? c.settings : null;
  };
  CT.cfgOf = function (uid) {
    var c = CT.clockOf(uid);
    return c ? c.settings : CT.S().clocks[0].settings;
  };
  /** Mobile/employee timesheets-only mode: no clock in/out, manual shifts only. */
  CT.timesheetsOnly = function (uid) {
    var cfg = CT.cfgOf(uid);
    return !!(cfg && cfg.tracking && cfg.tracking.timesheetsApp);
  };
  CT.tzLabel = function () {
    var c = CT.S().company;
    return c.tzLabel || c.timezone || "UTC";
  };
  CT.usersOfClock = function (clockId, includeArchived) {
    var c = CT.clock(clockId);
    if (!c) return [];
    return CT.groupMembers(c.groupId, includeArchived);
  };
  CT.allClockUsers = function (clockId) {
    var c = CT.clock(clockId);
    if (!c) return [];
    var g = CT.group(c.groupId);
    return CT.S().users.filter(function (u) { return g.system || CT.groupMatches(g, u); });
  };

  /* ---------- plan and gating ---------- */
  CT.plan = {
    tier: function (hub) { return CT.S().plan[hub || "ops"]; },
    rank: function (tier) { return K.RANK[tier] == null ? 0 : K.RANK[tier]; },
    has: function (feature) {
      var F = K.FEATURES[feature];
      if (!F) return true;
      var tier = CT.S().plan[F.hub || "ops"];
      if (F.notSmall && tier === "small") return false;
      return CT.plan.rank(tier) >= CT.plan.rank(F.min);
    },
    limit: function (name, hub) {
      var t = CT.S().plan[hub || "ops"];
      var v = K.LIMITS[name] ? K.LIMITS[name][t] : Infinity;
      return v == null ? Infinity : v;
    },
    minLabel: function (feature) {
      var F = K.FEATURES[feature];
      return F ? K.TIER_LABEL[F.min] : "";
    },
  };
  /** True when allowed, otherwise opens the upgrade modal and returns false. */
  CT.gate = function (feature) {
    if (CT.plan.has(feature)) return true;
    if (CT.upgradeModal) CT.upgradeModal(feature);
    else CT.err("Available on the " + CT.plan.minLabel(feature) + " plan.");
    return false;
  };
  /** Clocks over the plan cap are inactive (kept, not deleted). */
  CT.clockActive = function (c) {
    var list = CT.S().clocks.filter(function (x) { return !x.archived; });
    return list.indexOf(c) < CT.plan.limit("clocks");
  };
  CT.jobActive = function (j) {
    var list = CT.S().jobs.filter(function (x) { return !x.archived && !x.parentId; });
    if (j.parentId) {
      var sibs = CT.S().jobs.filter(function (x) { return x.parentId === j.parentId && !x.archived; });
      var cap = CT.plan.limit("subJobs");
      return sibs.indexOf(j) < cap;
    }
    return list.indexOf(j) < CT.plan.limit("jobs");
  };

  /* ---------- permissions (enforced in actions, not only hidden in menus) ---------- */
  CT.adminRec = function (uid) { return CT.S().admins[uid] || null; };
  CT.isOwner = function (uid) { var u = CT.user(uid); return !!u && u.role === "owner"; };
  CT.canManage = function (uid, targetId) {
    var u = CT.user(uid);
    if (!u) return false;
    if (u.role === "owner") return true;
    var rec = CT.adminRec(uid);
    if (!rec) return uid === targetId;
    if (uid === targetId) return true;
    if (rec.managed === "all" || !CT.plan.has("managerPermissions")) return true;
    return rec.managed.some(function (g) { return CT.inGroup(targetId, g); });
  };
  /**
   * CT.can(perm, {actor, clockId, target})
   * Clock perms: view approveRequests editTimesheets editSettings addDelete lockDays deleteEntries exportTimesheets ignoreIssues
   * Global: approveTimesheets reopenTimesheets payrollManager jobs payRatesView payRatesEdit usersView usersEdit policies manageAdmins
   *         timeOffView timeOffApprove timeOffEdit schedView schedAdd schedEdit schedPublish integrations ownerOnly
   */
  CT.can = function (perm, ctx) {
    var c = ctx || {};
    var uid = c.actor || CT.meId();
    var u = CT.user(uid);
    if (!u) return false;
    if (u.role === "owner") return true;
    if (perm === "ownerOnly") return false;
    var rec = CT.adminRec(uid);
    if (!rec) return false;
    var p = rec.perms;
    if (c.target && !CT.canManage(uid, c.target)) return false;
    var clockPerms = ["view", "approveRequests", "editTimesheets", "editSettings", "addDelete", "lockDays", "deleteEntries", "exportTimesheets", "ignoreIssues"];
    if (clockPerms.indexOf(perm) !== -1) {
      var cid = c.clockId || (c.target && CT.clockOf(c.target) && CT.clockOf(c.target).id);
      var cp = cid ? p.timeClock[cid] : null;
      if (!cp) return false;
      if (perm === "view" || perm === "approveRequests" || perm === "editTimesheets" || perm === "editSettings" || perm === "addDelete") return !!cp[perm] && (perm === "view" || cp.view !== false);
      if (!cp.view) return false;
      if (!CT.plan.has("deepPermissions")) return perm === "ignoreIssues" ? !!cp.editTimesheets && !!p.approveTimesheets : !!cp.editTimesheets || (perm === "exportTimesheets" && !!cp.view);
      return !!cp[perm];
    }
    switch (perm) {
      case "approveTimesheets": return !!p.approveTimesheets;
      case "reopenTimesheets": return !!p.reopenTimesheets;
      case "payrollManager": return !!p.payrollManager;
      case "jobs": return !!p.jobs;
      case "payRatesView": return p.payRates === "view" || p.payRates === "edit";
      case "payRatesEdit": return p.payRates === "edit";
      case "usersView": return !!p.usersView;
      case "usersEdit": return !!p.usersEdit;
      case "policies": return !!p.policies;
      case "manageAdmins": return !!p.manageAdmins;
      case "timeOffView": return !!p.timeOff.view;
      case "timeOffApprove": return !!p.timeOff.approve;
      case "timeOffEdit": return !!p.timeOff.edit;
      case "schedView": return !!p.scheduler.view;
      case "schedAdd": return !!p.scheduler.add;
      case "schedEdit": return !!p.scheduler.edit;
      case "schedPublish": return !!p.scheduler.publish;
      case "integrations": return !!p.integrations;
      default: return false;
    }
  };
  var PERM_LABEL = {
    view: "View", approveRequests: "Approve Requests", editTimesheets: "Edit Timesheets", editSettings: "Edit Settings", addDelete: "Add & Delete Time Clocks", lockDays: "Lock and unlock days", deleteEntries: "Delete shifts and breaks",
    exportTimesheets: "Export timesheets", ignoreIssues: "Ignore timesheet issues", approveTimesheets: "Approve Timesheet", reopenTimesheets: "Reopen timesheets", payrollManager: "Payroll Manager", jobs: "Jobs", payRatesView: "Pay Rates (View)", payRatesEdit: "Pay Rates (View and Edit)",
    usersView: "Users", usersEdit: "Edit users", policies: "Company policies", manageAdmins: "Manage admins", timeOffView: "Time Off", timeOffApprove: "Time Off approvals", timeOffEdit: "Edit Time Off", schedView: "Scheduler (View)", schedAdd: "Scheduler (Add)", schedEdit: "Scheduler (Edit)",
    schedPublish: "Scheduler (Publish)", integrations: "Integrations", ownerOnly: "Account Owner",
  };
  CT.permLabel = function (p) { return PERM_LABEL[p] || p; };
  /** Permission gate for actions. Shows the reason and returns false when denied. */
  CT.need = function (perm, ctx) {
    if (CT.can(perm, ctx)) return true;
    CT.err("You don't have the \u201c" + CT.permLabel(perm) + "\u201d permission" + (ctx && ctx.target ? " for " + CT.userName(ctx.target) : "") + ". Ask an Account Owner to update your permissions.");
    return false;
  };
  CT.isApprover = function (clockId, uid, which) {
    var u = CT.user(uid);
    if (!u) return false;
    if (u.role === "owner") return true;
    var cfg = CT.cfg(clockId);
    var list = which === "reopen" ? cfg.payroll.reopeners : cfg.payroll.approvers;
    return list.indexOf(uid) !== -1;
  };
  CT.visibleUsers = function (clockId) {
    var me = CT.meId();
    return CT.usersOfClock(clockId).filter(function (u) { return CT.canManage(me, u.id); });
  };

  /* ---------- audit, notifications, outbox, events ---------- */
  CT.audit = function (action, target, detail, actor) {
    var S = CT.S();
    S.audit.unshift({ id: CT.nid("au"), at: CT.now(), actor: actor || CT.meId() || "kiosk", action: action, target: target || "", detail: detail || "" });
    if (S.audit.length > 600) S.audit.length = 600;
  };
  CT.out = function (channel, toUserId, subject, body, kind) {
    var S = CT.S();
    var u = CT.user(toUserId);
    S.outbox.unshift({ id: CT.nid("ob"), at: TS.clock.iso().slice(0, 16), channel: channel, toUserId: toUserId, to: channel === "email" ? (u ? u.email : "") : u ? u.name : "", subject: subject || "", body: body || "", kind: kind || "" });
    if (S.outbox.length > 300) S.outbox.length = 300;
  };
  /** Admin-facing alert: stored in the bell and sent on each admin's enabled channels. */
  CT.notify = function (kind, text, o) {
    var S = CT.S();
    var opts = o || {};
    var recipients = Object.keys(S.admins).concat(["u1"]).filter(function (id, i, a) { return a.indexOf(id) === i && id !== opts.actor; });
    recipients = recipients.filter(function (id) {
      if (opts.userId && !CT.canManage(id, opts.userId)) return false;
      return true;
    });
    var forIds = [];
    recipients.forEach(function (id) {
      var pref = (S.adminNotif[id] || {})[kind];
      var any = !pref || pref.push || pref.web || pref.email;
      if (!any) return;
      forIds.push(id);
      if (!pref || pref.push) CT.out("push", id, "Connecteam", text, kind);
      if (!pref || pref.web) CT.out("web", id, "Connecteam", text, kind);
      if (!pref || pref.email) CT.out("email", id, "[Connecteam] " + text.slice(0, 60), text, kind);
    });
    S.alerts.unshift({ id: CT.nid("al"), kind: kind, text: text, at: CT.now(), read: false, readBy: [], link: opts.link || "", userId: opts.userId || null, forIds: forIds });
    if (S.alerts.length > 200) S.alerts.length = 200;
  };
  CT.alertRead = function (a, uid) { return a.readBy ? a.readBy.indexOf(uid) !== -1 : !!a.read; };
  CT.myAlerts = function () {
    var me = CT.meId();
    return CT.S().alerts.filter(function (a) { return !a.forIds || !a.forIds.length || a.forIds.indexOf(me) !== -1; });
  };
  /** Employee push (shown in the mobile notification center and the outbox). */
  CT.pushTo = function (uid, title, body, kind, link) {
    CT.out("push", uid, title, body, kind);
    var S = CT.S();
    S.outbox[0].link = link || "";
  };
  CT.ta = function (uid, text, action) {
    CT.S().taMessages.unshift({ id: CT.nid("ta"), at: CT.now(), toUserId: uid, text: text, action: action || null, read: false });
  };

  var EVENT_MAP = { timesheetSubmitted: "user_timesheet_submitted", timesheetApproved: "user_timesheet_approved", dayLocked: "admin_day_locked", dayUnlocked: "admin_day_unlocked", clockIn: "user_clocked_in", clockOut: "user_clocked_out", nfcClockIn: "nfc_clock_in" };
  CT.emit = function (event, payload) {
    var S = CT.S();
    var name = EVENT_MAP[event] || event;
    var body = Object.assign({ event: name, at: TS.clock.iso() }, payload || {});
    S.api.webhooks.forEach(function (w) {
      if (!w.active || w.events.indexOf(name) === -1) return;
      w.deliveries.unshift({ id: CT.nid("dl"), at: body.at, event: name, status: 200, payload: body });
      if (w.deliveries.length > 40) w.deliveries.length = 40;
    });
    S.zaps.forEach(function (z) {
      if (z.active && z.trigger === event) {
        S.zapRuns.unshift({ id: CT.nid("zr"), at: body.at, zap: z.name, trigger: event, action: z.action, status: "success" });
        if (S.zapRuns.length > 60) S.zapRuns.length = 60;
      }
    });
    (S.automations || []).forEach(function (a) {
      if (!a.active || a.trigger !== event) return;
      if (a.condition === "outsideFence" && !(payload && payload.outsideFence)) return;
      if (a.condition === "late" && !(payload && payload.late)) return;
      var msg = String(a.message || "").replace("{name}", (payload && payload.name) || "A user");
      a.runs += 1;
      S.automationLog.unshift({ id: CT.nid("ax"), at: CT.now(), automation: a.name, text: msg });
      if (a.action === "notify") CT.notify("clockInOut", msg, { userId: payload && payload.userId, link: "#/timeclock" });
      else if (a.action === "chat" && payload && payload.userId) CT.ta(payload.userId, msg);
    });
  };

  /* ---------- holidays ---------- */
  CT.holidayOn = function (date) {
    return CT.cache.get("hol|" + date, function () {
      var hs = CT.S().company.holidays;
      for (var i = 0; i < hs.length; i++) if (hs[i].date === date) return hs[i].name;
      return null;
    });
  };
})();
