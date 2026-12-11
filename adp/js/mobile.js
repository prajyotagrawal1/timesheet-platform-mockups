/* Project tags (PROJECT_TAGS.md): @modhr/documentation @/ux-ui-quality
 * ADP mock-up: ADP Mobile app surface (clock, timecard, schedule, time off, manager tools). */
(function (root) {
  "use strict";
  var ADP = root.ADP;
  var D = TS.d;
  var E = ADP.eng;
  var A = ADP.act;
  var UI = ADP.ui;
  var h = UI.h;
  var V = ADP.V;
  function S() { return ADP.st(); }
  function me() { return S().session.userId; }
  function today() { return TS.clock.today(); }
  V.mob = V.mob || { tab: "home", sheet: null };
  var TABS = [
    { id: "home", label: "Home", icon: "inbox" },
    { id: "clock", label: "Clock", icon: "clock" },
    { id: "timecard", label: "Timecard", icon: "doc" },
    { id: "schedule", label: "Schedule", icon: "calendar" },
    { id: "more", label: "More", icon: "gear" },
  ];
  function unread() { return A.myNotifications().filter(function (n) { return !n.read; }).length; }
  function mobPunch(type, o) {
    o = Object.assign({ source: "Mobile" }, o || {});
    ADP.doPunch(type, o, function (r) { UI.flash(r); if (r.ok) { V.mob.sheet = null; ADP.render(); } });
  }
  function thingsTodo() {
    var s = S();
    var uid = me();
    var role = s.session.role;
    var out = [];
    if (role === "Employee") {
      var per = E.curPeriod();
      var st = E.status(uid, per.id);
      if (st.empRequired && !st.empApproved) out.push({ t: "Approve your timecard", a: "mob-tab", d: { tab: "timecard" } });
      if (E.openPair(uid)) out.push({ t: "You are clocked in", a: "mob-tab", d: { tab: "clock" } });
    }
    if (role === "Manager" || (role === "Practitioner" && A.can("team.approve"))) {
      E.visibleEmps(uid, role).forEach(function (id) {
        var per = E.curPeriod();
        var st = E.status(id, per.id);
        if (st.mgrRequired && st.mgr !== "Approved" && st.empApproved) out.push({ t: E.name(id) + " timecard needs approval", a: "mob-mgr-emp", d: { emp: id } });
      });
      s.pendingChanges.filter(function (c) { return c.status === "Pending" && A.canSeeEmp(c.empId); }).slice(0, 3).forEach(function (c) {
        out.push({ t: "Correction: " + E.name(c.empId), a: "mob-pending", d: { id: c.id } });
      });
      s.timeOffReq.filter(function (r) { return r.status === "Pending" && A.canSeeEmp(r.empId); }).slice(0, 3).forEach(function (r) {
        out.push({ t: "Time off: " + E.name(r.empId), a: "mob-to-decide", d: { id: r.id } });
      });
    }
    return out.slice(0, 8);
  }
  function screenHome() {
    var p = E.person(me());
    var ps = ADP.punchState(me());
    var per = E.curPeriod();
    var tc = E.timecard(me(), per.id);
    var canMob = A.punchPolicy(me(), "Mobile").ok;
    var btn;
    if (p.entryType === "view" || p.entryType === "hours") btn = h`<p class="adp-muted">Your pay class does not require mobile punches.</p>`;
    else if (ps.onMeal) btn = UI.btn("END MEAL / START WORK", "mob-punch", { cls: "primary big", data: { type: "mealEnd" } });
    else if (ps.open) btn = UI.btn("CLOCK OUT", "mob-punch", { cls: "primary big stop", data: { type: "out" } });
    else btn = UI.btn("CLOCK IN", "mob-punch", { cls: "primary big go", data: { type: "in" }, disabled: !canMob && p.entryType === "clocking" });
    var bal = (p.policies || []).slice(0, 1).map(function (pid) { var b = E.balance(me(), pid); return b.policy.name + ": " + b.available.toFixed(1) + " hrs"; })[0] || "";
    return h`<div class="adp-mob-card"><h2>Your Time</h2><p class="adp-num" data-live-clock="h:mm:ss A"></p>${btn}<p class="adp-muted adp-small">Pay period total: ${UI.hm(tc.total.paid)}</p></div>
      <div class="adp-mob-card"><h2>Things to do</h2>${thingsTodo().length ? thingsTodo().map(function (x) { return h`<div class="adp-mob-row"><span>${x.t}</span>${UI.link("Open", x.a, x.d)}</div>`; }) : h`<p class="adp-muted">You're caught up.</p>`}</div>
      ${bal ? h`<div class="adp-mob-card"><h2>Time off balance</h2><p>${bal}</p>${UI.btn("Request time off", "mob-to-req", { cls: "sm" })}</div>` : ""}`;
  }
  function screenClock() {
    var ps = ADP.punchState(me());
    var log = S().punchLog.filter(function (x) { return x.empId === me() && x.at.slice(0, 10) === today(); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return h`<div class="adp-mob-card"><h2>Status</h2>${ps.open ? h`<p class="adp-ok"><b>Clocked in</b> since ${UI.time(ps.open.inAt)}</p>` : ps.onMeal ? h`<p><b>On meal break</b></p>` : h`<p class="adp-muted">Not clocked in</p>`}
      <div class="adp-mob-icons">
        ${UI.btn("Start Work", "mob-punch", { cls: "adp-mob-ic go", data: { type: "in" }, disabled: !!ps.open || ps.onMeal })}
        ${UI.btn("End Work", "mob-punch", { cls: "adp-mob-ic stop", data: { type: "out" }, disabled: !ps.open })}
        ${UI.btn("Start Meal", "mob-punch", { cls: "adp-mob-ic", data: { type: "mealStart" }, disabled: !ps.open })}
        ${UI.btn("End Meal", "mob-punch", { cls: "adp-mob-ic", data: { type: "mealEnd" }, disabled: !ps.onMeal })}
        ${UI.btn("Change Work", "mob-transfer", { cls: "adp-mob-ic", disabled: !ps.open })}
        ${UI.btn("All options", "mob-options", { cls: "adp-mob-ic" })}
      </div></div>
      <div class="adp-mob-card"><h2>Recent punches</h2>${log.length ? log.map(function (x) { return h`<div class="adp-mob-row"><span>${x.code}</span><span>${UI.stamp(x.at)}</span></div>`; }) : h`<p class="adp-muted">No punches today.</p>`}</div>`;
  }
  function screenTimecard() {
    var per = E.curPeriod();
    var pid = per.id;
    var tc = E.timecard(me(), pid);
    var st = E.status(me(), pid);
    return h`<div class="adp-mob-card"><h2>Timecard</h2><p class="adp-muted">${UI.periodLabel(per)}</p><p><b>Total:</b> ${UI.hm(tc.total.paid)}</p>
      ${tc.weeks.map(function (w) { return h`<div class="adp-mob-row"><span>Week ${D.fmt(w.start, "M/D")}</span><span>${UI.hm(w.paid)}</span></div>`; })}
      ${st.empRequired ? (st.empApproved ? UI.btn("Remove approval", "mob-unapprove", { cls: "sm" }) : UI.btn("Approve timecard", "mob-approve", { cls: "primary sm" })) : ""}</div>`;
  }
  function screenSchedule() {
    var from = today();
    var to = D.addDays(from, 13);
    var shs = [];
    D.range(from, to).forEach(function (d) { E.shifts(me(), d).forEach(function (s) { shs.push(s); }); });
    var open = S().shifts.filter(function (x) { return !x.empId && x.published && x.date >= from && x.date <= to; });
    return h`<div class="adp-mob-card"><h2>My schedule</h2>${shs.length ? shs.map(function (s) { return h`<div class="adp-mob-row"><span>${D.fmt(s.date, "ddd M/D")}</span><span>${ADP.shiftLine(s)}</span></div>`; }) : h`<p class="adp-muted">No published shifts in the next two weeks.</p>`}</div>
      ${open.length ? h`<div class="adp-mob-card"><h2>Open shifts</h2>${open.map(function (s) { return h`<div class="adp-mob-row"><span>${D.fmt(s.date, "ddd M/D")}</span>${UI.btn("Request", "mob-claim", { cls: "sm", data: { id: s.id } })}</div>`; })}</div>` : ""}`;
  }
  function screenMore() {
    var s = S();
    var bioOn = !!(E.person(me()).mobileBio);
    var mgr = A.can("team.approve");
    return h`<div class="adp-mob-card"><h2>Settings</h2>
      <div class="adp-mob-row"><span>Biometric sign-on</span><button type="button" class="adp-toggle${bioOn ? " on" : ""}" data-act="mob-bio" aria-pressed="${bioOn}"></button></div></div>
      ${mgr ? h`<div class="adp-mob-card"><h2>Team Manager Actions</h2>${UI.btn("Team timecards", "mob-team", { cls: "sm" })} ${UI.btn("Add team entry", "mob-mgr-add", { cls: "sm primary" })}</div>` : ""}
      <div class="adp-mob-card"><h2>Time off</h2>${UI.btn("Request time off", "mob-to-req", { cls: "sm" })}</div>
      <div class="adp-mob-card"><p class="adp-muted adp-small">Mobile punches use your simulated device location from the review bar.</p></div>`;
  }
  var SCREENS = { home: screenHome, clock: screenClock, timecard: screenTimecard, schedule: screenSchedule, more: screenMore };
  ADP.mobile = {
    render: function (rootEl) {
      var tab = V.mob.tab || "home";
      var fn = SCREENS[tab] || screenHome;
      var title = (TABS.filter(function (t) { return t.id === tab; })[0] || {}).label || "ADP Mobile";
      var u = unread();
      rootEl.innerHTML = h`<div class="adp-mob">
        <header class="adp-mob-top"><span>${UI.icon("mobile", 18)}</span><h1>${title}</h1><button type="button" data-act="mob-notifs" aria-label="Notifications">${UI.icon("bell", 18)}${u ? h`<span class="adp-dot">${u}</span>` : ""}</button></header>
        <div class="adp-mob-scroll" id="adp-mob-scroll">${fn()}</div>
        <nav class="adp-mob-nav" aria-label="Mobile tabs">${TABS.map(function (t) { return h`<button type="button" class="${t.id === tab ? "on" : ""}" data-act="mob-tab" data-tab="${t.id}">${UI.icon(t.icon, 20)}<span>${t.label}</span></button>`; })}</nav>
      </div>`.toString();
    },
  };
  ADP.on("mob-tab", function (el) { V.mob.tab = el.getAttribute("data-tab"); ADP.render(); });
  ADP.on("mob-punch", function (el) { mobPunch(el.getAttribute("data-type"), { noLunch: el.getAttribute("data-nolunch") === "1" }); });
  ADP.on("mob-options", function () {
    UI.modal({ title: "Clock options", body: h`<div class="adp-form">${UI.btn("Clock out (no lunch recorded)", "mob-punch-nolunch", { cls: "sm" })}</div>`, actions: [{ label: "Close", primary: true }] });
  });
  ADP.on("mob-punch-nolunch", function () { mobPunch("out", { noLunch: true }); });
  ADP.on("mob-transfer", function () {
    var s = S();
  var p = E.person(me());
    UI.formModal({
      title: "Change work", saveLabel: "Transfer",
      body: h`<div class="adp-form">${UI.field("Department", UI.select("dept", s.laborCats.depts.map(function (d) { return { value: d.code, label: d.name }; }), p.deptCode))}${UI.field("Job", UI.select("job", s.laborCats.jobs.map(function (j) { return { value: j.id, label: j.name }; }), p.jobId))}${UI.field("Location", UI.select("loc", s.laborCats.locs.map(function (l) { return { value: l.id, label: l.name }; }), p.locId))}</div>`,
      save: function (v) { mobPunch("transfer", { labor: { dept: v.dept, job: v.job, loc: v.loc } }); return { ok: true }; },
    });
  });
  ADP.on("mob-approve", function () { UI.flash(A.empApprove(me(), E.curPeriod().id)); ADP.render(); });
  ADP.on("mob-unapprove", function () { UI.flash(A.empRemoveApproval(me(), E.curPeriod().id)); ADP.render(); });
  ADP.on("mob-claim", function (el) { UI.flash(A.claimShift(el.getAttribute("data-id"))); ADP.render(); });
  ADP.on("mob-to-req", function () { ADP.requestTimeOffDialog(); });
  ADP.on("mob-bio", function () {
    var p = E.person(me());
    UI.confirm({ title: "Biometric sign-on", message: p.mobileBio ? "Turn off Face ID / fingerprint unlock for the mobile app?" : "Enable biometric sign-on? You will still use your ADP password as a backup.", confirmLabel: p.mobileBio ? "Turn off" : "Enable" }).then(function (y) {
      if (!y) return;
      A.mut(function (st) { TS.byId(st.people, me()).mobileBio = !p.mobileBio; });
      ADP.render();
    });
  });
  ADP.on("mob-notifs", function () {
    var list = A.myNotifications().slice(0, 8);
    UI.modal({ title: "Notifications", body: list.length ? UI.table([{ label: "When", render: function (n) { return UI.stamp(n.at); } }, { label: "Title", key: "title" }], list) : UI.empty("No notifications"), actions: [{ label: "Close", primary: true }] });
  });
  ADP.on("mob-team", function () {
    var emps = E.visibleEmps(me(), S().session.role);
    UI.modal({
      title: "Team timecards", size: "lg",
      body: UI.table([
        { label: "Employee", render: function (id) { return E.name(id); } },
        { label: "Status", render: function (id) { var st = E.status(id, E.curPeriod().id); return st.mgr; } },
        { label: "", render: function (id) { return h`${UI.btn("Entries", "mob-mgr-rows", { cls: "sm", data: { emp: id } })} ${UI.btn("Approve", "mob-mgr-approve", { cls: "sm primary", data: { emp: id } })}`; } },
      ], emps),
      actions: [{ label: "Close", primary: true }],
    });
  });
  ADP.on("mob-mgr-rows", function (el) {
    var empId = el.getAttribute("data-emp");
    var per = E.curPeriod();
    var rows = E.pairsIn(empId, per.start, per.end).filter(function (x) { return !x.adj && (x.inAt || x.minutes); });
    rows.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    UI.modal({
      title: E.name(empId) + " — time entries",
      size: "lg",
      body: UI.table([
        { label: "Date", render: function (x) { return UI.date(x.date); } },
        { label: "Entry", render: function (x) { return x.inAt ? D.fmtTime(x.inAt) + " - " + (x.outAt ? D.fmtTime(x.outAt) : "open") : x.payCode + " " + UI.hm(x.minutes); } },
        { label: "", render: function (x) { return h`${UI.btn("Edit", "mob-mgr-edit", { cls: "sm", data: { emp: empId, id: x.id } })} ${UI.btn("Delete", "mob-mgr-del", { cls: "sm", data: { emp: empId, id: x.id } })}`; } },
      ], rows, { emptyTitle: "No entries", emptyText: "Use Add team entry to create time." }),
      actions: [{ label: "Close", primary: true }],
    });
  });
  ADP.on("mob-mgr-edit", function (el) {
    var empId = el.getAttribute("data-emp");
    var x = TS.byId(S().pairs, el.getAttribute("data-id"));
    if (!x) return;
    var pid = E.periodOf(x.date).id;
    var reasons = S().editReasons.filter(function (r) { return r.active; });
    var body;
    if (x.inAt) {
      body = h`<div class="adp-form">${UI.field("Date", UI.input("date", x.date, { type: "date", disabled: true }))}${UI.field("Time In", UI.input("inT", D.fmtTime(x.inAt)))}${UI.field("Time Out", UI.input("outT", x.outAt ? D.fmtTime(x.outAt) : ""))}${UI.field("Pay code", UI.select("payCode", S().payCodes.filter(function (c) { return c.active; }).map(function (c) { return { value: c.code, label: c.code }; }), x.payCode))}${UI.field("Edit reason", UI.select("reason", reasons.map(function (r) { return { value: r.id, label: r.name }; }), S().defaultEditReason))}</div>`;
    } else {
      body = h`<div class="adp-form">${UI.field("Date", UI.input("date", x.date, { type: "date", disabled: true }))}${UI.field("Pay code", UI.select("payCode", S().payCodes.filter(function (c) { return c.active; }).map(function (c) { return { value: c.code, label: c.code }; }), x.payCode))}${UI.field("Hours", UI.input("hours", UI.hm(x.minutes)))}${UI.field("Edit reason", UI.select("reason", reasons.map(function (r) { return { value: r.id, label: r.name }; }), S().defaultEditReason))}</div>`;
    }
    UI.formModal({
      title: "Edit team entry", saveLabel: "Save",
      body: body,
      save: function (v) {
        if (x.inAt) return A.saveTimecard(empId, pid, { rows: [{ id: x.id, date: x.date, inT: v.inT, outT: v.outT, payCode: v.payCode, reason: v.reason }] }, { calculate: true });
        return A.saveTimecard(empId, pid, { rows: [{ id: x.id, date: x.date, payCode: v.payCode, minutes: v.hours, reason: v.reason }] }, { calculate: true });
      },
    });
  });
  ADP.on("mob-mgr-del", function (el) {
    var empId = el.getAttribute("data-emp");
    var x = TS.byId(S().pairs, el.getAttribute("data-id"));
    if (!x) return;
    var pid = E.periodOf(x.date).id;
    UI.confirm({ title: "Delete entry?", message: "Delete this time pair for " + E.name(empId) + " on " + D.fmt(x.date, "ddd MMM D") + "?", confirmLabel: "Delete", danger: true }).then(function (y) {
      if (!y) return;
      UI.flash(A.saveTimecard(empId, pid, { deletes: [{ id: x.id, reason: S().defaultEditReason }] }, { calculate: true }));
      ADP.render();
    });
  });
  ADP.on("mob-mgr-approve", function (el) {
    var id = el.getAttribute("data-emp");
    UI.flash(A.mgrApprove(id, E.curPeriod().id, { type: "timecard" }, { onBehalf: !E.status(id, E.curPeriod().id).empApproved }));
    ADP.render();
  });
  ADP.on("mob-mgr-emp", function (el) {
    V.mob.tab = "more";
    ADP.on("mob-mgr-approve")({ getAttribute: function () { return el.getAttribute("data-emp"); } });
  });
  ADP.on("mob-pending", function (el) {
    var c = TS.byId(S().pendingChanges, el.getAttribute("data-id"));
    if (!c) return;
    UI.confirm({ title: "Approve correction?", message: c.note }).then(function (y) { if (y) UI.flash(A.decidePending(c.id, true, "Approved from mobile")); ADP.render(); });
  });
  ADP.on("mob-to-decide", function (el) {
    var r = TS.byId(S().timeOffReq, el.getAttribute("data-id"));
    if (!r) return;
    var dates = E.reqDates(r);
    if (dates.length > 1) {
      UI.formModal({
        title: "Approve time off (partial)", saveLabel: "Approve selected days",
        body: h`<p class="adp-muted">${E.name(r.empId)}: ${D.fmt(r.from, "MMM D")} - ${D.fmt(r.to, "MMM D")} (${dates.length} days)</p><div>${dates.map(function (d) { return h`<label class="adp-chk"><input type="checkbox" name="days" value="${d}" checked /> ${D.fmt(d, "ddd MMM D")}</label>`; })}</div>`,
        save: function (v) {
          var picked = [].concat(v.days || []).filter(Boolean);
          if (!picked.length) return { ok: false, error: "Select at least one day." };
          return A.decideRequest(r.id, "Approve", { dates: picked });
        },
      });
      return;
    }
    UI.confirm({ title: "Approve time off?", message: E.name(r.empId) + " " + D.fmt(r.from, "MMM D") + " - " + D.fmt(r.to, "MMM D") }).then(function (y) { if (y) UI.flash(A.decideRequest(r.id, "Approve", {})); ADP.render(); });
  });
  ADP.on("mob-mgr-add", function () {
    var emps = E.visibleEmps(me(), S().session.role).filter(function (id) { return E.person(id).entryType !== "view"; });
    if (!emps.length) { UI.flash({ ok: false, error: "No employees in your team." }); return; }
    UI.formModal({
      title: "Add team time entry", saveLabel: "Save Entry",
      body: h`<div class="adp-form">${UI.field("Employee", UI.select("empId", emps.map(function (id) { return { value: id, label: E.name(id) }; }), emps[0]))}${UI.field("Date", UI.input("date", today(), { type: "date" }))}${UI.field("Earnings code type", UI.select("kind", [{ value: "worked", label: "Worked" }, { value: "nonworked", label: "Non-worked" }], "worked"))}${UI.field("Pay code", UI.select("payCode", S().payCodes.filter(function (c) { return c.active && !c.auto; }).map(function (c) { return { value: c.code, label: c.code + " " + c.name }; }), "REG"))}${UI.field("Hours", UI.input("hours", "8:00"))}${UI.field("Edit reason", UI.select("reason", S().editReasons.filter(function (x) { return x.active; }).map(function (x) { return { value: x.id, label: x.name }; }), S().defaultEditReason))}</div>`,
      save: function (v) {
        var pid = E.periodOf(v.date).id;
        var mins = TS.dur.parse(v.hours);
        if (!(mins > 0)) return { ok: false, error: "Enter valid hours." };
        if (v.kind === "worked") {
          var inT = "08:00";
          var outT = D.fromMin(D.hm(inT) + mins);
          return A.saveTimecard(v.empId, pid, { rows: [{ id: "new_mob", date: v.date, inT: inT, outT: outT, payCode: v.payCode, reason: v.reason }] }, { calculate: true });
        }
        return A.saveTimecard(v.empId, pid, { rows: [{ id: "new_mob", date: v.date, payCode: v.payCode, minutes: v.hours, reason: v.reason }] }, { calculate: true });
      },
    });
  });
})(typeof window !== "undefined" ? window : globalThis);