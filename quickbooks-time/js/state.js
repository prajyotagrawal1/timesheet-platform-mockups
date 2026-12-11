/* QuickBooks Time mock-up: store, session, lookups, permissions, formatting, notifications. */
(function () {
  "use strict";
  var D = TS.d;

  QB.PERSONAS = [
    { id: "admin", label: "Maya Chen \u2014 Admin (account owner)", uid: "u1" },
    { id: "payroll", label: "Chloe Dubois \u2014 Payroll manager", uid: "u10" },
    { id: "manager", label: "Sam Okafor \u2014 Manager (Field Services group)", uid: "u5" },
    { id: "alex", label: "Alex Rivera \u2014 Employee (field tech)", uid: "u4" },
    { id: "priya", label: "Priya Shah \u2014 Employee (engineer)", uid: "u3" },
    { id: "mobile", label: "Marcus Webb \u2014 Mobile-only worker", uid: "u7" },
    { id: "owen", label: "Owen Price \u2014 Contractor (Track time only)", uid: "u11" },
    { id: "kiosk", label: "Time Kiosk device (kiosk-only workers)", uid: null },
  ];

  /* ---------------- session (persona, surface, UI state) ---------------- */
  var SKEY = "ts.quickbooks-time.session";
  var sess = null;
  function defaultSession() {
    return { persona: "admin", surface: "qbo", route: "/overview", classic: { win: [], z: 10 }, ui: {}, mob: { tab: "overview", stack: [], order: ["clock", "hours", "schedule", "timeoff"] }, kiosk: { deviceId: "k1", screen: "list", userId: null }, offline: false, perms: {}, queue: [] };
  }
  QB.loadSession = function () {
    try { sess = JSON.parse(sessionStorage.getItem(SKEY)); } catch (e) { sess = null; }
    if (!sess || !sess.persona) sess = defaultSession();
    ["classic", "ui", "mob", "kiosk", "perms", "queue"].forEach(function (k) { if (!sess[k]) sess[k] = defaultSession()[k]; });
    QB.sess = sess;
    return sess;
  };
  QB.saveSession = function () {
    try { sessionStorage.setItem(SKEY, JSON.stringify(sess)); } catch (e) { /* ignore */ }
  };
  QB.resetSession = function () {
    var keepP = sess.persona, keepS = sess.surface;
    sess = QB.sess = defaultSession();
    sess.persona = keepP;
    sess.surface = keepS;
    QB.saveSession();
  };

  /* ---------------- store ---------------- */
  QB.rev = 1;
  var pending = false;
  QB.requestRender = function () {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; if (QB.render) QB.render(); }, 0);
  };
  QB.initStore = function () {
    QB.store = TS.store.create("quickbooks-time", QB.seed, { version: 3 });
    QB.store.subscribe(function () { QB.rev += 1; QB.requestRender(); });
  };
  QB.st = function () { return QB.store.get(); };
  /** Mutate state: QB.mut(function(st){...}). Saves, bumps revision and re-renders. */
  QB.mut = function (fn) { QB.rev += 1; QB.store.set(fn); };
  QB.setUi = function (path, val) { QB.sess.ui[path] = val; QB.saveSession(); };
  QB.ui_ = function (path, dflt) { var v = QB.sess.ui[path]; return v === undefined ? dflt : v; };

  /* ---------------- lookups ---------------- */
  QB.user = function (id) { return TS.byId(QB.st().users, id); };
  QB.userName = function (id) { var u = QB.user(id); return u ? u.name : "Unknown"; };
  QB.users = function (opts) {
    var o = opts || {};
    return QB.st().users.filter(function (u) { return o.includeArchived ? true : u.active; });
  };
  QB.jc = function (id) { return TS.byId(QB.st().jobcodes, id); };
  QB.jcName = function (id, short) {
    var j = QB.jc(id);
    if (!j) return "(no job)";
    if (j.parentId && !short) { var p = QB.jc(j.parentId); return p ? p.name + ": " + j.name : j.name; }
    return j.name;
  };
  QB.customerOf = function (id) { var j = QB.jc(id); if (!j) return null; return j.parentId ? QB.jc(j.parentId) : j; };
  QB.si = function (id) { return TS.byId(QB.st().serviceItems, id); };
  QB.cls = function (id) { return TS.byId(QB.st().classes, id); };
  QB.grp = function (id) { return TS.byId(QB.st().groups, id); };
  QB.code = function (id) { return TS.byId(QB.st().timeOffCodes, id); };
  QB.project = function (id) { return TS.byId(QB.st().projects, id); };
  QB.projectOfJob = function (jid) { return QB.st().projects.filter(function (p) { return p.jobcodeId === jid; })[0] || null; };
  QB.managedGroups = function (uid) { return QB.st().groups.filter(function (g) { return g.managerIds.indexOf(uid) !== -1; }); };
  QB.nextId = function (prefix) { var s = QB.st(); s.seqs = s.seqs || {}; s.seqs[prefix] = (s.seqs[prefix] || 100) + 1; return prefix + s.seqs[prefix]; };

  /* ---------------- persona / current user ---------------- */
  QB.me = function () {
    var p = QB.sess.persona;
    if (p && p.indexOf("u:") === 0) return QB.user(p.slice(2));
    var d = TS.byId(QB.PERSONAS, p);
    return d && d.uid ? QB.user(d.uid) : null;
  };
  QB.meId = function () { var u = QB.me(); return u ? u.id : null; };

  /* ---------------- plan and add-on gating ---------------- */
  QB.plan.name = function () { return QB.st().billing.plan; };
  QB.plan.elite = function () { var b = QB.st().billing; return b.plan === "Elite" || b.qboTier === "Workforce Elite"; };
  QB.plan.workforce = function () { var t = QB.st().billing.qboTier; return t === "Workforce Premium" || t === "Workforce Elite"; };
  QB.plan.has = function (f) {
    if (f === "projects" || f === "geofencing" || f === "signatures" || f === "mileage") return QB.plan.elite();
    if (f === "costAllocation") { var b = QB.st().billing; return QB.plan.workforce() && (b.qboTier === "Workforce Elite" || b.qboTier === "Workforce Premium"); }
    return true;
  };
  QB.addon = function (id) { return !!QB.st().addons[id]; };
  QB.hasFeature = function (id) {
    if (id === "projects" || id === "geofencing" || id === "signatures") return QB.plan.elite();
    if (id === "mileage") return QB.plan.elite() && QB.addon("mileage");
    if (id === "invoicing") return QB.addon("invoicing") && !QB.integrated();
    return QB.addon(id);
  };
  QB.integrated = function () { var s = QB.st(); return !!(s.qbo.connected || QB.PAYROLL_CONNECTORS.some(function (k) { return s.integrations[k] && s.integrations[k].connected; })); };
  QB.lbl.job = function () { var s = QB.st(); return s.company.jobLabel || (s.qbo.connected ? "Customers" : "Jobs"); };
  QB.lbl.jobOne = function () { var l = QB.lbl.job(); return l === "Customers" ? "Customer" : l === "Jobs" ? "Job" : l.replace(/s$/, ""); };
  QB.lbl.clock = function () { return QB.st().company.timeClockLabel || "Time Clock"; };

  /* ---------------- permissions ---------------- */
  QB.isAdmin = function (u) { return !!u && (u.userType === "admin" || !!u.perms.admin); };
  QB.isPayroll = function (u) { return !!u && u.userType === "payroll"; };
  QB.hasWeb = function (u) {
    if (!u) return false;
    var p = u.perms;
    return !!(p.admin || p.manage_my_timesheets || p.status_box || p.reports || p.approve_timesheets || p.manage_timesheets || p.manage_users || p.manage_jobcodes);
  };
  QB.hasMobile = function (u) { return !!u && !!u.perms.mobile && QB.st().settings.timeEntry.mobileTrack && u.active && u.access; };
  QB.hasKiosk = function (u) { return !!u && !!u.perms.pin_login && QB.addon("kiosk") && u.active && u.access; };
  QB.isManager = function (u) { return !!u && QB.managedGroups(u.id).length > 0; };
  var SCOPE_PERM = { approve: "approve_timesheets", manage: "manage_timesheets", reports: "reports", users: "manage_users", status: "status_box", timeoff: "manage_timeoff" };
  /** 'all' | 'group' | 'own' | 'none' for kind in approve|manage|reports|users|status|timeoff|view. */
  QB.scope = function (u, kind) {
    if (!u) return "none";
    if (QB.isAdmin(u)) return "all";
    var p = u.perms;
    if (kind === "view") {
      if (p.reports || p.manage_timesheets || p.approve_timesheets) return "all";
      if (QB.isManager(u) && u.userType === "custom") return "group";
      return "own";
    }
    if (p[SCOPE_PERM[kind]]) return "all";
    if (QB.isManager(u) && u.userType === "custom") return "group";
    return kind === "status" ? "own" : "none";
  };
  QB.canActOn = function (u, kind, targetId) {
    var sc = QB.scope(u, kind);
    if (sc === "all") return true;
    if (!u || !targetId) return false;
    if (sc === "own") return u.id === targetId;
    if (sc === "group") {
      var t = QB.user(targetId);
      if (!t) return false;
      if (t.id === u.id) return true;
      return QB.managedGroups(u.id).some(function (g) { return g.id === t.group; });
    }
    return false;
  };
  QB.visibleUsers = function (u, kind, opts) {
    return QB.users(opts).filter(function (x) { return QB.canActOn(u, kind, x.id) || x.id === (u && u.id); });
  };
  QB.canViewScheduleOf = function (u, targetId) {
    var lvl = u.perms.view_schedule;
    if (QB.isAdmin(u) || lvl === "company") return true;
    if (lvl === "group") { var t = QB.user(targetId); return !!t && (t.id === u.id || QB.managedGroups(u.id).some(function (g) { return g.id === t.group; }) || t.group === u.group); }
    return u.id === targetId;
  };
  QB.canManageSchedule = function (u, targetId) {
    var lvl = QB.isAdmin(u) ? "company" : u.perms.manage_schedule;
    if (lvl === "company") return true;
    if (lvl === "none" || !targetId) return lvl === "group" || lvl === "own";
    if (lvl === "own") return targetId === u.id;
    var t = QB.user(targetId);
    return !!t && (t.id === u.id || QB.managedGroups(u.id).some(function (g) { return g.id === t.group; }));
  };
  QB.canInvoice = function (u) { return QB.isAdmin(u) || QB.isPayroll(u); };
  QB.canSeePay = function (u) { return QB.isAdmin(u); };
  /** Returns true when allowed. Otherwise toasts the reason and returns false. */
  QB.guard = function (ok, msg) {
    if (!ok) TS.ui.toast(msg || "You don't have permission to do that.", { type: "error" });
    return !!ok;
  };
  QB.err = function (msg) { TS.ui.toast(msg, { type: "error" }); return { ok: false, error: msg }; };
  QB.ok = function (msg, data) { if (msg) TS.ui.toast(msg, { type: "success" }); return { ok: true, data: data }; };

  /* ---------------- formatting ---------------- */
  QB.fmt.date = function (d) {
    if (!d) return "";
    var f = QB.st().company.dateFormat;
    var map = { "MM/DD/YYYY": "MM/DD/YYYY", "DD/MM/YYYY": "DD/MM/YYYY", "YYYY/MM/DD": "YYYY/MM/DD", "Month D, YYYY": "MMMM D, YYYY" };
    return D.fmt(d, map[f] || "MM/DD/YYYY");
  };
  QB.fmt.day = function (d) { return D.fmt(d, "ddd, MMM D"); };
  QB.fmt.dayLong = function (d) { return D.fmt(d, "dddd, MMMM D, YYYY"); };
  QB.fmt.time = function (v) { return v ? D.fmtTime(v, QB.st().company.timeFormat === "24") : ""; };
  QB.fmt.dt = function (v) { return v ? QB.fmt.date(D.date(v)) + " " + QB.fmt.time(v) : ""; };
  QB.fmt.range = function (a, b) { return a === b ? QB.fmt.date(a) : QB.fmt.date(a) + " - " + QB.fmt.date(b); };
  QB.hoursMode = function () {
    var u = QB.me();
    var pr = u ? QB.st().prefs[u.id] : null;
    if (pr && pr.hoursFmt) return pr.hoursFmt;
    return QB.st().company.hoursFormat === "decimal" ? "dec" : "hm";
  };
  QB.fmt.hours = function (min, mode) {
    var m = mode || QB.hoursMode();
    var v = Math.round(min || 0);
    if (m === "dec") return TS.dur.dec(v);
    if (m === "long") { var h = Math.floor(Math.abs(v) / 60), r = Math.abs(v) % 60; return (v < 0 ? "-" : "") + (h ? h + "h " : "") + r + " mins"; }
    return TS.dur.hm(v);
  };
  QB.fmt.money = function (n) { return TS.money(n, "USD"); };
  QB.fmt.pct = function (n) { return Math.round(n) + "%"; };
  QB.fmt.ago = function (dt) {
    var m = D.diffMin(dt, TS.clock.isoMin());
    if (m < 1) return "just now";
    if (m < 60) return m + " min ago";
    if (m < 1440) return Math.floor(m / 60) + " hr ago";
    return Math.floor(m / 1440) + " d ago";
  };
  QB.bytes = function (n) { return n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1000)) + " KB"; };
  QB.h = TS.html;
  QB.e = TS.esc;
  QB.raw = TS.raw;
  QB.join = function (arr) { return TS.raw((arr || []).map(function (x) { return TS.esc(x); }).join("")); };

  /* ---------------- pay periods and date ranges ---------------- */
  QB.period = {
    of: function (date) {
      var s = QB.st(), ps = s.settings.payroll, ws = s.company.weekStart;
      var sched = ps.paySchedule;
      if (sched === "weekly") { var a = D.weekStart(date, ws); return { from: a, to: D.addDays(a, 6) }; }
      if (sched === "semimonthly") { var p = D.parts(date); return p.d <= 15 ? { from: D.monthStart(date), to: date.slice(0, 8) + "15" } : { from: date.slice(0, 8) + "16", to: D.monthEnd(date) }; }
      if (sched === "monthly") return { from: D.monthStart(date), to: D.monthEnd(date) };
      var len = sched === "fourweek" ? 28 : 14;
      var diff = D.diffDays(ps.periodEndAnchor, date);
      var k = Math.floor((diff + len - 1) / len);
      var to = D.addDays(ps.periodEndAnchor, k * len);
      return { from: D.addDays(to, -len + 1), to: to };
    },
    prev: function (p) { return QB.period.of(D.addDays(p.from, -1)); },
    next: function (p) { return QB.period.of(D.addDays(p.to, 1)); },
    label: function () { return { weekly: "Weekly", biweekly: "Every two weeks", semimonthly: "Twice a month", fourweek: "Every four weeks", monthly: "Monthly" }[QB.st().settings.payroll.paySchedule]; },
  };
  QB.RANGES = [
    ["today", "Today"], ["yesterday", "Yesterday"], ["thisweek", "This week"], ["lastweek", "Last week"], ["thispp", "This pay period"], ["lastpp", "Last pay period"],
    ["thismonth", "This month"], ["lastmonth", "Last month"], ["custom", "Custom"],
  ];
  QB.rangeOf = function (id, custom) {
    var today = TS.clock.today(), ws = QB.st().company.weekStart;
    var cw = D.weekStart(today, ws);
    var pp = QB.period.of(today);
    switch (id) {
      case "today": return { from: today, to: today };
      case "yesterday": var y = D.addDays(today, -1); return { from: y, to: y };
      case "thisweek": return { from: cw, to: D.addDays(cw, 6) };
      case "lastweek": return { from: D.addDays(cw, -7), to: D.addDays(cw, -1) };
      case "thispp": return pp;
      case "lastpp": return QB.period.prev(pp);
      case "thismonth": return { from: D.monthStart(today), to: D.monthEnd(today) };
      case "lastmonth": var lm = D.addMonths(D.monthStart(today), -1); return { from: lm, to: D.monthEnd(lm) };
      default: return custom && custom.from ? { from: custom.from, to: custom.to || custom.from } : { from: cw, to: D.addDays(cw, 6) };
    }
  };
  QB.rangeLabel = function (id) { var r = TS.byId(QB.RANGES.map(function (x) { return { id: x[0], label: x[1] }; }), id); return r ? r.label : "Custom"; };

  /* ---------------- notifications and logs ---------------- */
  var DEFAULT_CH = ["push", "email"];
  QB.notify = function (o) {
    var s = QB.st();
    var recipients = (o.to || []).filter(function (id, i, a) { return id && a.indexOf(id) === i; });
    var made = 0;
    recipients.forEach(function (uid) {
      var key = o.key ? o.key + "|" + uid : null;
      if (key && s.notifKeys[key]) return;
      if (key) s.notifKeys[key] = 1;
      var u = QB.user(uid);
      var ch = (o.channels || (u && u.notif && u.notif.override ? u.notif.channels : DEFAULT_CH)).slice();
      var note = "";
      if (ch.indexOf("sms") !== -1 && ch.indexOf("push") !== -1) { ch = ch.filter(function (c) { return c !== "sms"; }); note = "SMS suppressed because push was also selected"; }
      s.notifications.unshift({ id: "n" + s.notifSeq++, at: TS.clock.isoMin(), to: uid, kind: o.kind || "info", title: o.title, body: o.body || "", channels: ch, note: note, read: false, route: o.route || null });
      made += 1;
    });
    if (s.notifications.length > 400) s.notifications.length = 400;
    return made;
  };
  QB.notifFor = function (uid) { return QB.st().notifications.filter(function (n) { return n.to === uid; }); };
  QB.sysLog = function (action, detail, actor) {
    var s = QB.st();
    s.logs.unshift({ id: "lg" + s.logSeq++, at: TS.clock.isoMin(), actor: actor === undefined ? QB.meId() : actor, action: action, detail: detail || "" });
    if (s.logs.length > 600) s.logs.length = 600;
  };
  QB.managersOf = function (uid) {
    var u = QB.user(uid);
    if (!u) return [];
    var g = QB.grp(u.group);
    return g ? g.managerIds.filter(function (m) { return m !== uid; }) : [];
  };
  QB.admins = function () { return QB.st().users.filter(function (u) { return QB.isAdmin(u) && u.active; }).map(function (u) { return u.id; }); };

  /* ---------------- action registry and global delegation ---------------- */
  QB.act = function (name, fn) { QB.acts[name] = fn; };
  QB.chgh = function (name, fn) { QB.chg[name] = fn; };
  QB.inph = function (name, fn) { QB.inp[name] = fn; };
  var wired = false;
  QB.wire = function () {
    if (wired) return;
    wired = true;
    document.addEventListener("click", function (e) {
      var el = e.target instanceof Element ? e.target.closest("[data-act]") : null;
      if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
      var fn = QB.acts[el.getAttribute("data-act")];
      if (fn) {
        if (el.tagName === "A" && !el.getAttribute("data-native")) e.preventDefault();
        fn(el, e);
      }
    });
    document.addEventListener("change", function (e) {
      var el = e.target instanceof Element ? e.target.closest("[data-chg]") : null;
      if (!el) return;
      var fn = QB.chg[el.getAttribute("data-chg")];
      if (fn) fn(el, e);
    });
    document.addEventListener("input", function (e) {
      var el = e.target instanceof Element ? e.target.closest("[data-inp]") : null;
      if (!el) return;
      var fn = QB.inp[el.getAttribute("data-inp")];
      if (fn) fn(el, e);
    });
  };
})();
