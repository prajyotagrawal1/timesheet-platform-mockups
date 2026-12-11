/*
 * Clockify mock-up: CALENDAR page (day, work week, week, month; drag to create, move and resize blocks;
 * planned strip; connected calendars).
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var flow = CK.flow;

  var HOUR_PX = { 60: 52, 30: 84, 15: 140, 5: 300 };
  function st() {
    return CK.runtime.ui.cal || (CK.runtime.ui.cal = { zoom: 60, workingOnly: false, scroll: null });
  }
  function ctx() {
    var me = CK.me();
    var q = TS.route.parse().query;
    var uid = q.user && CK.user(q.user) && (q.user === me.id || CK.perm.visibleUserIds(me).indexOf(q.user) !== -1) ? q.user : me.id;
    var view = ["day", "workweek", "week", "month"].indexOf(q.view) !== -1 ? q.view : "week";
    var date = q.date || CK.today();
    return { me: me, uid: uid, user: CK.user(uid), view: view, date: date };
  }
  function nav(patch) {
    var q = Object.assign({}, TS.route.parse().query, patch);
    Object.keys(q).forEach(function (k) { if (!q[k]) delete q[k]; });
    TS.route.go("/calendar", q);
  }
  function rangeOf(c) {
    var ws = F.weekStart(c.uid);
    var days;
    if (c.view === "day") days = [c.date];
    else if (c.view === "month") {
      var first = D.weekStart(D.monthStart(c.date), ws);
      days = D.range(first, D.addDays(first, 41));
    } else {
      var w = D.weekStart(c.date, ws);
      days = D.range(w, D.addDays(w, 6));
      if (c.view === "workweek") days = days.filter(function (d) { return C.workingDay(c.user, d); });
    }
    if (st().workingOnly && c.view !== "day" && c.view !== "month") days = days.filter(function (d) { return C.workingDay(c.user, d); });
    return days;
  }
  function label(c, days) {
    if (c.view === "day") return D.fmt(c.date, "dddd, MMM D, YYYY");
    if (c.view === "month") return D.fmt(c.date, "MMMM YYYY");
    return F.dayShort(days[0]) + " - " + F.dayShort(days[days.length - 1]);
  }
  function tint(color) {
    return /^#[0-9a-f]{6}$/i.test(color || "") ? color + "29" : "rgba(3,169,244,0.16)";
  }

  /** Simulated read-only events from a connected Google or Outlook calendar. */
  function calEvents(uid, date) {
    var u = CK.user(uid);
    var out = [];
    var dow = D.dow(date);
    var g = [null, [["09:30", "10:00", "Team stand-up"], ["14:00", "15:00", "Sprint planning"]], [["10:00", "11:00", "Client sync"]], [["13:00", "13:30", "1:1 with manager"]], [["11:00", "12:00", "Design review"]], [["15:00", "16:00", "Friday demo"]]];
    var o = [null, [["16:00", "16:30", "Backlog grooming"]], [["14:00", "15:00", "Vendor call"]], [["09:00", "09:45", "Planning sync"]], [["15:30", "16:00", "Retro"]], [["10:00", "10:30", "Weekly wrap"]]];
    if (u && u.calendars && u.calendars.google && g[dow]) g[dow].forEach(function (x) { out.push({ src: "Google Calendar", s: x[0], e: x[1], title: x[2] }); });
    if (u && u.calendars && u.calendars.outlook && o[dow]) o[dow].forEach(function (x) { out.push({ src: "Outlook", s: x[0], e: x[1], title: x[2] }); });
    return out;
  }

  /** Entries clipped to one day as segments. */
  function segments(uid, date) {
    var start = date + "T00:00";
    var end = D.addDays(date, 1) + "T00:00";
    var now = CK.now();
    var segs = [];
    CK.S().entries.forEach(function (e) {
      if (e.userId !== uid) return;
      var en = e.end || now;
      if (e.start >= end || en <= start) return;
      var sMin = e.start < start ? 0 : D.hm(D.time(e.start));
      var eMin = en >= end ? 1440 : Math.max(sMin + 1, D.hm(D.time(en)));
      segs.push({ e: e, s: sMin, en: eMin, cont: e.start < start, running: !e.end });
    });
    segs.sort(function (a, b) { return a.s - b.s || b.en - a.en; });
    var cols = [];
    var cluster = [];
    var clusterEnd = -1;
    function flush() {
      cluster.forEach(function (x) { x.n = cols.length; });
      cluster = [];
      cols = [];
      clusterEnd = -1;
    }
    segs.forEach(function (sg) {
      if (sg.s >= clusterEnd && cluster.length) flush();
      var ci = 0;
      while (cols[ci] != null && cols[ci] > sg.s) ci += 1;
      cols[ci] = sg.en;
      sg.col = ci;
      cluster.push(sg);
      clusterEnd = Math.max(clusterEnd, sg.en);
    });
    flush();
    return segs;
  }

  function planned(c, d) {
    var out = [];
    var hol = C.holidayOn(c.uid, d);
    if (hol) out.push(h`<div class="ck-plan ck-plan-hol" title="${hol.name}">${CK.icon("flag", 11)} ${hol.name}</div>`);
    C.timeOffOn(c.uid, d).forEach(function (r) {
      var pol = CK.policy(r.policyId);
      out.push(h`<div class="ck-plan ck-plan-off" title="${r.type}">${CK.icon("timeoff", 11)} ${pol ? pol.name : r.type}${r.halfDay ? " (half day)" : ""}</div>`);
    });
    C.assignmentsOn(c.uid, d, c.me).forEach(function (a) {
      var p = CK.proj(a.projectId);
      out.push(h`<div class="ck-plan ck-plan-as" style="border-left-color:${p ? p.color : "#999"}" title="Scheduled ${a.hoursPerDay}h">${p ? p.name : "Project"} - ${a.hoursPerDay}h${a.published ? "" : " (unpublished)"}</div>`);
    });
    return out;
  }

  function blockHtml(sg, hpx, canEdit) {
    var e = sg.e;
    var p = e.projectId ? CK.proj(e.projectId) : null;
    var col = p ? p.color : "#99a9b3";
    var top = (sg.s / 60) * hpx;
    var ht = Math.max(((sg.en - sg.s) / 60) * hpx, 14);
    var w = 100 / (sg.n || 1);
    var dur = F.dur(C.sec(e));
    var tall = ht > 40;
    var isBreak = e.type === "BREAK";
    var ap = C.entryApproval(e);
    return h`<div class="ck-blk ${isBreak ? "is-break" : ""} ${sg.running ? "is-running" : ""} ${canEdit && !sg.running && !sg.cont ? "" : "is-fixed"}" data-id="${e.id}" data-s="${sg.s}" data-e="${sg.en}" data-cont="${sg.cont ? 1 : 0}" tabindex="0" role="button" aria-label="${e.note || "Time entry"} ${F.timeRange(e)}" style="top:${top}px;height:${ht}px;left:${sg.col * w}%;width:${w}%;background:${tint(col)};border-left-color:${col}">
      <div class="ck-blk-t">${isBreak ? "Break" : e.note || (p ? p.name : "(no description)")}${ap === "approved" ? h` <span class="ck-ap-ok">${CK.icon("check", 11)}</span>` : ""}</div>
      ${tall ? h`<div class="ck-blk-s" style="color:${col}">${p ? p.name : ""}${e.taskId && CK.task(e.taskId) ? ": " + CK.task(e.taskId).name : ""}</div>` : ""}
      ${ht > 28 ? h`<div class="ck-blk-d">${F.timeRange(e)} - ${sg.running ? h`<span data-ck-live="${e.start}">${dur}</span>` : dur}</div>` : ""}
      <button class="ck-blk-m" data-act="cal-menu" data-id="${e.id}" aria-label="Entry actions" aria-haspopup="menu">${CK.icon("dots", 13)}</button>
      ${isBreak ? "" : h`<button class="ck-blk-p" data-act="row-continue" data-id="${e.id}" aria-label="Continue this entry" title="Continue">${CK.icon("play", 12)}</button>`}
      ${canEdit && !sg.running && !sg.cont ? h`<div class="ck-blk-rs ck-blk-rs-t" data-rs="start"></div><div class="ck-blk-rs ck-blk-rs-b" data-rs="end"></div>` : ""}</div>`;
  }

  CK.views.calendar = {
    render: function () {
      var c = ctx();
      var s = st();
      var days = rangeOf(c);
      var hpx = HOUR_PX[s.zoom] || 52;
      var canTeam = CK.plan.has("addTimeForOthers") && CK.perm.visibleUserIds(c.me).filter(function (id) { return id !== c.me.id; }).length > 0;
      var toolbar = h`<div class="ck-caltool">
        <button class="ck-btn" data-act="cal-today">TODAY</button>
        <div class="ck-range"><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="cal-step" data-dir="-1" aria-label="Previous">${CK.icon("chevL", 14)}</button><button class="ck-btn ck-rangebtn" data-act="cal-pick" aria-haspopup="dialog">${CK.icon("calendar", 15)} ${label(c, days)}</button><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="cal-step" data-dir="1" aria-label="Next">${CK.icon("chevR", 14)}</button></div>
        ${c.uid !== c.me.id ? h`<span class="ck-badge ck-badge-blue">${c.user.name}</span>` : ""}
        <div class="ck-grow"></div>
        ${c.view === "month" ? "" : h`<label class="ck-label-inline">Zoom <select class="ck-input ck-sm" data-chg="cal-zoom" aria-label="Zoom">${TS.ui.options([{ value: 60, label: "60 min" }, { value: 30, label: "30 min" }, { value: 15, label: "15 min" }, { value: 5, label: "5 min" }], s.zoom)}</select></label>`}
        <div class="ck-seg" role="tablist" aria-label="Calendar view">${[["day", "Day"], ["workweek", "Work week"], ["week", "Week"], ["month", "Month"]].map(function (v) { return h`<button class="ck-seg-b ${c.view === v[0] ? "is-on" : ""}" role="tab" aria-selected="${c.view === v[0]}" data-act="cal-view" data-view="${v[0]}">${v[1]}</button>`; })}</div>
        <button class="ck-btn ck-btn-icon" data-act="cal-gear" aria-label="Calendar settings" aria-haspopup="menu">${CK.icon("settings", 18)}</button></div>`;
      void canTeam;
      if (c.view === "month") return h`<div class="ck-cal">${toolbar}${monthHtml(c, days)}</div>`;
      var showPlanned = CK.plan.has("assignments") || CK.plan.has("timeoff");
      var head = days.map(function (d) {
        var tot = TS.sum(CK.S().entries.filter(function (e) { return e.userId === c.uid && e.end && D.date(e.start) === d && e.type !== "BREAK"; }), function (e) { return C.sec(e); });
        return h`<div class="ck-calhead ${d === CK.today() ? "is-today" : ""} ${D.isWeekend(d) ? "is-wkend" : ""}"><div class="ck-calhead-d">${D.fmt(d, "ddd")} <strong>${D.fmt(d, "D")}</strong></div><div class="ck-calhead-t">${F.durHM(tot)}</div></div>`;
      });
      var plannedRow = showPlanned ? h`<div class="ck-calplanned"><div class="ck-calgutter ck-calgutter-l">Planned</div>${days.map(function (d) { return h`<div class="ck-calplan-c ${D.isWeekend(d) ? "is-wkend" : ""}">${planned(c, d)}</div>`; })}</div>` : "";
      var gut = [];
      for (var i = 0; i < 24; i++) gut.push(h`<div class="ck-hour" style="height:${hpx}px"><span>${i === 0 ? "" : F.time(CK.pad(i) + ":00")}</span></div>`);
      var cols = days.map(function (d) {
        var segs = segments(c.uid, d);
        var edState = C.dateEditState(c.uid, d, c.me);
        var evs = calEvents(c.uid, d);
        var canEdit = edState.ok && !(CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer"));
        return h`<div class="ck-daycol ${D.isWeekend(d) ? "is-wkend" : ""} ${d === CK.today() ? "is-today" : ""} ${edState.ok ? "" : "is-locked"}" data-date="${d}" data-lock="${edState.ok ? "" : edState.reason}" style="height:${24 * hpx}px">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map(function (i2) { return h`<div class="ck-hline" style="top:${i2 * hpx}px"></div>`; })}${evs.map(function (ev, idx) { var sm = D.hm(ev.s); var em = D.hm(ev.e); return h`<div class="ck-calev" style="top:${(sm / 60) * hpx}px;height:${Math.max(((em - sm) / 60) * hpx, 16)}px" title="${ev.src}: ${ev.title}"><span>${ev.title}</span><button class="ck-calev-b" data-act="cal-ev-copy" data-date="${d}" data-s="${ev.s}" data-e="${ev.e}" data-t="${ev.title}" aria-label="Copy as time entry" title="Copy as time entry">${CK.icon("copy", 12)}</button><button class="ck-calev-b" data-act="cal-ev-play" data-t="${ev.title}" aria-label="Start timer" title="Start a timer">${CK.icon("play", 11)}</button></div>`; })}${segs.map(function (sg) { return blockHtml(sg, hpx, canEdit); })}${d === CK.today() ? h`<div class="ck-nowline" style="top:${(D.hm(D.time(CK.now())) / 60) * hpx}px"></div>` : ""}</div>`;
      });
      return h`<div class="ck-cal">${toolbar}<div class="ck-calwrap" style="--ck-cols:${days.length}">
        <div class="ck-calheadrow"><div class="ck-calgutter"></div>${head}</div>${plannedRow}
        <div class="ck-calbody" data-hpx="${hpx}" data-zoom="${s.zoom}"><div class="ck-calgrid"><div class="ck-calgutter">${gut}</div>${cols}</div></div></div></div>`;
    },
    mount: function (root) {
      var c = ctx();
      if (c.view === "month") return;
      var body = root.querySelector(".ck-calbody");
      if (!body) return;
      var s = st();
      var hpx = HOUR_PX[s.zoom] || 52;
      if (s.scroll == null) {
        var segs = [];
        rangeOf(c).forEach(function (d) { segs = segs.concat(segments(c.uid, d)); });
        var first = segs.length ? Math.min.apply(null, segs.map(function (x) { return x.s; })) : 8 * 60;
        s.scroll = Math.max(0, (first / 60 - 1) * hpx);
      }
      body.scrollTop = s.scroll;
      body.addEventListener("scroll", function () { s.scroll = body.scrollTop; });
      wireDrag(root, body, hpx, c);
    },
  };

  function monthHtml(c, days) {
    var month = D.fmt(c.date, "YYYY-MM");
    var cells = days.map(function (d) {
      var ents = CK.S().entries.filter(function (e) { return e.userId === c.uid && e.end && D.date(e.start) === d && e.type !== "BREAK"; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
      var tot = TS.sum(ents, function (e) { return C.sec(e); });
      var out = D.fmt(d, "YYYY-MM") !== month;
      return h`<div class="ck-mcell ${out ? "is-out" : ""} ${d === CK.today() ? "is-today" : ""} ${D.isWeekend(d) ? "is-wkend" : ""}" data-act="cal-day" data-date="${d}" role="button" tabindex="0" aria-label="${F.dayShort(d)}, ${F.durHM(tot)} tracked"><div class="ck-mcell-h"><span>${D.fmt(d, "D")}</span><span class="ck-muted">${tot ? F.durHM(tot) : ""}</span></div>${ents.slice(0, 3).map(function (e) { var p = e.projectId ? CK.proj(e.projectId) : null; return h`<div class="ck-mchip" style="background:${tint(p ? p.color : "")};border-left-color:${p ? p.color : "#99a9b3"}">${e.note || (p ? p.name : "(no description)")}</div>`; })}${ents.length > 3 ? h`<div class="ck-muted ck-small">+${ents.length - 3} more</div>` : ""}</div>`;
    });
    var ws = F.weekStart(c.uid);
    var heads = D.range(D.weekStart(c.date, ws), D.addDays(D.weekStart(c.date, ws), 6)).map(function (d) { return h`<div class="ck-mhead">${D.fmt(d, "ddd")}</div>`; });
    return h`<div class="ck-month"><div class="ck-mgrid">${heads}${cells}</div></div>`;
  }

  /* ---------------- drag interactions ---------------- */
  function wireDrag(root, body, hpx, c) {
    var zoom = st().zoom;
    function snap(m) { return Math.round(m / zoom) * zoom; }
    function hm(min) { min = Math.max(0, Math.min(1439, min)); return D.fromMin(min); }
    var drag = null;
    function colAt(x) {
      var list = root.querySelectorAll(".ck-daycol");
      for (var i = 0; i < list.length; i++) {
        var r = list[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right) return list[i];
      }
      return null;
    }
    body.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      if (e.target.closest("[data-act]")) return;
      var col = e.target.closest(".ck-daycol");
      if (!col) return;
      var blk = e.target.closest(".ck-blk");
      var rect = col.getBoundingClientRect();
      var y0 = e.clientY - rect.top;
      if (blk) {
        var rs = e.target.closest("[data-rs]");
        drag = { kind: rs ? "resize-" + rs.getAttribute("data-rs") : "move", blk: blk, id: blk.getAttribute("data-id"), x0: e.clientX, y0: e.clientY, s: +blk.getAttribute("data-s"), en: +blk.getAttribute("data-e"), col: col, moved: false, fixed: blk.classList.contains("is-fixed") };
        if (drag.fixed) drag.kind = "click";
      } else {
        if (col.getAttribute("data-lock")) { U.error(col.getAttribute("data-lock")); return; }
        if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer")) { U.error("Force timer is on: manual time entries are disabled."); return; }
        var m0 = snap((y0 / hpx) * 60);
        drag = { kind: "create", col: col, y0: e.clientY, startMin: m0, curMin: m0 + zoom, moved: false };
        var g = document.createElement("div");
        g.className = "ck-ghost";
        col.appendChild(g);
        drag.ghost = g;
        paintGhost();
      }
      e.preventDefault();
    });
    function paintGhost() {
      var a = Math.min(drag.startMin, drag.curMin);
      var b = Math.max(drag.startMin, drag.curMin);
      if (b - a < zoom) b = a + zoom;
      drag.a = a; drag.b = b;
      drag.ghost.style.top = (a / 60) * hpx + "px";
      drag.ghost.style.height = ((b - a) / 60) * hpx + "px";
      drag.ghost.textContent = F.time(hm(a)) + " - " + F.time(hm(Math.min(b, 1439))) + " (" + F.durHM((b - a) * 60) + ")";
    }
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    function onMove(e) {
      if (!drag) return;
      var dy = e.clientY - drag.y0;
      if (Math.abs(dy) > 3 || (drag.x0 != null && Math.abs(e.clientX - drag.x0) > 3)) drag.moved = true;
      if (drag.kind === "create") {
        var rect = drag.col.getBoundingClientRect();
        drag.curMin = snap(((e.clientY - rect.top) / hpx) * 60);
        paintGhost();
      } else if (drag.kind === "move" && drag.moved) {
        var dm = snap((dy / hpx) * 60);
        var ns = Math.max(0, Math.min(1440 - (drag.en - drag.s), drag.s + dm));
        drag.newS = ns;
        drag.blk.style.top = (ns / 60) * hpx + "px";
        drag.blk.classList.add("is-dragging");
        var tc = colAt(e.clientX);
        drag.target = tc || drag.col;
        if (tc && tc !== drag.col) { tc.appendChild(drag.blk); drag.y0 = e.clientY; drag.s = ns; drag.col = tc; drag.newS = ns; }
      } else if (drag.kind === "resize-end" && drag.moved) {
        var ne = Math.max(drag.s + zoom, Math.min(1440, snap(drag.en + (dy / hpx) * 60)));
        drag.newE = ne;
        drag.blk.style.height = ((ne - drag.s) / 60) * hpx + "px";
      } else if (drag.kind === "resize-start" && drag.moved) {
        var nst = Math.max(0, Math.min(drag.en - zoom, snap(drag.s + (dy / hpx) * 60)));
        drag.newS = nst;
        drag.blk.style.top = (nst / 60) * hpx + "px";
        drag.blk.style.height = ((drag.en - nst) / 60) * hpx + "px";
      }
    }
    function onUp() {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!document.body.contains(root)) return;
      var date = d.col.getAttribute("data-date");
      if (d.kind === "create") {
        d.ghost.remove();
        var endMin = Math.min(d.b, 1439);
        var a = d.a;
        if (!d.moved) endMin = Math.min(a + Math.max(zoom, 30), 1439);
        U.entryModal({ date: date, start: hm(a), end: hm(endMin), userId: c.uid, title: "Add time entry", via: "calendar", onDone: function () { CK.refresh(); } });
        return;
      }
      var e = CK.entry(d.id);
      if (!e) return;
      if (!d.moved || d.kind === "click") {
        U.entryModal({ entry: e });
        return;
      }
      var patch;
      if (d.kind === "move") {
        var startMin = d.newS != null ? d.newS : d.s;
        var dur = d.en - d.s;
        var s0 = date + "T" + hm(startMin);
        patch = { start: s0, end: D.addMin(s0, Math.round(C.sec(e) / 60) || dur) };
      } else if (d.kind === "resize-end") {
        patch = { end: D.date(e.start) + "T" + hm(d.newE >= 1440 ? 1439 : d.newE) };
      } else {
        patch = { start: D.date(e.start) + "T" + hm(d.newS) };
      }
      var r = A.updateEntry(CK.me(), d.id, patch);
      if (!r.ok) U.error(r.error);
      CK.refresh();
    }
    root.addEventListener("keydown", function (ev) {
      var b = ev.target.closest && ev.target.closest(".ck-blk");
      if (b && (ev.key === "Enter" || ev.key === " ") && ev.target === b) {
        ev.preventDefault();
        var en = CK.entry(b.getAttribute("data-id"));
        if (en) U.entryModal({ entry: en });
      }
    });
    // pointer listeners on document are removed when the view is replaced
    var obs = new MutationObserver(function () {
      if (!document.body.contains(body)) {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        obs.disconnect();
      }
    });
    obs.observe(document.getElementById("app"), { childList: true, subtree: true });
  }

  /* ---------------- actions ---------------- */
  CK.act["cal-today"] = function () { nav({ date: "" }); };
  CK.act["cal-step"] = function (el) {
    var c = ctx();
    var dir = +el.getAttribute("data-dir");
    var d;
    if (c.view === "day") d = D.addDays(c.date, dir);
    else if (c.view === "month") d = D.addMonths(D.monthStart(c.date), dir);
    else d = D.addDays(c.date, 7 * dir);
    nav({ date: d });
  };
  CK.act["cal-pick"] = function (el) {
    var c = ctx();
    U.pickDate(el, c.date, function (d) { nav({ date: d }); });
  };
  CK.act["cal-view"] = function (el) { nav({ view: el.getAttribute("data-view") === "week" ? "" : el.getAttribute("data-view") }); };
  CK.chg["cal-zoom"] = function (el) {
    st().zoom = +el.value;
    st().scroll = null;
    CK.refresh();
  };
  CK.act["cal-day"] = function (el) { nav({ view: "day", date: el.getAttribute("data-date") }); };
  CK.act["cal-gear"] = function (el) {
    var c = ctx();
    var s = st();
    var me = c.me;
    var items = [
      { label: "Show working days only", checked: s.workingOnly, onClick: function () { s.workingOnly = !s.workingOnly; CK.refresh(); } },
    ];
    if (CK.plan.has("addTimeForOthers") && CK.perm.visibleUserIds(me).length > 1) {
      items.push({ divider: true }, { header: "Teammates" }, { label: "My calendar", checked: c.uid === me.id, onClick: function () { nav({ user: "" }); } });
      CK.perm.visibleUserIds(me).filter(function (id) { var u = CK.user(id); return id !== me.id && u && u.status === "ACTIVE"; }).forEach(function (id) {
        items.push({ label: CK.userName(id), checked: id === c.uid, onClick: function () { nav({ user: id }); } });
      });
    }
    items.push({ divider: true }, { header: "Connected calendars" });
    [["google", "Google Calendar"], ["outlook", "Outlook Calendar"]].forEach(function (k) {
      var on = me.calendars && me.calendars[k[0]];
      items.push({ label: (on ? "Disconnect " : "Connect ") + k[1], onClick: function () { toggleCal(k[0], k[1], on); } });
    });
    TS.ui.menu(el, items, { align: "right" });
  };
  function toggleCal(key, name, on) {
    var me = CK.me();
    if (on) {
      CK.commit(function () { me.calendars[key] = false; });
      return U.toast(name + " disconnected");
    }
    U.modal({
      title: "Connect " + name, size: "sm",
      body: h`<p>Clockify wants to <strong>read</strong> your ${name} events to show them beside your time entries. Events stay private to you, never include all-day events, and are never changed.</p>`,
      actions: [{ label: "CANCEL" }, { label: "ALLOW", primary: true, id: "cal-allow", onClick: function () { CK.commit(function () { me.calendars[key] = true; }); U.toast(name + " connected. Events appear as dashed blocks."); } }],
    });
  }
  CK.act["cal-ev-copy"] = function (el) {
    var c = ctx();
    U.entryModal({ date: el.getAttribute("data-date"), start: el.getAttribute("data-s"), end: el.getAttribute("data-e"), note: el.getAttribute("data-t"), userId: c.uid, title: "Copy as time entry", via: "calendar" });
  };
  CK.act["cal-ev-play"] = function (el) {
    var r = A.startTimer(CK.me().id, { note: el.getAttribute("data-t") }, "timer");
    if (U.check(r, "Timer started")) CK.refresh();
  };
  CK.act["cal-menu"] = function (el, ev) {
    ev.stopPropagation();
    var e = CK.entry(el.getAttribute("data-id"));
    var set = CK.S().ws.settings.timeTracking;
    var force = set.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(CK.me());
    TS.ui.menu(el, [
      { label: "Edit", onClick: function () { U.entryModal({ entry: e }); } },
      { label: "Split", disabled: force || !set.split, onClick: function () { flow.splitModal(e.id); } },
      { label: "Duplicate", disabled: force, onClick: function () { var r = A.duplicateEntry(CK.me(), e.id); if (U.check(r, "Entry duplicated")) CK.refresh(); } },
      { label: "Add as favorite", onClick: function () { flow.favoriteModal(e); } },
      { divider: true },
      { label: "Delete", danger: true, onClick: function () { flow.deleteEntry(e.id); } },
    ], { align: "right" });
  };
})();
