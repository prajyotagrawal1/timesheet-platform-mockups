/*
 * Clockify mock-up: TIME TRACKER page (timer bar, manual and break modes, day-grouped list, bulk edit,
 * favorites, shortcuts, banners) plus flows reused by the timesheet, calendar and reports.
 */
(function () {
  "use strict";
  var D = TS.d;
  var U = CK.ui;
  var F = CK.fmt;
  var C = CK.calc;
  var A = CK.api;
  var h = CK.h;
  var flow = (CK.flow = CK.flow || {});

  /* ---------------- shared helpers ---------------- */
  /** Which fields are required for this workspace/plan (drives red asterisks). */
  CK.reqFlags = function () {
    var s = CK.S().ws.settings;
    if (!CK.plan.has("requiredFields")) return { project: s.timesheet.enabled, task: false, tag: false, description: false };
    return { project: !!(s.required.project || s.timesheet.enabled), task: !!s.required.task, tag: !!s.required.tag, description: !!s.required.description };
  };
  function draft() {
    var me = CK.me();
    var all = CK.runtime.draft;
    var k = "tracker-" + me.id;
    if (!all[k]) {
      all[k] = { mode: me.prefs.trackerMode || "timer", note: "", projectId: "", taskId: "", tags: [], billable: null, manual: { date: "", start: "", end: "", dur: "" }, shown: 50, bulk: {}, sel: {}, open: {}, flag: false };
    }
    return all[k];
  }
  CK.trackerDraft = draft;
  function billableOf(d) {
    return d.billable == null ? A.defaultBillable(d.projectId) : d.billable;
  }
  function weekStartOf(date, userId) {
    return D.weekStart(date, F.weekStart(userId));
  }
  function blockedByModal() {
    return !!document.querySelector("#ts-modals .ts-backdrop");
  }

  /* ---------------- flows reused elsewhere ---------------- */
  flow.deleteEntry = function (id, then) {
    U.confirmDelete("Are you sure you want to delete entry?", "Delete entry").then(function (yes) {
      if (!yes) return;
      var r = A.deleteEntry(CK.me(), id);
      if (!U.check(r)) return;
      U.toast("Entry deleted", { undo: function () { A.restoreEntries(r.data); CK.refresh(); } });
      if (then) then();
      CK.refresh();
    });
  };
  flow.splitModal = function (id) {
    var e = CK.entry(id);
    if (!e) return;
    if (!CK.plan.has("split")) return CK.plan.upsell("split");
    if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer")) return U.error("Force timer is on: entries cannot be split.");
    var st = C.editState(e, CK.me());
    if (!st.ok) return U.error(st.reason);
    if (!e.end) return U.error("Stop the timer before splitting the entry.");
    if (C.sec(e) < 120) return U.error("Entries shorter than 2 minutes cannot be split.");
    var mid = D.addMin(e.start, Math.round(C.sec(e) / 120));
    function preview(hd) {
      var v = CK.parse.clock(hd.el.querySelector('[name="at"]').value);
      var out = hd.el.querySelector("[data-prev]");
      if (!v) { out.textContent = "Enter a valid time."; return; }
      var at = D.date(mid) + "T" + v;
      if (at <= e.start || at >= e.end) { out.textContent = "Choose a time between " + F.time(e.start) + " and " + F.time(e.end) + "."; return; }
      out.textContent = F.time(e.start) + " - " + F.time(at) + " (" + F.dur(D.diffSec(e.start, at)) + ") and " + F.time(at) + " - " + F.time(e.end) + " (" + F.dur(D.diffSec(at, e.end)) + ")";
    }
    U.modal({
      title: "Split time entry", size: "sm",
      body: h`<div class="ck-form"><p class="ck-muted">Split ${e.note || "this entry"} (${F.timeRange(e)}) into two entries.</p><div class="ck-field"><label class="ck-label" for="sp-at">Split at</label><input id="sp-at" class="ck-input ck-time" name="at" value="${F.time(mid)}" autofocus></div><div class="ck-hint" data-prev></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SPLIT", primary: true, id: "split-go", onClick: function (hd, v) {
        var hm = CK.parse.clock(v.at);
        if (!hm) { hd.el.querySelector("[data-err]").textContent = "Enter a valid time."; return false; }
        var r = A.splitEntry(CK.me(), id, D.date(mid) + "T" + hm);
        if (!r.ok) { hd.el.querySelector("[data-err]").textContent = r.error; return false; }
        U.toast("Entry split");
        CK.refresh();
      } }],
      onOpen: function (hd) {
        preview(hd);
        hd.el.querySelector('[name="at"]').addEventListener("input", function () { preview(hd); });
      },
    });
  };
  flow.favoriteModal = function (e) {
    var me = CK.me();
    if (!CK.plan.has("favorites") || !CK.S().ws.settings.timeTracking.favorites) return U.error("Favorites are turned off for this workspace.");
    var favs = (CK.S().favorites[me.id] = CK.S().favorites[me.id] || []);
    if (favs.length >= 5) return U.error("You can have up to 5 favorites. Remove one first.");
    U.modal({
      title: "Add as favorite", size: "sm",
      body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label" for="fv-n">Favorite name</label><input id="fv-n" class="ck-input" name="name" maxlength="40" value="${e.note || (CK.proj(e.projectId) || {}).name || "Favorite"}" autofocus></div><div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "ADD", primary: true, id: "fav-add", onClick: function (hd, v) {
        var name = String(v.name || "").trim();
        if (!name) { hd.el.querySelector("[data-err]").textContent = "Enter a name."; return false; }
        CK.commit(function (s) {
          (s.favorites[me.id] = s.favorites[me.id] || []).push({ id: CK.id("fav"), name: name, note: e.note, projectId: e.projectId, taskId: e.taskId, tags: (e.tags || []).slice(), billable: e.billable });
        });
        U.toast("Added to favorites");
      } }],
    });
  };
  /** Submit for approval with confirm; works for any user the actor may submit for. */
  flow.submit = function (userId, date, kind) {
    var per = C.periodOf(date, userId, kind);
    var req = C.requestFor(userId, date, kind);
    var label = F.date(per.start) + " - " + F.date(per.end);
    var isChange = req && req.state === "PENDING";
    var who = userId === CK.me().id ? "your" : CK.userName(userId) + "'s";
    U.confirm((isChange ? "Submit your changes to " : "Submit ") + who + " " + (kind === "EXPENSE" ? "expenses" : "time") + " for " + label + " for approval? Approved time cannot be edited until the approval is withdrawn.", isChange ? "Submit changes" : "Submit for approval", isChange ? "SUBMIT CHANGES" : "SUBMIT").then(function (yes) {
      if (!yes) return;
      var r = A.submit(CK.me(), userId, date, kind);
      if (!r.ok) {
        U.error(r.error);
        if (r.fix && r.fix.length) CK.runtime.fixIds = r.fix;
        return;
      }
      U.toast(isChange ? "Changes submitted" : "Submitted for approval");
      CK.refresh();
    });
  };
  flow.withdraw = function (reqId) {
    var r = A.withdrawPending(CK.me(), reqId);
    if (U.check(r, "Submission withdrawn")) CK.refresh();
  };

  /* ---------------- approval label for a week ---------------- */
  function weekApprovalHtml(userId, wkStart, hasTime) {
    if (!A.approvalEnabled()) return "";
    var per = C.periodOf(wkStart, userId);
    var req = C.requestFor(userId, wkStart) || C.requestFor(userId, D.addDays(wkStart, 6));
    var canSubmit = userId === CK.me().id;
    if (req && req.state === "APPROVED") return h`<span class="ck-wk-state ck-ok" title="Approved by ${CK.userName(req.updatedBy)}">${CK.icon("check", 15)} Approved</span>`;
    if (req && req.state === "PENDING") return h`<span class="ck-wk-state ck-pend">${CK.icon("check", 15)} Submitted for approval</span> ${canSubmit ? h`<button class="ck-link" data-act="wk-withdraw" data-id="${req.id}">Withdraw</button> <button class="ck-link" data-act="wk-submit" data-date="${wkStart}">Submit changes</button>` : ""}`;
    var rej = req && req.state === "REJECTED" ? h`<span class="ck-wk-state ck-danger" title="${req.note}">${CK.icon("warn", 15)} Rejected</span> ` : "";
    if (!hasTime || !canSubmit) return rej;
    var lastDay = per.end;
    void lastDay;
    return h`${rej}<button class="ck-link ck-wk-submit" data-act="wk-submit" data-date="${wkStart}">Submit for approval</button>`;
  }

  /* ---------------- rendering ---------------- */
  function bannersHtml(me) {
    var s = CK.S();
    var out = [];
    if (A.tzMismatch(me)) {
      out.push(h`<div class="ck-banner ck-banner-warn">${CK.icon("warn", 16)}<span>Your profile time zone (${me.tz || s.ws.timezone}) differs from your browser's time zone (${s.ws.browserTz}). Entries may appear at different times.</span><a class="ck-link" href="#/profile/general">Fix</a></div>`);
    }
    var run = A.running(me.id);
    if (run && D.diffSec(run.start, CK.now()) >= 8 * 3600) {
      out.push(h`<div class="ck-banner ck-banner-warn">${CK.icon("clock", 16)}<span>Your timer has been running for more than 8 hours. Stop it if you are done.</span><button class="ck-link" data-act="tr-stop">Stop timer</button></div>`);
    }
    var req = CK.reqFlags();
    if (req.project || req.task || req.tag || req.description) {
      var bad = s.entries.filter(function (e) { return e.userId === me.id && e.end && e.type === "REGULAR" && D.diffDays(D.date(e.start), CK.today()) <= 60 && C.missingRequired(e).length; });
      if (bad.length) out.push(h`<div class="ck-banner ck-banner-warn">${CK.icon("warn", 16)}<span>${CK.pluralize(bad.length, "time entry", "time entries")} ${bad.length === 1 ? "is" : "are"} missing required fields.</span><button class="ck-link" data-act="tr-fix" data-id="${bad[0].id}">Fix</button></div>`);
    }
    if (s.ws.sampleData) {
      out.push(h`<div class="ck-banner ck-banner-info">${CK.icon("info", 16)}<span>You are currently using sample data to help you explore.</span><button class="ck-btn ck-btn-primary" data-act="remove-sample">REMOVE SAMPLE DATA</button></div>`);
    }
    if (s.ws.trial && s.ws.trial.expiredNotice && !me.flags.trialNoticeSeen && CK.perm.isAdmin(me)) {
      out.push(h`<div class="ck-banner ck-banner-warn">${CK.icon("info", 16)}<span>Your trial ended and the workspace moved to the Free plan.</span><button class="ck-link" data-act="trial-notice">See what changed</button></div>`);
    }
    return out;
  }

  function timerBar(me, d, run) {
    var set = CK.S().ws.settings;
    var req = CK.reqFlags();
    var force = set.timeTracking.forceTimer && CK.plan.has("forceTimer");
    var mode = run ? (run.type === "BREAK" ? "break" : "timer") : d.mode;
    if (force && mode === "manual") mode = "timer";
    var cur = run || d;
    var proj = cur.projectId ? CK.proj(cur.projectId) : null;
    var task = cur.taskId ? CK.task(cur.taskId) : null;
    var bill = run ? run.billable : billableOf(d);
    var tags = (cur.tags || []).length;
    var projBtn = proj
      ? h`<button class="ck-btn ck-btn-ghost ck-projbtn" data-act="tr-project" style="color:${proj.color}" aria-label="Project">${U.dot(proj.color)} <span>${proj.name}${task ? ": " + task.name : ""}</span></button>`
      : h`<button class="ck-btn ck-btn-ghost ck-projbtn ck-projbtn-empty ${d.flag ? "is-missing" : ""}" data-act="tr-project" aria-label="Project">${CK.icon("plus", 14)} Project${req.project ? h`<span class="ck-req">*</span>` : ""}</button>`;
    var noteReq = req.description ? h`<span class="ck-req ck-noteasterisk" title="Description is required">*</span>` : "";
    var tagBtn = h`<button class="ck-btn ck-btn-ghost ck-btn-icon ${tags ? "on" : ""}" data-act="tr-tags" aria-label="Tags" title="Tags">${CK.icon("tag", 18)}${tags ? h`<span class="ck-count">${tags}</span>` : ""}</button>`;
    var billBtn = CK.plan.has("billable") ? h`<button class="ck-btn ck-btn-ghost ck-btn-icon ck-bill ${bill ? "on" : ""}" data-act="tr-bill" aria-pressed="${bill}" aria-label="Billable" title="${bill ? "Billable" : "Non-billable"}" ${CK.perm.can("billableStatus", me) ? "" : "disabled"}>${CK.icon("dollar", 18)}</button>` : "";
    var forceTimer = set.timeTracking.forceTimer && CK.plan.has("forceTimer");
    var modeToggle = run ? "" : h`<div class="ck-modetog" role="group" aria-label="Entry mode">
      <button class="ck-modetog-b ${mode === "timer" || mode === "break" ? "is-on" : ""}" data-act="tr-set-mode" data-mode="timer" aria-pressed="${mode !== "manual"}" title="Timer">${CK.icon("clock", 18)}</button>
      <button class="ck-modetog-b ${mode === "manual" ? "is-on" : ""}" data-act="tr-set-mode" data-mode="manual" aria-pressed="${mode === "manual"}" title="Manual" ${forceTimer ? "disabled" : ""}>${CK.icon("list", 18)}</button>
    </div>`;
    var menuBtn = h`<button class="ck-btn ck-btn-ghost ck-btn-icon ck-modemenu" data-act="tr-mode-menu" aria-label="Timer mode menu" aria-haspopup="menu">${CK.icon("dots", 18)}</button>`;
    if (mode === "manual") {
      var m = d.manual;
      var sec = m.dur ? CK.parse.duration(m.dur, F.durMode() === "decimal") : null;
      void sec;
      return h`<div class="ck-timer ck-timer-manual" role="group" aria-label="Manual time entry">
        <div class="ck-timer-note">${noteReq}<input class="ck-input ck-note" data-fk="tr-note" data-inp="tr-note" data-kd="tr-note" value="${d.note}" placeholder="What have you worked on?" aria-label="Description" maxlength="3000"></div>
        ${projBtn}${tagBtn}${billBtn}
        <div class="ck-timer-times"><input class="ck-input ck-time" data-fk="tr-mstart" data-chg="tr-m" data-k="start" value="${m.start}" placeholder="${F.time("09:00")}" aria-label="Start time"><span class="ck-dash">-</span><input class="ck-input ck-time" data-fk="tr-mend" data-chg="tr-m" data-k="end" value="${m.end}" placeholder="${F.time("10:00")}" aria-label="End time"></div>
        <button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="tr-mdate" aria-label="Date" title="${F.date(m.date || CK.today())}">${CK.icon("calendar", 18)}</button>
        <span class="ck-mdate-label">${m.date && m.date !== CK.today() ? F.date(m.date) : "Today"}</span>
        <input class="ck-input ck-dur" data-fk="tr-mdur" data-chg="tr-m" data-k="dur" value="${m.dur}" placeholder="${F.dur(0)}" aria-label="Duration">
        <button class="ck-btn ck-btn-primary ck-btn-lg ck-go" data-act="tr-add">ADD</button>${modeToggle}${menuBtn}</div>`;
    }
    var isBreak = mode === "break";
    var disp = run
      ? h`<button class="ck-timedisp" data-act="tr-edit-start" data-ck-live="${run.start}" aria-label="Elapsed time, click to edit start time" title="Click to edit the start time">${F.durFull(C.sec(run))}</button>`
      : h`<span class="ck-timedisp is-idle">${F.durFull(0)}</span>`;
    return h`<div class="ck-timer ${run ? "is-running" : ""} ${isBreak ? "ck-timer-break" : ""}" role="group" aria-label="Timer">
      ${isBreak && !run ? h`<div class="ck-timer-note ck-break-note">${CK.icon("cup", 20)}<strong>Break</strong> <span class="ck-muted">Starting a break stops the running timer. Breaks are saved as BREAK entries.</span></div>` : h`<div class="ck-timer-note">${noteReq}<input class="ck-input ck-note" data-fk="tr-note" data-inp="tr-note" data-kd="tr-note" value="${run ? run.note : d.note}" placeholder="What are you working on?" aria-label="Description" maxlength="3000" ${run && run.type === "BREAK" ? "readonly" : ""}></div>`}
      ${isBreak ? "" : projBtn}${isBreak ? "" : tagBtn}${isBreak ? "" : billBtn}
      ${disp}
      ${run ? h`<button class="ck-btn ck-btn-stop ck-btn-lg ck-go" data-act="tr-stop">STOP</button>` : isBreak ? h`<button class="ck-btn ck-btn-primary ck-btn-lg ck-go" data-act="tr-break">START BREAK</button>` : h`<button class="ck-btn ck-btn-primary ck-btn-lg ck-go" data-act="tr-start">START</button>`}
      ${run && A.running(me.id) ? h`<button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="tr-discard" aria-label="Discard timer" title="Discard timer">${CK.icon("trash", 18)}</button>` : h`${modeToggle}${menuBtn}`}</div>`;
  }

  function favoritesBar(me, d, run) {
    var set = CK.S().ws.settings.timeTracking;
    if (!CK.plan.has("favorites") || !set.favorites || run || d.note || d.projectId) return "";
    var favs = CK.S().favorites[me.id] || [];
    if (!favs.length) return "";
    return h`<div class="ck-favs" aria-label="Favorites">${favs.slice(0, 5).map(function (f, i) {
      var p = f.projectId ? CK.proj(f.projectId) : null;
      return h`<div class="ck-fav" draggable="true" data-drop="fav" data-id="${f.id}" data-act="fav-start" title="Start ${f.name} (press ${i + 1})"><span class="ck-fav-star">${CK.icon("star", 13)}</span>${p ? U.dot(p.color) : ""}<span class="ck-fav-n">${f.name}</span><kbd class="ck-kbd">${i + 1}</kbd><button class="ck-fav-m" data-act="fav-menu" data-id="${f.id}" aria-label="Favorite options for ${f.name}">${CK.icon("dotsH", 14)}</button></div>`;
    })}</div>`;
  }

  /** Entry grouping for the list. Returns array of weeks -> days -> rows. */
  function listModel(me, d) {
    var entries = CK.S().entries
      .filter(function (e) { return e.userId === me.id && e.end; })
      .sort(function (a, b) { return a.start < b.start ? 1 : a.start > b.start ? -1 : 0; });
    var total = entries.length;
    var cut = Math.min(d.shown, total);
    if (cut < total) {
      var lastDay = D.date(entries[cut - 1].start);
      while (cut < total && D.date(entries[cut].start) === lastDay) cut += 1;
    }
    var shown = entries.slice(0, cut);
    var days = [];
    var byDay = {};
    shown.forEach(function (e) {
      var k = D.date(e.start);
      if (!byDay[k]) {
        byDay[k] = { date: k, entries: [] };
        days.push(byDay[k]);
      }
      byDay[k].entries.push(e);
    });
    var weeks = [];
    var byWeek = {};
    days.forEach(function (dy) {
      var ws = weekStartOf(dy.date, me.id);
      if (!byWeek[ws]) {
        byWeek[ws] = { start: ws, days: [] };
        weeks.push(byWeek[ws]);
      }
      byWeek[ws].days.push(dy);
    });
    return { weeks: weeks, more: cut < total, total: total };
  }

  function groupSimilar(me, entries) {
    if (!me.prefs.groupSimilar) return entries.map(function (e) { return { entries: [e] }; });
    var out = [];
    var map = {};
    entries.forEach(function (e) {
      var k = [e.note, e.projectId, e.taskId, (e.tags || []).slice().sort().join(","), e.billable, e.type].join("|");
      if (e.type !== "REGULAR") k += "|" + e.id;
      if (map[k]) map[k].entries.push(e);
      else {
        map[k] = { entries: [e], key: k };
        out.push(map[k]);
      }
    });
    return out;
  }

  function approvalIcon(e) {
    var ap = C.entryApproval(e);
    if (ap === "approved") return h`<span class="ck-ap ck-ap-ok" title="Approved">${CK.icon("check", 16)}</span>`;
    if (ap === "pending") return h`<span class="ck-ap ck-ap-pend" title="Pending approval">${CK.icon("check", 16)}</span>`;
    return "";
  }

  function entryRow(e, me, d, opts) {
    var o = opts || {};
    var st = C.editState(e, me);
    var dis = st.ok ? "" : "disabled";
    var p = e.projectId ? CK.proj(e.projectId) : null;
    var t = e.taskId ? CK.task(e.taskId) : null;
    var cl = p && p.clientId ? CK.client(p.clientId) : null;
    var isBreak = e.type === "BREAK";
    var isOff = e.type === "TIMEOFF";
    var tagNames = U.tagChips(e.tags);
    var sel = !!d.sel[e.id];
    var bulk = !!d.bulk[D.date(e.start)];
    var lock = !st.ok && st.kind === "lock" ? h`<span class="ck-ap ck-ap-lock" title="${st.reason}">${CK.icon("lock", 14)}</span>` : "";
    var canBill = CK.plan.has("billable") && CK.perm.can("billableStatus", me);
    return h`<div class="ck-erow ${sel ? "is-sel" : ""} ${o.child ? "is-child" : ""} ${isBreak ? "is-break" : ""}" data-eid="${e.id}">
      ${bulk ? h`<label class="ck-erow-chk"><input type="checkbox" data-chg="tr-sel" data-id="${e.id}" ${sel ? "checked" : ""} aria-label="Select entry"></label>` : ""}
      <div class="ck-erow-main">
        ${isBreak ? h`<span class="ck-erow-icon" title="Break">${CK.icon("cup", 16)}</span>` : isOff ? h`<span class="ck-erow-icon ck-ptoicon" title="Time off">${CK.icon("timeoff", 16)}</span>` : ""}
        <input class="ck-rowdesc" data-chg="row-note" data-id="${e.id}" value="${e.note}" placeholder="${isBreak ? "Break" : "Add description"}" aria-label="Description" ${dis} ${isBreak || isOff ? "disabled" : ""} maxlength="3000">
        ${isBreak ? "" : h`<button class="ck-rowproj" data-act="row-project" data-id="${e.id}" ${dis || isOff ? "disabled" : ""} style="color:${p ? p.color : "#99a9b3"}" title="Project">${p ? h`<span class="ck-dot" style="background:${p.color}"></span> ${cl ? h`<span class="ck-client">${cl.name}: </span>` : ""}${p.name}${t && (me.prefs.showTasks !== false) ? h`<span class="ck-task">: ${t.name}</span>` : ""}` : h`${CK.icon("plus", 13)} Project`}</button>`}
        ${(function () { var miss = isBreak ? [] : C.missingRequired(e); return miss.length ? h`<button class="ck-link ck-fixlink" data-act="tr-fix" data-id="${e.id}" title="Missing: ${miss.join(", ")}">${CK.icon("warn", 13)} Fix</button>` : ""; })()}
      </div>
      <div class="ck-erow-tags">${tagNames}${isBreak || isOff ? "" : h`<button class="ck-iconbtn" data-act="row-tags" data-id="${e.id}" aria-label="Tags" title="Tags" ${dis}>${CK.icon("tag", 16)}</button>`}</div>
      ${canBill && !isBreak && !isOff ? h`<button class="ck-iconbtn ck-bill ${e.billable ? "on" : ""}" data-act="row-bill" data-id="${e.id}" aria-pressed="${e.billable}" aria-label="Billable" title="${e.billable ? "Billable" : "Non-billable"}" ${dis}>${CK.icon("dollar", 16)}</button>` : h`<span class="ck-iconbtn-sp"></span>`}
      ${e.gps ? h`<span class="ck-ap" title="${e.gps.name || "Location recorded"}">${CK.icon("pin", 15)}</span>` : e.source === "kiosk" ? h`<span class="ck-ap" title="Kiosk">${CK.icon("kiosk", 15)}</span>` : ""}
      ${approvalIcon(e)}${lock}
      <div class="ck-erow-time"><input class="ck-input ck-t" data-chg="row-time" data-k="start" data-id="${e.id}" value="${F.time(e.start)}" aria-label="Start time" ${dis} ${isOff ? "disabled" : ""}><span class="ck-dash">-</span><input class="ck-input ck-t" data-chg="row-time" data-k="end" data-id="${e.id}" value="${F.time(e.end)}${D.date(e.end) > D.date(e.start) ? "" : ""}" aria-label="End time" ${dis} ${isOff ? "disabled" : ""}>${D.date(e.end) > D.date(e.start) ? h`<sup class="ck-plus1" title="Ends the next day">+1</sup>` : ""}</div>
      <button class="ck-iconbtn" data-act="row-date" data-id="${e.id}" aria-label="Date" title="${F.date(D.date(e.start))}" ${dis} ${isOff ? "disabled" : ""}>${CK.icon("calendar", 16)}</button>
      <input class="ck-input ck-dur ck-rowdur" data-chg="row-dur" data-id="${e.id}" value="${F.dur(C.sec(e))}" aria-label="Duration" ${dis} ${isOff ? "disabled" : ""}>
      <button class="ck-iconbtn ck-continue" data-act="row-continue" data-id="${e.id}" aria-label="Continue" title="Continue this entry" ${isOff ? "disabled" : ""}>${CK.icon("play", 16)}</button>
      <button class="ck-iconbtn" data-act="row-menu" data-id="${e.id}" aria-label="More actions" aria-haspopup="menu" ${isOff ? "disabled" : ""}>${CK.icon("dots", 16)}</button>
    </div>`;
  }

  function groupRow(g, me, d) {
    var first = g.entries[0];
    var key = g.key;
    var open = !!d.open[key];
    var sec = TS.sum(g.entries, function (e) { return C.sec(e); });
    var p = first.projectId ? CK.proj(first.projectId) : null;
    var allLocked = g.entries.every(function (e) { return !C.editState(e, me).ok; });
    var rows = open ? g.entries.map(function (e) { return entryRow(e, me, d, { child: true }); }) : "";
    var bulk = !!d.bulk[D.date(first.start)];
    var allSel = g.entries.every(function (e) { return d.sel[e.id]; });
    return h`<div class="ck-egroup"><div class="ck-erow ck-erow-group ${allSel ? "is-sel" : ""}">
      ${bulk ? h`<label class="ck-erow-chk"><input type="checkbox" data-chg="tr-selgrp" data-ids="${g.entries.map(function (e) { return e.id; }).join(",")}" ${allSel ? "checked" : ""} aria-label="Select group"></label>` : ""}
      <button class="ck-grpcount" data-act="grp-toggle" data-key="${key}" aria-expanded="${open}" aria-label="${g.entries.length} similar entries">${g.entries.length}</button>
      <div class="ck-erow-main"><span class="ck-rowdesc ck-static">${first.note || "(no description)"}</span>${p ? h`<span class="ck-rowproj" style="color:${p.color}"><span class="ck-dot" style="background:${p.color}"></span> ${p.name}</span>` : ""}</div>
      <div class="ck-erow-tags">${U.tagChips(first.tags)}</div>
      ${CK.plan.has("billable") ? h`<span class="ck-iconbtn ck-bill ${first.billable ? "on" : ""}">${CK.icon("dollar", 16)}</span>` : ""}
      <span class="ck-grp-total">${F.dur(sec)}</span>
      <button class="ck-iconbtn ck-continue" data-act="row-continue" data-id="${first.id}" aria-label="Continue" title="Continue">${CK.icon("play", 16)}</button>
      <button class="ck-iconbtn" data-act="grp-toggle" data-key="${key}" aria-label="${open ? "Collapse" : "Expand"}">${CK.icon(open ? "chevU" : "chevD", 16)}</button></div>${rows}${allLocked ? "" : ""}</div>`;
  }

  function dayBlock(dy, me, d) {
    var secs = TS.sum(dy.entries, function (e) { return e.type === "BREAK" ? 0 : C.sec(e); });
    var bulk = !!d.bulk[dy.date];
    var ids = dy.entries.map(function (e) { return e.id; });
    var nSel = ids.filter(function (id) { return d.sel[id]; }).length;
    var canBulk = CK.plan.has("split") || CK.plan.has("favorites") || true;
    var head = bulk
      ? h`<div class="ck-dayhead is-bulk"><label class="ck-check"><input type="checkbox" data-chg="tr-selall" data-date="${dy.date}" ${nSel === ids.length ? "checked" : ""} aria-label="Select all entries of the day"><span>${nSel ? nSel + " selected" : "Select all"}</span></label><div class="ck-grow"></div><button class="ck-btn" data-act="tr-bulk-edit" data-date="${dy.date}" ${nSel ? "" : "disabled"}>EDIT</button><button class="ck-btn ck-danger" data-act="tr-bulk-delete" data-date="${dy.date}" ${nSel ? "" : "disabled"}>DELETE</button><button class="ck-btn ck-btn-ghost ck-btn-icon" data-act="tr-bulk" data-date="${dy.date}" aria-label="Close bulk edit">${CK.icon("close", 16)}</button></div>`
      : h`<div class="ck-dayhead"><div class="ck-daycap">${F.dayHeader(dy.date)}</div><div class="ck-grow"></div><span class="ck-daytotal">Total: <strong>${F.dur(secs)}</strong></span>${canBulk ? h`<button class="ck-iconbtn" data-act="tr-bulk" data-date="${dy.date}" aria-label="Bulk edit ${F.dayHeader(dy.date)}" title="Bulk edit">${CK.icon("editcheck", 18)}</button>` : ""}</div>`;
    var rows = groupSimilar(me, dy.entries).map(function (g) { return g.entries.length > 1 ? groupRow(g, me, d) : entryRow(g.entries[0], me, d); });
    return h`<section class="ck-day" data-day="${dy.date}">${head}<div class="ck-daybody">${rows}</div></section>`;
  }

  CK.views.tracker = {
    render: function () {
      var me = CK.me();
      var d = draft();
      var run = A.running(me.id);
      var model = listModel(me, d);
      var weeks = model.weeks.map(function (w) {
        var secs = TS.sum(w.days, function (dy) { return TS.sum(dy.entries, function (e) { return e.type === "BREAK" ? 0 : C.sec(e); }); });
        var cur = weekStartOf(CK.today(), me.id);
        var label = w.start === cur ? "This week" : w.start === D.addDays(cur, -7) ? "Last week" : F.dayShort(w.start) + " - " + F.dayShort(D.addDays(w.start, 6));
        var runSec = run && weekStartOf(D.date(run.start), me.id) === w.start ? C.sec(run) : 0;
        return h`<div class="ck-week"><div class="ck-weekhead"><strong>${label}</strong><div class="ck-grow"></div>${weekApprovalHtml(me.id, w.start, secs > 0)}<span class="ck-weektotal">Week total: <strong data-wk-total="${w.start}">${F.dur(secs + runSec)}</strong></span></div>${w.days.map(function (dy) { return dayBlock(dy, me, d); })}</div>`;
      });
      var empty = !model.total && !run;
      return h`<div class="ck-tracker">${bannersHtml(me)}
        ${timerBar(me, d, run)}
        ${favoritesBar(me, d, run)}
        <div class="ck-tracker-list">${empty ? U.empty("stopwatch", "Let's start tracking!", "Type what you are working on, pick a project and press START, or switch to manual mode to add time you already worked.") : weeks}
        ${model.more ? h`<div class="ck-center ck-mt"><button class="ck-btn" data-act="tr-more">LOAD MORE</button></div>` : ""}</div></div>`;
    },
  };

  /* ---------------- timer bar actions ---------------- */
  CK.inp["tr-note"] = function (el) {
    var me = CK.me();
    var run = A.running(me.id);
    if (run) {
      if (run.type !== "BREAK") A.updateRunning(me.id, { note: el.value });
    } else draft().note = el.value;
  };
  CK.keys["tr-note"] = function (el, e) {
    if (e.key === "Enter") {
      e.preventDefault();
      var me = CK.me();
      if (A.running(me.id)) return;
      if (draft().mode === "manual") CK.act["tr-add"]();
      else CK.act["tr-start"]();
    }
  };
  CK.act["tr-start"] = function () {
    var me = CK.me();
    var d = draft();
    var r = A.startTimer(me.id, { note: d.note, projectId: d.projectId, taskId: d.taskId, tags: d.tags, billable: billableOf(d) }, "timer");
    if (!r.ok) {
      d.flag = !!(r.missing && r.missing.length);
      U.error(r.error);
      return CK.refresh();
    }
    d.note = ""; d.projectId = ""; d.taskId = ""; d.tags = []; d.billable = null; d.flag = false;
    CK.refresh();
  };
  CK.act["tr-stop"] = function () {
    var me = CK.me();
    var r = A.stopTimer(me.id);
    if (!r.ok) {
      draft().flag = true;
      U.error(r.error);
      var miss = r.missing || [];
      CK.refresh();
      if (miss.length) setTimeout(function () { var b = document.querySelector('[data-act="tr-project"]'); if (b) b.focus(); }, 0);
      return;
    }
    draft().flag = false;
    CK.refresh();
  };
  CK.act["tr-discard"] = function () {
    U.confirmDelete("Discard the running timer? The time tracked so far will be lost.", "Discard timer", "DISCARD").then(function (y) {
      if (!y) return;
      A.discardTimer(CK.me().id);
      U.toast("Timer discarded");
      CK.refresh();
    });
  };
  CK.act["tr-break"] = function () {
    var me = CK.me();
    var bp = CK.S().ws.settings.timeTracking.breakProjectId;
    var r = A.startTimer(me.id, { type: "BREAK", note: "Break", projectId: bp && CK.proj(bp) && !CK.proj(bp).archived ? bp : "", billable: false }, "timer");
    if (!r.ok) U.error(r.error);
    CK.refresh();
  };
  CK.act["tr-more"] = function () {
    draft().shown += 50;
    CK.refresh();
  };
  function setTrackerMode(m) {
    var d = draft();
    d.mode = m;
    CK.commit(function () { CK.me().prefs.trackerMode = m; });
    CK.refresh();
  }
  CK.act["tr-set-mode"] = function (el) {
    var set = CK.S().ws.settings.timeTracking;
    var force = set.forceTimer && CK.plan.has("forceTimer");
    var m = el.getAttribute("data-mode");
    if (m === "manual" && force) return U.error("Force timer is on: manual entries are disabled.");
    setTrackerMode(m);
  };
  CK.act["tr-mode-menu"] = function (el) {
    var set = CK.S().ws.settings.timeTracking;
    var force = set.forceTimer && CK.plan.has("forceTimer");
    var d = draft();
    var breaks = set.breaks && CK.plan.has("breaks");
    TS.ui.menu(el, [
      { label: "Timer mode", checked: d.mode === "timer", onClick: function () { setTrackerMode("timer"); } },
      { label: force ? "Manual mode (disabled by Force timer)" : "Manual mode", checked: d.mode === "manual", disabled: force, onClick: function () { setTrackerMode("manual"); } },
      { label: breaks ? "Break mode" : "Break mode (turned off)", checked: d.mode === "break", disabled: !breaks, onClick: function () { setTrackerMode("break"); } },
    ], { align: "right" });
  };
  CK.act["tr-project"] = function (el) {
    var me = CK.me();
    var run = A.running(me.id);
    var d = draft();
    var cur = run || d;
    U.projectPicker(el, { userId: me.id, selectedId: cur.projectId, selectedTaskId: cur.taskId, requireTask: CK.reqFlags().task, onPick: function (pid, tid) {
      d.flag = false;
      if (run) {
        var r = A.updateRunning(me.id, { projectId: pid, taskId: tid });
        if (!r.ok) return U.error(r.error);
      } else {
        var changed = pid !== d.projectId;
        d.projectId = pid;
        d.taskId = tid;
        if (changed) d.billable = null;
      }
      CK.refresh();
    } });
  };
  CK.act["tr-tags"] = function (el) {
    var me = CK.me();
    var run = A.running(me.id);
    var d = draft();
    U.tagPicker(el, { selected: (run || d).tags, onChange: function (ids) {
      if (run) A.updateRunning(me.id, { tags: ids });
      else d.tags = ids;
      var c = document.querySelector('[data-act="tr-tags"]');
      if (c) { c.classList.toggle("on", ids.length > 0); c.innerHTML = CK.icon("tag", 18).s + (ids.length ? '<span class="ck-count">' + ids.length + "</span>" : ""); }
    } });
  };
  CK.act["tr-bill"] = function () {
    var me = CK.me();
    var run = A.running(me.id);
    var d = draft();
    if (run) A.updateRunning(me.id, { billable: !run.billable });
    else d.billable = !billableOf(d);
    CK.refresh();
  };
  CK.act["tr-edit-start"] = function (el) {
    var me = CK.me();
    var run = A.running(me.id);
    if (!run) return;
    if (CK.S().ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(me)) {
      return U.error("Force timer is on: the start time cannot be edited.");
    }
    var node = document.createElement("div");
    node.className = "ck-startpop";
    var date = D.date(run.start);
    node.innerHTML = '<label class="ck-label" for="sp-start">Start time</label><input id="sp-start" class="ck-input ck-time" value="' + TS.esc(F.time(run.start)) + '"><button type="button" class="ck-btn ck-btn-ghost" data-d>' + CK.icon("calendar", 16).s + " " + TS.esc(F.date(date)) + '</button><div class="ts-error" data-e></div><div class="ck-startpop-f"><button type="button" class="ck-btn" data-c>CANCEL</button><button type="button" class="ck-btn ck-btn-primary" data-s>SAVE</button></div>';
    var pop = TS.ui.popover(el, { node: node, width: 270, cls: "ck-pop ck-pad" });
    var inp = node.querySelector("input");
    inp.focus();
    node.querySelector("[data-d]").addEventListener("click", function (e) {
      U.pickDate(e.currentTarget, date, function (nd) { date = nd; e.currentTarget.innerHTML = CK.icon("calendar", 16).s + " " + TS.esc(F.date(nd)); });
    });
    function save() {
      var hm = CK.parse.clock(inp.value);
      if (!hm) { node.querySelector("[data-e]").textContent = "Enter a valid start time."; return; }
      var r = A.updateRunning(me.id, { start: date + "T" + hm + ":00" });
      if (!r.ok) { node.querySelector("[data-e]").textContent = r.error; return; }
      pop.close();
      CK.refresh();
    }
    node.querySelector("[data-s]").addEventListener("click", save);
    node.querySelector("[data-c]").addEventListener("click", function () { pop.close(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") save(); });
  };
  /* manual mode */
  function syncManual(d, k) {
    var m = d.manual;
    var set = function (key, v) { m[key] = v; };
    if (k === "dur") {
      var sec = CK.parse.duration(m.dur, F.durMode() === "decimal");
      if (sec != null && sec > 0) {
        var sHM = CK.parse.clock(m.start) || D.fromMin(Math.max(0, D.hm(D.time(CK.now())) - Math.round(sec / 60)));
        set("start", F.time(sHM));
        set("end", F.time(D.fromMin((D.hm(sHM) + Math.round(sec / 60)) % 1440)));
        set("dur", F.dur(sec));
      }
    } else {
      var s = CK.parse.clock(m.start);
      var e = CK.parse.clock(m.end);
      if (s) set("start", F.time(s));
      if (e) set("end", F.time(e));
      if (s && e) {
        var a = D.hm(s);
        var b = D.hm(e);
        set("dur", F.dur(((b > a ? b - a : b + 1440 - a)) * 60));
      }
    }
  }
  CK.chg["tr-m"] = function (el) {
    var d = draft();
    var k = el.getAttribute("data-k");
    d.manual[k] = el.value;
    syncManual(d, k);
    CK.refresh();
  };
  CK.act["tr-mdate"] = function (el) {
    var d = draft();
    U.pickDate(el, d.manual.date || CK.today(), function (nd) { d.manual.date = nd; CK.refresh(); }, { max: CK.today() });
  };
  CK.act["tr-add"] = function () {
    var me = CK.me();
    var d = draft();
    var m = d.manual;
    var sHM = CK.parse.clock(m.start);
    var eHM = CK.parse.clock(m.end);
    if (!sHM || !eHM) return U.error("Enter a start and end time, or a duration.");
    var date = m.date || CK.today();
    var t = A.mkTimes(date, sHM, eHM);
    var r = A.addEntry(me, { userId: me.id, start: t.start, end: t.end, projectId: d.projectId, taskId: d.taskId, tags: d.tags, billable: billableOf(d), note: d.note, source: "manual" }, { via: "manual" });
    if (!r.ok) {
      d.flag = !!(r.missing && r.missing.length);
      U.error(r.error);
      return CK.refresh();
    }
    d.note = ""; d.projectId = ""; d.taskId = ""; d.tags = []; d.billable = null; d.flag = false; d.manual = { date: "", start: "", end: "", dur: "" };
    U.toast("Time entry added");
    CK.refresh();
  };
  /* favorites */
  CK.act["fav-start"] = function (el) {
    var f = TS.byId(CK.S().favorites[CK.me().id] || [], el.getAttribute("data-id"));
    if (f) startFavorite(f);
  };
  function startFavorite(f) {
    var me = CK.me();
    var r = A.startTimer(me.id, { note: f.note, projectId: f.projectId, taskId: f.taskId, tags: (f.tags || []).filter(function (t) { var tg = CK.tag(t); return tg && !tg.archived; }), billable: f.billable }, "timer");
    if (!U.check(r)) return;
    CK.refresh();
  }
  CK.act["fav-menu"] = function (el, ev) {
    ev.stopPropagation();
    var me = CK.me();
    var id = el.getAttribute("data-id");
    TS.ui.menu(el, [
      { label: "Rename", onClick: function () {
        var f = TS.byId(CK.S().favorites[me.id], id);
        U.modal({ title: "Rename favorite", size: "sm", body: h`<div class="ck-form"><div class="ck-field"><label class="ck-label">Favorite name</label><input class="ck-input" name="name" value="${f.name}" maxlength="40" autofocus></div></div>`, actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, onClick: function (hd, v) { if (!String(v.name).trim()) return false; CK.commit(function () { f.name = String(v.name).trim(); }); } }] });
      } },
      { label: "Remove from favorites", danger: true, onClick: function () { CK.commit(function (s) { s.favorites[me.id] = s.favorites[me.id].filter(function (f) { return f.id !== id; }); }); U.toast("Favorite removed"); } },
    ], { align: "right" });
  };
  document.addEventListener("dragstart", function (e) {
    var f = e.target.closest && e.target.closest('[data-drop="fav"]');
    if (f) e.dataTransfer.setData("text/plain", f.getAttribute("data-id"));
  });
  document.addEventListener("drop", function (e) {
    var t = e.target.closest && e.target.closest('[data-drop="fav"]');
    if (!t) return;
    e.preventDefault();
    var from = e.dataTransfer.getData("text/plain");
    var to = t.getAttribute("data-id");
    if (!from || from === to) return;
    CK.commit(function (s) {
      var list = s.favorites[CK.me().id];
      var fi = list.findIndex(function (f) { return f.id === from; });
      var item = list.splice(fi, 1)[0];
      var ti = list.findIndex(function (f) { return f.id === to; });
      list.splice(ti, 0, item);
    });
  });

  /* ---------------- row actions ---------------- */
  function rowEntry(el) {
    return CK.entry(el.getAttribute("data-id"));
  }
  function applyPatch(id, patch, okMsg) {
    var r = A.updateEntry(CK.me(), id, patch);
    if (!r.ok) U.error(r.error);
    else if (okMsg) U.toast(okMsg);
    CK.refresh();
    return r;
  }
  CK.chg["row-note"] = function (el) {
    var e = rowEntry(el);
    if (e && el.value !== e.note) applyPatch(e.id, { note: el.value });
  };
  CK.chg["row-time"] = function (el) {
    var e = rowEntry(el);
    var hm = CK.parse.clock(el.value);
    if (!e) return;
    if (!hm) { U.error("Enter a valid time."); return CK.refresh(); }
    var k = el.getAttribute("data-k");
    var sd = D.date(e.start);
    var sHM = k === "start" ? hm : D.time(e.start);
    var eHM = k === "end" ? hm : D.time(e.end);
    var t = A.mkTimes(sd, sHM, eHM);
    applyPatch(e.id, { start: t.start, end: t.end });
  };
  CK.chg["row-dur"] = function (el) {
    var e = rowEntry(el);
    if (!e) return;
    var sec = CK.parse.duration(el.value, F.durMode() === "decimal");
    if (sec == null || sec <= 0) { U.error("Enter a valid duration, for example 1:30 or 90m."); return CK.refresh(); }
    applyPatch(e.id, { end: D.addMin(e.start, Math.round(sec / 60)) });
  };
  CK.act["row-project"] = function (el) {
    var e = rowEntry(el);
    U.projectPicker(el, { userId: e.userId, selectedId: e.projectId, selectedTaskId: e.taskId, requireTask: CK.reqFlags().task, onPick: function (pid, tid) { applyPatch(e.id, { projectId: pid, taskId: tid }); } });
  };
  CK.act["row-tags"] = function (el) {
    var e = rowEntry(el);
    U.tagPicker(el, { selected: e.tags || [], onChange: function (ids) { var r = A.updateEntry(CK.me(), e.id, { tags: ids }); if (!r.ok) U.error(r.error); } });
    var pop = document.querySelector(".ts-popover");
    if (pop) { var obs = new MutationObserver(function () { if (!document.body.contains(pop)) { obs.disconnect(); CK.refresh(); } }); obs.observe(document.body, { childList: true }); }
  };
  CK.act["row-bill"] = function (el) {
    var e = rowEntry(el);
    applyPatch(e.id, { billable: !e.billable });
  };
  CK.act["row-date"] = function (el) {
    var e = rowEntry(el);
    U.pickDate(el, D.date(e.start), function (nd) {
      var len = D.diffSec(e.start, e.end);
      var ns = nd + "T" + D.time(e.start);
      applyPatch(e.id, { start: ns, end: D.addMin(ns, Math.round(len / 60)) });
    }, { max: CK.today() });
  };
  CK.act["row-continue"] = function (el) {
    var me = CK.me();
    var r = A.continueEntry(me.id, el.getAttribute("data-id"), "timer");
    if (!U.check(r)) return;
    CK.refresh();
  };
  CK.act["row-menu"] = function (el) {
    var e = rowEntry(el);
    var set = CK.S().ws.settings.timeTracking;
    var force = set.forceTimer && CK.plan.has("forceTimer") && !CK.perm.isAdmin(CK.me());
    var items = [
      { label: "Split" + (CK.plan.has("split") ? "" : " (Basic)"), disabled: force || !set.split, onClick: function () { flow.splitModal(e.id); } },
      { label: "Duplicate" + (force ? "" : ""), disabled: force, onClick: function () {
        var r = A.duplicateEntry(CK.me(), e.id);
        if (U.check(r, "Entry duplicated")) CK.refresh();
      } },
      { label: "Add as favorite", onClick: function () { flow.favoriteModal(e); } },
      { divider: true },
      { label: "Delete", danger: true, onClick: function () { flow.deleteEntry(e.id); } },
    ];
    TS.ui.menu(el, items, { align: "right" });
  };
  CK.act["grp-toggle"] = function (el) {
    var d = draft();
    var k = el.getAttribute("data-key");
    d.open[k] = !d.open[k];
    CK.refresh();
  };
  CK.act["tr-fix"] = function (el) {
    var e = CK.entry(el.getAttribute("data-id"));
    if (e) U.entryModal({ entry: e });
  };
  /* bulk edit */
  CK.act["tr-bulk"] = function (el) {
    var d = draft();
    var date = el.getAttribute("data-date");
    d.bulk[date] = !d.bulk[date];
    if (!d.bulk[date]) CK.S().entries.forEach(function (e) { if (D.date(e.start) === date) delete d.sel[e.id]; });
    CK.refresh();
  };
  CK.chg["tr-sel"] = function (el) {
    var d = draft();
    var id = el.getAttribute("data-id");
    if (el.checked) d.sel[id] = true;
    else delete d.sel[id];
    CK.refresh();
  };
  CK.chg["tr-selgrp"] = function (el) {
    var d = draft();
    el.getAttribute("data-ids").split(",").forEach(function (id) { if (el.checked) d.sel[id] = true; else delete d.sel[id]; });
    CK.refresh();
  };
  CK.chg["tr-selall"] = function (el) {
    var d = draft();
    var date = el.getAttribute("data-date");
    CK.S().entries.forEach(function (e) {
      if (e.userId === CK.me().id && e.end && D.date(e.start) === date) { if (el.checked) d.sel[e.id] = true; else delete d.sel[e.id]; }
    });
    CK.refresh();
  };
  function selectedIds(date) {
    var d = draft();
    return CK.S().entries.filter(function (e) { return e.userId === CK.me().id && D.date(e.start) === date && d.sel[e.id]; }).map(function (e) { return e.id; });
  }
  CK.act["tr-bulk-delete"] = function (el) {
    var date = el.getAttribute("data-date");
    var ids = selectedIds(date);
    if (!ids.length) return;
    U.confirmDelete("Delete " + CK.pluralize(ids.length, "selected entry", "selected entries") + "? You can undo this right after.", "Delete entries").then(function (y) {
      if (!y) return;
      var r = A.bulkDelete(CK.me(), ids);
      var d = draft();
      ids.forEach(function (id) { delete d.sel[id]; });
      if (r.failed.length) U.error(r.failed.length + " could not be deleted: " + r.failed[0].reason);
      if (r.removed.length) U.toast(CK.pluralize(r.removed.length, "entry", "entries") + " deleted", { undo: function () { A.restoreEntries(r.removed); CK.refresh(); } });
      CK.refresh();
    });
  };
  CK.act["tr-bulk-edit"] = function (el) {
    var date = el.getAttribute("data-date");
    var ids = selectedIds(date);
    if (!ids.length) return;
    flow.bulkEditModal(ids, function () {
      var d = draft();
      ids.forEach(function (id) { delete d.sel[id]; });
      CK.refresh();
    });
  };
  /** Bulk edit modal shared with the Detailed report. */
  flow.bulkEditModal = function (ids, done) {
    var st = { projectId: undefined, taskId: "", tags: null, tagsMode: "replace", date: "", note: undefined };
    var bill = CK.plan.has("billable");
    var hd = U.modal({
      title: "Edit " + CK.pluralize(ids.length, "entry", "entries"), size: "md",
      body: h`<div class="ck-form"><p class="ck-muted">Only the fields you fill in are changed.</p>
        <div class="ck-field"><label class="ck-label">Description</label><input class="ck-input" name="note" placeholder="Leave empty to keep"></div>
        <div class="ck-row2"><div class="ck-field"><label class="ck-label">Project</label><button type="button" class="ck-input ck-selectbtn" data-bk="project"><span data-bk-p>Keep current</span>${CK.icon("chevD", 14)}</button></div>
        <div class="ck-field"><label class="ck-label">Tags</label><button type="button" class="ck-input ck-selectbtn" data-bk="tags"><span data-bk-t>Keep current</span>${CK.icon("chevD", 14)}</button></div></div>
        <div class="ck-field"><label class="ck-label">Tag mode</label><label class="ck-check"><input type="radio" name="tagsMode" value="replace" checked><span>Replace existing</span></label> <label class="ck-check"><input type="radio" name="tagsMode" value="add"><span>Add to existing</span></label></div>
        ${bill ? h`<div class="ck-field"><label class="ck-label">Billable</label><select class="ck-input" name="billable"><option value="">Keep current</option><option value="1">Billable</option><option value="0">Non-billable</option></select></div>` : ""}
        <div class="ck-row3"><div class="ck-field"><label class="ck-label">Date</label><button type="button" class="ck-input ck-selectbtn" data-bk="date"><span data-bk-d>Keep current</span>${CK.icon("calendar", 14)}</button></div>
        <div class="ck-field"><label class="ck-label">Start time</label><input class="ck-input" name="startHM" placeholder="Keep current"></div>
        <div class="ck-field"><label class="ck-label">End time</label><input class="ck-input" name="endHM" placeholder="Keep current"></div></div>
        <div class="ts-error" data-err></div></div>`,
      actions: [{ label: "CANCEL" }, { label: "SAVE", primary: true, id: "bulk-save", onClick: function (hh, v) {
        var patch = {};
        if (String(v.note || "").length) patch.note = v.note;
        if (st.projectId !== undefined) { patch.projectId = st.projectId; patch.taskId = st.taskId; }
        if (st.tags) { patch.tags = st.tags; patch.tagsMode = v.tagsMode; }
        if (v.billable === "1") patch.billable = true;
        if (v.billable === "0") patch.billable = false;
        if (st.date) patch.date = st.date;
        if (String(v.startHM || "").trim()) { var a = CK.parse.clock(v.startHM); if (!a) { hh.el.querySelector("[data-err]").textContent = "Enter a valid start time."; return false; } patch.startHM = a; }
        if (String(v.endHM || "").trim()) { var b = CK.parse.clock(v.endHM); if (!b) { hh.el.querySelector("[data-err]").textContent = "Enter a valid end time."; return false; } patch.endHM = b; }
        if (!Object.keys(patch).length) { hh.el.querySelector("[data-err]").textContent = "Change at least one field."; return false; }
        var r = A.bulkUpdate(CK.me(), ids, patch);
        if (r.failed.length) U.error(CK.pluralize(r.failed.length, "entry", "entries") + " not updated: " + r.failed[0].reason);
        if (r.updated.length) U.toast(CK.pluralize(r.updated.length, "entry", "entries") + " updated");
        if (done) done(r);
        else CK.refresh();
      } }],
    });
    hd.el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-bk]");
      if (!b) return;
      var k = b.getAttribute("data-bk");
      if (k === "project") U.projectPicker(b, { onPick: function (pid, tid) { st.projectId = pid; st.taskId = tid; var p = pid ? CK.proj(pid) : null; hd.el.querySelector("[data-bk-p]").textContent = p ? p.name + (tid ? ": " + CK.task(tid).name : "") : "No project"; } });
      if (k === "tags") U.tagPicker(b, { selected: st.tags || [], onChange: function (ids2) { st.tags = ids2; hd.el.querySelector("[data-bk-t]").textContent = ids2.length ? CK.pluralize(ids2.length, "tag") : "No tags"; } });
      if (k === "date") U.pickDate(b, CK.today(), function (nd) { st.date = nd; hd.el.querySelector("[data-bk-d]").textContent = F.date(nd); }, { max: CK.today() });
    });
  };
  CK.act["wk-submit"] = function (el) {
    flow.submit(CK.me().id, el.getAttribute("data-date"));
  };
  CK.act["wk-withdraw"] = function (el) {
    flow.withdraw(el.getAttribute("data-id"));
  };
  CK.act["remove-sample"] = function () {
    U.confirmDelete("Remove all sample data? Sample clients, projects, users and their time are deleted. This cannot be undone.", "Remove sample data", "REMOVE").then(function (y) {
      if (!y) return;
      CK.api.removeSampleData();
      U.toast("Sample data removed");
      CK.refresh();
    });
  };

  /* ---------------- keyboard shortcuts (web) ---------------- */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    var s = CK.S();
    if (s.session.loggedOut || s.session.surface !== "web") return;
    if (TS.route.parse().parts[0] !== "tracker") return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t && t.isContentEditable) return;
    if (blockedByModal()) return;
    var me = CK.me();
    var d = draft();
    var k = e.key;
    if (k === "n") {
      e.preventDefault();
      var inp = document.querySelector('[data-fk="tr-note"]');
      if (inp) inp.focus();
    } else if (k === "s") {
      if (A.running(me.id)) { e.preventDefault(); CK.act["tr-stop"](); }
    } else if (k === "c") {
      var last = s.entries.filter(function (x) { return x.userId === me.id && x.end && x.type === "REGULAR"; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; })[0];
      if (last && !A.running(me.id)) { e.preventDefault(); var r = A.continueEntry(me.id, last.id, "timer"); if (U.check(r)) CK.refresh(); }
    } else if (k === "m") {
      var force = s.ws.settings.timeTracking.forceTimer && CK.plan.has("forceTimer");
      if (force) return U.error("Force timer is on: manual mode is disabled.");
      e.preventDefault();
      d.mode = d.mode === "manual" ? "timer" : "manual";
      CK.refresh();
    } else if (/^[1-5]$/.test(k)) {
      var favs = s.favorites[me.id] || [];
      var f = favs[+k - 1];
      if (f && !A.running(me.id) && CK.plan.has("favorites") && s.ws.settings.timeTracking.favorites) { e.preventDefault(); startFavorite(f); }
    }
  });
})();
