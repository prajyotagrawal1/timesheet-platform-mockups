/*
 * Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * Connecteam mock-up: Time Clock lobby, clock frame (tabs + toolbar), Today tab (table, map, activity).
 */
(function () {
  "use strict";
  var CT = window.CT;
  var D = TS.d;
  var h = CT.h;
  var C = CT.calc;
  var W = CT.w;
  var K = CT.K;

  /* ---------------- helpers ---------------- */
  CT.statusPill = function (st) {
    var tone = st.tone;
    var label = st.label;
    if (st.late && st.running_late) { tone = "red"; label = "Running late"; }
    return h`<span class="ct-st ct-st-${tone}"><i></i>${label}</span>`;
  };
  CT.noAccess = function (what) {
    return CT.empty("lock", "You don't have access to " + what, "Ask an Account Owner to give you the \u201cView\u201d permission for this time clock.");
  };
  CT.clockFromRoute = function (cid) {
    var c = CT.clock(cid);
    return c;
  };
  CT.pendingCount = function (clockId, uid) {
    var me = CT.meId();
    return C.pendingRequests(clockId, uid).filter(function (r) { return CT.canManage(me, r.userId); }).length;
  };

  function clockHead(clock, tab, extra) {
    var pend = CT.pendingCount(clock.id);
    var canSettings = true;
    var tabs = [{ id: "today", label: "Today" }, { id: "timesheets", label: "Timesheets" }, { id: "payroll", label: "Payroll Prep" }];
    return h`<div class="ct-clockhead"><div class="ct-clockhead-t"><a class="ct-back" href="#/timeclock" aria-label="Back to all time clocks">${CT.i("arrowLeft", 16)}</a><div><h1>${clock.name}</h1><p>${CT.group(clock.groupId).name} \u00b7 ${CT.usersOfClock(clock.id).length} users \u00b7 ${CT.cfg(clock.id).payroll.cycle === "none" ? "No predefined pay cycle" : C.period(clock.id, CT.today()).label}</p></div></div>
      ${W.tabs(tabs, tab, "#/timeclock/" + clock.id)}
      <div class="ct-clockhead-a">${W.btn("Settings", "ckSettings", { icon: "settings", attrs: 'data-clock="' + clock.id + '"' })}${W.btn("Jobs", "ckJobs", { icon: "briefcase" })}${W.btn("Pending Requests" + (pend ? " (" + pend + ")" : ""), "openReqs", { icon: "inbox", attrs: 'data-clock="' + clock.id + '"', cls: pend ? "has-pending" : "" })}${extra || ""}</div></div>`;
  }
  CT.clockHead = clockHead;
  CT.on("ckSettings", function (el) { CT.go("timeclock/" + el.getAttribute("data-clock") + "/settings/general"); });
  CT.on("ckJobs", function () { CT.go("jobs"); });

  /* ---------------- page router for Time Clock ---------------- */
  CT.pages.timeclock = function (route) {
    var p = route.parts;
    CT.pageMeta = { crumbs: [{ label: "Overview", href: "#/overview" }, p[1] ? { label: "Time Clock", href: "#/timeclock" } : "Time Clock"] };
    if (!p[1]) return lobby();
    var clock = CT.clock(p[1]);
    if (!clock) return CT.empty("clock", "Time clock not found", "It may have been deleted.", h`<a class="ts-btn ts-btn-primary" href="#/timeclock">All time clocks</a>`);
    var me = CT.meId();
    if (!CT.can("view", { actor: me, clockId: clock.id })) return h`<div class="ct-pad">${CT.noAccess(clock.name)}</div>`;
    var tab = p[2] || "today";
    CT.pageMeta.crumbs.push(clock.name);
    if (tab === "settings") return CT.pages.clockSettings(clock, p[3] || "general", route);
    if (tab === "today") return h`${clockHead(clock, "today")}${today(clock, route)}`;
    if (tab === "requests") { CT.after.push(function () { if (!CT.V.reqOpen) { CT.V.reqOpen = true; CT.openRequests(clock.id); } }); return h`${clockHead(clock, "timesheets")}${CT.timesheetsSummary(clock, route)}`; }
    if (tab === "timesheets" && p[3]) return CT.userTimesheet(clock, p[3], route);
    if (tab === "timesheets") return h`${clockHead(clock, "timesheets")}${CT.timesheetsSummary(clock, route)}`;
    if (tab === "payroll") return h`${clockHead(clock, "payroll")}${CT.payrollPrep(clock, route)}`;
    return today(clock, route);
  };

  /* ---------------- lobby ---------------- */
  function lobby() {
    var S = CT.S();
    var me = CT.meId();
    var clocks = S.clocks.filter(function (c) { return !c.archived; });
    var archived = S.clocks.filter(function (c) { return c.archived; });
    var cap = CT.plan.limit("clocks");
    return h`<div class="ct-pad">${W.head("Time Clock", "Track hours, control overtime and breaks, approve timesheets and sync payroll. Pick a time clock to work in.", clocks.length < cap ? W.btn("Add a new Time Clock", "ckNew", { primary: true, icon: "plus" }) : h`<button type="button" class="ts-btn" data-a="upgrade" data-feature="trackOptions">${CT.i("lock", 14)} Up to ${cap} time clock${cap > 1 ? "s" : ""} on ${W.hubPlan("ops")}</button>`)}
      <div class="ct-flow"><span>Track</span>${CT.i("arrowRight", 14)}<span>Control</span>${CT.i("arrowRight", 14)}<span>Approve</span>${CT.i("arrowRight", 14)}<span>Pay</span></div>
      ${clocks.length ? h`<div class="ct-cards">${clocks.map(function (c) {
        var active = CT.clockActive(c);
        var canView = CT.can("view", { actor: me, clockId: c.id });
        var running = CT.usersOfClock(c.id).filter(function (u) { return C.running(u.id); }).length;
        var pend = CT.pendingCount(c.id);
        var period = C.period(c.id, CT.today());
        return h`<div class="ct-card ct-clockcard ${active ? "" : "is-inactive"}" data-testid="clock-card"><div class="ct-clockcard-h"><span class="ct-nav-ic" style="background:#2D6CF6">${CT.i("clock", 16)}</span><div><h3>${c.name}</h3><p>Assigned to ${CT.group(c.groupId) ? CT.group(c.groupId).name : "no group"} \u00b7 ${CT.usersOfClock(c.id).length} users</p></div>${W.iconBtn("dotsV", "ckMenu", "Actions for " + c.name, 'data-clock="' + c.id + '"')}</div>
          <dl class="ct-clockstats"><div><dt>Clocked in now</dt><dd>${running}</dd></div><div><dt>Pending requests</dt><dd>${pend}</dd></div></dl>
          <div class="ct-clockperiod"><span>Current pay period</span><strong>${period.label}</strong></div>
          ${active ? "" : h`<p class="ct-warn-s">${CT.i("lock", 13)} Inactive: your plan includes ${cap} time clock${cap > 1 ? "s" : ""}.</p>`}
          <div class="ct-card-f">${canView && active ? h`<a class="ts-btn ts-btn-primary" href="#/timeclock/${c.id}/today">Access clock</a>` : h`<button type="button" class="ts-btn ts-btn-primary" data-a="${active ? "noAccessClock" : "upgrade"}" data-feature="trackOptions" data-clock="${c.id}">Access clock</button>`}</div></div>`;
      })}</div>` : CT.empty("clock", "Activate your first Time Clock", "A time clock tracks hours for a group of users, with its own payroll cycle, policies and approvals.", W.btn("Add a new Time Clock", "ckNew", { primary: true, icon: "plus" }))}
      ${archived.length ? h`<h3 class="ct-sub">Archived</h3><div class="ct-cards">${archived.map(function (c) { return h`<div class="ct-card ct-clockcard is-inactive"><div class="ct-clockcard-h"><span class="ct-nav-ic" style="background:#6B7280">${CT.i("clock", 16)}</span><div><h3>${c.name}</h3><p>Archived. Timesheets are kept.</p></div></div><div class="ct-card-f">${W.btn("Restore", "ckRestore", { attrs: 'data-clock="' + c.id + '"' })}</div></div>`; })}</div>` : ""}</div>`;
  }
  CT.on("noAccessClock", function () { CT.err("You don't have access to this time clock."); });
  CT.on("ckNew", function () {
    var S = CT.S();
    var cap = CT.plan.limit("clocks");
    if (S.clocks.filter(function (c) { return !c.archived; }).length >= cap) { CT.upgradeModal("trackOptions"); return; }
    if (!CT.can("addDelete", { actor: CT.meId(), clockId: S.clocks[0].id }) && !CT.isOwner(CT.meId())) { CT.err("You don't have the \u201cAdd & Delete Time Clocks\u201d permission."); return; }
    CT.form({
      title: "Add a new Time Clock",
      intro: "Set up the basics now. You can change everything later in Settings.",
      fields: [
        { name: "name", label: "Time clock name", required: true, maxlength: 50, placeholder: "For example, Emergency Room" },
        { name: "groupId", label: "Assign to", type: "select", options: S.smartGroups.map(function (g) { return { value: g.id, label: g.name }; }) },
        { name: "cycle", label: "Payroll cycle", type: "select", options: K.CYCLES, value: "2w" },
        { name: "loc", label: "Location tracking", type: "select", options: [{ value: "clock", label: "Clock in & out" }, { value: "breadcrumbs", label: "Breadcrumbs (live tracking)" }, { value: "off", label: "Off" }], value: "clock" },
        { name: "resource", label: "What do users clock into?", type: "select", options: ["Jobs", "Clients", "Sites", "Projects", "Vehicles"], value: "Jobs" },
      ],
      submitLabel: "Create time clock",
      onSubmit: function (v) {
        var base = CT.clocks()[CT.clocks().length - 1];
        var id = CT.nid("tc");
        CT.mut(function (st) {
          var settings = TS.clone(base.settings);
          settings.payroll.cycle = v.cycle;
          settings.location.mode = v.loc;
          if (v.loc === "breadcrumbs" && !CT.plan.has("breadcrumbs")) settings.location.mode = "clock";
          st.clocks.push({ id: id, name: v.name, groupId: v.groupId, archived: false, createdAt: CT.today(), settings: settings });
          st.company.resourceLabel = v.resource;
          CT.audit("Created time clock", v.name, "");
        });
        CT.toast("Time clock created. Add jobs to get started.");
        CT.go("timeclock/" + id + "/today");
        return true;
      },
    });
  });
  CT.on("ckRestore", function (el) {
    var c = CT.clock(el.getAttribute("data-clock"));
    if (CT.clocks().length >= CT.plan.limit("clocks")) { CT.upgradeModal("trackOptions"); return; }
    CT.mut(function () { c.archived = false; });
    CT.toast(c.name + " restored.");
  });
  CT.on("ckMenu", function (el) {
    var c = CT.clock(el.getAttribute("data-clock"));
    var canEdit = CT.can("editSettings", { actor: CT.meId(), clockId: c.id });
    var guard = function (fn) { return function () { if (!canEdit) { CT.err("You don't have the \u201cEdit Settings\u201d permission for this time clock."); return; } fn(); }; };
    TS.ui.menu(el, [
      { label: "Edit Name", onClick: guard(function () { editClockName(c); }) },
      { label: "Edit Assignments", onClick: guard(function () { editAssignments(c); }) },
      { label: "Duplicate the Time Clock" + (CT.plan.has("trackOptions") ? "" : " (Advanced)"), onClick: guard(function () { if (CT.gate("trackOptions")) duplicateClock(c); }) },
      { label: "Archive" + (CT.plan.has("trackOptions") ? "" : " (Advanced)"), onClick: guard(function () { if (CT.gate("trackOptions")) archiveClock(c); }) },
      { divider: true },
      { label: "Delete", danger: true, onClick: guard(function () { deleteClock(c); }) },
    ], { align: "right" });
  });
  function editClockName(c) {
    CT.form({ title: "Edit Name", fields: [{ name: "name", label: "Time clock name", required: true, value: c.name, maxlength: 50 }], onSubmit: function (v) { CT.mut(function () { c.name = v.name; CT.audit("Renamed time clock", v.name, ""); }); CT.toast("Name updated."); return true; } });
  }
  function editAssignments(c) {
    var S = CT.S();
    CT.form({
      title: "Edit Assignments",
      intro: "Choose who uses this time clock. Settings changes apply to everyone assigned.",
      fields: [
        { name: "groupId", label: "Assigned to", type: "select", options: S.smartGroups.map(function (g) { return { value: g.id, label: g.name + " (" + CT.groupMembers(g.id).length + " users)" }; }), value: c.groupId },
        { name: "notify", label: "Notify the assigned users", type: "checkbox", value: true },
      ],
      submitLabel: "Confirm",
      onSubmit: function (v) {
        var clash = S.clocks.filter(function (o) { return o !== c && !o.archived && CT.groupMembers(o.groupId).some(function (u) { return CT.groupMembers(v.groupId).some(function (x) { return x.id === u.id; }); }); });
        if (clash.length) return "Some of these users already belong to \u201c" + clash[0].name + "\u201d. A user can be on one time clock at a time.";
        CT.mut(function () {
          c.groupId = v.groupId;
          if (v.notify) CT.groupMembers(v.groupId).forEach(function (u) { CT.pushTo(u.id, "Time Clock", "You were added to " + c.name + ".", "assign"); });
          CT.audit("Changed time clock assignment", c.name, CT.group(v.groupId).name);
        });
        CT.toast("Assignments updated.");
        return true;
      },
    });
  }
  function duplicateClock(c) {
    var parts = [["general", "General"], ["tracking", "Time Tracking"], ["payroll", "Payroll"], ["limitations", "Limitations"], ["location", "Location tracking"], ["shiftEntries", "Shift Entries"], ["reminders", "Reminders"], ["issues", "Timesheet issues"]];
    if (CT.clocks().length >= CT.plan.limit("clocks")) { CT.upgradeModal("trackOptions"); return; }
    CT.form({
      title: "Duplicate the Time Clock",
      intro: "Choose which settings to copy. Users and timesheets are not copied.",
      fields: [{ name: "name", label: "New time clock name", required: true, value: c.name + " (copy)" }, { name: "copy", label: "Settings to copy", type: "multi", options: parts.map(function (p) { return { value: p[0], label: p[1] }; }), value: parts.map(function (p) { return p[0]; }) }, { name: "groupId", label: "Assign to", type: "select", options: CT.S().smartGroups.map(function (g) { return { value: g.id, label: g.name }; }), value: "sg_hourly" }],
      submitLabel: "Duplicate",
      onSubmit: function (v) {
        CT.mut(function (S) {
          var settings = TS.clone(c.settings);
          var fresh = TS.clone(S.clocks[0].settings);
          parts.forEach(function (p) { if (v.copy.indexOf(p[0]) === -1) settings[p[0]] = fresh[p[0]]; });
          S.clocks.push({ id: CT.nid("tc"), name: v.name, groupId: v.groupId, archived: false, createdAt: CT.today(), settings: settings });
          CT.audit("Duplicated time clock", c.name, v.name);
        });
        CT.toast("Time clock duplicated.");
        return true;
      },
    });
  }
  function archiveClock(c) {
    CT.ask({ title: "Archive " + c.name + "?", message: "Users can no longer clock in. Timesheets are kept and you can restore the clock any time.", confirmLabel: "Archive" }).then(function (yes) {
      if (yes) { CT.mut(function () { c.archived = true; CT.audit("Archived time clock", c.name, ""); }); CT.toast("Time clock archived."); }
    });
  }
  function deleteClock(c) {
    CT.form({ title: "Delete " + c.name + "?", danger: true, intro: "This permanently removes the time clock and every timesheet record in it. This cannot be undone.", fields: [{ name: "confirm", label: "Type DELETE to confirm", required: true }], submitLabel: "Delete time clock", onSubmit: function (v) {
      if (v.confirm !== "DELETE") return { confirm: "Type DELETE exactly to confirm." };
      CT.mut(function (S) {
        var ids = CT.allClockUsers(c.id).map(function (u) { return u.id; });
        S.entries = S.entries.filter(function (e) { return e.clockId !== c.id && ids.indexOf(e.userId) === -1; });
        S.clocks = S.clocks.filter(function (x) { return x !== c; });
        CT.audit("Deleted time clock", c.name, "All records removed");
      });
      CT.toast("Time clock deleted.");
      CT.go("timeclock");
      return true;
    } });
  }

  /* ---------------- Today tab ---------------- */
  var QUICK = [["late", "Running late"], ["scheduled", "Scheduled"], ["lateIn", "Late clock-ins"], ["clockedIn", "Clocked in now"], ["timeOff", "On time off"], ["total", "Total attendance"]];
  var TODAY_COLS = [["job", "Job", true], ["sched", "Scheduled shifts", true], ["in", "Clock in", true], ["out", "Clock out", true], ["hours", "Total hours", true], ["issues", "Issues", true], ["loc", "Location", false], ["device", "Device", false], ["breaks", "Break hours", false], ["layer", "Shift layer", false], ["dept", "Department", false]];
  function tv(clockId) {
    CT.V.today = CT.V.today || {};
    var s = (CT.V.today[clockId] = CT.V.today[clockId] || { date: null, quick: "", q: "", adv: [], advMode: "and", sel: {}, view: "table", cols: {}, group: "", dept: "", branch: "", mgr: "", mapAct: "all", mapJob: "", mapAll: false, mapFull: false, bc: "" });
    if (!s.date) s.date = CT.today();
    return s;
  }
  function userRow(u, date) {
    var st = C.status(u.id, date);
    var shifts = st.entries.filter(function (e) { return e.type === "shift"; });
    var first = shifts[0];
    var last = shifts[shifts.length - 1];
    var day = C.day(u.id, date);
    var iss = C.issues(u.id, date, date);
    var sched = st.sched;
    var layer = sched[0] && sched[0].layerId ? (CT.S().layers.filter(function (l) { return l.id === sched[0].layerId; })[0] || {}).name : "";
    return { u: u, st: st, first: first, last: last, day: day, issues: iss, sched: sched, layer: layer, shifts: shifts };
  }
  function matchAdv(row, f) {
    var u = row.u;
    var map = {
      name: u.name, dept: u.dept, branch: CT.branchName(u.branch), title: u.title, manager: u.managerId ? CT.userName(u.managerId) : "", status: row.st.label,
      job: row.last ? CT.jobName(row.last.jobId) : "", group: CT.S().smartGroups.filter(function (g) { return CT.inGroup(u.id, g.id); }).map(function (g) { return g.name; }).join(", "),
    };
    var v = String(map[f.field] == null ? "" : map[f.field]).toLowerCase();
    var t = String(f.value || "").toLowerCase();
    if (f.op === "is") return v === t;
    if (f.op === "isnot") return v !== t;
    return v.indexOf(t) !== -1;
  }
  function filteredRows(clock, s) {
    var date = s.date;
    var rows = C.clockPeople(clock.id, date, date).filter(function (u) { return !u.archived || C.entriesOn(u.id, date).length; }).filter(function (u) { return CT.canManage(CT.meId(), u.id); }).map(function (u) { return userRow(u, date); });
    var counts = { late: 0, scheduled: 0, lateIn: 0, clockedIn: 0, timeOff: 0, total: 0 };
    rows.forEach(function (r) {
      if (r.st.late && r.st.running_late) counts.late += 1;
      if (r.sched.length) counts.scheduled += 1;
      if (r.st.late && r.first) counts.lateIn += 1;
      if (r.st.running) counts.clockedIn += 1;
      if (r.st.timeOff) counts.timeOff += 1;
      if (r.shifts.length) counts.total += 1;
    });
    var out = rows.filter(function (r) {
      if (s.q && (r.u.name + " " + r.u.title).toLowerCase().indexOf(s.q.toLowerCase()) === -1) return false;
      if (s.group && !CT.inGroup(r.u.id, s.group)) return false;
      if (s.dept && r.u.dept !== s.dept) return false;
      if (s.branch && r.u.branch !== s.branch) return false;
      if (s.mgr && r.u.managerId !== s.mgr) return false;
      switch (s.quick) {
        case "late": if (!(r.st.late && r.st.running_late)) return false; break;
        case "scheduled": if (!r.sched.length) return false; break;
        case "lateIn": if (!(r.st.late && r.first)) return false; break;
        case "clockedIn": if (!r.st.running) return false; break;
        case "timeOff": if (!r.st.timeOff) return false; break;
        case "total": if (!r.shifts.length) return false; break;
        default:
      }
      if (s.adv.length) {
        var res = s.adv.filter(function (f) { return f.value !== ""; }).map(function (f) { return matchAdv(r, f); });
        if (res.length && (s.advMode === "or" ? !res.some(Boolean) : !res.every(Boolean))) return false;
      }
      return true;
    });
    return { rows: out, counts: counts, all: rows };
  }
  function today(clock, route) {
    var s = tv(clock.id);
    var date = s.date;
    var isToday = date === CT.today();
    var res = filteredRows(clock, s);
    var rows = res.rows;
    var cols = TODAY_COLS.filter(function (c) { return s.cols[c[0]] != null ? s.cols[c[0]] : c[2]; });
    var has = function (k) { return cols.some(function (c) { return c[0] === k; }); };
    var selCount = Object.keys(s.sel).filter(function (k) { return s.sel[k]; }).length;
    var allSel = rows.length && rows.every(function (r) { return s.sel[r.u.id]; });
    var depts = CT.S().users.map(function (u) { return u.dept; }).filter(function (d, i, a) { return d && a.indexOf(d) === i; });
    var advActive = s.adv.some(function (f) { return f.value !== ""; }) || s.group || s.dept || s.branch || s.mgr;
    var head = h`<div class="ct-toolbar"><div class="ct-datescroll"><button type="button" class="ct-ib" data-a="todayDay" data-d="-1" data-clock="${clock.id}" aria-label="Previous day">${CT.i("chevL", 16)}</button><button type="button" class="ts-btn ct-datebtn" data-a="todayPick" data-clock="${clock.id}">${CT.i("calendar", 14)} ${isToday ? "Today, " : ""}${D.fmt(date, "ddd, MMM D, YYYY")}</button><button type="button" class="ct-ib" data-a="todayDay" data-d="1" data-clock="${clock.id}" aria-label="Next day">${CT.i("chevR", 16)}</button>${isToday ? "" : W.btn("Back to today", "todayDay", { attrs: 'data-d="0" data-clock="' + clock.id + '"' })}</div>
      <button type="button" class="ts-btn ${advActive ? "is-on" : ""}" data-a="todayFilter" data-clock="${clock.id}">${CT.i("filter", 14)} Filters${advActive ? " (on)" : ""}</button>${W.search("todayQ-" + clock.id, s.q, "Search users")}
      <div class="ct-seg" role="group" aria-label="View">${[["table", "Table", "list"], ["map", "Map", "pin"], ["activity", "Activity", "history"]].map(function (v) { return h`<button type="button" class="${s.view === v[0] ? "is-on" : ""}" data-a="todayView" data-v="${v[0]}" data-clock="${clock.id}" aria-pressed="${s.view === v[0] ? "true" : "false"}">${CT.i(v[2], 14)} ${v[1]}</button>`; })}</div>
      <span class="ct-sp"></span>${W.btn("Columns", "todayCols", { icon: "columns", attrs: 'data-clock="' + clock.id + '"' })}</div>
      <div class="ct-chips" role="group" aria-label="Quick filters">${QUICK.map(function (q) { return h`<button type="button" class="ct-chip ${s.quick === q[0] ? "is-on" : ""} ct-chip-${q[0]}" data-a="todayQuick" data-q="${q[0]}" data-clock="${clock.id}" aria-pressed="${s.quick === q[0] ? "true" : "false"}">${q[1]} <b>${res.counts[q[0]]}</b></button>`; })}${s.quick ? h`<button type="button" class="ct-linkbtn" data-a="todayQuick" data-q="" data-clock="${clock.id}">Clear</button>` : ""}</div>`;
    var banner = selCount ? h`<div class="ct-actionbar" role="region" aria-label="Bulk actions"><strong>${selCount} user${selCount > 1 ? "s" : ""} selected</strong>${W.btn("Add a missed shift", "todayMissed", { attrs: 'data-clock="' + clock.id + '"' })}${W.btn("Send chat message", "todayChat", { attrs: 'data-clock="' + clock.id + '"', icon: "message" })}${W.btn("Create team chat", "todayTeam", { attrs: 'data-clock="' + clock.id + '"', icon: "users" })}${!allSel || rows.length < res.all.length ? "" : ""}<button type="button" class="ct-linkbtn" data-a="todaySelClear" data-clock="${clock.id}">Clear selection</button></div>` : "";
    var body;
    if (s.view === "map") body = mapView(clock, s, rows);
    else if (s.view === "activity") body = activityView(clock, s);
    else body = h`${banner}<div class="ct-tablewrap" data-scroll="todaytbl"><table class="ct-table" data-testid="today-table"><thead><tr><th class="ct-chk"><input type="checkbox" data-c="todaySelAll" data-clock="${clock.id}" ${allSel ? TS.raw("checked") : ""} aria-label="Select all users"></th><th>User</th><th>Status</th>${cols.map(function (c) { return h`<th>${c[1]}</th>`; })}</tr></thead><tbody>${rows.map(function (r) {
      var u = r.u;
      var st = r.st;
      var over = r.day.gross > CT.cfg(clock.id).general.dailyLimitH * 60 && CT.cfg(clock.id).general.dailyLimitOn;
      return h`<tr class="${s.sel[u.id] ? "is-sel" : ""}" data-testid="today-row" data-uid="${u.id}"><td class="ct-chk"><input type="checkbox" data-c="todaySel" data-uid="${u.id}" data-clock="${clock.id}" ${s.sel[u.id] ? TS.raw("checked") : ""} aria-label="Select ${u.name}"></td>
        <td><a class="ct-person-link" href="#/timeclock/${clock.id}/timesheets/${u.id}">${W.avatarName(u, u.title)}</a></td>
        <td>${CT.statusPill(st)}${r.shifts.some(function (e) { return e.end && D.date(e.end) !== D.date(e.start); }) || (st.running && D.date(st.running.start) !== date) ? h`<span class="ct-ov" title="Overnight shift">${CT.i("moon", 13)}</span>` : ""}${st.late && st.lateMin ? h`<small class="ct-late">${st.running_late ? "Late by " : "Clocked in late: "}${st.lateMin} min</small>` : ""}</td>
        ${cols.map(function (c) {
          var k = c[0];
          if (k === "job") return h`<td>${r.last ? CT.jobName(r.last.jobId, r.last.subJobId) : r.sched[0] && r.sched[0].jobId ? h`<span class="ct-muted">${CT.jobName(r.sched[0].jobId)}</span>` : h`<span class="ct-muted">\u2014</span>`}</td>`;
          if (k === "sched") return h`<td>${r.sched.length ? r.sched.map(function (x) { return h`<span class="ct-schedtag" style="--c:${x.color}">${D.fmtTime(x.start)} \u2013 ${D.fmtTime(x.end)}</span>`; }) : h`<span class="ct-muted">Not scheduled</span>`}${r.sched.length && r.day.net && !r.st.running ? (function () { var d = r.day.net - C.schedMin(u.id, date); return Math.abs(d) >= (CT.cfg(clock.id).general.svwHighlight || 15) && CT.cfg(clock.id).general.schedVsWorked ? h`<small class="ct-diff ${d > 0 ? "is-plus" : "is-minus"}">${d > 0 ? "+" : "\u2212"}${Math.abs(d)} min</small>` : ""; })() : ""}</td>`;
          if (k === "in") return h`<td>${r.first ? h`<span title="${CT.locLabel(r.first.startLoc)}">${D.fmtTime(r.first.start)}</span>` : h`<span class="ct-muted">\u2014</span>`}</td>`;
          if (k === "out") return h`<td>${r.last && r.last.end ? h`<span title="${CT.locLabel(r.last.endLoc)}">${D.fmtTime(r.last.end)}</span>${r.last.auto ? h`<span class="ct-bang" title="${CT.autoReason(r.last)}">!</span>` : ""}` : r.last ? h`<span class="ct-live">Running</span>` : h`<span class="ct-muted">\u2014</span>`}</td>`;
          if (k === "hours") return h`<td class="ct-num ${over ? "ct-red" : ""}">${r.day.net || st.running ? (st.running ? h`<span data-live-since="${r.first ? r.first.start : CT.now()}" data-live-format="hm"></span>` : CT.hrs(r.day.net)) : h`<span class="ct-muted">0:00</span>`}</td>`;
          if (k === "issues") return h`<td>${r.issues.length ? h`<a class="ct-issue-ic" href="#/timeclock/${clock.id}/timesheets/${u.id}?issues=1" title="${r.issues.length} issue${r.issues.length > 1 ? "s" : ""}">${CT.i("alertCircle", 15)} ${r.issues.length}</a>` : ""}</td>`;
          if (k === "loc") return h`<td>${r.last ? CT.locLabel(r.last.lastLoc || r.last.endLoc || r.last.startLoc) : ""}</td>`;
          if (k === "device") return h`<td>${r.first ? CT.deviceLabel(r.first.dev) : ""}</td>`;
          if (k === "breaks") return h`<td class="ct-num">${CT.hrs(r.day.unpaidBreakMin + r.day.paidBreakMin + r.day.autoBreakMin)}</td>`;
          if (k === "layer") return h`<td>${r.layer || ""}</td>`;
          if (k === "dept") return h`<td>${u.dept}</td>`;
          return h`<td></td>`;
        })}</tr>`;
    })}${rows.length ? "" : h`<tr><td colspan="${cols.length + 3}">${CT.empty("users", "No users match", "Change the date, quick filter or search to see more people.")}</td></tr>`}</tbody></table></div>`;
    return h`<div class="ct-pad">${head}${body}</div>`;
  }
  CT.on("todayDay", function (el) {
    var s = tv(el.getAttribute("data-clock"));
    var d = +el.getAttribute("data-d");
    s.date = d === 0 ? CT.today() : D.addDays(s.date, d);
    s.sel = {};
    CT.scheduleRender();
  });
  CT.on("todayPick", function (el) {
    var s = tv(el.getAttribute("data-clock"));
    TS.ui.datePicker(el, { value: s.date, max: D.addDays(CT.today(), 0), onPick: function (d) { s.date = d; s.sel = {}; CT.scheduleRender(); } });
  });
  CT.onInput("todayQ", function () {});
  document.addEventListener("input", function (e) {
    var el = e.target;
    if (el && el.getAttribute && /^todayQ-/.test(el.getAttribute("data-fk") || "")) {
      tv(el.getAttribute("data-fk").slice(7)).q = el.value;
      CT.scheduleRender();
    }
  });
  CT.on("todayQuick", function (el) { var s = tv(el.getAttribute("data-clock")); var q = el.getAttribute("data-q"); s.quick = s.quick === q ? "" : q; CT.scheduleRender(); });
  CT.on("todayView", function (el) { tv(el.getAttribute("data-clock")).view = el.getAttribute("data-v"); CT.scheduleRender(); });
  CT.onChange("todaySelAll", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tv(clock.id);
    filteredRows(clock, s).rows.forEach(function (r) { s.sel[r.u.id] = el.checked; });
    CT.scheduleRender();
  });
  CT.onChange("todaySel", function (el) { tv(el.getAttribute("data-clock")).sel[el.getAttribute("data-uid")] = el.checked; CT.scheduleRender(); });
  CT.on("todaySelClear", function (el) { tv(el.getAttribute("data-clock")).sel = {}; CT.scheduleRender(); });
  CT.on("todayCols", function (el) {
    var s = tv(el.getAttribute("data-clock"));
    var items = TODAY_COLS.map(function (c) { return { id: c[0], label: c[1], sub: c[0] === "layer" ? "From Job Schedulers" : "" }; });
    var sel = TODAY_COLS.filter(function (c) { return s.cols[c[0]] != null ? s.cols[c[0]] : c[2]; }).map(function (c) { return c[0]; });
    TS.ui.picker(el, { items: items, selected: sel, multi: true, search: false, onChange: function (ids) { TODAY_COLS.forEach(function (c) { s.cols[c[0]] = ids.indexOf(c[0]) !== -1; }); CT.scheduleRender(); }, width: 240 });
  });
  CT.on("todayFilter", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var s = tv(clock.id);
    var depts = CT.S().users.map(function (u) { return u.dept; }).filter(function (d, i, a) { return d && a.indexOf(d) === i; });
    var mgrs = CT.S().users.filter(function (u) { return CT.S().users.some(function (x) { return x.managerId === u.id; }); });
    var fields = [["name", "Name"], ["dept", "Department"], ["branch", "Location"], ["title", "Position"], ["manager", "Direct manager"], ["status", "Status"], ["job", "Job"], ["group", "Smart Group"]];
    var mode = s.advMode;
    var adv = TS.clone(s.adv);
    var tab = adv.length ? "adv" : "quick";
    var body = document.createElement("div");
    function draw() {
      body.innerHTML = h`<div class="ts-tabs"><button type="button" class="ts-tab ${tab === "quick" ? "is-active" : ""}" data-t="quick">Quick Filters</button><button type="button" class="ts-tab ${tab === "adv" ? "is-active" : ""}" data-t="adv">Advanced Filters</button></div>
        ${tab === "quick" ? h`<div class="ct-form-grid"><div class="ts-field"><label class="ts-label" for="qf_g">Smart Group</label><select class="ts-select" id="qf_g" name="group"><option value="">All</option>${TS.ui.options(CT.S().smartGroups.map(function (g) { return { value: g.id, label: g.name }; }), s.group)}</select></div>
        <div class="ts-field"><label class="ts-label" for="qf_d">Department</label><select class="ts-select" id="qf_d" name="dept"><option value="">All</option>${TS.ui.options(depts, s.dept)}</select></div>
        <div class="ts-field"><label class="ts-label" for="qf_b">Location</label><select class="ts-select" id="qf_b" name="branch"><option value="">All</option>${TS.ui.options(CT.S().locations.map(function (l) { return { value: l.id, label: l.name }; }), s.branch)}</select></div>
        <div class="ts-field"><label class="ts-label" for="qf_m">Direct Manager</label><select class="ts-select" id="qf_m" name="mgr"><option value="">All</option>${TS.ui.options(mgrs.map(function (u) { return { value: u.id, label: u.name }; }), s.mgr)}</select></div></div>`
        : h`<div class="ct-advrows">${adv.map(function (f, i) { return h`<div class="ct-advrow"><span class="ct-advj">${i === 0 ? "Where" : mode === "or" ? "Or" : "And"}</span><select class="ts-select" data-adv="field" data-i="${i}" aria-label="Field">${TS.ui.options(fields.map(function (x) { return { value: x[0], label: x[1] }; }), f.field)}</select><select class="ts-select" data-adv="op" data-i="${i}" aria-label="Condition">${TS.ui.options([{ value: "is", label: "is" }, { value: "isnot", label: "is not" }, { value: "contains", label: "contains" }], f.op)}</select><input class="ts-input" data-adv="value" data-i="${i}" value="${f.value}" aria-label="Value" placeholder="Value"><button type="button" class="ct-ib" data-rm="${i}" aria-label="Remove condition">${CT.i("x", 14)}</button></div>`; })}</div>
        <div class="ct-row-gap"><button type="button" class="ts-btn" data-add="1">${CT.i("plus", 13)} Add condition</button><label class="ct-check"><input type="radio" name="mode" value="and" ${mode === "and" ? TS.raw("checked") : ""}> <span>Match all (And)</span></label><label class="ct-check"><input type="radio" name="mode" value="or" ${mode === "or" ? TS.raw("checked") : ""}> <span>Match any (Or)</span></label></div>`}`.toString();
    }
    draw();
    var hd = CT.layer({
      title: "Filters",
      size: "md",
      body: body,
      actions: [
        { label: "Reset all", id: "reset", onClick: function () { s.adv = []; s.group = s.dept = s.branch = s.mgr = ""; CT.scheduleRender(); } },
        { label: "Apply", id: "apply", primary: true, onClick: function () {
          if (tab === "quick") { s.group = body.querySelector("[name=group]").value; s.dept = body.querySelector("[name=dept]").value; s.branch = body.querySelector("[name=branch]").value; s.mgr = body.querySelector("[name=mgr]").value; s.adv = []; }
          else { s.adv = adv.filter(function (f) { return f.value !== ""; }); s.advMode = mode; s.group = s.dept = s.branch = s.mgr = ""; }
          CT.scheduleRender();
        } },
      ],
    });
    body.addEventListener("click", function (e) {
      var t = e.target.closest("[data-t]");
      if (t) { tab = t.getAttribute("data-t"); if (tab === "adv" && !adv.length) adv.push({ field: "name", op: "contains", value: "" }); draw(); return; }
      if (e.target.closest("[data-add]")) { adv.push({ field: "dept", op: "is", value: "" }); draw(); return; }
      var rm = e.target.closest("[data-rm]");
      if (rm) { adv.splice(+rm.getAttribute("data-rm"), 1); draw(); }
    });
    body.addEventListener("input", function (e) { var a = e.target.getAttribute("data-adv"); if (a) adv[+e.target.getAttribute("data-i")][a] = e.target.value; });
    body.addEventListener("change", function (e) { var a = e.target.getAttribute("data-adv"); if (a) adv[+e.target.getAttribute("data-i")][a] = e.target.value; if (e.target.name === "mode") mode = e.target.value; });
  });
  function selectedUsers(clockId) { var s = tv(clockId); return Object.keys(s.sel).filter(function (k) { return s.sel[k]; }); }
  CT.on("todayMissed", function (el) { CT.bulkAddShift(selectedUsers(el.getAttribute("data-clock")), el.getAttribute("data-clock"), tv(el.getAttribute("data-clock")).date, "shift"); });
  CT.on("todayChat", function (el) { CT.chatModal(selectedUsers(el.getAttribute("data-clock")), false); });
  CT.on("todayTeam", function (el) { CT.chatModal(selectedUsers(el.getAttribute("data-clock")), true); });
  CT.chatModal = function (uids, team) {
    if (!uids.length) { CT.err("Select at least one user."); return; }
    if (uids.length > 1 && !CT.plan.has("chatMulti")) { CT.upgradeModal("chatMulti"); return; }
    CT.form({
      title: team ? "Create team chat" : uids.length > 1 ? "Send chat message to " + uids.length + " users" : "Chat with " + CT.userName(uids[0]),
      intro: "To: " + uids.map(CT.userName).join(", "),
      fields: [].concat(team ? [{ name: "name", label: "Chat name", required: true, placeholder: "For example, Late clock-ins" }] : [], [{ name: "text", label: "Message", type: "textarea", required: true, maxlength: 500, rows: 3 }]),
      submitLabel: "Send",
      onSubmit: function (v) {
        var r = CT.act.chat(uids, v.text, v.name);
        if (!r.ok) return r.error || "Could not send.";
        CT.toast("Message sent to " + CT.plural(r.count, "user") + ".");
        return true;
      },
    });
  };

  /* bulk "Add shift" / "Add break" used by Today and Timesheets */
  CT.bulkAddShift = function (uids, clockId, date, type) {
    if (!uids.length) { CT.err("Select at least one user."); return; }
    if (uids.length > 1 && !CT.gate("bulkActions")) return;
    var cfg = CT.cfg(clockId);
    var jobs = CT.S().jobs.filter(function (j) { return !j.parentId && !j.archived && j.clockIds.indexOf(clockId) !== -1; });
    var rules = CT.S().breakRules.filter(function (r) { return r.kind === "manual"; });
    CT.form({
      title: (type === "break" ? "Add break" : "Add a missed shift") + " for " + CT.plural(uids.length, "user"),
      intro: uids.map(CT.userName).join(", "),
      fields: [
        { name: "date", label: "Date", type: "date", required: true, value: date || CT.today(), half: true },
        { name: "start", label: "Start", type: "time", required: true, value: type === "break" ? "12:00" : cfg.general.defaultStart, half: true },
        { name: "end", label: "End", type: "time", required: true, value: type === "break" ? "12:30" : cfg.general.defaultEnd, half: true },
      ].concat(type === "break" ? [{ name: "breakId", label: "Break type", type: "select", options: rules.map(function (r) { return { value: r.id, label: r.display }; }), half: true }] : [{ name: "jobId", label: "Job", type: "select", options: jobs.map(function (j) { return { value: j.id, label: j.name }; }), half: true }, { name: "subJobId", label: "Sub-job (optional)", type: "select", options: [{ value: "", label: "None" }].concat(CT.S().jobs.filter(function (j) { return j.parentId; }).map(function (j) { return { value: j.id, label: CT.job(j.parentId).name + " / " + j.name }; })), half: true }]).concat([{ name: "note", label: "Manager note", type: "textarea", rows: 2 }]),
      submitLabel: "Add",
      onSubmit: function (v) {
        var added = 0;
        var errs = [];
        uids.forEach(function (u) {
          var sub = v.subJobId && CT.job(v.subJobId) && CT.job(v.subJobId).parentId === v.jobId ? v.subJobId : null;
          var subs = C.subJobsOf(v.jobId, u);
          var r = CT.act.addEntry({ uid: u, type: type, date: v.date, start: v.start, end: v.end, jobId: v.jobId, subJobId: sub || (subs[0] && type === "shift" ? subs[0].id : null), breakId: v.breakId, note: v.note });
          if (r.ok) added += 1; else errs.push(CT.userName(u) + ": " + r.error);
        });
        if (!added) return errs[0] || "Nothing was added.";
        CT.toast(CT.plural(added, "entry", "entries") + " added." + (errs.length ? " " + errs.length + " skipped." : ""));
        if (errs.length) CT.err(errs.join(" "));
        return true;
      },
    });
  };

  /* ---------------- map ---------------- */
  var BC_COLORS = ["#2D6CF6", "#7B4DFF", "#0B8A6F", "#E07B00", "#D6336C"];
  function mapView(clock, s, rows) {
    var cfg = CT.cfg(clock.id);
    var places = TS.geo.places.filter(function (p) { return p.lat != null && p.id !== "far"; });
    var W0 = s.mapFull ? 1000 : 760;
    var H0 = s.mapFull ? 520 : 360;
    var lats = places.map(function (p) { return p.lat; });
    var lngs = places.map(function (p) { return p.lng; });
    var minLa = Math.min.apply(null, lats) - 0.01;
    var maxLa = Math.max.apply(null, lats) + 0.01;
    var minLn = Math.min.apply(null, lngs) - 0.012;
    var maxLn = Math.max.apply(null, lngs) + 0.012;
    var X = function (lng) { return ((lng - minLn) / (maxLn - minLn)) * (W0 - 60) + 30; };
    var Y = function (lat) { return H0 - 30 - ((lat - minLa) / (maxLa - minLa)) * (H0 - 60); };
    var mPerPx = ((maxLa - minLa) * 111000) / (H0 - 60);
    var bcOn = cfg.location.mode === "breadcrumbs" && CT.plan.has("breadcrumbs");
    var shown = rows.filter(function (r) { return r.shifts.length; });
    var jobsOnMap = CT.S().jobs.filter(function (j) { return !j.parentId && j.lat != null && j.clockIds.indexOf(clock.id) !== -1 && (!s.mapJob || j.id === s.mapJob); });
    var out = '<svg class="ct-map-svg" viewBox="0 0 ' + W0 + " " + H0 + '" role="img" aria-label="Map of clock-in and clock-out locations"><rect width="' + W0 + '" height="' + H0 + '" fill="#EAF2FB"/>';
    for (var i = 1; i < 8; i++) out += '<line x1="' + (i * W0) / 8 + '" y1="0" x2="' + (i * W0) / 8 + '" y2="' + H0 + '" stroke="#fff" stroke-width="' + (i % 3 === 0 ? 7 : 3) + '" opacity=".9"/>';
    for (var j = 1; j < 5; j++) out += '<line x1="0" y1="' + (j * H0) / 5 + '" x2="' + W0 + '" y2="' + (j * H0) / 5 + '" stroke="#fff" stroke-width="' + (j % 2 === 0 ? 6 : 3) + '" opacity=".9"/>';
    out += '<path d="M0 ' + H0 * 0.7 + " C " + W0 * 0.3 + " " + H0 * 0.55 + " " + W0 * 0.6 + " " + H0 * 0.9 + " " + W0 + " " + H0 * 0.6 + '" stroke="#BFD8F2" stroke-width="16" fill="none" opacity=".7"/>';
    // geofence sites
    if (CT.plan.has("geofence")) CT.S().geofences.filter(function (f) { return f.clockIds.indexOf(clock.id) !== -1; }).forEach(function (f) {
      var r = Math.max(16, f.radius / mPerPx);
      out += '<circle cx="' + X(f.lng) + '" cy="' + Y(f.lat) + '" r="' + r + '" fill="#2D6CF6" fill-opacity=".12" stroke="#2D6CF6" stroke-dasharray="5 4"><title>' + CT.esc(f.name + " geofence, " + f.radius + " m") + "</title></circle>";
    });
    // point of interest markers
    [["Coffee shop", 0.0025, -0.004], ["Gas station", -0.003, 0.006]].forEach(function (p, idx) {
      var base = places[idx];
      out += '<g transform="translate(' + (X(base.lng) + p[2] * 3000) + " " + (Y(base.lat) + p[1] * -3000) + ')"><rect x="-6" y="-6" width="12" height="12" rx="3" fill="#fff" stroke="#9AA6B5"/><circle r="2" fill="#9AA6B5"/><title>Point of interest: ' + p[0] + "</title></g>";
    });
    jobsOnMap.forEach(function (j) {
      out += '<g transform="translate(' + X(j.lng) + " " + (Y(j.lat) - 22) + ')"><path d="M0 14 L-6 3 A8 8 0 1 1 6 3Z" fill="' + CT.esc(j.color) + '"/><circle cy="-4" r="2.5" fill="#fff"/><title>' + CT.esc("Job: " + j.name) + '</title></g><text x="' + X(j.lng) + '" y="' + (Y(j.lat) + 4) + '" font-size="10" text-anchor="middle" fill="#0B3858" font-weight="600">' + CT.esc(j.name.length > 20 ? j.name.slice(0, 19) + "\u2026" : j.name) + "</text>";
    });
    var slot = {};
    var bcRows = "";
    shown.forEach(function (r, idx) {
      var e = r.last;
      var act = s.mapAct;
      var locId = act === "in" ? r.first.startLoc : act === "out" ? (r.last.end ? r.last.endLoc : null) : e.lastLoc || e.endLoc || e.startLoc;
      var p = locId ? CT.place(locId) : null;
      if (!p || p.lat == null) return;
      if (s.mapJob && e.jobId !== s.mapJob) return;
      slot[locId] = (slot[locId] || 0) + 1;
      var n = slot[locId];
      var ox = Math.cos(n * 1.9) * (12 + n * 5);
      var oy = Math.sin(n * 1.9) * (12 + n * 5);
      var bx = X(p.lng) + ox;
      var by = Y(p.lat) + oy;
      var running = !!r.st.running;
      var outside = e.leftFenceAt || e.outsideIn;
      if (bcOn && (s.mapAll || s.bc === r.u.id)) {
        var rnd = TS.rng(+r.u.id.slice(1) * 7);
        var pts = [];
        for (var k = 0; k <= 6; k++) pts.push([X(p.lng) + ox - (6 - k) * 7 + rnd.int(-4, 4), Y(p.lat) + oy + (6 - k) * 5 + rnd.int(-4, 4)]);
        out += '<polyline points="' + pts.map(function (q) { return q.join(","); }).join(" ") + '" fill="none" stroke="' + BC_COLORS[idx % 5] + '" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>';
      }
      bcRows += '<g class="ct-bub" data-a="mapBubble" data-uid="' + r.u.id + '" data-clock="' + clock.id + '" tabindex="0" role="button" aria-label="' + CT.esc(r.u.name + ", " + r.st.label) + '"><circle cx="' + bx + '" cy="' + by + '" r="15" fill="' + (outside ? "#D93025" : running ? "#0B8A6F" : "#6B7280") + '" stroke="#fff" stroke-width="2.5"/><text x="' + bx + '" y="' + (by + 4) + '" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">' + CT.esc(TS.initials(r.u.name)) + "</text><title>" + CT.esc(r.u.name + " \u00b7 " + r.st.label + (outside ? " \u00b7 outside geofence" : "") + " \u00b7 " + CT.locLabel(locId)) + "</title></g>";
    });
    out += bcRows + "</svg>";
    return h`<div class="ct-map ${s.mapFull ? "is-full" : ""}"><div class="ct-map-bar"><label>Show <select class="ts-select" data-c="mapAct" data-clock="${clock.id}" aria-label="Activity filter">${TS.ui.options([{ value: "all", label: "All activity" }, { value: "in", label: "Clock-in only" }, { value: "out", label: "Clock-out only" }], s.mapAct)}</select></label><label>Jobs <select class="ts-select" data-c="mapJob" data-clock="${clock.id}" aria-label="Job filter"><option value="">All jobs</option>${TS.ui.options(CT.S().jobs.filter(function (j) { return !j.parentId && j.clockIds.indexOf(clock.id) !== -1; }).map(function (j) { return { value: j.id, label: j.name }; }), s.mapJob)}</select></label>
      ${bcOn ? h`<label class="ct-check"><input type="checkbox" data-c="mapAll" data-clock="${clock.id}" ${s.mapAll ? TS.raw("checked") : ""}> <span>Show all breadcrumbs</span></label>` : h`<span class="ct-hint">${CT.plan.has("breadcrumbs") ? "Breadcrumbs are off. Turn them on in Settings > Location tracking." : "Breadcrumbs: Expert plan"}</span>`}<span class="ct-sp"></span>${W.btn(s.mapFull ? "Close full map" : "Full Map", "mapFull", { attrs: 'data-clock="' + clock.id + '"', icon: "maximize" })}</div>
      <div class="ct-map-body">${TS.raw(out)}<ul class="ct-map-legend"><li><span class="ct-lg" style="background:#0B8A6F"></span> Clocked in</li><li><span class="ct-lg" style="background:#6B7280"></span> Clocked out</li><li><span class="ct-lg" style="background:#D93025"></span> Outside geofence</li><li><span class="ct-lg ct-lg-fence"></span> Geofence site</li><li><span class="ct-lg ct-lg-poi"></span> Point of interest</li>${bcOn ? h`<li><span class="ct-lg ct-lg-path"></span> Breadcrumb route</li>` : ""}</ul></div>
      <p class="ct-hint">Fence circles are drawn larger than scale so they stay visible. Breadcrumbs refresh about every 5 to 10 minutes while a user is clocked in.</p>
      ${shown.length ? h`<ul class="ct-map-users">${shown.map(function (r) { return h`<li><button type="button" class="ct-linkbtn" data-a="mapBubble" data-uid="${r.u.id}" data-clock="${clock.id}">${r.u.name}</button> ${CT.statusPill(r.st)}${bcOn ? h`<button type="button" class="ct-ib" data-a="mapPath" data-uid="${r.u.id}" data-clock="${clock.id}" aria-label="Show breadcrumbs for ${r.u.name}" title="Breadcrumb route">${CT.i("route", 14)}</button>` : ""}</li>`; })}</ul>` : CT.empty("pin", "No locations to show", "Nobody has clocked in on this day.")}</div>`;
  }
  CT.onChange("mapAct", function (el) { tv(el.getAttribute("data-clock")).mapAct = el.value; CT.scheduleRender(); });
  CT.onChange("mapJob", function (el) { tv(el.getAttribute("data-clock")).mapJob = el.value; CT.scheduleRender(); });
  CT.onChange("mapAll", function (el) { tv(el.getAttribute("data-clock")).mapAll = el.checked; CT.scheduleRender(); });
  CT.on("mapFull", function (el) { var s = tv(el.getAttribute("data-clock")); s.mapFull = !s.mapFull; CT.scheduleRender(); });
  CT.on("mapPath", function (el) { var s = tv(el.getAttribute("data-clock")); s.bc = s.bc === el.getAttribute("data-uid") ? "" : el.getAttribute("data-uid"); CT.scheduleRender(); });
  CT.on("mapBubble", function (el) {
    var clock = CT.clock(el.getAttribute("data-clock"));
    var u = CT.user(el.getAttribute("data-uid"));
    var date = tv(clock.id).date;
    var r = userRow(u, date);
    var e = r.last;
    CT.info(u.name, h`<div class="ct-kvlist"><div><span>Status</span><strong>${r.st.label}</strong></div><div><span>Job</span><strong>${CT.jobName(e.jobId, e.subJobId)}</strong></div><div><span>Clock in</span><strong>${D.fmtTime(r.first.start)} \u00b7 ${CT.place(r.first.startLoc) ? CT.place(r.first.startLoc).name : "Location not available"}</strong></div><div><span>${e.end ? "Clock out" : "Last known location"}</span><strong>${e.end ? D.fmtTime(e.end) + " \u00b7 " : ""}${CT.place(e.end ? e.endLoc : e.lastLoc || e.startLoc) ? CT.place(e.end ? e.endLoc : e.lastLoc || e.startLoc).name : "Location not available"}</strong></div><div><span>Device</span><strong>${CT.deviceLabel(e.dev)}</strong></div></div><p><a class="ts-btn ts-btn-primary" href="#/timeclock/${clock.id}/timesheets/${u.id}">Open timesheet</a></p>`.toString(), "sm");
  });

  /* ---------------- activity ---------------- */
  function activityView(clock, s) {
    var date = s.date;
    var items = [];
    CT.allClockUsers(clock.id).forEach(function (u) {
      C.entriesOn(u.id, date).forEach(function (e) {
        var verb = e.type === "break" ? "started a " + (C.breakRule(e.breakId) ? C.breakRule(e.breakId).name.toLowerCase() : "") + " break" : "clocked in";
        items.push({ at: e.start, uid: u.id, text: verb + (e.type === "shift" ? " on " + CT.jobName(e.jobId, e.subJobId) : "") + " (" + CT.deviceLabel(e.dev) + ", " + CT.locLabel(e.startLoc) + ")", icon: e.type === "break" ? "coffee" : "play" });
        if (e.end) items.push({ at: e.end, uid: u.id, text: e.auto ? "was clocked out automatically. " + CT.autoReason(e) : e.type === "break" ? "ended the break" : "clocked out (" + CT.deviceLabel(e.devEnd) + ", " + CT.locLabel(e.endLoc) + ")", icon: e.auto ? "alertCircle" : "stop", warn: !!e.auto });
        if (e.modAt && D.date(e.modAt) === date) items.push({ at: e.modAt, uid: e.modBy || u.id, text: "edited " + CT.userName(u.id) + "'s entry", icon: "edit" });
      });
    });
    CT.S().audit.filter(function (a) { return D.date(a.at) === date && /approved|Locked|Unlocked|Closed|Exported|Reopened/i.test(a.action); }).forEach(function (a) { items.push({ at: a.at, uid: a.actor, text: a.action.toLowerCase() + ": " + a.target, icon: "checkCircle" }); });
    items.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return h`<div class="ct-activity">${items.length ? h`<ul class="ct-timeline">${items.map(function (i) { return h`<li class="${i.warn ? "is-warn" : ""}"><span class="ct-tl-ic">${CT.i(i.icon, 14)}</span><div><strong>${CT.userName(i.uid)}</strong> ${i.text}<small>${D.fmt(i.at, "ddd MMM D, h:mm A")}</small></div></li>`; })}</ul>` : CT.empty("history", "No activity on this day", "Clock-ins, clock-outs and approvals show up here.")}</div>`;
  }
})();
